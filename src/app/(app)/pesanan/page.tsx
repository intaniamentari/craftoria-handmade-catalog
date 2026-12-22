import type { Metadata } from "next";
import { OrderList } from "@/components/order-list";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pesanan" };

export default async function Page() {
  const supabase = await createClient();
  // shortcut: loads at most 1000 orders (the Supabase default); add paging or a date filter once a user has more.
  const { data, error } = await supabase
    .from("orders")
    .select("id, status, customer_name, customer_contact, shipping_name, shipping_price, estimated_send_date, order_items(product_name, quantity, unit_price)")
    .order("order_date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return <OrderList orders={data} />;
}
