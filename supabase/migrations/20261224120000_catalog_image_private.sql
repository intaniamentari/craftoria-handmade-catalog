-- is_catalog_image only serves the storage policy, so it moves to a schema the API does not expose
-- (Supabase advisor: SECURITY DEFINER function callable through /rest/v1/rpc).
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create function private.is_catalog_image(p_name text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (select 1 from public.products where image = p_name)
$$;

revoke all on function private.is_catalog_image(text) from public;
grant execute on function private.is_catalog_image(text) to anon, authenticated;

alter policy "Catalog: product photos" on storage.objects
  using (bucket_id = 'files' and private.is_catalog_image(name));

drop function public.is_catalog_image(text);
