"use client";

import { useState, useTransition } from "react";
import { RiArrowLeftSLine, RiArrowRightSLine, RiCalendarLine, RiListUnordered } from "@remixicon/react";
import { setOrderStatus } from "@/app/(app)/pesanan/actions";
import { EmptyState } from "@/components/empty-state";
import Link from "next/link";
import { ListHeader, matchesSearch } from "@/components/list-parts";
import { formatRupiah } from "@/lib/format";
import { orderListHref, orderStatuses, orderTotal, todayInIndonesia, type OrderListState, type OrderStatus } from "@/lib/orders";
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
const month = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" });

export function OrderList({ orders, initial }: { orders: OrderRow[]; initial: OrderListState }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<OrderStatus | "semua">("semua");
  const [place, setPlace] = useState(initial);
  const view = place.view;
  // Kept in the address, so the back button and the order form's Batal return to the same view, month and day.
  const show = (next: Partial<OrderListState>) => {
    const state = { ...place, ...next };
    setPlace(state);
    window.history.replaceState(null, "", orderListHref(state));
  };
  const back = orderListHref(place).replace("/pesanan?", "");
  const count = (status: string) => orders.filter((order) => order.status === status).length;
  const found = orders.filter((order) =>
    matchesSearch([order.customer_name, order.customer_contact, ...order.order_items.map((item) => item.product_name)].join(" "), search),
  );
  const shown = found.filter((order) => filter === "semua" || order.status === filter);
  /** Card in the Beranda style: send-date tile, customer and products, status, then shipping, items and total. */
  const card = (order: OrderRow) => {
    const send = new Date(order.estimated_send_date);
    const items = order.order_items.reduce((total, item) => total + item.quantity, 0);
    return (
      <article key={order.id} className="relative flex flex-col gap-3.5 rounded-[26px] border border-line bg-white p-[18px] text-ink hover:bg-field/40">
        <Link href={`/pesanan/${order.id}?${back}`} aria-label={`Ubah ${order.customer_name}`} className={cx("absolute inset-0 rounded-[inherit]", focusRing)} />
        <div className="flex items-start gap-3">
          <span className="grid w-[46px] shrink-0 place-items-center rounded-[14px] bg-lilac py-1.5 text-lilac-ink" title={`Kirim ${date.format(send)}`}>
            <span className="text-[11px] font-bold">{month.format(send)}</span>
            <span className="text-lg leading-tight font-extrabold tabular-nums">{send.getUTCDate()}</span>
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[19px] leading-snug">{order.customer_name}</h2>
            <p className="text-[13px] break-words whitespace-pre-line text-muted">{order.order_items.map((item) => `${item.product_name} × ${item.quantity}`).join("\n")}</p>
          </div>
          {/* Above the card-wide link, so it gets its own clicks. */}
          <div className="relative z-10">
            <StatusSelect id={order.id} status={order.status} />
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2 text-[13px]">
          <span className={cx("rounded-full px-2.5 py-1 font-bold", order.shipping_name ? "bg-brand-100 text-brand-700" : "bg-field text-muted")}>{order.shipping_name ?? "Tanpa ongkir"}</span>
          <span className="text-muted">{items} barang</span>
          <span className="ml-auto text-base font-extrabold tabular-nums">{formatRupiah(orderTotal(order))}</span>
        </div>
      </article>
    );
  };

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
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div role="group" aria-label="Tampilan" className="flex shrink-0 rounded-full bg-field p-1 lg:order-last lg:ml-auto">
          {(
            [
              { value: "daftar", label: "Daftar", Icon: RiListUnordered },
              { value: "kalender", label: "Kalender", Icon: RiCalendarLine },
            ] as const
          ).map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => show({ view: value })}
              className={cx(
                "flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold max-lg:min-h-10",
                view === value ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink",
                focusRing,
              )}
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              {label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Saring menurut status" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:flex-wrap lg:px-0">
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
        </div>
      )}
      {orders.length === 0 ? (
        <EmptyState>Belum ada pesanan.</EmptyState>
      ) : view === "kalender" ? (
        <OrderCalendar orders={shown} card={card} month={place.month} day={place.day} show={show} />
      ) : shown.length === 0 ? (
        <EmptyState>Tidak ada pesanan yang cocok.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">{shown.map(card)}</div>
      )}
    </>
  );
}

const monthTitle = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
const dayTitle = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const weekdayNames = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/** One month of send dates (Monday first). Picking a day shows its order cards below. */
function OrderCalendar({
  orders,
  card,
  month,
  day,
  show,
}: {
  orders: OrderRow[];
  card: (order: OrderRow) => React.ReactNode;
  month: string;
  day: string;
  show: (next: Partial<OrderListState>) => void;
}) {
  const today = todayInIndonesia();
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  const blanks = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const days = Array.from({ length }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`);
  const onDay = (key: string) => orders.filter((order) => order.estimated_send_date === key);
  const move = (step: number) => show({ month: new Date(Date.UTC(year, monthNumber - 1 + step, 1)).toISOString().slice(0, 7) });
  const picked = onDay(day);
  const arrow = cx("grid size-10 place-items-center rounded-full text-ink hover:bg-field", focusRing);

  return (
    <div className="grid grid-cols-1 gap-5">
      <section aria-label="Kalender kirim" className="rounded-[26px] border border-line bg-white p-3 lg:p-5">
        <div className="mb-3 flex items-center gap-1">
          <h2 className="flex-1 pl-2 text-xl capitalize">{monthTitle.format(first)}</h2>
          <button
            type="button"
            onClick={() => {
              show({ month: today.slice(0, 7), day: today });
            }}
            className={cx("rounded-full px-3 py-1.5 text-sm font-semibold text-brand-600 hover:bg-brand-50", focusRing)}
          >
            Hari ini
          </button>
          <button type="button" aria-label="Bulan sebelumnya" onClick={() => move(-1)} className={arrow}>
            <RiArrowLeftSLine aria-hidden className="size-5" />
          </button>
          <button type="button" aria-label="Bulan berikutnya" onClick={() => move(1)} className={arrow}>
            <RiArrowRightSLine aria-hidden className="size-5" />
          </button>
        </div>
        {/* 1px gaps over the line color draw the grid lines. */}
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-2xl border border-line bg-line">
          {weekdayNames.map((name) => (
            <span key={name} aria-hidden className={cx("bg-brand-50 py-2 text-center text-xs font-extrabold tracking-wide uppercase", name === "Sab" || name === "Min" ? "text-brand-600" : "text-brand-800")}>
              {name}
            </span>
          ))}
          {Array.from({ length: blanks }, (_, index) => (
            <OtherMonthDay key={`blank-${index}`} day={new Date(Date.UTC(year, monthNumber - 1, 0)).getUTCDate() - blanks + index + 1} />
          ))}
          {days.map((key, index) => {
            const list = onDay(key);
            const number = Number(key.slice(8));
            const weekend = (blanks + index) % 7 >= 5;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={day === key}
                aria-label={`${dayTitle.format(new Date(key))}, ${list.length} pesanan`}
                onClick={() => show({ day: key })}
                className={cx(
                  "flex min-h-16 flex-col items-center gap-1 p-1 text-left lg:min-h-28 lg:items-stretch lg:p-2",
                  day === key ? "bg-brand-50 ring-2 ring-brand-600 ring-inset" : "bg-white hover:bg-brand-50/60",
                  focusRing,
                )}
              >
                <span
                  className={cx(
                    "grid size-7 place-items-center rounded-full text-sm font-bold tabular-nums",
                    key === today ? "bg-brand-600 text-white" : weekend ? "text-brand-600" : "text-ink",
                  )}
                >
                  {number}
                </span>
                {list.length > 0 && (
                  <>
                    {/* Phones: just how many orders are sent that day. */}
                    <span className="rounded-full bg-lilac px-1.5 text-[11px] font-bold text-lilac-ink lg:hidden">{list.length}</span>
                    <span className="hidden gap-1 lg:grid">
                      {list.slice(0, 2).map((order) => (
                        <span key={order.id} className="truncate rounded-md bg-lilac px-1.5 py-0.5 text-xs font-semibold text-lilac-ink">
                          {order.customer_name}
                        </span>
                      ))}
                      {list.length > 2 && <span className="px-1.5 text-xs font-semibold text-muted">+{list.length - 2} lagi</span>}
                    </span>
                  </>
                )}
              </button>
            );
          })}
          {Array.from({ length: (7 - ((blanks + length) % 7)) % 7 }, (_, index) => (
            <OtherMonthDay key={`end-${index}`} day={index + 1} />
          ))}
        </div>
      </section>
      <section aria-live="polite" className="grid grid-cols-1 gap-3.5">
        <h2 className="text-xl">Kirim {dayTitle.format(new Date(day))}</h2>
        {picked.length ? <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">{picked.map(card)}</div> : <EmptyState>Tidak ada pesanan yang dikirim di tanggal ini.</EmptyState>}
      </section>
    </div>
  );
}

/** A day of the month before or after: faded and not clickable, so the grid stays full. */
function OtherMonthDay({ day }: { day: number }) {
  return (
    <span aria-hidden className="bg-white p-1 text-center text-sm font-bold text-gray-300 tabular-nums lg:p-2 lg:text-left">
      <span className="inline-grid size-7 place-items-center">{day}</span>
    </span>
  );
}

/** Changes the order's status right on the card; shows the new one at once and goes back if saving fails. */
function StatusSelect({ id, status }: { id: number; status: string }) {
  const [shown, setShown] = useState(status);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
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
        className={cx("cursor-pointer rounded-full bg-field py-1 pr-7 pl-3 text-sm font-semibold text-ink ring-1 ring-line ring-inset max-lg:min-h-11 disabled:opacity-60", focusRing)}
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
