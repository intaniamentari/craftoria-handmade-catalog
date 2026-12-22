"use client";

import Link from "next/link";
import { RiArrowRightSLine, RiFileList3Line } from "@remixicon/react";
import { PageHeading } from "@/components/page-heading";
import { BarChart } from "@/components/tremor/bar-chart";
import { BarList } from "@/components/tremor/bar-list";
import { Card } from "@/components/tremor/card";
import type { dashboardSummary } from "@/lib/dashboard";
import { formatRupiah } from "@/lib/format";
import { cx, focusRing } from "@/lib/utils";

type Summary = ReturnType<typeof dashboardSummary>;

const dayLabel = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export function Dashboard({
  summary,
  today,
}: {
  summary: Summary;
  today: string;
}) {
  const stats = [
    { label: "Pesanan bulan ini", value: String(summary.ordersThisMonth) },
    { label: "Pendapatan bulan ini", value: formatRupiah(summary.incomeThisMonth) },
  ];
  const month = new Date(`${today}T00:00:00Z`).toLocaleDateString("id-ID", { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <>
      <PageHeading>Beranda</PageHeading>

      {/* Mobile shows only this month at a glance; the rest is on desktop. */}
      <Card className="grid gap-4 p-5 lg:hidden">
        <p className="text-sm font-medium text-gray-500">{month}</p>
        <div>
          <p className="text-sm text-gray-500">Pendapatan</p>
          <p className="text-3xl font-bold tracking-tight text-gray-900 tabular-nums">{formatRupiah(summary.incomeThisMonth)}</p>
        </div>
        <Link
          href="/pesanan"
          className={cx("-mx-5 -mb-5 flex min-h-14 items-center gap-3 border-t border-gray-200 px-5 text-gray-900 hover:bg-gray-50", focusRing)}
        >
          <span className="grid size-9 place-items-center rounded-full bg-brand-50 text-brand-600">
            <RiFileList3Line aria-hidden className="size-5" />
          </span>
          <span className="text-base">
            <span className="font-semibold tabular-nums">{summary.ordersThisMonth}</span> pesanan
          </span>
          <RiArrowRightSLine aria-hidden className="ml-auto size-5 text-gray-400" />
        </Link>
      </Card>

      <div className="grid grid-cols-2 gap-4 max-lg:hidden">
        {stats.map(({ label, value }) => (
          <Card key={label} className="p-6">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold break-words text-gray-900">{value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 max-lg:hidden lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="p-4 lg:p-6">
          <h2 className="text-sm font-medium text-gray-900">Pendapatan per bulan</h2>
          <p className="text-xs text-gray-500">Total pesanan termasuk ongkir, menurut tanggal pesanan.</p>
          <BarChart
            aria-hidden
            className="mt-4 h-56"
            data={summary.incomeByMonth}
            index="month"
            categories={["Pendapatan"]}
            colors={["brand"]}
            valueFormatter={formatRupiah}
            yAxisWidth={88}
            showLegend={false}
            tickGap={4}
          />
          {/* The chart is a picture; the same numbers as text for screen readers. */}
          <ul className="sr-only">
            {summary.incomeByMonth.map((month) => (
              <li key={month.month}>
                {month.month}: {formatRupiah(month.Pendapatan)}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-4 lg:p-6">
          <h2 className="text-sm font-medium text-gray-900">Kirim dalam 7 hari</h2>
          <p className="text-xs text-gray-500">Menurut perkiraan tanggal kirim.</p>
          {summary.upcoming.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">Tidak ada pesanan yang dikirim dalam 7 hari.</p>
          ) : (
            <ul className="mt-3 divide-y divide-gray-200">
              {summary.upcoming.map((order) => (
                <li key={order.id}>
                  <Link href={`/pesanan/${order.id}`} className={cx("flex items-center justify-between gap-3 rounded-sm py-2.5 hover:bg-gray-50", focusRing)}>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-gray-900">{order.customer_name}</span>
                      <span className={cx("text-xs", order.estimated_send_date === today ? "font-medium text-brand-600" : "text-gray-500")}>
                        {order.estimated_send_date === today ? "Hari ini" : dayLabel(order.estimated_send_date)}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm text-gray-700">
                      {formatRupiah(order.order_items.reduce((total, item) => total + item.unit_price * item.quantity, order.shipping_price))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-5 lg:p-6">
        <h2 className="text-sm font-medium text-gray-900">Produk terlaris</h2>
        <p className="text-xs text-gray-500">Jumlah dipesan, 6 bulan terakhir.</p>
        {summary.bestSellers.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">Belum ada pesanan dalam 6 bulan terakhir.</p>
        ) : (
          <BarList className="mt-4" data={summary.bestSellers} valueFormatter={(value) => `${value} pcs`} />
        )}
      </Card>
    </>
  );
}
