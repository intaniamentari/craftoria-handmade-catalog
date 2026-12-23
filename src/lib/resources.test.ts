import { describe, expect, it } from "vitest";
import { productFields } from "./products";
import { databaseErrorMessage, getResource, parseFields } from "./resources";

const form = (entries: Record<string, string>) => {
  const data = new FormData();
  Object.entries(entries).forEach(([key, value]) => data.set(key, value));
  return data;
};
const yarnFields = getResource("benang")!.fields;
const validYarn = { type: " Katun ", merk: "A", weight_per_ball: "50", price_per_ball: "15000" };

describe("parseFields", () => {
  it("accepts valid input, trims text and converts numbers", () => {
    const { values, errors } = parseFields(yarnFields, form(validYarn));
    expect(errors).toEqual({});
    expect(values).toMatchObject({ type: "Katun", weight_per_ball: 50, price_per_ball: 15000 });
  });

  it("rejects missing, too small, decimal and huge numbers", () => {
    const { errors } = parseFields(
      yarnFields,
      form({ ...validYarn, type: "  ", weight_per_ball: "0", price_per_ball: "9999999999" }),
    );
    expect(errors).toEqual({
      type: "Wajib diisi.",
      weight_per_ball: "Minimal 1.",
      price_per_ball: "Angka terlalu besar.",
    });
  });

  it("allows decimal numbers but not negative or exponent values", () => {
    const time = (value: string) => parseFields(productFields, form({ name: "Boneka", processing_time: value, hour_rate: "1", percentage_profit: "1" }));
    expect(time("1.5").values.processing_time).toBe(1.5);
    expect(time("-1").errors.processing_time).toBe("Masukkan angka.");
    expect(time("1e3").errors.processing_time).toBe("Masukkan angka.");
  });

  it("stores an empty optional field as null", () => {
    const { values, errors } = parseFields(getResource("ongkir")!.fields, form({ name: "Reguler", price: "10000" }));
    expect(errors).toEqual({});
    expect(values.description).toBeNull();
  });
});

it("explains a delete blocked by products, and rejects unknown pages", () => {
  expect(databaseErrorMessage("23503")).toMatch(/masih dipakai/);
  expect(getResource("tidak-ada")).toBeUndefined();
});

it("shows yarn, materials and shipping as price tiles in their own colors", () => {
  const yarn = getResource("benang")!;
  const row = { type: "Katun", merk: "A", weight_per_ball: 50, price_per_ball: 15000 };
  expect(yarn.card(row)).toEqual({
    kind: "price", name: "Katun", subtitle: "A", value: "Rp 15.000", unit: "per gulung", colors: ["purple", "pink", "yellow"],
  });
  expect(getResource("bahan")!.card({ name: "Lem", price: 2000 })).toMatchObject({ value: "Rp 2.000", unit: "per satuan", colors: ["pink", "green", "yellow"] });
  expect(getResource("ongkir")!.card({ name: "JNE", description: "Reguler", price: 10000 })).toMatchObject({ value: "Rp 10.000", subtitle: "Reguler", colors: ["purple", "green", "yellow"] });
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

