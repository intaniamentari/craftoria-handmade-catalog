import type { Metadata } from "next";
import { Gallery } from "@/components/gallery";
import { productSummary, productWithParts, type ProductWithParts } from "@/lib/products";
import { createClient, signedUrls } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Galeri produk" };

export default async function Page() {
  const supabase = await createClient();
  // shortcut: loads at most 1000 products (the Supabase default); add paging if a user has more.
  const { data, error } = await supabase.from("products").select(productWithParts).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const urls = await signedUrls(data.map((product) => product.image));
  const items = data.map((product) => {
    const { breakdown, shortages } = productSummary(product as ProductWithParts);
    return { id: product.id, name: product.name, price: breakdown.price, canMake: shortages.length === 0, imageUrl: product.image ? urls[product.image] : undefined };
  });
  return <Gallery items={items} />;
}
