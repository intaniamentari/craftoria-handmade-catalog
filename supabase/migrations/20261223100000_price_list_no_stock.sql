-- Yarn and materials become a price list: no stock is kept or used by orders (PRD 1.35).
-- Yarn color and code are optional, so one entry can stand for a yarn in any color.
-- Orders get a note, for example the colors to use.

drop function public.create_order(text, text, text, bigint, date, date, date, numeric, jsonb);
drop function public.delete_order(bigint, boolean);
drop table public.order_yarns;
drop table public.order_materials;

alter table public.yarns drop column stock;
alter table public.materials drop column stock;
alter table public.yarns alter column color drop not null;
alter table public.yarns alter column code drop not null;
alter table public.orders add column notes text check (char_length(notes) <= 1000);

create function public.create_order(p_customer_name text, p_customer_contact text, p_customer_address text, p_shipping_id bigint,
  p_estimated_send_date date, p_order_date date, p_deadline date, p_work_hours_per_day numeric, p_notes text, p_items jsonb)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_order_id bigint;
  v_shipping public.shippings;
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
    shipping_name, shipping_price, estimated_send_date, order_date, deadline, work_hours_per_day, notes)
  values (p_customer_name, p_customer_contact, p_customer_address, p_shipping_id,
    v_shipping.name, coalesce(v_shipping.price, 0), p_estimated_send_date, p_order_date, p_deadline, p_work_hours_per_day, p_notes)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_name, quantity, unit_price, processing_time)
  select v_order_id, p.id, p.name, i.quantity, i.unit_price, p.processing_time
  from jsonb_to_recordset(p_items) as i(product_id bigint, quantity int, unit_price int)
  join public.products p on p.id = i.product_id;
  get diagnostics v_count = row_count;
  if v_count <> jsonb_array_length(p_items) then raise exception 'PRODUCT_NOT_FOUND'; end if;

  return v_order_id;
end $$;

revoke all on function public.create_order(text, text, text, bigint, date, date, date, numeric, text, jsonb) from public, anon;
grant execute on function public.create_order(text, text, text, bigint, date, date, date, numeric, text, jsonb) to authenticated;
