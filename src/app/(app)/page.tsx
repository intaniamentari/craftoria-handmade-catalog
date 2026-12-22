import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";
import { dashboardStart, dashboardSummary } from "@/lib/dashboard";
import { todayInIndonesia } from "@/lib/orders";
import { redirect } from "next/navigation";
import { roleOf } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Beranda" };

export default async function Page() {
  const supabase = await createClient();
  // An admin only manages users; sign-in lands on "/", so send them on.
  if (roleOf((await supabase.auth.getClaims()).data?.claims) === "admin") redirect("/pengguna");
  const today = todayInIndonesia();
  // Only orders the dashboard shows: ordered in the last 6 months, or still to be sent.
  // shortcut: each list loads at most 1000 rows (the Supabase default); sum in the database once a user has more.
  const orders = await supabase
      .from("orders")
    .select("id, customer_name, order_date, estimated_send_date, shipping_price, order_items(product_name, quantity, unit_price)")
    .or(`order_date.gte.${dashboardStart(today)},estimated_send_date.gte.${today}`);
  if (orders.error) throw new Error(orders.error.message);

  return (
    <Dashboard
      summary={dashboardSummary(orders.data!, today)}
      today={today}
    />
  );
}
