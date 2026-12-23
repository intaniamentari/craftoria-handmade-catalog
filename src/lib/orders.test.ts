import { expect, it } from "vitest";
import { orderTotal, parseNewOrder, parseOrderEdit, nearestFirst, orderListHref, orderListState } from "./orders";

const form = (entries: [string, string][]) => {
  const data = new FormData();
  entries.forEach(([key, value]) => data.append(key, value));
  return data;
};
const base: [string, string][] = [
  ["customer_name", "Sari"], ["customer_contact", "0812"], ["customer_address", ""], ["estimated_send_date", "2027-01-08"],
  ["order_date", "2027-01-04"], ["deadline", ""], ["shipping_id", ""],
  ["product_id", "3"], ["quantity", "2"],
];

it("reads a valid order, with optional address, shipping and deadline left empty", () => {
  const result = parseNewOrder(form(base));
  expect(result.errors).toEqual({});
  expect(result.values).toMatchObject({ customer_address: null, deadline: null });
  expect(result.shippingId).toBeNull();
  expect(result.items).toEqual([{ product_id: 3, quantity: 2 }]);
});

it("refuses missing products, bad quantities, impossible dates and a deadline before the order date", () => {
  const noItems = parseNewOrder(form(base.slice(0, 7)));
  expect(noItems.errors.items).toBe("Pilih minimal 1 produk.");
  const bad = parseNewOrder(
    form([...base.slice(0, 4), ["order_date", "2027-01-04"], ["deadline", "2027-01-03"],
      ["shipping_id", "1"], ["product_id", "3"], ["quantity", "0"]]),
  );
  expect(bad.errors).toMatchObject({
    deadline: "Batas waktu tidak boleh sebelum tanggal pesanan.",
    items: "Jumlah harus angka bulat, minimal 1.",
  });
  expect(parseNewOrder(form([...base.slice(0, 3), ["estimated_send_date", "2027-02-30"], ...base.slice(4)])).errors.estimated_send_date).toBe("Masukkan tanggal.");
});

it("adds shipping to the total", () => {
  expect(orderTotal({ shipping_price: 10000, order_items: [{ unit_price: 66300, quantity: 1 }] })).toBe(76300);
});

it("accepts only a known status when editing, and a new order sends none", () => {
  const edit = (status: string) => parseOrderEdit(form([...base, ["status", status]]));
  expect(edit("dikirim").values.status).toBe("dikirim");
  expect(edit("hilang").errors.status).toBe("Pilih status dari daftar.");
  expect(parseNewOrder(form(base)).values.status).toBeUndefined();
});

it("lists the nearest send date first, past orders last", () => {
  const dates = ["2026-12-20", "2026-12-22", "2026-12-23", "2027-01-05"].map((estimated_send_date) => ({ estimated_send_date }));
  expect(nearestFirst(dates, "2026-12-23").map((order) => order.estimated_send_date)).toEqual(["2026-12-23", "2027-01-05", "2026-12-22", "2026-12-20"]);
});

it("reads the order page's view, month and day from its address, falling back to today", () => {
  const today = "2026-12-23";
  expect(orderListState({ tampilan: "daftar", bulan: "2027-01", tanggal: "2027-01-24" }, today)).toEqual({ view: "daftar", month: "2027-01", day: "2027-01-24" });
  expect(orderListState({}, today)).toEqual({ view: "kalender", month: "2026-12", day: today });
  expect(orderListState({ tampilan: "x", bulan: "2027-13", tanggal: "2027-02-30" }, today)).toEqual({ view: "kalender", month: "2026-12", day: today });
  expect(orderListHref({ view: "kalender", month: "2027-01", day: "2027-01-24" })).toBe("/pesanan?tampilan=kalender&bulan=2027-01&tanggal=2027-01-24");
});
