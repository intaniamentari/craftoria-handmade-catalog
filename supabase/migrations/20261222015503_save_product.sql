-- Saves a product with its yarn, materials and patterns, all or nothing.
-- Returns {"id": ..., "removed_files": [...]}: storage paths the app must delete afterwards.
-- p_yarns: [{"yarn_id": 1, "grams": 100}], p_materials: [{"material_id": 1, "amount": 2}]
-- p_new_patterns: [{"type": "text", "pattern": "..."}]
create function public.save_product(
  p_id bigint,
  p_name text,
  p_image text,
  p_processing_time numeric,
  p_hour_rate int,
  p_percentage_profit int,
  p_yarns jsonb,
  p_materials jsonb,
  p_new_patterns jsonb,
  p_removed_patterns bigint[]
) returns jsonb
language plpgsql security invoker set search_path = '' as $$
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
  insert into public.product_yarns (product_id, yarn_id, grams)
  select v_id, r.yarn_id, r.grams from jsonb_to_recordset(p_yarns) as r(yarn_id bigint, grams int);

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
end $$;

revoke all on function public.save_product(bigint, text, text, numeric, int, int, jsonb, jsonb, jsonb, bigint[]) from public, anon;
grant execute on function public.save_product(bigint, text, text, numeric, int, int, jsonb, jsonb, jsonb, bigint[]) to authenticated;

-- The demo pattern was stored as HTML; patterns are plain text with line breaks.
update public.patterns set pattern = 'Kepala: 6 sc dalam magic ring, lalu tambah 6 tiap putaran sampai 36.' where type = 'text' and pattern like '<p>%';
