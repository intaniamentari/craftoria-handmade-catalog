import type { Metadata } from "next";
import { OrderForm } from "@/components/order-form";
import { todayInIndonesia } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";
import { createOrder } from "../actions";
import { orderOptions } from "../options";

export const metadata: Metadata = { title: "Pesanan baru" };

export default async function Page() {
  const options = await orderOptions(await createClient());
  return <OrderForm title="Pesanan baru" initial={{ order_date: todayInIndonesia(), work_hours_per_day: "1" }} {...options} action={createOrder} />;
}
