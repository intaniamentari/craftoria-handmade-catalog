"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/(app)/resource-actions";
import { customerFields, isOrderStatus, orderListHref, orderListState, parseNewOrder, parseOrderEdit, scheduleFields, todayInIndonesia } from "@/lib/orders";
import { productSummary, productWithParts, type ProductWithParts } from "@/lib/products";
import { createClient } from "@/lib/supabase/server";

const fieldNames = [...customerFields, ...scheduleFields].map((field) => field.name).concat("status");
const sentValues = (formData: FormData) => Object.fromEntries(fieldNames.map((name) => [name, String(formData.get(name) ?? "")]));

const errorText: Record<string, string> = {
  PRODUCT_NOT_FOUND: "Produk yang dipilih sudah tidak ada. Muat ulang halaman.",
  SHIPPING_NOT_FOUND: "Ongkir yang dipilih sudah tidak ada. Muat ulang halaman.",
  ORDER_EMPTY: "Pilih minimal 1 produk.",
  ORDER_NOT_FOUND: "Pesanan ini sudah tidak ada.",
};

export async function createOrder(state: FormState, formData: FormData): Promise<FormState> {
  const { values, errors, shippingId, items } = parseNewOrder(formData);
  const failed = (extra: Partial<FormState>): FormState => ({ attempt: state.attempt + 1, values: sentValues(formData), ...extra });
  if (Object.keys(errors).length) return failed({ errors, message: "Periksa isian yang ditandai." });

  const supabase = await createClient();
  // Prices are worked out here from the saved product, never taken from the browser.
  const { data: products, error: productError } = await supabase
    .from("products")
    .select(productWithParts)
    .in("id", items.map((item) => item.product_id));
  if (productError) return failed({ message: "Gagal menyimpan. Periksa koneksi lalu coba lagi." });
  const priced = items.map((item) => {
    const product = products.find((p) => p.id === item.product_id);
    return product && { ...item, unit_price: productSummary(product as ProductWithParts).breakdown.price };
  });
  if (priced.some((item) => !item)) return failed({ message: errorText.PRODUCT_NOT_FOUND });

  const { error } = await supabase.rpc("create_order", {
    p_customer_name: values.customer_name as string,
    p_customer_contact: values.customer_contact as string,
    p_customer_address: values.customer_address as string,
    p_shipping_id: shippingId as number,
    p_estimated_send_date: values.estimated_send_date as string,
    p_order_date: values.order_date as string,
    p_deadline: values.deadline as string,
    // Not asked in the form: work time is counted at 1 hour per day.
    p_work_hours_per_day: 1,
    p_notes: values.notes as string,
    p_items: priced.filter((item) => !!item),
  });
  if (error) return failed({ message: errorText[error.message] ?? "Gagal menyimpan. Periksa koneksi lalu coba lagi." });

  revalidatePath("/", "layout");
  redirect("/pesanan");
}

export async function updateOrder(id: number, back: string, state: FormState, formData: FormData): Promise<FormState> {
  if (!Number.isSafeInteger(id)) throw new Error("Bad id");
  const { values, errors, shippingId } = parseOrderEdit(formData);
  const failed = (extra: Partial<FormState>): FormState => ({ attempt: state.attempt + 1, values: sentValues(formData), ...extra });
  if (Object.keys(errors).length) return failed({ errors, message: "Periksa isian yang ditandai." });

  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("shipping_id").eq("id", id).maybeSingle();
  if (!order) return failed({ message: errorText.ORDER_NOT_FOUND });

  const update: Record<string, unknown> = { ...values };
  // The shipping name and price are copied only when another service is picked, so old orders keep their price.
  if (shippingId !== order.shipping_id) {
    if (shippingId === null) Object.assign(update, { shipping_id: null, shipping_name: null, shipping_price: 0 });
    else {
      const { data: shipping } = await supabase.from("shippings").select("name, price").eq("id", shippingId).maybeSingle();
      if (!shipping) return failed({ message: errorText.SHIPPING_NOT_FOUND });
      Object.assign(update, { shipping_id: shippingId, shipping_name: shipping.name, shipping_price: shipping.price });
    }
  }

  const { data, error } = await supabase.from("orders").update(update as never).eq("id", id).select("id");
  if (error || !data.length) return failed({ message: error ? "Gagal menyimpan. Periksa koneksi lalu coba lagi." : errorText.ORDER_NOT_FOUND });
  revalidatePath("/", "layout");
  // Rebuilt from checked values: the bound address comes back from the browser.
  redirect(orderListHref(orderListState(Object.fromEntries(new URLSearchParams(back.split("?")[1] ?? "")), todayInIndonesia())));
}

/** Changes only the status, straight from the order card. */
export async function setOrderStatus(id: number, status: string): Promise<{ message: string | null }> {
  if (!Number.isSafeInteger(id) || !isOrderStatus(status)) return { message: "Status tidak valid." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").update({ status }).eq("id", id).select("id");
  if (error || !data.length) return { message: error ? "Status gagal diubah. Coba lagi." : errorText.ORDER_NOT_FOUND };
  revalidatePath("/", "layout");
  return { message: null };
}

export async function deleteOrder(id: number) {
  if (!Number.isSafeInteger(id)) throw new Error("Bad id");
  const supabase = await createClient();
  const { data, error } = await supabase.from("orders").delete().eq("id", id).select("id");
  if (error || !data.length) return { message: error ? "Gagal menghapus. Periksa koneksi lalu coba lagi." : errorText.ORDER_NOT_FOUND };
  revalidatePath("/", "layout");
  return { message: null };
}
