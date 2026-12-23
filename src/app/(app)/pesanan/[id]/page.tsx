import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderForm } from "@/components/order-form";
import { OrderProducts } from "@/components/order-products-panel";
import { orderListHref, orderListState, todayInIndonesia } from "@/lib/orders";
import { productWithParts, yarnName } from "@/lib/products";
import { createClient, signedUrls } from "@/lib/supabase/server";
import { updateOrder } from "../actions";
import { orderOptions } from "../options";

export const metadata: Metadata = { title: "Ubah pesanan" };

export default async function Page({ params, searchParams }: PageProps<"/pesanan/[id]">) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId) || !Number.isSafeInteger(Number(rawId))) notFound();
  const id = Number(rawId);

  const supabase = await createClient();
  const [{ data: order, error }, options] = await Promise.all([
    supabase.from("orders").select("*, order_items(product_id, product_name, quantity, unit_price, processing_time)").eq("id", id).maybeSingle(),
    orderOptions(supabase),
  ]);
  if (error) throw new Error(error.message);
  if (!order) notFound();
  // The calendar month and day the user came from, rebuilt from checked values only.
  const back = orderListHref(orderListState(await searchParams, todayInIndonesia()));

  // For the side panel: each ordered product's photo, yarn, materials and patterns, as they are now.
  const ids = order.order_items.flatMap((item) => (item.product_id ? [item.product_id] : []));
  const { data: products, error: productError } = await supabase.from("products").select(`${productWithParts}, patterns(id, type, pattern)`).in("id", ids);
  if (productError) throw new Error(productError.message);
  const urls = await signedUrls(
    products.flatMap((product) => [product.image, ...product.patterns.filter((p) => p.type === "image" || p.type === "pdf").map((p) => p.pattern)]),
  );
  const panel = order.order_items.map((item, index) => {
    const product = products.find((row) => row.id === item.product_id);
    return {
      key: `${index}-${item.product_name}`,
      name: item.product_name,
      quantity: item.quantity,
      total: item.unit_price * item.quantity,
      found: !!product,
      photo: product?.image ? urls[product.image] : undefined,
      yarns: (product?.product_yarns ?? []).flatMap((row) => (row.yarns ? [{ name: yarnName(row.yarns), amount: row.amount }] : [])),
      materials: (product?.product_materials ?? []).flatMap((row) => (row.materials ? [{ name: row.materials.name, amount: row.amount }] : [])),
      patterns: (product?.patterns ?? []).map((pattern) => ({ ...pattern, url: urls[pattern.pattern] })),
    };
  });

  return (
    <OrderForm
      title={`Pesanan ${order.customer_name}`}
      initial={{
        status: order.status,
        customer_name: order.customer_name,
        customer_contact: order.customer_contact,
        customer_address: order.customer_address ?? "",
        notes: order.notes ?? "",
        estimated_send_date: order.estimated_send_date,
        shipping_id: order.shipping_id ? String(order.shipping_id) : "",
        order_date: order.order_date,
        deadline: order.deadline ?? "",
        work_hours_per_day: String(order.work_hours_per_day),
      }}
      {...options}
      savedItems={order.order_items}
      savedShipping={{ id: order.shipping_id ? String(order.shipping_id) : "", name: order.shipping_name, price: order.shipping_price }}
      action={updateOrder.bind(null, id, back)}
      backHref={back}
      productList={<OrderProducts products={panel} />}
      deleteId={id}
    />
  );
}
