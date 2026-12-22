-- Several users; each sees and changes only their own data.
drop trigger allow_one_account on auth.users;
drop function private.allow_one_account();
drop schema private;

do $$
declare t text;
begin
  foreach t in array array['yarns', 'materials', 'shippings', 'products', 'product_yarns',
    'product_materials', 'patterns', 'orders', 'order_items', 'order_yarns', 'order_materials']
  loop
    execute format('drop policy "Owner has full access" on public.%I', t);
  end loop;
  foreach t in array array['yarns', 'materials', 'shippings', 'products', 'orders']
  loop
    execute format('alter table public.%I add column user_id uuid not null default auth.uid() references auth.users on delete cascade', t);
    execute format('create index on public.%I (user_id)', t);
  end loop;
  foreach t in array array['yarns', 'materials', 'shippings', 'products']
  loop
    execute format('create policy "Own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

create policy "Own rows" on public.orders for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid())
  and (shipping_id is null or exists (select 1 from public.shippings s where s.id = shipping_id and s.user_id = (select auth.uid()))));

-- Rows of the smaller tables belong to the user who owns their parent rows.
create policy "Own rows" on public.product_yarns for all to authenticated
using (exists (select 1 from public.products p where p.id = product_id and p.user_id = (select auth.uid())))
with check (exists (select 1 from public.products p where p.id = product_id and p.user_id = (select auth.uid()))
  and exists (select 1 from public.yarns y where y.id = yarn_id and y.user_id = (select auth.uid())));

create policy "Own rows" on public.product_materials for all to authenticated
using (exists (select 1 from public.products p where p.id = product_id and p.user_id = (select auth.uid())))
with check (exists (select 1 from public.products p where p.id = product_id and p.user_id = (select auth.uid()))
  and exists (select 1 from public.materials m where m.id = material_id and m.user_id = (select auth.uid())));

create policy "Own rows" on public.patterns for all to authenticated
using (exists (select 1 from public.products p where p.id = product_id and p.user_id = (select auth.uid())))
with check (exists (select 1 from public.products p where p.id = product_id and p.user_id = (select auth.uid())));

create policy "Own rows" on public.order_items for all to authenticated
using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())))
with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  and (product_id is null or exists (select 1 from public.products p where p.id = product_id and p.user_id = (select auth.uid()))));

create policy "Own rows" on public.order_yarns for all to authenticated
using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())))
with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  and exists (select 1 from public.yarns y where y.id = yarn_id and y.user_id = (select auth.uid())));

create policy "Own rows" on public.order_materials for all to authenticated
using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())))
with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid()))
  and exists (select 1 from public.materials m where m.id = material_id and m.user_id = (select auth.uid())));

-- Files live in a folder named after the user's id: <user id>/<file>.
drop policy "Owner has full access to files" on storage.objects;
create policy "Own files" on storage.objects for all to authenticated
using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
