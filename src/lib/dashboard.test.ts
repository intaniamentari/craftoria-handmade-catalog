import { describe, expect, it } from "vitest";
import { dashboardStart, dashboardSummary, daysInMonth, lastMonths, leadingBlanks, weeklyTotals, type DashboardOrder } from "./dashboard";
import { shortRupiah } from "./format";

type Item = [name: string, quantity: number, price: number, productId?: number | null];
const order = (id: number, order_date: string, send: string, items: Item[], shipping = 0, status = "selesai"): DashboardOrder => ({
  id,
  customer_name: `Pelanggan ${id}`,
  order_date,
  estimated_send_date: send,
  status,
  shipping_name: null,
  shipping_price: shipping,
  order_items: items.map(([product_name, quantity, unit_price, product_id = null]) => ({ product_name, quantity, unit_price, product_id })),
});

describe("dashboard", () => {
  it("covers 12 months across a year change", () => {
    expect(lastMonths("2027-02-28", 3)).toEqual(["2026-12", "2027-01", "2027-02"]);
    expect(dashboardStart("2026-12-22")).toBe("2026-01-01");
  });

  it("builds calendar months that start on Monday", () => {
    expect(leadingBlanks("2026-12")).toBe(1); // 1 Dec 2026 is a Tuesday
    expect(leadingBlanks("2026-11")).toBe(6); // 1 Nov 2026 is a Sunday
    expect(daysInMonth("2028-02")).toBe(29);
  });

  it("adds up this month, last month, per day and per month", () => {
    const summary = dashboardSummary(
      [
        order(1, "2026-12-01", "2026-12-05", [["Boneka", 2, 71500]], 10000),
        order(2, "2026-12-22", "2026-12-29", [["Topi", 1, 75000], ["Boneka", 1, 71500]]),
        order(3, "2026-11-30", "2026-12-02", [["Topi", 1, 75000]]),
        order(4, "2025-12-31", "2026-01-02", [["Gantungan", 9, 22400]]),
      ],
      "2026-12-22",
    );
    expect(summary.ordersThisMonth).toBe(2);
    expect(summary.incomeThisMonth).toBe(153000 + 146500);
    expect(summary.incomeLastMonth).toBe(75000);
    expect(summary.incomeByDay).toHaveLength(22);
    expect([summary.incomeByDay[0], summary.incomeByDay[21]]).toEqual([153000, 146500]);
    expect(summary.incomeByMonth).toHaveLength(12);
    expect(summary.incomeByMonth.map((month) => month.total).slice(-2)).toEqual([75000, 299500]);
    expect(summary.incomeByMonth[0]).toEqual({ month: "2026-01", total: 0 });
  });

  it("ranks the top 3 catalog products of the last 6 months", () => {
    const summary = dashboardSummary(
      [
        order(1, "2026-12-01", "2026-12-05", [["Boneka", 2, 1, 10], ["Lama", 9, 1, null]]),
        order(2, "2026-07-01", "2026-07-05", [["Topi", 3, 1, 11], ["Boneka", 1, 1, 10]]),
        order(3, "2026-06-30", "2026-07-01", [["Pouch", 50, 1, 12]]),
        order(4, "2026-12-02", "2026-12-05", [["Coaster", 1, 1, 13], ["Bros", 1, 1, 14]]),
      ],
      "2026-12-22",
    );
    expect(summary.bestSellers).toEqual([
      { productId: 10, name: "Boneka", sold: 3 },
      { productId: 11, name: "Topi", sold: 3 },
      { productId: 14, name: "Bros", sold: 1 },
    ]);
  });

  it("lists only open orders to send in the next 7 days and in progress", () => {
    const summary = dashboardSummary(
      [
        order(1, "2026-12-20", "2026-12-29", [], 0, "dikerjakan"),
        order(2, "2026-12-20", "2026-12-30", [], 0, "menunggu"),
        order(3, "2026-12-18", "2026-12-23", [], 0, "dikirim"),
        order(4, "2026-12-10", "2026-12-22", [], 0, "menunggu"),
        order(5, "2026-12-19", "2027-01-15", [], 0, "dikerjakan"),
      ],
      "2026-12-22",
    );
    expect(summary.upcoming.map((item) => item.id)).toEqual([4, 1]);
    expect(summary.inProgress.map((item) => item.id)).toEqual([4, 5, 1, 2]);
    expect(summary.sendDates.sort()).toEqual(["2026-12-22", "2026-12-29", "2026-12-30", "2027-01-15"]);
  });

  it("shortens rupiah for the chart", () => {
    expect([shortRupiah(2450000), shortRupiah(150000), shortRupiah(500)]).toEqual(["2,45 jt", "150 rb", "500"]);
  });
});

describe("weeklyTotals", () => {
  it("adds the days in groups of 7 and ends at the last day", () => {
    const days = Array(23).fill(0);
    days[19] = 70000;
    days[21] = 153000;
    expect(weeklyTotals(days)).toEqual([
      { label: "1–7", total: 0 },
      { label: "8–14", total: 0 },
      { label: "15–21", total: 70000 },
      { label: "22–23", total: 153000 },
    ]);
    expect(weeklyTotals(days.slice(0, 22)).at(-1)).toEqual({ label: "22", total: 153000 });
  });
});
