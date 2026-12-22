-- Three roles: admin, user, demo. The role lives in auth.users.raw_app_meta_data ->> 'role', which only the
-- server (SQL or the service key) can change; it reaches the app in the login token. No role means 'user'.
-- Never read the role from raw_user_meta_data: users can change that themselves.
create function public.app_role()
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', 'user');
$$;

update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role": "demo"}' where email = 'demo@craftoria.test';

-- The demo account is shared: its email and password cannot change, even through Supabase's own API.
-- To change them, first remove the role with SQL.
create function public.lock_demo_account()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.raw_app_meta_data ->> 'role' = 'demo'
     and new.raw_app_meta_data ->> 'role' = 'demo'
     and (new.email is distinct from old.email
          or new.encrypted_password is distinct from old.encrypted_password
          or coalesce(new.email_change, '') is distinct from coalesce(old.email_change, '')) then
    raise exception 'DEMO_LOCKED';
  end if;
  return new;
end;
$$;

revoke execute on function public.lock_demo_account() from public, anon, authenticated;

create trigger lock_demo_account
  before update on auth.users
  for each row execute function public.lock_demo_account();

-- The demo profile cannot be created or changed.
alter policy "Own profile: create" on public.profiles with check (id = (select auth.uid()) and (select public.app_role()) <> 'demo');
alter policy "Own profile: change" on public.profiles using (id = (select auth.uid())) with check (id = (select auth.uid()) and (select public.app_role()) <> 'demo');

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  if (select public.app_role()) = 'demo' then
    raise exception 'DEMO_LOCKED';
  end if;
  delete from public.orders where user_id = v_user;
  delete from public.products where user_id = v_user;
  delete from auth.users where id = v_user;
end;
$$;
