import { yarnName } from "@/lib/products";
import type { createClient } from "@/lib/supabase/server";

/** Yarn and materials the user can pick in the product form. */
export async function productOptions(supabase: Awaited<ReturnType<typeof createClient>>) {
  const [yarns, materials] = await Promise.all([
    supabase.from("yarns").select("id, type, color, code, price_per_ball").order("type").order("color"),
    supabase.from("materials").select("id, name, price").order("name"),
  ]);
  if (yarns.error || materials.error) throw new Error((yarns.error ?? materials.error)!.message);
  return {
    yarnOptions: yarns.data.map((yarn) => ({ ...yarn, label: yarnName(yarn) })),
    materialOptions: materials.data.map((material) => ({ ...material, label: material.name })),
  };
}
