import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Catalog } from "@/components/catalog";
import { createClient, signedUrls } from "@/lib/supabase/server";

type PublicCatalog = {
  business_name: string;
  /** Null for the demo account: its catalog only downloads the image. */
  whatsapp: string | null;
  demo: boolean;
  products: { id: number; name: string; image: string | null; price: number }[];
};

/** One database call per request, shared by the title and the page. Works signed out (public_catalog is open to anon). */
const load = cache(async (slug: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("public_catalog", { p_slug: slug });
  if (error) throw new Error(error.message);
  return data as PublicCatalog | null;
});

export async function generateMetadata({ params }: PageProps<"/k/[slug]">): Promise<Metadata> {
  const shop = await load((await params).slug);
  return { title: shop ? `Katalog ${shop.business_name}` : "Katalog tidak ditemukan" };
}

export default async function Page({ params }: PageProps<"/k/[slug]">) {
  const shop = await load((await params).slug);
  if (!shop) notFound();
  const urls = await signedUrls(shop.products.map((product) => product.image));
  return (
    <Catalog
      shop={shop.business_name}
      whatsapp={shop.whatsapp}
      products={shop.products.map((product) => ({ id: product.id, name: product.name, price: product.price, imageUrl: product.image ? urls[product.image] : undefined }))}
    />
  );
}
