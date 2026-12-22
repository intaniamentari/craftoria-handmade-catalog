import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteProduct } from "@/components/delete-product";
import { ProductForm } from "@/components/product-form";
import { Callout } from "@/components/tremor/callout";
import { formatNumber } from "@/lib/format";
import { productSummary, productWithParts, type ProductWithParts } from "@/lib/products";
import { currentUserId, signedUrls } from "@/lib/supabase/server";
import { saveProduct } from "../actions";
import { productOptions } from "../options";

export const metadata: Metadata = { title: "Ubah produk" };

export default async function Page({ params }: PageProps<"/produk/[id]">) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(Number(rawId))) notFound();
  const id = Number(rawId);

  const { supabase, userId } = await currentUserId();
  const [{ data: product, error }, options] = await Promise.all([
    supabase.from("products").select(`${productWithParts}, patterns(id, type, pattern)`).eq("id", id).maybeSingle(),
    productOptions(supabase),
  ]);
  if (error) throw new Error(error.message);
  if (!product) notFound();

  const files = product.patterns.filter((p) => p.type === "image" || p.type === "pdf").map((p) => p.pattern);
  const urls = await signedUrls([product.image, ...files]);
  const { shortages } = productSummary(product as ProductWithParts);

  return (
    <>
      {shortages.length > 0 && (
        <Callout variant="error" title="Stok tidak cukup untuk membuat 1 produk">
          <ul className="list-disc pl-5">
            {shortages.map((item) => (
              <li key={item.name}>
                {item.name} kurang {formatNumber(item.short)}
                {item.unit && ` ${item.unit}`}
              </li>
            ))}
          </ul>
        </Callout>
      )}
      <ProductForm
        title={product.name}
        userId={userId}
        initial={{
          name: product.name,
          processing_time: String(product.processing_time),
          hour_rate: String(product.hour_rate),
          percentage_profit: String(product.percentage_profit),
          image: product.image ?? "",
        }}
        imageUrl={product.image ? urls[product.image] : undefined}
        initialYarns={product.product_yarns.map((row) => ({ id: String(row.yarn_id), amount: String(row.amount) }))}
        initialMaterials={product.product_materials.map((row) => ({ id: String(row.material_id), amount: String(row.amount) }))}
        patterns={product.patterns.map((pattern) => ({ ...pattern, url: urls[pattern.pattern] }))}
        {...options}
        after={<DeleteProduct id={id} name={product.name} />}
        action={saveProduct.bind(null, id)}
      />
    </>
  );
}
