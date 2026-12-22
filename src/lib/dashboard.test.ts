import { describe, expect, it } from "vitest";
import { dashboardStart, dashboardSummary, lastSixMonths, type DashboardOrder } from "./dashboard";

const order = (id: number, order_date: string, send: string, items: [string, number, number][], shipping = 0): DashboardOrder => ({
  id,
  customer_name: `Pelanggan ${id}`,
  order_date,
  estimated_send_date: send,
  shipping_price: shipping,
  order_items: items.map(([product_name, quantity, unit_price]) => ({ product_name, quantity, unit_price })),
});

describe("dashboard", () => {
  it("covers 6 months across a year change", () => {
    expect(lastSixMonths("2027-02-28")).toEqual(["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"]);
    expect(dashboardStart("2026-12-31")).toBe("2026-07-01");
  });

  it("adds up this month, income per month and best sellers inside the 6 months only", () => {
    const summary = dashboardSummary(
      [
        order(1, "2026-12-01", "2026-12-05", [["Boneka", 2, 71500]], 10000),
        order(2, "2026-12-22", "2026-12-29", [["Topi", 1, 75000], ["Boneka", 1, 71500]]),
        order(3, "2026-07-31", "2026-08-02", [["Topi", 3, 75000]]),
        order(4, "2026-06-30", "2026-07-01", [["Gantungan", 9, 22400]]),
      ],
      "2026-12-22",
    );
    expect(summary.ordersThisMonth).toBe(2);
    expect(summary.incomeThisMonth).toBe(153000 + 146500);
    expect(summary.incomeByMonth.map((month) => month.Pendapatan)).toEqual([225000, 0, 0, 0, 0, 299500]);
    expect(summary.bestSellers).toEqual([
      { name: "Topi", value: 4 },
      { name: "Boneka", value: 3 },
    ]);
  });

  it("lists sends from today to 7 days ahead, soonest first", () => {
    const summary = dashboardSummary(
      [
        order(1, "2026-12-20", "2026-12-29", []),
        order(2, "2026-12-20", "2026-12-30", []),
        order(3, "2026-12-20", "2026-12-21", []),
        order(4, "2026-12-20", "2026-12-22", []),
      ],
      "2026-12-22",
    );
    expect(summary.upcoming.map((item) => item.id)).toEqual([4, 1]);
  });
});
