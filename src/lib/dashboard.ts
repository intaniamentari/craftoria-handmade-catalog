import { orderTotal } from "./orders";

export type DashboardOrder = {
  id: number;
  customer_name: string;
  order_date: string;
  estimated_send_date: string;
  status: string;
  shipping_name: string | null;
  shipping_price: number;
  order_items: { product_id: number | null; product_name: string; quantity: number; unit_price: number }[];
};

/** Orders still to make and send: the panel's "Kirim" and "Diproses" lists only show these. */
export const openStatuses = ["menunggu", "dikerjakan"];

/** Moves a YYYY-MM-DD date by whole days or months, in calendar terms (no time zone). */
function shift(date: string, days: number, months = 0) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + months, day + days)).toISOString().slice(0, 10);
}

/** The last `count` months, this month included, oldest first, as YYYY-MM. */
export function lastMonths(today: string, count: number) {
  const first = `${today.slice(0, 7)}-01`;
  return Array.from({ length: count }, (_, index) => shift(first, 0, index - count + 1).slice(0, 7));
}

/** The order date the dashboard needs data from: the first day of the oldest of the 12 months in the chart. */
export const dashboardStart = (today: string) => `${lastMonths(today, 12)[0]}-01`;

/** Empty cells before day 1 in a calendar whose weeks start on Monday. */
export const leadingBlanks = (month: string) => (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7;

export const daysInMonth = (month: string) => new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();

/** Day totals in groups of 7 ("1–7", "8–14", …); the last group ends at the last day given. */
export const weeklyTotals = (days: number[]) =>
  Array.from({ length: Math.ceil(days.length / 7) }, (_, week) => {
    const [start, end] = [week * 7 + 1, Math.min(week * 7 + 7, days.length)];
    return { label: start === end ? String(start) : `${start}–${end}`, total: days.slice(start - 1, end).reduce((a, b) => a + b, 0) };
  });

export function dashboardSummary(orders: DashboardOrder[], today: string) {
  const months = lastMonths(today, 12);
  const [thisMonth, lastMonth] = [months[11], months[10]];
  const sixMonthsAgo = months[6];
  const done = orders.filter((order) => order.order_date.slice(0, 7) >= months[0] && order.order_date <= today);
  const ofMonth = (month: string) => done.filter((order) => order.order_date.slice(0, 7) === month);
  const sum = (list: DashboardOrder[]) => list.reduce((total, order) => total + orderTotal(order), 0);

  const incomeByDay = Array.from({ length: Number(today.slice(8)) }, () => 0);
  for (const order of ofMonth(thisMonth)) incomeByDay[Number(order.order_date.slice(8)) - 1] += orderTotal(order);

  // Best sellers count products still in the catalog (they have a photo), over the last 6 months.
  const sold = new Map<number, { productId: number; name: string; sold: number }>();
  for (const order of done.filter((order) => order.order_date.slice(0, 7) >= sixMonthsAgo))
    for (const item of order.order_items) {
      if (item.product_id === null) continue;
      const entry = sold.get(item.product_id) ?? { productId: item.product_id, name: item.product_name, sold: 0 };
      entry.sold += item.quantity;
      sold.set(item.product_id, entry);
    }

  const open = orders.filter((order) => openStatuses.includes(order.status));
  const lastDay = shift(today, 7);
  return {
    ordersThisMonth: ofMonth(thisMonth).length,
    incomeThisMonth: sum(ofMonth(thisMonth)),
    incomeLastMonth: sum(ofMonth(lastMonth)),
    incomeByDay,
    incomeByMonth: months.map((month) => ({ month, total: sum(ofMonth(month)) })),
    bestSellers: [...sold.values()].sort((a, b) => b.sold - a.sold || a.name.localeCompare(b.name)).slice(0, 3),
    upcoming: open
      .filter((order) => order.estimated_send_date >= today && order.estimated_send_date <= lastDay)
      .sort((a, b) => a.estimated_send_date.localeCompare(b.estimated_send_date) || a.id - b.id),
    inProgress: [...open].sort((a, b) => a.order_date.localeCompare(b.order_date) || a.id - b.id),
    sendDates: [...new Set(open.filter((order) => order.estimated_send_date >= today).map((order) => order.estimated_send_date))],
  };
}
