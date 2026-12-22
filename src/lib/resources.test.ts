import { describe, expect, it } from "vitest";
import { databaseErrorMessage, getResource, parseFields } from "./resources";

const form = (entries: Record<string, string>) => {
  const data = new FormData();
  Object.entries(entries).forEach(([key, value]) => data.set(key, value));
  return data;
};
const yarnFields = getResource("benang")!.fields;
const validYarn = { type: " Katun ", color: "Cokelat", code: "KS-12", merk: "A", weight_per_ball: "50", price_per_ball: "15000", stock: "2.5" };

describe("parseFields", () => {
  it("accepts valid input, trims text and converts numbers", () => {
    const { values, errors } = parseFields(yarnFields, form(validYarn));
    expect(errors).toEqual({});
    expect(values).toMatchObject({ type: "Katun", weight_per_ball: 50, stock: 2.5 });
  });

  it("rejects missing, too small, decimal and huge numbers", () => {
    const { errors } = parseFields(
      yarnFields,
      form({ ...validYarn, type: "  ", weight_per_ball: "0", price_per_ball: "1.5", stock: "9999999999" }),
    );
    expect(errors).toEqual({
      type: "Wajib diisi.",
      weight_per_ball: "Minimal 1.",
      price_per_ball: "Masukkan angka bulat.",
      stock: "Angka terlalu besar.",
    });
  });

  it("allows decimal material stock but not negative or exponent values", () => {
    const fields = getResource("bahan")!.fields;
    expect(parseFields(fields, form({ name: "Lem", price: "12000", stock: "1.5" })).values.stock).toBe(1.5);
    expect(parseFields(fields, form({ name: "Lem", price: "12000", stock: "-1" })).errors.stock).toBe("Masukkan angka.");
    expect(parseFields(fields, form({ name: "Lem", price: "12000", stock: "1e3" })).errors.stock).toBe("Masukkan angka.");
  });

  it("stores an empty optional field as null", () => {
    const { values, errors } = parseFields(getResource("ongkir")!.fields, form({ name: "Reguler", price: "10000" }));
    expect(errors).toEqual({});
    expect(values.description).toBeNull();
  });
});

it("explains a delete blocked by products or orders, and rejects unknown pages", () => {
  expect(databaseErrorMessage("23503")).toMatch(/masih dipakai/);
  expect(getResource("tidak-ada")).toBeUndefined();
});

it("shows yarn stock in rolls as the main number and flags low and empty stock", () => {
  const yarn = getResource("benang")!;
  const row = { type: "Katun", color: "Cokelat", code: "KS", merk: "A", weight_per_ball: 50, price_per_ball: 15000, stock: 2.6 };
  expect(yarn.card(row)).toEqual({
    kind: "stock", name: "Katun Cokelat", subtitle: "KS · A", stock: "2,6", unit: "gulung", status: "ok",
  });
  expect(yarn.card({ ...row, stock: 0.4 })).toMatchObject({ status: "low" });
  expect(yarn.card({ ...row, stock: 0 })).toMatchObject({ status: "out" });
  expect(getResource("bahan")!.card({ name: "Lem", price: 2000, stock: 0.5 })).toMatchObject({ status: "ok", subtitle: "Rp 2.000 per satuan" });
});

describe("money fields", () => {
  it("shows commas while typing and saves plain numbers", async () => {
    const { formatMoneyInput } = await import("./format");
    expect(formatMoneyInput("30000")).toBe("30,000");
    expect(formatMoneyInput("1,0000")).toBe("10,000");
    expect(formatMoneyInput("00100000")).toBe("100,000");
    expect(formatMoneyInput("abc")).toBe("");

    const form = new FormData();
    form.set("price", "100,000");
    expect(parseFields([{ name: "price", label: "Harga", kind: "money", min: 0 }], form)).toEqual({ values: { price: 100000 }, errors: {} });
    form.set("price", "1.5");
    expect(parseFields([{ name: "price", label: "Harga", kind: "money", min: 0 }], form).errors).toEqual({ price: "Masukkan angka bulat." });
  });
});

it("shows shipping as name, then price, then the delivery time", () => {
  const shipping = getResource("ongkir")!;
  expect(shipping.card({ name: "JNE Reguler", price: 10000, description: "2-3 hari kerja" })).toEqual({
    kind: "item", name: "JNE Reguler", value: "Rp 10.000", note: "2-3 hari kerja",
  });
  expect(shipping.card({ name: "Ambil sendiri", price: 0, description: null })).toMatchObject({ value: "Rp 0", note: undefined });
});
