import { priceBreakdown } from "./calc";
import { parseFields, type Field } from "./resources";

export const productFields: Field[] = [
  { name: "name", label: "Nama produk", kind: "text" },
  { name: "processing_time", label: "Waktu pengerjaan (jam)", kind: "decimal", min: 0, max: 10000 },
  { name: "hour_rate", label: "Harga jasa per jam (Rp)", kind: "money", min: 0 },
  { name: "percentage_profit", label: "Persentase untung (%)", kind: "int", min: 0, max: 1000 },
];

const imageExt = /\.(jpe?g|png|webp)$/i;
const fileExt = /\.(jpe?g|png|webp|pdf)$/i;

/** Uploaded files must sit in the user's own folder: <user id>/<random name>.<ext> */
const ownFile = (path: string, userId: string, ext: RegExp) =>
  path.startsWith(`${userId}/`) && /^[\w-]+\.[a-z]+$/i.test(path.slice(userId.length + 1)) && ext.test(path);

export const isWebLink = (value: string) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

/** Pairs repeated row inputs such as yarn_id[] and yarn_amount[]. */
function parseRows(formData: FormData, idName: string, amountName: string, whole: boolean) {
  const ids = formData.getAll(idName).map(String);
  const amounts = formData.getAll(amountName).map((value) => String(value).trim());
  const rows: { id: number; amount: number }[] = [];
  let error: string | undefined;
  ids.forEach((rawId, index) => {
    const raw = amounts[index] ?? "";
    const amount = Number(raw);
    if (!/^\d+$/.test(rawId)) error = "Pilih dari daftar.";
    else if (!(whole ? /^\d+$/ : /^\d+(\.\d+)?$/).test(raw) || !(amount > 0) || amount > 1_000_000) error = "Jumlah harus lebih dari 0.";
    else if (rows.some((row) => row.id === Number(rawId))) error = "Ada yang dipilih dua kali.";
    else rows.push({ id: Number(rawId), amount });
  });
  return { rows, error };
}

export function parseProductForm(formData: FormData, userId: string) {
  const { values, errors } = parseFields(productFields, formData);

  const yarns = parseRows(formData, "yarn_id", "yarn_amount", false);
  if (yarns.error) errors.yarns = yarns.error;
  else if (yarns.rows.length === 0) errors.yarns = "Pilih minimal 1 benang.";
  const materials = parseRows(formData, "material_id", "material_amount", false);
  if (materials.error) errors.materials = materials.error;

  const image = String(formData.get("image") ?? "") || null;
  if (image && !ownFile(image, userId, imageExt)) errors.image = "Foto harus JPEG, PNG atau WebP.";

  const newPatterns: { type: "image" | "pdf" | "text" | "link"; pattern: string }[] = [];
  for (const path of formData.getAll("pattern_file").map(String)) {
    if (!ownFile(path, userId, fileExt)) errors.patterns = "File pola harus JPEG, PNG, WebP atau PDF.";
    else newPatterns.push({ type: path.toLowerCase().endsWith(".pdf") ? "pdf" : "image", pattern: path });
  }
  for (const text of formData.getAll("pattern_text").map((value) => String(value).trim())) {
    if (text.length > 20000) errors.patterns = "Teks pola terlalu panjang.";
    else if (text) newPatterns.push({ type: "text", pattern: text });
  }
  for (const link of formData.getAll("pattern_link").map((value) => String(value).trim())) {
    if (!link) continue;
    if (!isWebLink(link) || link.length > 2000) errors.patterns = "Tautan harus diawali http:// atau https://.";
    else newPatterns.push({ type: "link", pattern: link });
  }
  const removedPatterns = formData.getAll("remove_pattern").map(Number).filter(Number.isSafeInteger);

  return {
    errors,
    values,
    image,
    yarns: yarns.rows.map((row) => ({ yarn_id: row.id, amount: row.amount })),
    materials: materials.rows.map((row) => ({ material_id: row.id, amount: row.amount })),
    newPatterns,
    removedPatterns,
  };
}

type YarnRow = { type: string; color: string; code: string; price_per_ball: number; stock: number };
type MaterialRow = { name: string; price: number; stock: number };

export type ProductWithParts = {
  processing_time: number;
  hour_rate: number;
  percentage_profit: number;
  product_yarns: { amount: number; yarns: YarnRow | null }[];
  product_materials: { amount: number; materials: MaterialRow | null }[];
};

export const yarnName = (yarn: Pick<YarnRow, "type" | "color" | "code">) => `${yarn.type} ${yarn.color} (${yarn.code})`;

/** Price parts and what is short for making one piece (F6: each product is checked on its own). */
export function productSummary(product: ProductWithParts) {
  const yarns = product.product_yarns.flatMap((row) => (row.yarns ? [{ ...row.yarns, amount: row.amount }] : []));
  const materials = product.product_materials.flatMap((row) => (row.materials ? [{ ...row.materials, amount: row.amount }] : []));
  const breakdown = priceBreakdown({
    yarns: yarns.map((yarn) => ({ amount: yarn.amount, pricePerBall: yarn.price_per_ball })),
    materials: materials.map((material) => ({ amount: material.amount, price: material.price })),
    processingTime: product.processing_time,
    hourRate: product.hour_rate,
    percentageProfit: product.percentage_profit,
  });
  const shortages = [
    ...yarns.filter((yarn) => yarn.amount > yarn.stock).map((yarn) => ({ name: yarnName(yarn), short: yarn.amount - yarn.stock, unit: "gulung" })),
    ...materials.filter((m) => m.amount > m.stock).map((m) => ({ name: m.name, short: m.amount - m.stock, unit: "" })),
  ];
  return { breakdown, shortages };
}

/** Supabase select for a product with what it needs and the current stock. */
export const productWithParts =
  "id, name, image, processing_time, hour_rate, percentage_profit, product_yarns(yarn_id, amount, yarns(type, color, code, price_per_ball, stock)), product_materials(material_id, amount, materials(name, price, stock))";
