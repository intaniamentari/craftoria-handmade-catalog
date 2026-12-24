import { ImageResponse } from "next/og";
import { formatWhatsapp } from "@/lib/account";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

type PublicCatalog = {
  business_name: string;
  whatsapp: string | null;
  products: { id: number; name: string; image: string | null; price: number }[];
};

/** Google Fonts sends .ttf (the only kind this image maker reads) to clients that are not browsers. */
async function googleFont(family: string, weight: number) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}`)).text();
  const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
  if (!url) throw new Error(`font ${family}`);
  return (await fetch(url)).arrayBuffer();
}

// Loaded once per server instance; without them the image falls back to the built-in font.
const fonts = Promise.all([
  googleFont("DM+Serif+Display", 400).then((data) => ({ name: "DM Serif Display", data, weight: 400 as const })),
  googleFont("Nunito+Sans", 700).then((data) => ({ name: "Nunito Sans", data, weight: 700 as const })),
  googleFont("Nunito+Sans", 800).then((data) => ({ name: "Nunito Sans", data, weight: 800 as const })),
]).catch(() => undefined);

/**
 * The catalog order image, 1080 × 1350: product photo, name, estimated price, shop and contact.
 * Made on the server so it works the same in every phone browser (no canvas, fonts or photo links in the browser).
 */
export async function GET(_request: Request, { params }: RouteContext<"/k/[slug]/gambar/[id]">) {
  const { slug, id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.rpc("public_catalog", { p_slug: slug });
  const shop = data as PublicCatalog | null;
  const product = shop?.products.find((item) => String(item.id) === id);
  if (!shop || !product) return new Response("Not found", { status: 404 });

  let photo: string | undefined;
  if (product.image) {
    const { data: file } = await supabase.storage.from("files").download(product.image);
    if (file) photo = `data:${file.type || "image/jpeg"};base64,${Buffer.from(await file.arrayBuffer()).toString("base64")}`;
  }
  const contact = shop.whatsapp ? `WA ${formatWhatsapp(shop.whatsapp)}` : "Katalog contoh";
  const line = { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;

  const response = new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: "#fbf1e6", padding: 54, fontFamily: "Nunito Sans", color: "#715f64" }}>
        <div style={{ display: "flex", width: 972, height: 880, borderRadius: 40, overflow: "hidden", background: "#fce3e9" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
          {photo && <img src={photo} alt="" width={972} height={880} style={{ objectFit: "cover" }} />}
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "30px 10px 0" }}>
          <div style={{ ...line, fontFamily: "DM Serif Display", fontSize: 72, color: "#3b2a30" }}>{product.name}</div>
          <div style={{ fontSize: 32, fontWeight: 700, marginTop: 4 }}>Perkiraan harga</div>
          <div style={{ fontSize: 64, fontWeight: 800, color: "#9e2f52" }}>{formatRupiah(product.price)}</div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 40, marginTop: 18, paddingTop: 22, borderTop: "3px dashed #e5d0c9", fontSize: 32, fontWeight: 700 }}>
            <span style={line}>{shop.business_name}</span>
            <span style={{ flexShrink: 0 }}>{contact}</span>
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, fonts: await fonts },
  );
  const png = Buffer.from(await response.arrayBuffer());
  const headers = { "Cache-Control": "public, max-age=300, s-maxage=300" }; // 5 minutes, also on the Vercel CDN, so price changes show soon
  try {
    // JPEG is about 5 times lighter than PNG; sharp ships with Next.js (it is what next/image uses).
    const { default: sharp } = await import("sharp");
    const jpeg = await sharp(png).jpeg({ quality: 85 }).toBuffer();
    return new Response(new Uint8Array(jpeg), { headers: { ...headers, "Content-Type": "image/jpeg" } });
  } catch {
    return new Response(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
  }
}
