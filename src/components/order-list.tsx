"use client";

import { useState, useTransition } from "react";
import { setOrderStatus } from "@/app/(app)/pesanan/actions";
import { EmptyState } from "@/components/empty-state";
import { ListHeader, matchesSearch, RecordCard } from "@/components/list-parts";
import { formatRupiah } from "@/lib/format";
import { orderStatuses, orderTotal, type OrderStatus } from "@/lib/orders";
import { cx, focusRing } from "@/lib/utils";

export type OrderRow = {
  id: number;
  status: string;
  customer_name: string;
  customer_contact: string;
  shipping_name: string | null;
  shipping_price: number;
  estimated_send_date: string;
  order_items: { product_name: string; quantity: number; unit_price: number }[];
};

const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function OrderList({ orders }: { orders: OrderRow[] }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderStatus | "semua">("semua");
  const count = (status: string) => orders.filter((order) => order.status === status).length;
  const shown = orders.filter((order) =>
    (filter === "semua" || order.status === filter) &&
    matchesSearch([order.customer_name, order.customer_contact, ...order.order_items.map((item) => item.product_name)].join(" "), search),
  );
  return (
    <>
      <ListHeader
        title="Pesanan"
        addHref="/pesanan/baru"
        addLabel="Tambah pesanan"
        search={search}
        onSearch={orders.length ? setSearch : undefined}
        searchLabel="Cari pelanggan"
      />
      {orders.length > 0 && (
        <div role="group" aria-label="Saring menurut status" className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          {[{ value: "semua" as const, label: "Semua", total: orders.length }, ...orderStatuses.map((status) => ({ ...status, total: count(status.value) }))].map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
              className={cx(
                "shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap max-lg:min-h-11",
                filter === option.value ? "border-brand-600 bg-brand-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50",
                focusRing,
              )}
            >
              {option.label} <span className={filter === option.value ? "text-brand-100" : "text-gray-500"}>{option.total}</span>
            </button>
          ))}
        </div>
      )}
      {orders.length === 0 ? (
        <EmptyState>Belum ada pesanan.</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState>Tidak ada pesanan yang cocok.</EmptyState>
      ) : (
        <div className="grid gap-3.5 lg:grid-cols-3">
          {shown.map((order) => (
            <RecordCard
              key={order.id}
              card={{
                tag: order.shipping_name ?? "Tanpa ongkir",
                tone: order.shipping_name ? "pink" : "dark",
                pairs: [
                  ["Pelanggan", order.customer_name],
                  ["Produk", order.order_items.map((item) => `${item.product_name} x ${item.quantity}`).join("\n")],
                  ["Total", formatRupiah(orderTotal(order))],
                ],
                footer: [
                  ["Jumlah", `${order.order_items.reduce((total, item) => total + item.quantity, 0)} barang`],
                  ["Kirim", date.format(new Date(order.estimated_send_date))],
                ],
              }}
              editHref={`/pesanan/${order.id}`}
              action={<StatusSelect id={order.id} status={order.status} />}
            />
          ))}
        </div>
      )}
    </>
  );
}

/** Changes the order's status right on the card; shows the new one at once and goes back if saving fails. */
function StatusSelect({ id, status }: { id: number; status: string }) {
  const [shown, setShown] = useState(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const look = orderStatuses.find((option) => option.value === shown) ?? orderStatuses[0];
  return (
    <div className="grid justify-items-end gap-1">
      <select
        aria-label="Status pesanan"
        value={shown}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value;
          setShown(next);
          setError(null);
          startTransition(async () => {
            const result = await setOrderStatus(id, next);
            if (result.message) {
              setShown(status);
              setError(result.message);
            }
          });
        }}
        className={cx("cursor-pointer rounded-full py-1 pr-7 pl-3 text-sm font-medium ring-1 ring-inset max-lg:min-h-11 disabled:opacity-60", look.tone, focusRing)}
      >
        {orderStatuses.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
