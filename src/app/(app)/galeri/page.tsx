import type { Metadata } from "next";
import { Gallery } from "@/components/gallery";
import { catalogSlug } from "@/lib/catalog";
import { productSummary, productWithParts, type ProductWithParts } from "@/lib/products";
import { createClient, signedUrls } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Galeri produk" };

export default async function Page() {
  const supabase = await createClient();
  // shortcut: loads at most 1000 products (the Supabase default); add paging if a user has more.
  const [{ data, error }, { data: profile }] = await Promise.all([
    supabase.from("products").select(productWithParts).order("created_at", { ascending: false }),
    supabase.from("profiles").select("business_name").maybeSingle(),
  ]);
  if (error) throw new Error(error.message);
  const urls = await signedUrls(data.map((product) => product.image));
  const items = data.map((product) => {
    const { breakdown } = productSummary(product as ProductWithParts);
    return { id: product.id, name: product.name, price: breakdown.price, imageUrl: product.image ? urls[product.image] : undefined };
  });
  return <Gallery items={items} catalogPath={profile ? `/k/${catalogSlug(profile.business_name)}` : undefined} />;
}
