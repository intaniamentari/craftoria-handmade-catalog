-- Admin page: list every account, change its business profile, delete it with all its data.
-- Each function checks the caller's role itself (app_role() reads the login token's app_metadata).

create function public.admin_list_users()
returns table (id uuid, email text, role text, business_name text, whatsapp text, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select public.app_role()) <> 'admin' then raise exception 'NOT_ADMIN'; end if;
  return query
    select u.id, u.email::text, coalesce(u.raw_app_meta_data ->> 'role', 'user'), p.business_name, p.whatsapp, u.created_at, u.last_sign_in_at
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.created_at desc;
end;
$$;

create function public.admin_save_profile(p_user uuid, p_business_name text, p_whatsapp text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select public.app_role()) <> 'admin' then raise exception 'NOT_ADMIN'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'USER_NOT_FOUND'; end if;
  -- The demo account stays as it is, for everyone.
  if (select raw_app_meta_data ->> 'role' from auth.users where id = p_user) = 'demo' then raise exception 'DEMO_LOCKED'; end if;
  insert into public.profiles (id, business_name, whatsapp) values (p_user, btrim(p_business_name), p_whatsapp)
  on conflict (id) do update set business_name = excluded.business_name, whatsapp = excluded.whatsapp;
end;
$$;

-- Removes the account's rows; the app removes its files first, through the storage API.
create function public.admin_delete_user(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  if (select public.app_role()) <> 'admin' then raise exception 'NOT_ADMIN'; end if;
  if p_user = (select auth.uid()) then raise exception 'CANNOT_DELETE_SELF'; end if;
  select coalesce(raw_app_meta_data ->> 'role', 'user') into v_role from auth.users where id = p_user;
  if not found then raise exception 'USER_NOT_FOUND'; end if;
  if v_role = 'demo' then raise exception 'DEMO_LOCKED'; end if;
  -- Same order as delete_my_account: usage rows point to yarn and materials.
  delete from public.orders where user_id = p_user;
  delete from public.products where user_id = p_user;
  delete from auth.users where id = p_user;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon;
revoke execute on function public.admin_save_profile(uuid, text, text) from public, anon;
revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_save_profile(uuid, text, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- Lets an admin list and delete any user's files when deleting that user. Users still reach only their own folder.
create policy "Admin: list files" on storage.objects for select to authenticated
  using (bucket_id = 'files' and (select public.app_role()) = 'admin');
create policy "Admin: delete files" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (select public.app_role()) = 'admin');
