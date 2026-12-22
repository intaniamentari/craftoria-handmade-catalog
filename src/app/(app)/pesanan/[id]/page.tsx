import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderForm } from "@/components/order-form";
import { createClient } from "@/lib/supabase/server";
import { updateOrder } from "../actions";
import { orderOptions } from "../options";

export const metadata: Metadata = { title: "Ubah pesanan" };

export default async function Page({ params }: PageProps<"/pesanan/[id]">) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(Number(rawId))) notFound();
  const id = Number(rawId);

  const supabase = await createClient();
  const [{ data: order, error }, options] = await Promise.all([
    supabase.from("orders").select("*, order_items(product_name, quantity, unit_price, processing_time)").eq("id", id).maybeSingle(),
    orderOptions(supabase),
  ]);
  if (error) throw new Error(error.message);
  if (!order) notFound();

  return (
    <OrderForm
      title={`Pesanan ${order.customer_name}`}
      initial={{
        status: order.status,
        customer_name: order.customer_name,
        customer_contact: order.customer_contact,
        customer_address: order.customer_address ?? "",
        estimated_send_date: order.estimated_send_date,
        shipping_id: order.shipping_id ? String(order.shipping_id) : "",
        order_date: order.order_date,
        deadline: order.deadline ?? "",
        work_hours_per_day: String(order.work_hours_per_day),
      }}
      {...options}
      savedItems={order.order_items}
      savedShipping={{ id: order.shipping_id ? String(order.shipping_id) : "", name: order.shipping_name, price: order.shipping_price }}
      action={updateOrder.bind(null, id)}
      deleteId={id}
    />
  );
}
