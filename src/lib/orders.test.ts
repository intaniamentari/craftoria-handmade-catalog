import { expect, it } from "vitest";
import { orderTotal, parseNewOrder, parseOrderEdit, stockShortLines } from "./orders";

const form = (entries: [string, string][]) => {
  const data = new FormData();
  entries.forEach(([key, value]) => data.append(key, value));
  return data;
};
const base: [string, string][] = [
  ["customer_name", "Sari"], ["customer_contact", "0812"], ["customer_address", ""], ["estimated_send_date", "2027-01-08"],
  ["order_date", "2027-01-04"], ["deadline", ""], ["work_hours_per_day", "1"], ["shipping_id", ""],
  ["product_id", "3"], ["quantity", "2"],
];

it("reads a valid order, with optional address, shipping and deadline left empty", () => {
  const result = parseNewOrder(form(base));
  expect(result.errors).toEqual({});
  expect(result.values).toMatchObject({ customer_address: null, deadline: null, work_hours_per_day: 1 });
  expect(result.shippingId).toBeNull();
  expect(result.items).toEqual([{ product_id: 3, quantity: 2 }]);
});

it("refuses missing products, bad quantities, impossible dates and a deadline before the order date", () => {
  const noItems = parseNewOrder(form(base.slice(0, 8)));
  expect(noItems.errors.items).toBe("Pilih minimal 1 produk.");
  const bad = parseNewOrder(
    form([...base.slice(0, 4), ["order_date", "2027-01-04"], ["deadline", "2027-01-03"], ["work_hours_per_day", "25"],
      ["shipping_id", "1"], ["product_id", "3"], ["quantity", "0"]]),
  );
  expect(bad.errors).toMatchObject({
    deadline: "Batas waktu tidak boleh sebelum tanggal pesanan.",
    work_hours_per_day: "Maksimal 24.",
    items: "Jumlah harus angka bulat, minimal 1.",
  });
  expect(parseNewOrder(form([...base.slice(0, 3), ["estimated_send_date", "2027-02-30"], ...base.slice(4)])).errors.estimated_send_date).toBe("Masukkan tanggal.");
});

it("explains a refused order and adds shipping to the total", () => {
  expect(stockShortLines('[{"kind":"yarn","name":"Katun Cokelat KS-12","short":0.5},{"kind":"material","name":"Mata boneka","short":1.5}]'))
    .toEqual(["Benang Katun Cokelat KS-12 kurang 0,5 gulung", "Bahan Mata boneka kurang 1,5"]);
  expect(orderTotal({ shipping_price: 10000, order_items: [{ unit_price: 66300, quantity: 1 }] })).toBe(76300);
});

it("accepts only a known status when editing, and a new order sends none", () => {
  const edit = (status: string) => parseOrderEdit(form([...base, ["status", status]]));
  expect(edit("dikirim").values.status).toBe("dikirim");
  expect(edit("hilang").errors.status).toBe("Pilih status dari daftar.");
  expect(parseNewOrder(form(base)).values.status).toBeUndefined();
});
