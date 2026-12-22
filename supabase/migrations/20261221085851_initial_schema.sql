create type public.pattern_type as enum ('image', 'pdf', 'text', 'link');

create table public.yarns (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  type text not null,
  color text not null,
  code text not null,
  merk text not null,
  weight_per_ball int not null check (weight_per_ball > 0),
  price_per_ball int not null check (price_per_ball >= 0),
  stock_grams int not null default 0 check (stock_grams >= 0)
);

create table public.materials (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  price int not null check (price >= 0),
  stock numeric not null default 0 check (stock >= 0)
);

create table public.shippings (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  description text,
  price int not null check (price >= 0)
);

create table public.products (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null,
  image text,
  processing_time numeric not null check (processing_time >= 0),
  hour_rate int not null check (hour_rate >= 0),
  percentage_profit int not null check (percentage_profit >= 0)
);

create table public.product_yarns (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  product_id bigint not null references public.products on delete cascade,
  yarn_id bigint not null references public.yarns,
  grams int not null check (grams > 0),
  unique (product_id, yarn_id)
);

create table public.product_materials (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  product_id bigint not null references public.products on delete cascade,
  material_id bigint not null references public.materials,
  amount numeric not null check (amount > 0),
  unique (product_id, material_id)
);

create table public.patterns (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  product_id bigint not null references public.products on delete cascade,
  type public.pattern_type not null,
  pattern text not null
);

create table public.orders (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  customer_name text not null,
  customer_contact text not null,
  customer_address text,
  shipping_id bigint references public.shippings on delete set null,
  shipping_name text,
  shipping_price int not null default 0 check (shipping_price >= 0),
  estimated_send_date date not null,
  order_date date not null,
  deadline date check (deadline >= order_date),
  work_hours_per_day numeric not null default 1 check (work_hours_per_day > 0 and work_hours_per_day <= 24)
);

create table public.order_items (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  order_id bigint not null references public.orders on delete cascade,
  product_id bigint references public.products on delete set null,
  product_name text not null,
  quantity int not null check (quantity > 0),
  unit_price int not null check (unit_price >= 0),
  processing_time numeric not null check (processing_time >= 0)
);

create table public.order_yarns (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  order_id bigint not null references public.orders on delete cascade,
  yarn_id bigint not null references public.yarns,
  grams int not null check (grams > 0),
  unique (order_id, yarn_id)
);

create table public.order_materials (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  order_id bigint not null references public.orders on delete cascade,
  material_id bigint not null references public.materials,
  amount numeric not null check (amount > 0),
  unique (order_id, material_id)
);

-- Only logged-in users can use the data. The trigger below limits that to one account.
do $$
declare t text;
begin
  foreach t in array array['yarns', 'materials', 'shippings', 'products', 'product_yarns',
    'product_materials', 'patterns', 'orders', 'order_items', 'order_yarns', 'order_materials']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy "Owner has full access" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Craftoria has one user. Block every account after the first, even if sign-up is left on.
create schema if not exists private;

create function private.allow_one_account() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  lock table auth.users in share row exclusive mode;
  if exists (select 1 from auth.users) then
    raise exception 'Craftoria allows only one account';
  end if;
  return new;
end $$;

revoke all on function private.allow_one_account() from public;

create trigger allow_one_account before insert on auth.users
for each row execute function private.allow_one_account();

-- Saves an order, records what it uses and reduces stock, all or nothing.
-- p_items: [{"product_id": 1, "quantity": 2, "unit_price": 66300}]
create function public.create_order(
  p_customer_name text,
  p_customer_contact text,
  p_customer_address text,
  p_shipping_id bigint,
  p_estimated_send_date date,
  p_order_date date,
  p_deadline date,
  p_work_hours_per_day numeric,
  p_items jsonb
) returns bigint
language plpgsql security invoker set search_path = '' as $$
declare
  v_order_id bigint;
  v_shipping public.shippings;
  v_short jsonb;
  v_count int;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'ORDER_EMPTY';
  end if;

  if p_shipping_id is not null then
    select * into v_shipping from public.shippings where id = p_shipping_id;
    if not found then raise exception 'SHIPPING_NOT_FOUND'; end if;
  end if;

  insert into public.orders (customer_name, customer_contact, customer_address, shipping_id,
    shipping_name, shipping_price, estimated_send_date, order_date, deadline, work_hours_per_day)
  values (p_customer_name, p_customer_contact, p_customer_address, p_shipping_id,
    v_shipping.name, coalesce(v_shipping.price, 0), p_estimated_send_date, p_order_date, p_deadline, p_work_hours_per_day)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_name, quantity, unit_price, processing_time)
  select v_order_id, p.id, p.name, i.quantity, i.unit_price, p.processing_time
  from jsonb_to_recordset(p_items) as i(product_id bigint, quantity int, unit_price int)
  join public.products p on p.id = i.product_id;
  get diagnostics v_count = row_count;
  if v_count <> jsonb_array_length(p_items) then raise exception 'PRODUCT_NOT_FOUND'; end if;

  insert into public.order_yarns (order_id, yarn_id, grams)
  select v_order_id, py.yarn_id, sum(py.grams * oi.quantity)
  from public.order_items oi join public.product_yarns py on py.product_id = oi.product_id
  where oi.order_id = v_order_id group by py.yarn_id;

  insert into public.order_materials (order_id, material_id, amount)
  select v_order_id, pm.material_id, sum(pm.amount * oi.quantity)
  from public.order_items oi join public.product_materials pm on pm.product_id = oi.product_id
  where oi.order_id = v_order_id group by pm.material_id;

  -- Lock the stock rows so two orders cannot both use the same stock.
  perform 1 from public.yarns y where y.id in (select yarn_id from public.order_yarns where order_id = v_order_id) order by y.id for update;
  perform 1 from public.materials m where m.id in (select material_id from public.order_materials where order_id = v_order_id) order by m.id for update;

  select jsonb_agg(s) into v_short from (
    select 'yarn' as kind, concat_ws(' ', y.type, y.color, y.code) as name, (oy.grams - y.stock_grams)::numeric as short
    from public.order_yarns oy join public.yarns y on y.id = oy.yarn_id
    where oy.order_id = v_order_id and oy.grams > y.stock_grams
    union all
    select 'material', m.name, om.amount - m.stock
    from public.order_materials om join public.materials m on m.id = om.material_id
    where om.order_id = v_order_id and om.amount > m.stock
  ) s;
  if v_short is not null then
    raise exception 'STOCK_SHORT' using detail = v_short::text;
  end if;

  update public.yarns y set stock_grams = y.stock_grams - oy.grams
  from public.order_yarns oy where oy.order_id = v_order_id and oy.yarn_id = y.id;
  update public.materials m set stock = m.stock - om.amount
  from public.order_materials om where om.order_id = v_order_id and om.material_id = m.id;

  return v_order_id;
end $$;

-- Deletes an order and, if asked, returns exactly what it used.
create function public.delete_order(p_order_id bigint, p_return_stock boolean) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_return_stock is null then raise exception 'RETURN_STOCK_REQUIRED'; end if;
  perform 1 from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  if p_return_stock then
    update public.yarns y set stock_grams = y.stock_grams + oy.grams
    from public.order_yarns oy where oy.order_id = p_order_id and oy.yarn_id = y.id;
    update public.materials m set stock = m.stock + om.amount
    from public.order_materials om where om.order_id = p_order_id and om.material_id = m.id;
  end if;

  delete from public.orders where id = p_order_id;
end $$;

revoke all on function public.create_order(text, text, text, bigint, date, date, date, numeric, jsonb) from public, anon;
revoke all on function public.delete_order(bigint, boolean) from public, anon;
grant execute on function public.create_order(text, text, text, bigint, date, date, date, numeric, jsonb) to authenticated;
grant execute on function public.delete_order(bigint, boolean) to authenticated;

-- Private storage for product photos and pattern files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('files', 'files', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

create policy "Owner has full access to files" on storage.objects for all to authenticated
using (bucket_id = 'files') with check (bucket_id = 'files');
