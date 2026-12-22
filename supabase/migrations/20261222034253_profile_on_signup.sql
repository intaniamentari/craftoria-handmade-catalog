-- Sign-up sends business_name and whatsapp as user metadata; the profile is created in the same
-- transaction as the user, so a taken name or number refuses the whole sign-up.
-- Users made in the Supabase dashboard have no such metadata and fill in their profile on the account page.
create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ? 'business_name' then
    insert into public.profiles (id, business_name, whatsapp)
    values (new.id, btrim(new.raw_user_meta_data ->> 'business_name'), new.raw_user_meta_data ->> 'whatsapp');
  end if;
  return new;
end;
$$;

revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;

create trigger create_profile_for_new_user
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

-- Which of a business name and WhatsApp number another user already has, for a clear message
-- on sign-up and on the account page. It only answers "taken or not", never whose.
create function public.profile_conflicts(p_business_name text, p_whatsapp text)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_remove(array[
    case when exists (select 1 from public.profiles where lower(business_name) = lower(btrim(p_business_name))
                      and id is distinct from (select auth.uid())) then 'business_name' end,
    case when exists (select 1 from public.profiles where whatsapp = p_whatsapp
                      and id is distinct from (select auth.uid())) then 'whatsapp' end
  ], null);
$$;

revoke execute on function public.profile_conflicts(text, text) from public;
grant execute on function public.profile_conflicts(text, text) to anon, authenticated;
