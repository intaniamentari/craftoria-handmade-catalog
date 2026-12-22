import type { Metadata } from "next";
import { ProductForm } from "@/components/product-form";
import { currentUserId } from "@/lib/supabase/server";
import { saveProduct } from "../actions";
import { productOptions } from "../options";

export const metadata: Metadata = { title: "Tambah produk" };

export default async function Page() {
  const { supabase, userId } = await currentUserId();
  const options = await productOptions(supabase);
  return (
    <ProductForm
      title="Tambah produk"
      userId={userId}
      initial={{}}
      initialYarns={[]}
      initialMaterials={[]}
      patterns={[]}
      {...options}
      action={saveProduct.bind(null, null)}
    />
  );
}
