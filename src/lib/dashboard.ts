import { orderTotal } from "./orders";

export type DashboardOrder = {
  id: number;
  customer_name: string;
  order_date: string;
  estimated_send_date: string;
  shipping_price: number;
  order_items: { product_name: string; quantity: number; unit_price: number }[];
};

/** Moves a YYYY-MM-DD date by whole days or months, in calendar terms (no time zone). */
function shift(date: string, days: number, months = 0) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + months, day + days)).toISOString().slice(0, 10);
}

const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("id-ID", { month: "short", year: "2-digit", timeZone: "UTC" });

/** The last 6 months, this month included, oldest first, as YYYY-MM. */
export function lastSixMonths(today: string) {
  const first = `${today.slice(0, 7)}-01`;
  return [-5, -4, -3, -2, -1, 0].map((offset) => shift(first, 0, offset).slice(0, 7));
}

/** The order date the dashboard needs data from: the first day of the oldest of the 6 months. */
export const dashboardStart = (today: string) => `${lastSixMonths(today)[0]}-01`;

export function dashboardSummary(orders: DashboardOrder[], today: string) {
  const months = lastSixMonths(today);
  const inWindow = orders.filter((order) => order.order_date.slice(0, 7) >= months[0] && order.order_date <= today);
  const thisMonth = inWindow.filter((order) => order.order_date.slice(0, 7) === months[5]);

  const income = new Map(months.map((month) => [month, 0]));
  for (const order of inWindow) income.set(order.order_date.slice(0, 7), income.get(order.order_date.slice(0, 7))! + orderTotal(order));

  const sold = new Map<string, number>();
  for (const order of inWindow)
    for (const item of order.order_items) sold.set(item.product_name, (sold.get(item.product_name) ?? 0) + item.quantity);

  const lastDay = shift(today, 7);
  return {
    ordersThisMonth: thisMonth.length,
    incomeThisMonth: thisMonth.reduce((total, order) => total + orderTotal(order), 0),
    incomeByMonth: months.map((month) => ({ month: monthLabel(month), Pendapatan: income.get(month)! })),
    upcoming: orders
      .filter((order) => order.estimated_send_date >= today && order.estimated_send_date <= lastDay)
      .sort((a, b) => a.estimated_send_date.localeCompare(b.estimated_send_date) || a.id - b.id),
    bestSellers: [...sold]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
      .slice(0, 5),
  };
}
