-- Demo data for one user. Create the user first (Supabase dashboard: Authentication > Users > Add user),
-- then run this in the SQL editor. Change demo_email to use another account.
-- Runs as that user, so the normal security rules and the create_order stock check apply.
do $$
declare
  demo_email text := 'demo@craftoria.test';
  uid uuid;
  y_cokelat bigint; y_krem bigint; y_pink bigint; y_hitam bigint;
  m_mata bigint; m_dakron bigint; m_ring bigint;
  s_jne bigint;
  p_bear bigint; p_key bigint; p_hat bigint;
begin
  select id into uid from auth.users where email = demo_email;
  if uid is null then raise exception 'User % not found. Create it first.', demo_email; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
  if exists (select 1 from public.yarns) or exists (select 1 from public.products) then
    raise exception 'User % already has data. Demo data was not added.', demo_email;
  end if;

  insert into public.yarns (type, color, code, merk, weight_per_ball, price_per_ball, stock_grams)
  values ('Katun susu', 'Cokelat', 'KS-12', 'Milky', 50, 15000, 400) returning id into y_cokelat;
  insert into public.yarns (type, color, code, merk, weight_per_ball, price_per_ball, stock_grams)
  values ('Katun susu', 'Krem', 'KS-03', 'Milky', 50, 15000, 250) returning id into y_krem;
  insert into public.yarns (type, color, code, merk, weight_per_ball, price_per_ball, stock_grams)
  values ('Akrilik', 'Merah muda', 'AK-21', 'Rajut Indah', 100, 18000, 300) returning id into y_pink;
  insert into public.yarns (type, color, code, merk, weight_per_ball, price_per_ball, stock_grams)
  values ('Akrilik', 'Hitam', 'AK-01', 'Rajut Indah', 100, 18000, 40) returning id into y_hitam;

  insert into public.materials (name, price, stock) values ('Mata boneka', 500, 20) returning id into m_mata;
  insert into public.materials (name, price, stock) values ('Dakron (100 g)', 8000, 3) returning id into m_dakron;
  insert into public.materials (name, price, stock) values ('Lem tembak (batang)', 2000, 5.5);
  -- Out of stock on purpose: the keychain shows "Stok tidak cukup" in the gallery.
  insert into public.materials (name, price, stock) values ('Gantungan kunci', 1500, 0) returning id into m_ring;

  insert into public.shippings (name, description, price) values ('JNE Reguler', '2-3 hari kerja', 10000) returning id into s_jne;
  insert into public.shippings (name, description, price) values ('GoSend Sameday', 'Sampai hari yang sama, dalam kota', 25000);
  insert into public.shippings (name, description, price) values ('Ambil sendiri', null, 0);

  -- Prices checked with productPrice() in src/lib/calc.ts: 71,500 / 22,400 / 75,000.
  insert into public.products (name, processing_time, hour_rate, percentage_profit)
  values ('Boneka beruang', 2, 10000, 30) returning id into p_bear;
  insert into public.product_yarns (product_id, yarn_id, grams) values (p_bear, y_cokelat, 100);
  insert into public.product_materials (product_id, material_id, amount) values (p_bear, m_mata, 2), (p_bear, m_dakron, 0.5);
  insert into public.patterns (product_id, type, pattern) values
    (p_bear, 'text', '<p>Kepala: 6 sc dalam magic ring, lalu tambah 6 tiap putaran sampai 36.</p>'),
    (p_bear, 'link', 'https://example.com/pola-boneka-beruang');

  insert into public.products (name, processing_time, hour_rate, percentage_profit)
  values ('Gantungan kunci stroberi', 1, 10000, 40) returning id into p_key;
  insert into public.product_yarns (product_id, yarn_id, grams) values (p_key, y_pink, 20), (p_key, y_hitam, 5);
  insert into public.product_materials (product_id, material_id, amount) values (p_key, m_ring, 1);

  insert into public.products (name, processing_time, hour_rate, percentage_profit)
  values ('Topi rajut', 3, 12000, 25) returning id into p_hat;
  insert into public.product_yarns (product_id, yarn_id, grams) values (p_hat, y_krem, 80);

  -- Orders go through create_order, so stock goes down exactly as in the app.
  -- 2 bears, 4 h at 2 h a day = 2 days, 6 days until the deadline: "Lebih cepat".
  perform public.create_order('Sari (contoh)', '0812-0000-1111', 'Jl. Melati 5, Bandung', s_jne,
    '2026-12-27', '2026-12-22', '2026-12-28', 2,
    jsonb_build_array(jsonb_build_object('product_id', p_bear, 'quantity', 2, 'unit_price', 71500)));
  -- 1 hat, 3 days needed, 1 day until the deadline: "Lebih lama". No shipping, no address.
  perform public.create_order('Budi (contoh)', '@budi.contoh', null, null,
    '2026-12-23', '2026-12-20', '2026-12-21', 1,
    jsonb_build_array(jsonb_build_object('product_id', p_hat, 'quantity', 1, 'unit_price', 75000)));
end $$;
