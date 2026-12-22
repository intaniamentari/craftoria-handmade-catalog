import { expect, it } from "vitest";
import { parseProductForm, productSummary } from "./products";

const user = "1b2c3d4e-0000-4000-8000-000000000000";
const form = (entries: [string, string][]) => {
  const data = new FormData();
  entries.forEach(([key, value]) => data.append(key, value));
  return data;
};
const base: [string, string][] = [
  ["name", "Boneka beruang"], ["processing_time", "1.5"], ["hour_rate", "10000"], ["percentage_profit", "30"],
  ["yarn_id", "1"], ["yarn_amount", "0.5"],
];

it("reads a valid product with materials and patterns", () => {
  const result = parseProductForm(
    form([
      ...base, ["material_id", "4"], ["material_amount", "0.5"], ["image", `${user}/a1.jpg`],
      ["pattern_file", `${user}/b2.pdf`], ["pattern_text", " Putaran 1 "], ["pattern_link", "https://example.com/pola"],
      ["remove_pattern", "9"],
    ]),
    user,
  );
  expect(result.errors).toEqual({});
  expect(result.values.processing_time).toBe(1.5);
  expect(result.yarns).toEqual([{ yarn_id: 1, amount: 0.5 }]);
  expect(result.materials).toEqual([{ material_id: 4, amount: 0.5 }]);
  expect(result.newPatterns).toEqual([
    { type: "pdf", pattern: `${user}/b2.pdf` },
    { type: "text", pattern: "Putaran 1" },
    { type: "link", pattern: "https://example.com/pola" },
  ]);
  expect(result.removedPatterns).toEqual([9]);
});

it("requires a yarn and refuses duplicates, zero amounts, bad links and other users' files", () => {
  expect(parseProductForm(form(base.slice(0, 4)), user).errors.yarns).toBe("Pilih minimal 1 benang.");
  const bad = parseProductForm(
    form([
      ...base, ["yarn_id", "1"], ["yarn_amount", "1"], ["material_id", "2"], ["material_amount", "0"],
      ["image", "someone-else/a.jpg"], ["pattern_link", "javascript:alert(1)"],
    ]),
    user,
  );
  expect(bad.errors).toMatchObject({
    yarns: "Ada yang dipilih dua kali.",
    materials: "Jumlah harus lebih dari 0.",
    image: "Foto harus JPEG, PNG atau WebP.",
    patterns: "Tautan harus diawali http:// atau https://.",
  });
  expect(parseProductForm(form([...base, ["image", `${user}/a.pdf`]]), user).errors.image).toBeDefined();
  expect(parseProductForm(form([...base, ["pattern_file", `${user}/../x.pdf`]]), user).errors.patterns).toBeDefined();
});

it("prices the PRD example and lists what is short for one piece", () => {
  const { breakdown, shortages } = productSummary({
    processing_time: 2, hour_rate: 10000, percentage_profit: 30,
    product_yarns: [{ amount: 2, yarns: { type: "Katun", color: "Cokelat", code: "KS-12", price_per_ball: 15000, stock: 1.5 } }],
    product_materials: [{ amount: 2, materials: { name: "Mata boneka", price: 500, stock: 2 } }],
  });
  expect(breakdown).toEqual({ yarn: 30000, material: 1000, labor: 20000, profit: 15300, rounding: 0, price: 66300 });
  expect(shortages).toEqual([{ name: "Katun Cokelat (KS-12)", short: 0.5, unit: "gulung" }]);
});
