-- Public catalog (/k/<slug>): anyone with the link sees the business name, its WhatsApp number (never for the
-- demo account) and each product's name, photo and price. Yarn, materials, hours, profit and patterns stay private:
-- the price is worked out here, so costs never leave the database.

-- The link part made from a business name: "Rajutan Sari" -> "rajutan-sari". Same rule as catalogSlug in src/lib/catalog.ts.
create function public.catalog_slug(p_name text)
returns text
language sql
immutable
set search_path to ''
as $$
  select btrim(regexp_replace(lower(p_name), '[^a-z0-9]+', '-', 'g'), '-')
$$;

-- shortcut: two business names can give the same slug ("Rajut Indah" and "Rajut-Indah"); the older account wins.
-- Store a slug column with a unique index if that ever happens.
create function public.public_catalog(p_slug text)
returns json
language sql
stable
security definer
set search_path to ''
as $$
  with shop as (
    select p.id, p.business_name, p.whatsapp, coalesce(u.raw_app_meta_data ->> 'role', '') = 'demo' as demo
    from public.profiles p
    join auth.users u on u.id = p.id
    where public.catalog_slug(p.business_name) = p_slug
    order by p.created_at
    limit 1
  ),
  costs as (
    select pr.id, pr.name, pr.image, pr.created_at, pr.percentage_profit,
      coalesce((select sum(py.amount * y.price_per_ball) from public.product_yarns py join public.yarns y on y.id = py.yarn_id where py.product_id = pr.id), 0)
      + coalesce((select sum(pm.amount * m.price) from public.product_materials pm join public.materials m on m.id = pm.material_id where pm.product_id = pr.id), 0)
      + pr.processing_time * pr.hour_rate as cost
    from public.products pr
    where pr.user_id = (select id from shop)
  )
  select json_build_object(
    'business_name', s.business_name,
    'whatsapp', case when s.demo then null else s.whatsapp end,
    'demo', s.demo,
    -- Same price as priceBreakdown in src/lib/calc.ts: whole rupiah, then up to the next Rp 100.
    'products', coalesce((
      select json_agg(json_build_object('id', c.id, 'name', c.name, 'image', c.image,
        'price', ceil(round(c.cost * (100 + c.percentage_profit) / 100) / 100) * 100) order by c.created_at desc)
      from costs c
    ), '[]'::json)
  )
  from shop s
$$;

revoke all on function public.public_catalog(text) from public;
grant execute on function public.public_catalog(text) to anon, authenticated;

-- Product photos may be shown in a catalog, so anyone may open them (other files stay private).
create function public.is_catalog_image(p_name text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select exists (select 1 from public.products where image = p_name)
$$;

create policy "Catalog: product photos" on storage.objects for select to anon, authenticated
  using (bucket_id = 'files' and public.is_catalog_image(name));
