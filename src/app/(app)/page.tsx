import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";
import { dashboardStart, dashboardSummary } from "@/lib/dashboard";
import { todayInIndonesia } from "@/lib/orders";
import { redirect } from "next/navigation";
import { roleOf } from "@/lib/roles";
import { createClient, signedUrls } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Beranda" };

export default async function Page() {
  const supabase = await createClient();
  const claims = (await supabase.auth.getClaims()).data?.claims;
  // An admin only manages users; sign-in lands on "/", so send them on.
  const role = roleOf(claims);
  if (role === "admin") redirect("/pengguna");
  const today = todayInIndonesia();
  // Only orders the dashboard shows: ordered in the last 12 months, still to be sent, or still being made.
  // shortcut: each list loads at most 1000 rows (the Supabase default); sum in the database once a user has more.
  const [orders, profile] = await Promise.all([
    supabase
      .from("orders")
      .select("id, customer_name, order_date, estimated_send_date, status, shipping_name, shipping_price, order_items(product_id, product_name, quantity, unit_price)")
      .or(`order_date.gte.${dashboardStart(today)},estimated_send_date.gte.${today},status.in.(menunggu,dikerjakan)`),
    supabase.from("profiles").select("business_name").eq("id", claims?.sub ?? "").maybeSingle(),
  ]);
  if (orders.error) throw new Error(orders.error.message);
  const summary = dashboardSummary(orders.data, today);

  // Photo, yarn and hours for the best sellers' cards.
  const products = summary.bestSellers.length
    ? await supabase.from("products").select("id, image, processing_time, product_yarns(amount)").in("id", summary.bestSellers.map((item) => item.productId))
    : { data: [], error: null };
  if (products.error) throw new Error(products.error.message);
  const urls = await signedUrls(products.data.map((product) => product.image));
  const bestSellers = summary.bestSellers.map((item) => {
    const product = products.data.find((row) => row.id === item.productId);
    return {
      ...item,
      imageUrl: product?.image ? urls[product.image] : undefined,
      yarn: product?.product_yarns.reduce((total, row) => total + row.amount, 0) ?? 0,
      hours: product?.processing_time ?? 0,
    };
  });

  return <Dashboard summary={{ ...summary, bestSellers }} today={today} name={profile.data?.business_name ?? (role === "demo" ? "Rajut Demo" : "")} />;
}
