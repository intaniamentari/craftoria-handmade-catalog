import { productSummary, productWithParts, type ProductWithParts } from "@/lib/products";
import type { createClient } from "@/lib/supabase/server";

/** Products with their current price, and shipping services, for the order form. */
export async function orderOptions(supabase: Awaited<ReturnType<typeof createClient>>) {
  const [products, shippings] = await Promise.all([
    supabase.from("products").select(productWithParts).order("name"),
    supabase.from("shippings").select("id, name, price").order("name"),
  ]);
  if (products.error || shippings.error) throw new Error((products.error ?? shippings.error)!.message);
  return {
    products: products.data.map((product) => {
      const { breakdown, shortages } = productSummary(product as ProductWithParts);
      return { id: product.id, name: product.name, price: breakdown.price, processing_time: product.processing_time, canMake: shortages.length === 0 };
    }),
    shippings: shippings.data,
  };
}
