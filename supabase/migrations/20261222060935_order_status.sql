-- Where an order is in its work: menunggu (new) -> dikerjakan -> dikirim -> selesai. Existing orders start as menunggu.
alter table public.orders
  add column status text not null default 'menunggu'
  check (status in ('menunggu', 'dikerjakan', 'dikirim', 'selesai'));
