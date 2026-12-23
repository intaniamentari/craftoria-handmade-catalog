import type { CardContent, PriceCardContent } from "@/components/list-parts";
import { formatRupiah } from "./format";

export type Field = {
  name: string;
  label: string;
  /** money: a whole rupiah amount, typed with commas (30,000). */
  kind: "text" | "textarea" | "int" | "money" | "decimal" | "date";
  optional?: boolean;
  min?: number;
  max?: number;
};

type Row = Record<string, string | number | null>;

export const imageExt = /\.(jpe?g|png|webp)$/i;

/** Uploaded files must sit in the user's own folder: <user id>/<random name>.<ext> */
export const ownFile = (path: string, userId: string, ext: RegExp) =>
  path.startsWith(`${userId}/`) && /^[\w-]+\.[a-z]+$/i.test(path.slice(userId.length + 1)) && ext.test(path);

export type Resource = {
  path: string;
  table: "yarns" | "materials" | "shippings";
  title: string;
  /** Lowercase name, as in "Tambah benang". */
  noun: string;
  fields: Field[];
  /** Few fields: add and edit in a pop-up on the list instead of a separate page. */
  dialog?: boolean;
  /** Yarn and materials: the price list products pick from (tabs on mobile, 4 cards per row). */
  priceList?: boolean;
  card: (row: Row) => CardContent | PriceCardContent;
};

const num = (row: Row, name: string) => Number(row[name]);

export const resources: Resource[] = [
  {
    path: "benang",
    table: "yarns",
    title: "Benang",
    noun: "benang",
    dialog: true,
    priceList: true,
    fields: [
      { name: "type", label: "Jenis", kind: "text" },
      { name: "merk", label: "Merk", kind: "text" },
      // Weight is only a detail of one roll; products count yarn in rolls.
      { name: "weight_per_ball", label: "Berat per gulung (gram)", kind: "int", min: 1 },
      { name: "price_per_ball", label: "Harga per gulung (Rp)", kind: "money", min: 0 },
    ],
    card: (row) => ({
      kind: "price",
      // No color: one entry stands for the yarn in any color; an order's colors go in its note.
      name: String(row.type),
      subtitle: String(row.merk),
      value: formatRupiah(num(row, "price_per_ball")),
      unit: "per gulung",
      colors: ["purple", "pink", "yellow"],
    }),
  },
  {
    path: "bahan",
    table: "materials",
    title: "Bahan",
    noun: "bahan",
    dialog: true,
    priceList: true,
    fields: [
      { name: "name", label: "Nama bahan", kind: "text" },
      { name: "price", label: "Harga per satuan (Rp)", kind: "money", min: 0 },
    ],
    card: (row) => ({
      kind: "price",
      name: String(row.name),
      value: formatRupiah(num(row, "price")),
      unit: "per satuan",
      colors: ["pink", "green", "yellow"],
    }),
  },
  {
    path: "ongkir",
    table: "shippings",
    title: "Ongkir",
    noun: "ongkir",
    dialog: true,
    fields: [
      { name: "name", label: "Nama layanan", kind: "text" },
      { name: "description", label: "Deskripsi", kind: "textarea", optional: true },
      { name: "price", label: "Harga (Rp)", kind: "money", min: 0 },
    ],
    card: (row) => ({
      kind: "price",
      name: String(row.name),
      subtitle: row.description ? String(row.description) : undefined,
      value: formatRupiah(num(row, "price")),
      colors: ["purple", "green", "yellow"],
    }),
  },
];

export const getResource = (path: string) => resources.find((resource) => resource.path === path);

export type FieldValues = Record<string, string | number | null>;

/** Checks form input on the server. Error messages are shown under each field. */
export function parseFields(fields: Field[], formData: FormData) {
  const values: FieldValues = {};
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const typed = String(formData.get(field.name) ?? "").trim();
    const raw = field.kind === "money" ? typed.replace(/,/g, "") : typed;
    if (!raw) {
      if (field.optional) values[field.name] = null;
      else errors[field.name] = "Wajib diisi.";
      continue;
    }
    if (field.kind === "text" || field.kind === "textarea") {
      const max = field.kind === "text" ? 200 : 1000;
      if (raw.length > max) errors[field.name] = `Maksimal ${max} huruf.`;
      else values[field.name] = raw;
      continue;
    }
    if (field.kind === "date") {
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw)) && new Date(raw).toISOString().startsWith(raw);
      if (valid) values[field.name] = raw;
      else errors[field.name] = "Masukkan tanggal.";
      continue;
    }
    const value = Number(raw);
    if ((field.kind === "int" || field.kind === "money") && !/^\d+$/.test(raw)) errors[field.name] = "Masukkan angka bulat.";
    else if (!/^\d+(\.\d+)?$/.test(raw)) errors[field.name] = "Masukkan angka.";
    else if (value > 2_000_000_000) errors[field.name] = "Angka terlalu besar.";
    else if (field.min !== undefined && value < field.min) errors[field.name] = `Minimal ${field.min}.`;
    else if (field.max !== undefined && value > field.max) errors[field.name] = `Maksimal ${field.max}.`;
    else values[field.name] = value;
  }
  return { values, errors };
}

/** Text shown when a database error has a known cause. */
export function databaseErrorMessage(code: string | undefined) {
  if (code === "23503") return "Tidak bisa dihapus karena masih dipakai produk.";
  return "Gagal menyimpan. Periksa koneksi lalu coba lagi.";
}
