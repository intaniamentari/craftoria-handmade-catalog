-- Orders and products go first: their link rows point at yarns and materials, which would
-- otherwise block the cascade from auth.users. The rest (yarns, materials, shippings, profile) cascades.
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
  delete from public.orders where user_id = v_user;
  delete from public.products where user_id = v_user;
  delete from auth.users where id = v_user;
end;
$$;
