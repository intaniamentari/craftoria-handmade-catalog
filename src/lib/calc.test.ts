import { describe, expect, it } from "vitest";
import { orderTime, productPrice } from "./calc";

const labor = (hourRate: number, percentageProfit = 0) =>
  productPrice({ yarns: [], materials: [], processingTime: 1, hourRate, percentageProfit });

describe("productPrice", () => {
  it("matches the PRD example", () => {
    expect(
      productPrice({
        yarns: [{ amount: 2, pricePerBall: 15000 }],
        materials: [{ amount: 2, price: 500 }],
        processingTime: 2,
        hourRate: 10000,
        percentageProfit: 30,
      }),
    ).toBe(66300);
  });

  it("rounds up to the next Rp 100", () => {
    expect(labor(57511)).toBe(57600);
    expect(labor(57501)).toBe(57600);
    expect(labor(57500)).toBe(57500);
    expect(labor(0)).toBe(0);
  });

  it("does not add Rp 100 because of decimal errors", () => {
    // 3 x 0.1 is 0.30000000000000004 in JavaScript
    expect(
      productPrice({
        yarns: [],
        materials: [{ amount: 0.1, price: 1000 }, { amount: 0.2, price: 1000 }],
        processingTime: 0,
        hourRate: 0,
        percentageProfit: 0,
      }),
    ).toBe(300);
    expect(labor(50000, 15)).toBe(57500);
  });
});

describe("orderTime", () => {
  const order = (deadline?: string) =>
    orderTime({
      items: [{ processingTime: 2, quantity: 5 }],
      workHoursPerDay: 1,
      orderDate: "2027-01-04",
      deadline,
    });

  it("compares the work time with the deadline", () => {
    expect(order("2027-01-16")).toMatchObject({ daysNeeded: 10, result: "faster", daysDifference: 2 });
    expect(order("2027-01-14")).toMatchObject({ result: "fits", daysDifference: 0 });
    expect(order("2027-01-13")).toMatchObject({ result: "longer", daysDifference: 1 });
  });

  it("only shows the work time without a deadline", () => {
    expect(order()).toEqual({ workHours: 10, daysNeeded: 10, result: null, daysDifference: null });
  });

  it("adds different products together and crosses month ends", () => {
    expect(
      orderTime({
        items: [{ processingTime: 1.5, quantity: 2 }, { processingTime: 5, quantity: 1 }],
        workHoursPerDay: 8,
        orderDate: "2027-02-28",
        deadline: "2027-03-01",
      }),
    ).toMatchObject({ workHours: 8, result: "fits" });
  });

  it("does not add a day because of decimal errors", () => {
    expect(
      orderTime({ items: [{ processingTime: 1.1, quantity: 3 }], workHoursPerDay: 1.1, orderDate: "2027-01-04" }).daysNeeded,
    ).toBe(3);
  });
});
