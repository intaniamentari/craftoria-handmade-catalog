-- Yarn is counted in rolls (gulung), not grams. Weight per roll stays as a detail.
-- Stock, product usage and order usage may be parts of a roll (0.5 gulung). Existing grams are converted exactly.
alter table public.yarns add column stock numeric not null default 0 check (stock >= 0);
update public.yarns set stock = round(stock_grams::numeric / weight_per_ball, 3);
alter table public.yarns drop column stock_grams;

alter table public.product_yarns add column amount numeric check (amount > 0);
update public.product_yarns py set amount = round(py.grams::numeric / y.weight_per_ball, 3) from public.yarns y where y.id = py.yarn_id;
alter table public.product_yarns alter column amount set not null, drop column grams;

alter table public.order_yarns add column amount numeric check (amount > 0);
update public.order_yarns oy set amount = round(oy.grams::numeric / y.weight_per_ball, 3) from public.yarns y where y.id = oy.yarn_id;
alter table public.order_yarns alter column amount set not null, drop column grams;

create or replace function public.save_product(p_id bigint, p_name text, p_image text, p_processing_time numeric, p_hour_rate integer, p_percentage_profit integer, p_yarns jsonb, p_materials jsonb, p_new_patterns jsonb, p_removed_patterns bigint[])
 returns jsonb
 language plpgsql
 set search_path to ''
as $function$
declare
  v_id bigint := p_id;
  v_old_image text;
  v_removed text[] := '{}';
begin
  if jsonb_typeof(p_yarns) is distinct from 'array' or jsonb_array_length(p_yarns) = 0 then
    raise exception 'YARN_REQUIRED';
  end if;

  if v_id is null then
    insert into public.products (name, image, processing_time, hour_rate, percentage_profit)
    values (p_name, p_image, p_processing_time, p_hour_rate, p_percentage_profit)
    returning id into v_id;
  else
    select image into v_old_image from public.products where id = v_id for update;
    if not found then raise exception 'PRODUCT_NOT_FOUND'; end if;
    update public.products set name = p_name, image = p_image, processing_time = p_processing_time,
      hour_rate = p_hour_rate, percentage_profit = p_percentage_profit
    where id = v_id;
    if v_old_image is not null and v_old_image is distinct from p_image then
      v_removed := array_append(v_removed, v_old_image);
    end if;
  end if;

  delete from public.product_yarns where product_id = v_id;
  insert into public.product_yarns (product_id, yarn_id, amount)
  select v_id, r.yarn_id, r.amount from jsonb_to_recordset(p_yarns) as r(yarn_id bigint, amount numeric);

  delete from public.product_materials where product_id = v_id;
  insert into public.product_materials (product_id, material_id, amount)
  select v_id, r.material_id, r.amount from jsonb_to_recordset(coalesce(p_materials, '[]')) as r(material_id bigint, amount numeric);

  with gone as (
    delete from public.patterns where product_id = v_id and id = any(coalesce(p_removed_patterns, '{}'))
    returning type, pattern
  )
  select v_removed || coalesce(array_agg(pattern), '{}') into v_removed from gone where type in ('image', 'pdf');

  insert into public.patterns (product_id, type, pattern)
  select v_id, r.type, r.pattern
  from jsonb_to_recordset(coalesce(p_new_patterns, '[]')) as r(type public.pattern_type, pattern text);

  return jsonb_build_object('id', v_id, 'removed_files', to_jsonb(v_removed));
end $function$;

create or replace function public.create_order(p_customer_name text, p_customer_contact text, p_customer_address text, p_shipping_id bigint, p_estimated_send_date date, p_order_date date, p_deadline date, p_work_hours_per_day numeric, p_items jsonb)
 returns bigint
 language plpgsql
 set search_path to ''
as $function$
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

  insert into public.order_yarns (order_id, yarn_id, amount)
  select v_order_id, py.yarn_id, sum(py.amount * oi.quantity)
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
    select 'yarn' as kind, concat_ws(' ', y.type, y.color, y.code) as name, oy.amount - y.stock as short
    from public.order_yarns oy join public.yarns y on y.id = oy.yarn_id
    where oy.order_id = v_order_id and oy.amount > y.stock
    union all
    select 'material', m.name, om.amount - m.stock
    from public.order_materials om join public.materials m on m.id = om.material_id
    where om.order_id = v_order_id and om.amount > m.stock
  ) s;
  if v_short is not null then
    raise exception 'STOCK_SHORT' using detail = v_short::text;
  end if;

  update public.yarns y set stock = y.stock - oy.amount
  from public.order_yarns oy where oy.order_id = v_order_id and oy.yarn_id = y.id;
  update public.materials m set stock = m.stock - om.amount
  from public.order_materials om where om.order_id = v_order_id and om.material_id = m.id;

  return v_order_id;
end $function$;

create or replace function public.delete_order(p_order_id bigint, p_return_stock boolean)
 returns void
 language plpgsql
 set search_path to ''
as $function$
begin
  if p_return_stock is null then raise exception 'RETURN_STOCK_REQUIRED'; end if;
  perform 1 from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  if p_return_stock then
    update public.yarns y set stock = y.stock + oy.amount
    from public.order_yarns oy where oy.order_id = p_order_id and oy.yarn_id = y.id;
    update public.materials m set stock = m.stock + om.amount
    from public.order_materials om where om.order_id = p_order_id and om.material_id = m.id;
  end if;

  delete from public.orders where id = p_order_id;
end $function$;
