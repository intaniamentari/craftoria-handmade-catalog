-- An admin may now set the demo account's business name and WhatsApp (shown on its Beranda).
-- Deleting the demo account stays blocked in admin_delete_user.
create or replace function public.admin_save_profile(p_user uuid, p_business_name text, p_whatsapp text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if (select public.app_role()) <> 'admin' then raise exception 'NOT_ADMIN'; end if;
  if not exists (select 1 from auth.users where id = p_user) then raise exception 'USER_NOT_FOUND'; end if;
  insert into public.profiles (id, business_name, whatsapp) values (p_user, btrim(p_business_name), p_whatsapp)
  on conflict (id) do update set business_name = excluded.business_name, whatsapp = excluded.whatsapp;
end;
$function$;
