"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import { daysInMonth, leadingBlanks, weeklyTotals, type dashboardSummary } from "@/lib/dashboard";
import { formatNumber, formatRupiah, shortRupiah } from "@/lib/format";
import { orderStatuses } from "@/lib/orders";
import { Lines } from "@/components/lines";
import { cx, focusRing } from "@/lib/utils";

type Summary = Omit<ReturnType<typeof dashboardSummary>, "bestSellers"> & {
  bestSellers: { productId: number; name: string; sold: number; imageUrl?: string; yarn: number; hours: number }[];
};
type Order = Summary["upcoming"][number];

const date = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${value.length === 7 ? `${value}-01` : value}T00:00:00Z`).toLocaleDateString("id-ID", { ...options, timeZone: "UTC" });

const card = "rounded-[26px] border border-line bg-white";

export function Dashboard({ summary, today, name }: { summary: Summary; today: string; name: string }) {
  const change = summary.incomeLastMonth ? Math.round(((summary.incomeThisMonth - summary.incomeLastMonth) / summary.incomeLastMonth) * 100) : null;
  const sends = summary.upcoming.length;
  return (
    <div className="grid gap-[26px] text-ink lg:grid-cols-[minmax(0,1fr)_300px] 2xl:grid-cols-[minmax(0,1fr)_340px]">
      <div>
        <h1 className="text-3xl text-ink">{name ? `Halo, ${name}` : "Halo!"}</h1>
        <p className="mt-1 text-muted">
          {date(today, { weekday: "long", day: "numeric", month: "long" })} ·{" "}
          {sends ? `${sends} kiriman dalam 7 hari ke depan` : "Tidak ada kiriman dalam 7 hari ke depan"}
          {!name && (
            <>
              {" · "}
              <Link href="/akun" className={cx("rounded-sm font-bold text-brand-600", focusRing)}>Isi nama usaha →</Link>
            </>
          )}
        </p>
      </div>

      <div className="grid min-w-0 content-start gap-[26px] lg:col-start-1">
        <section aria-label="Pendapatan bulan ini" className="relative overflow-hidden rounded-[26px] bg-brand-100 px-[30px] py-7">
          <Lines className="text-[#f4c5d2]" />
          <div className="relative">
            <p className="font-bold text-muted">Pendapatan {date(today, { month: "long" })}</p>
            <p className="mt-1.5 text-[40px] leading-tight font-extrabold tracking-tight tabular-nums">{formatRupiah(summary.incomeThisMonth)}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[13px] font-bold">
              {change !== null && (
                <span className={cx("rounded-full bg-white px-[11px] py-[5px]", change >= 0 ? "text-[#4e6140]" : "text-brand-600")}>
                  {change >= 0 ? "▲" : "▼"} {Math.abs(change)}% dari {date(summary.incomeByMonth[10].month, { month: "long" })}
                </span>
              )}
              <span className="rounded-full bg-white px-[11px] py-[5px] text-muted tabular-nums">{summary.ordersThisMonth} pesanan</span>
            </div>
          </div>
        </section>

        <IncomeChart summary={summary} today={today} />
        <BestSellers items={summary.bestSellers} />
      </div>

      <SidePanel summary={summary} today={today} />
    </div>
  );
}

const ranges = [1, 6, 12] as const;

/** 1 bln: bars per day this month. 6 and 12 bln: a line per month. The dashed line is the average. */
function IncomeChart({ summary, today }: { summary: Summary; today: string }) {
  const [range, setRange] = useState<(typeof ranges)[number]>(1);
  // Phones (box under 500px) draw at real size so the text stays readable; wider screens get a wider drawing
  // at the same height (640 units ≈ 720px), so the chart never grows tall.
  const [boxWidth, setBoxWidth] = useState(720);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBoxWidth(Math.round(entry.contentRect.width)));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  const phone = boxWidth < 500;
  const width = phone ? boxWidth : Math.max(640, Math.round((boxWidth * 640) / 720));
  const bars = range === 1;
  // On phones 1 bln shows a bar per week: 30 day bars are too thin to read there.
  const weekly = bars && phone;
  const days = summary.incomeByDay.length;
  const weeks = weeklyTotals(summary.incomeByDay);
  const months = summary.incomeByMonth.slice(-range);
  const values = weekly ? weeks.map((week) => week.total) : bars ? summary.incomeByDay : months.map((month) => month.total);
  const labels = weekly
    ? weeks.map((week) => week.label)
    : bars
      ? values.map((_, index) => String(index + 1))
      : months.map((month) => date(month.month, { month: "short" }));
  const total = values.reduce((a, b) => a + b, 0);
  const monthShort = date(today, { month: "short" });
  const title = bars
    ? `${date(today, { month: "long" })}: Rp ${shortRupiah(total)} dalam ${days} hari`
    : `Rp ${shortRupiah(total)} dalam ${range} bulan`;
  const note = weekly
    ? `Per minggu, 1–${days} ${monthShort}`
    : bars
    ? `Per hari, 1–${days} ${monthShort} · garis putus-putus = rata-rata per hari`
    : `Per bulan, ${labels[0]}–${labels.at(-1)}, termasuk ongkir · garis putus-putus = rata-rata`;

  // Axis: 3 or so steps of 1, 2 or 5 × a power of ten.
  const highest = Math.max(...values, 1);
  const raw = highest / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw)!;
  const max = Math.ceil(highest / step) * step;
  const [top, bottom, left, right] = [10, 160, 20, width - 40];
  const n = values.length;
  const gap = (right - left) / (bars ? n : Math.max(n - 1, 1));
  const x = (i: number) => (bars ? left + gap * (i + 0.5) : left + gap * i);
  const y = (v: number) => bottom - (v / max) * (bottom - top);
  const avg = total / n;
  const best = values.indexOf(Math.max(...values));
  const barWidth = Math.min(weekly ? 34 : 16, gap * 0.62);
  const points = values.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" L");

  return (
    <section className={cx(card, "px-6 py-[22px]")} aria-labelledby="income-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 id="income-title" className="text-[22px] leading-tight">{title}</h2>
          <p className="text-[13px] text-muted">{note}</p>
        </div>
        <div role="group" aria-label="Rentang waktu" className="flex shrink-0 rounded-xl bg-field p-[3px]">
          {ranges.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={range === value}
              onClick={() => setRange(value)}
              className={cx("rounded-[9px] px-3 py-1.5 text-xs font-bold text-muted", range === value && "bg-white text-brand-500 shadow-sm", focusRing)}
            >
              {value} bln
            </button>
          ))}
        </div>
      </div>
      <div ref={box} className="mt-3">
      <svg viewBox={`0 -18 ${width} 206`} aria-hidden className="h-auto w-full">
        {Array.from({ length: max / step + 1 }, (_, i) => i * step).map((g) => (
          <g key={g}>
            <line x1={left} x2={right} y1={y(g)} y2={y(g)} stroke="#f0dcd9" />
            <text x={right + 6} y={y(g) + 4} fontSize="11" fill="#715f64">{g ? shortRupiah(g) : 0}</text>
          </g>
        ))}
        {bars ? (
          values.map((v, i) =>
            v ? (
              <rect key={i} x={x(i) - barWidth / 2} y={y(v)} width={barWidth} height={bottom - y(v)} rx={Math.min(6, barWidth / 2)} fill={i === best ? "#c1446a" : "#f7b6c6"} />
            ) : (
              <circle key={i} cx={x(i)} cy={bottom - 3} r="2" fill="#e6cfcb" />
            ),
          )
        ) : (
          <>
            <path d={`M${points} L${x(n - 1)} ${bottom} L${left} ${bottom} Z`} fill="#fce3e9" />
            <path d={`M${points}`} fill="none" stroke="#c1446a" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            {values.slice(0, -1).map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="2.5" fill="#f7b6c6" />)}
            <circle cx={x(n - 1)} cy={y(values[n - 1])} r="6" fill="#fff" stroke="#c1446a" strokeWidth="3" />
          </>
        )}
        {weekly &&
          values.map((v, i) =>
            v ? (
              <text key={i} x={x(i)} y={y(v) - 8} textAnchor="middle" fontSize="12" fontWeight="800" fill="#3b2a30">
                {shortRupiah(v)}
              </text>
            ) : null,
          )}
        {!weekly && values[best] > 0 && (
          <text
            x={bars ? x(best) : x(n - 1) - 10}
            y={(bars ? y(values[best]) : y(values[n - 1])) - (bars ? 8 : 12)}
            textAnchor={bars ? "middle" : "end"}
            fontSize="12"
            fontWeight="800"
            fill="#3b2a30"
          >
            Rp {shortRupiah(bars ? values[best] : values[n - 1])}
          </text>
        )}
        {!weekly && total > 0 && (
          <>
            <line x1={left} x2={right} y1={y(avg)} y2={y(avg)} stroke="#566848" strokeDasharray="4 5" />
            <text x={left + 4} y={y(avg) - 6} fontSize="11" fontWeight="700" fill="#566848">
              rata-rata Rp {shortRupiah(Math.round(avg))}
            </text>
          </>
        )}
        {labels.map((label, i) =>
          weekly || i === n - 1 || (bars ? i % 3 === 0 : !phone || n <= 6 || (n - 1 - i) % 2 === 0) ? (
            <text key={i} x={x(i)} y="182" textAnchor="middle" fontSize="11" fill="#715f64">{label}</text>
          ) : null,
        )}
      </svg>
      </div>
      {/* The chart is a picture; the same numbers as text for screen readers. */}
      <ul className="sr-only">
        {values.map((value, i) => (
          <li key={i}>
            {bars ? `${labels[i]} ${monthShort}` : labels[i]}: {formatRupiah(value)}
          </li>
        ))}
      </ul>
    </section>
  );
}

const tileColors = ["bg-sand", "bg-brand-100", "bg-sage-soft"];

function BestSellers({ items }: { items: Summary["bestSellers"] }) {
  return (
    <section aria-labelledby="best-title">
      <div className="flex items-end justify-between">
        <h2 id="best-title" className="text-[22px]">Produk terlaris</h2>
        <Link href="/galeri" className={cx("rounded-sm text-sm font-bold text-brand-600", focusRing)}>Lihat galeri →</Link>
      </div>
      {items.length ? (
        <div className="mt-3.5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-[repeat(3,minmax(0,1fr))_64px]">
          {items.map((item, index) => (
            <article key={item.productId} className={cx("flex min-w-0 flex-col gap-0.5 rounded-[26px] px-2.5 pt-2.5 pb-4", tileColors[index])}>
              <div className="relative mb-2.5 aspect-square max-h-64 w-full overflow-hidden rounded-[18px] bg-white">
                {item.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- signed Supabase links expire, so no image optimizer cache
                  <img src={item.imageUrl} alt={item.name} className="size-full object-cover" />
                )}
                <span className="absolute right-2.5 bottom-2.5 rounded-xl bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums shadow-[0_4px_10px_rgba(59,42,48,.08)]">
                  {item.sold} terjual
                </span>
              </div>
              <h3 title={item.name} className="truncate px-2 font-serif text-[19px] leading-snug">{item.name}</h3>
              <p className="px-2 text-[13px] text-muted">
                {formatNumber(item.yarn)} gulung · {formatNumber(item.hours)} jam
              </p>
            </article>
          ))}
          {/* Fewer than 3 products: the tile fills the free columns and reads across instead of sideways. */}
          <Link
            href="/galeri"
            className={cx(
              "hidden place-items-center rounded-[26px] bg-sun text-[13px] font-extrabold text-sun-ink transition hover:bg-[#f6cf5a] lg:grid",
              items.length >= 3 ? "lg:w-16 lg:rotate-180 lg:[writing-mode:vertical-rl]" : items.length === 2 ? "lg:col-span-2 lg:text-base" : "lg:col-span-3 lg:text-base",
              focusRing,
            )}
          >
            {items.length >= 3 ? "Semua" : "Lihat semua di Galeri produk →"}
          </Link>
        </div>
      ) : (
        <div className="relative mt-3.5 flex items-center gap-[22px] overflow-hidden rounded-[26px] bg-field px-[26px] py-[22px]">
          <Lines className="text-[#ebd3cf]" />
          <svg viewBox="0 0 110 110" aria-hidden className="relative size-[104px] shrink-0 drop-shadow-[0_6px_14px_rgba(158,47,82,.10)]">
            <circle cx="55" cy="55" r="52" fill="#fff" />
            <g fill="none" stroke="#c1446a" strokeWidth="4" strokeLinecap="round">
              <circle cx="52" cy="52" r="26" />
              <path d="M31 44 Q52 33 75 47 M28 56 Q52 45 78 59 M32 68 Q52 59 74 72 M47 27 Q36 52 49 78" />
              <path d="M74 70 Q87 79 79 90" />
            </g>
          </svg>
          <div className="relative">
            <h3 className="font-serif text-[19px]">Belum ada produk terjual</h3>
            <p className="mt-1 mb-2 max-w-sm text-sm text-muted">Setelah pesanan pertama selesai, produk paling laku tampil di sini.</p>
            <Link href="/produk/baru" className={cx("rounded-sm text-[13px] font-bold text-brand-600", focusRing)}>+ Tambah produk</Link>
          </div>
        </div>
      )}
    </section>
  );
}

const MAX_ROWS = 5;
const dateColors = ["bg-brand-100", "bg-lilac", "bg-sage-soft"];

const itemsText = (order: Order) => {
  const [first, ...rest] = order.order_items;
  if (!first) return "";
  return `${first.product_name}${first.quantity > 1 ? ` ×${first.quantity}` : ""}${rest.length ? ` +${rest.length}` : ""}`;
};

/**
 * Calendar, sends in the next 7 days and orders in progress. On desktop it is exactly as tall as the cards
 * beside it and never scrolls: rows come off the bottom (Diproses first) and a "Lihat N lainnya" link takes their place.
 */
function SidePanel({ summary, today }: { summary: Summary; today: string }) {
  const panel = useRef<HTMLElement>(null);
  const [limits, setLimits] = useState({ ship: MAX_ROWS, proc: MAX_ROWS });

  useLayoutEffect(() => {
    const element = panel.current!;
    if (element.scrollHeight <= element.clientHeight + 1) return;
    // Measure-then-trim before paint, one row per pass, is what a layout effect is for; it stops once the rows fit.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (limits.proc > 1 && summary.inProgress.length > 1) setLimits({ ...limits, proc: Math.min(limits.proc, summary.inProgress.length) - 1 });
    else if (limits.ship > 1 && summary.upcoming.length > 1) setLimits({ ...limits, ship: Math.min(limits.ship, summary.upcoming.length) - 1 });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [limits, summary]);

  // When the space changes, start again from the full lists and trim down.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => setLimits((old) => (old.ship === MAX_ROWS && old.proc === MAX_ROWS ? old : { ship: MAX_ROWS, proc: MAX_ROWS })));
    observer.observe(panel.current!);
    return () => observer.disconnect();
  }, []);

  const ships = summary.upcoming.slice(0, limits.ship);
  const procs = summary.inProgress.slice(0, limits.proc);
  const more = (rest: number, text: string) =>
    rest > 0 && (
      <Link href="/pesanan" className={cx("mt-1.5 self-start rounded-sm text-[13px] font-bold text-brand-600", focusRing)}>
        {text.replace("N", String(rest))} →
      </Link>
    );

  return (
    <aside
      ref={panel}
      aria-label="Kiriman dan pesanan diproses"
      className={cx(card, "flex flex-col gap-5 px-[22px] pt-[22px] pb-6 lg:col-start-2 lg:row-start-2 lg:overflow-hidden lg:[contain:size]")}
    >
      <Calendar today={today} sendDates={summary.sendDates} />

      <section className="flex flex-col gap-2.5 border-t border-line pt-[18px]" aria-labelledby="ship-title">
        <PanelHead id="ship-title" title="Kirim 7 hari ke depan" count={summary.upcoming.length} tone="bg-lilac text-lilac-ink" />
        {ships.length ? (
          <>
            {ships.map((order, index) => (
              <Link key={order.id} href={`/pesanan/${order.id}`} className={cx("-mx-2 flex items-center gap-3 rounded-2xl px-2 py-1.5 hover:bg-field", focusRing)}>
                <span className={cx("grid h-12 w-11 shrink-0 place-content-center rounded-[13px] text-center", dateColors[index % 3])}>
                  <small className="text-[11px] font-bold text-muted">{date(order.estimated_send_date, { weekday: "short" })}</small>
                  <b className="text-lg leading-tight font-extrabold tabular-nums">{date(order.estimated_send_date, { day: "numeric" })}</b>
                </span>
                <span className="min-w-0">
                  <b className="block truncate text-sm font-bold">{order.customer_name}</b>
                  <span className="block truncate text-[13px] text-muted">
                    {itemsText(order)} · {order.shipping_name ?? "Tanpa ongkir"}
                  </span>
                </span>
              </Link>
            ))}
            {more(summary.upcoming.length - ships.length, "Lihat N kiriman lainnya")}
          </>
        ) : (
          <PanelEmpty title="Tidak ada kiriman" text="Paket yang dijadwalkan kirim dalam 7 hari ke depan akan muncul di sini." href="/pesanan" link="Lihat pesanan →" />
        )}
      </section>

      <section className="flex flex-col gap-2.5 border-t border-line pt-[18px]" aria-labelledby="proc-title">
        <PanelHead id="proc-title" title="Pesanan diproses" count={summary.inProgress.length} tone="bg-brand-100 text-brand-600" />
        {procs.length ? (
          <>
            {procs.map((order) => {
              const step = orderStatuses.findIndex((status) => status.value === order.status);
              const label = orderStatuses[step]?.label ?? order.status;
              return (
                <Link key={order.id} href={`/pesanan/${order.id}`} className={cx("-mx-2 flex items-start gap-3 rounded-2xl p-2 hover:bg-field", focusRing)}>
                  <span aria-hidden className="grid size-[38px] shrink-0 place-items-center rounded-xl bg-brand-100 font-serif text-lg text-brand-600">
                    {order.customer_name.charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">
                      {order.customer_name} <span className="font-normal text-muted">· {itemsText(order)}</span>
                    </span>
                    <span role="img" aria-label={`Tahap ${step + 1} dari 4: ${label}`} className="mt-[7px] mb-[5px] grid grid-cols-4 gap-1">
                      {orderStatuses.map((status, index) => (
                        <i key={status.value} className={cx("h-[5px] rounded-full", index < step ? "bg-brand-200" : index === step ? "bg-brand-500" : "bg-field")} />
                      ))}
                    </span>
                    <span className="block text-[13px] text-muted">
                      {label} · Dipesan {date(order.order_date, { day: "numeric", month: "short" })}
                    </span>
                  </span>
                </Link>
              );
            })}
            {more(summary.inProgress.length - procs.length, "Lihat N lainnya")}
          </>
        ) : (
          <PanelEmpty title="Belum ada pesanan diproses" text="Pesanan berstatus Menunggu atau Dikerjakan akan tampil di sini." href="/pesanan/baru" link="+ Tambah pesanan" />
        )}
      </section>
    </aside>
  );
}

function PanelHead({ id, title, count, tone }: { id: string; title: string; count: number; tone: string }) {
  return (
    <div className="mb-1 flex items-center gap-2">
      <h2 id={id} className="text-xl">{title}</h2>
      {count > 0 && <span className={cx("min-w-6 rounded-full px-2.5 py-1 text-center text-[13px] font-extrabold tabular-nums", tone)}>{count}</span>}
    </div>
  );
}

function PanelEmpty({ title, text, href, link }: { title: string; text: string; href: string; link: string }) {
  return (
    <div className="flex flex-col items-start gap-0.5 rounded-2xl bg-field px-3.5 py-3">
      <b className="text-sm font-bold">{title}</b>
      <span className="text-[13px] text-muted">{text}</span>
      <Link href={href} className={cx("mt-1.5 rounded-sm text-[13px] font-bold text-brand-600", focusRing)}>{link}</Link>
    </div>
  );
}

const weekdays = ["S", "S", "R", "K", "J", "S", "M"];

/** Month calendar; a dot marks a day with an order to send. */
function Calendar({ today, sendDates }: { today: string; sendDates: string[] }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const move = (by: number) => {
    const [year, m] = month.split("-").map(Number);
    setMonth(new Date(Date.UTC(year, m - 1 + by, 1)).toISOString().slice(0, 7));
  };
  const nav = cx("grid size-[30px] place-items-center rounded-[10px] border border-line text-muted hover:bg-field", focusRing);
  return (
    <section aria-labelledby="cal-title">
      <div className="mb-2.5 flex items-center justify-between">
        <h2 id="cal-title" className="text-xl capitalize">{date(month, { month: "long", year: "numeric" })}</h2>
        <span className="flex gap-1">
          <button type="button" aria-label="Bulan sebelumnya" onClick={() => move(-1)} className={nav}><RiArrowLeftSLine aria-hidden className="size-4" /></button>
          <button type="button" aria-label="Bulan berikutnya" onClick={() => move(1)} className={nav}><RiArrowRightSLine aria-hidden className="size-4" /></button>
        </span>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[13px]">
        {weekdays.map((day, index) => (
          <span key={index} aria-hidden className="pb-1 text-[11px] font-bold text-muted">{day}</span>
        ))}
        {Array.from({ length: leadingBlanks(month) }, (_, index) => <span key={`b${index}`} />)}
        {Array.from({ length: daysInMonth(month) }, (_, index) => {
          const day = `${month}-${String(index + 1).padStart(2, "0")}`;
          const send = sendDates.includes(day);
          return (
            <span
              key={day}
              title={send ? `Ada kiriman ${date(day, { day: "numeric", month: "short" })}` : undefined}
              aria-current={day === today ? "date" : undefined}
              className={cx(
                "relative rounded-[10px] pt-[7px] pb-2.5 tabular-nums",
                day < today && "text-[#806e73]",
                day === today && "bg-brand-500 font-extrabold text-white",
              )}
            >
              {index + 1}
              {send && <span aria-hidden className="absolute bottom-[3px] left-1/2 size-[5px] -translate-x-1/2 rounded-full bg-brand-500" />}
              {send && <span className="sr-only">, ada kiriman</span>}
            </span>
          );
        })}
      </div>
    </section>
  );
}
