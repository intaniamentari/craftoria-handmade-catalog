import { parseFields, type Field } from "./resources";

export const customerFields: Field[] = [
  { name: "customer_name", label: "Nama pelanggan", kind: "text" },
  { name: "customer_contact", label: "Kontak", kind: "text" },
  { name: "customer_address", label: "Alamat", kind: "textarea", optional: true },
  { name: "estimated_send_date", label: "Perkiraan tanggal kirim", kind: "date" },
  // For example the yarn colors this order needs.
  { name: "notes", label: "Catatan", kind: "textarea", optional: true },
];

export const scheduleFields: Field[] = [
  { name: "order_date", label: "Tanggal pesanan", kind: "date" },
  { name: "deadline", label: "Batas waktu", kind: "date", optional: true },
];

function parseShipping(formData: FormData, errors: Record<string, string>) {
  const raw = String(formData.get("shipping_id") ?? "");
  if (raw && !/^\d+$/.test(raw)) errors.shipping_id = "Pilih dari daftar.";
  return raw && /^\d+$/.test(raw) ? Number(raw) : null;
}

/** Fields that can still change after the order is created (F7). */
/** Where an order is in its work, in order. The database allows only these values. */
export const orderStatuses = [
  { value: "menunggu", label: "Menunggu", tone: "bg-gray-100 text-gray-700 ring-gray-300" },
  { value: "dikerjakan", label: "Dikerjakan", tone: "bg-blue-50 text-blue-800 ring-blue-300" },
  { value: "dikirim", label: "Dikirim", tone: "bg-yellow-50 text-yellow-800 ring-yellow-300" },
  { value: "selesai", label: "Selesai", tone: "bg-green-50 text-green-800 ring-green-300" },
] as const;

export type OrderStatus = (typeof orderStatuses)[number]["value"];

export const isOrderStatus = (value: unknown): value is OrderStatus => orderStatuses.some((status) => status.value === value);

export function parseOrderEdit(formData: FormData) {
  const { values, errors } = parseFields(customerFields, formData);
  const shippingId = parseShipping(formData, errors);
  // Only the edit form sends a status; a new order starts as "menunggu".
  const status = formData.get("status");
  if (status !== null) {
    if (isOrderStatus(status)) values.status = status;
    else errors.status = "Pilih status dari daftar.";
  }
  return { values, errors, shippingId };
}

export function parseNewOrder(formData: FormData) {
  const { values, errors, shippingId } = parseOrderEdit(formData);
  const schedule = parseFields(scheduleFields, formData);
  Object.assign(values, schedule.values);
  Object.assign(errors, schedule.errors);
  if (values.deadline && values.order_date && values.deadline < values.order_date) {
    errors.deadline = "Batas waktu tidak boleh sebelum tanggal pesanan.";
  }

  const ids = formData.getAll("product_id").map(String);
  const quantities = formData.getAll("quantity").map((value) => String(value).trim());
  const items: { product_id: number; quantity: number }[] = [];
  ids.forEach((rawId, index) => {
    const quantity = quantities[index] ?? "";
    if (!/^\d+$/.test(rawId)) errors.items = "Pilih produk dari daftar.";
    else if (!/^\d+$/.test(quantity) || Number(quantity) < 1 || Number(quantity) > 10000) errors.items = "Jumlah harus angka bulat, minimal 1.";
    else if (items.some((item) => item.product_id === Number(rawId))) errors.items = "Ada produk yang dipilih dua kali.";
    else items.push({ product_id: Number(rawId), quantity: Number(quantity) });
  });
  if (!errors.items && items.length === 0) errors.items = "Pilih minimal 1 produk.";
  return { values, errors, shippingId, items };
}

export const timeLabels = { faster: "Lebih cepat", fits: "Pas", longer: "Lebih lama" } as const;

/** Today's date in Indonesia (WIB), as YYYY-MM-DD. */
// shortcut: assumes the WIB time zone, change it here if users work in WITA or WIT.
export const todayInIndonesia = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

export type OrderListState = { view: "kalender" | "daftar"; month: string; day: string };

/** What the order page shows, read from its address (?tampilan=&bulan=&tanggal=); anything unknown falls back to the calendar on today. */
export function orderListState(params: Record<string, string | string[] | undefined>, today: string): OrderListState {
  const text = (name: string) => (typeof params[name] === "string" ? (params[name] as string) : "");
  const valid = (value: string) => !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(text("tanggal")) && valid(text("tanggal")) ? text("tanggal") : today;
  const month = /^\d{4}-\d{2}$/.test(text("bulan")) && valid(`${text("bulan")}-01`) ? text("bulan") : day.slice(0, 7);
  return { view: text("tampilan") === "daftar" ? "daftar" : "kalender", month, day };
}

/** The order page address for a state, so a form's Batal and Simpan return to the same month and day. */
export const orderListHref = (state: OrderListState) =>
  `/pesanan?${new URLSearchParams({ tampilan: state.view, bulan: state.month, tanggal: state.day })}`;

/** Nearest send date first: today and later soonest first, then past orders, most recent first. Input sorted by send date. */
export function nearestFirst<T extends { estimated_send_date: string }>(orders: T[], today: string) {
  const coming = orders.filter((order) => order.estimated_send_date >= today);
  const past = orders.filter((order) => order.estimated_send_date < today).reverse();
  return [...coming, ...past];
}

export const orderTotal = (order: { shipping_price: number; order_items: { unit_price: number; quantity: number }[] }) =>
  order.order_items.reduce((total, item) => total + item.unit_price * item.quantity, order.shipping_price);
