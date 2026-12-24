"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { RiDownloadLine, RiImageLine, RiShareLine, RiWhatsappLine } from "@remixicon/react";
import { EmptyState } from "@/components/empty-state";
import { matchesSearch, sheetClass } from "@/components/list-parts";
import { YarnBall } from "@/components/logo";
import { Button } from "@/components/tremor/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/tremor/dialog";
import { Input } from "@/components/tremor/input";
import { formatWhatsapp } from "@/lib/account";
import { catalogSlug, toColumns, whatsappLink } from "@/lib/catalog";
import { formatRupiah } from "@/lib/format";
import { cx, focusRing } from "@/lib/utils";

export type CatalogProduct = { id: number; name: string; price: number; imageUrl?: string };

const tileColors = ["bg-brand-100", "bg-sun-soft", "bg-sage-soft"];

/** Public catalog: phones show photos in 2 columns with the price on the photo (P2), desktops 4 columns with the price under it (P1). */
export function Catalog({ shop, whatsapp, products }: { shop: string; whatsapp: string | null; products: CatalogProduct[] }) {
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<CatalogProduct | null>(null);
  const shown = products.filter((product) => matchesSearch(product.name, search));
  const columns = (count: number, priceOnPhoto: boolean, className: string) => (
    <div className={className}>
      {toColumns(shown, count).map((column, index) => (
        <div key={index} className="grid content-start gap-4">
          {column.map((product) => (
            <Pin key={product.id} product={product} priceOnPhoto={priceOnPhoto} onPick={() => setPicked(product)} />
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <main className="mx-auto grid max-w-6xl grid-cols-1 gap-4 p-4 pb-10 text-ink lg:p-8">
      <header className="flex items-center gap-3">
        <YarnBall className="size-12 shrink-0" />
        <div className="min-w-0">
          <h1 className="truncate text-[26px] leading-tight">{shop}</h1>
          <p className="text-[13px] text-muted">Katalog rajutan · {products.length} produk</p>
        </div>
      </header>
      <p className="rounded-[22px] bg-brand-100 px-4 py-3.5 text-sm">
        <b className="block">Cara pesan</b>
        Pilih produk, unduh gambarnya, lalu kirim lewat WhatsApp. Harga adalah perkiraan; harga pasti dikonfirmasi lewat chat.
      </p>
      {products.length > 0 && (
        <Input type="search" aria-label="Cari produk" placeholder="Cari produk" value={search} onChange={(event) => setSearch(event.target.value)} className="lg:w-80" />
      )}
      {products.length === 0 ? (
        <EmptyState>Belum ada produk.</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState>Tidak ada produk yang cocok.</EmptyState>
      ) : (
        <>
          {columns(2, true, "grid grid-cols-2 gap-2.5 lg:hidden")}
          {columns(4, false, "hidden grid-cols-4 gap-4 lg:grid")}
        </>
      )}
      <p className="mt-4 text-center text-xs text-muted">Dibuat dengan Craftoria</p>
      <OrderSheet product={picked} shop={shop} whatsapp={whatsapp} onClose={() => setPicked(null)} />
    </main>
  );
}

/** One product: the photo in its own shape, the name, and the price on the photo (phones) or under it (desktop). */
function Pin({ product, priceOnPhoto, onPick }: { product: CatalogProduct; priceOnPhoto: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-label={`Pesan ${product.name}, perkiraan ${formatRupiah(product.price)}`}
      className={cx("block w-full rounded-[18px] text-left transition hover:brightness-[.97]", focusRing)}
    >
      <span className="relative block">
        {product.imageUrl ? (
          // The photo keeps its own shape (tall, square or wide), as on Pinterest.
          <Image src={product.imageUrl} alt="" width={0} height={0} unoptimized sizes="(min-width: 1024px) 25vw, 50vw" className="h-auto w-full rounded-[18px]" />
        ) : (
          <span className={cx("grid aspect-[4/3] place-items-center rounded-[18px]", tileColors[product.id % tileColors.length])}>
            <RiImageLine aria-hidden className="size-8 text-muted" />
          </span>
        )}
        {priceOnPhoto && (
          <span className="absolute bottom-2 left-2 rounded-full bg-white px-2.5 py-0.5 text-[13px] font-extrabold text-ink tabular-nums shadow-[0_2px_8px_rgba(59,42,48,.15)]">
            {formatRupiah(product.price)}
          </span>
        )}
      </span>
      <span className="mt-1.5 block px-1 text-sm leading-snug font-bold text-ink">{product.name}</span>
      {!priceOnPhoto && (
        <span className="block px-1 text-[13px] font-extrabold text-brand-600 tabular-nums">
          <span className="font-semibold text-muted">± </span>
          {formatRupiah(product.price)}
        </span>
      )}
    </button>
  );
}

/** Pop-up for one product: a preview of the image to download, Unduh gambar, and (not for the demo account) Chat di WhatsApp. */
function OrderSheet({ product, shop, whatsapp, onClose }: { product: CatalogProduct | null; shop: string; whatsapp: string | null; onClose: () => void }) {
  const [image, setImage] = useState<{ id: number; url: string; blob: Blob } | { id: number; failed: true } | null>(null);
  useEffect(() => {
    if (!product) return;
    let url = "";
    orderImage(product, shop, whatsapp ? `WA ${formatWhatsapp(whatsapp)}` : "Katalog contoh").then(
      (blob) => setImage({ id: product.id, blob, url: (url = URL.createObjectURL(blob)) }),
      () => setImage({ id: product.id, failed: true }),
    );
    return () => URL.revokeObjectURL(url);
  }, [product, shop, whatsapp]);
  const ready = product && image?.id === product.id ? image : null;
  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={cx(sheetClass, "gap-4 lg:max-w-md")}>
        {product && (
          <>
            <DialogHeader>
              <DialogTitle>Pesan {product.name}</DialogTitle>
              <DialogDescription className="text-sm text-muted">
                {whatsapp ? "Unduh gambarnya, lalu kirim di chat WhatsApp." : "Ini katalog contoh, jadi pesanan tidak dikirim ke mana pun."}
              </DialogDescription>
            </DialogHeader>
            <div className="mx-auto grid aspect-[4/5] w-full max-w-60 place-items-center overflow-hidden rounded-[18px] bg-sand shadow-[0_6px_18px_rgba(59,42,48,.12)]">
              {ready && "url" in ready ? (
                // eslint-disable-next-line @next/next/no-img-element -- a blob: URL made in the browser
                <img src={ready.url} alt={`Gambar pesanan ${product.name}`} className="size-full" />
              ) : (
                <span role="status" className="px-4 text-center text-sm text-muted">
                  {ready ? "Gambar belum bisa dibuat. Coba tutup dan buka lagi." : "Membuat gambar..."}
                </span>
              )}
            </div>
            {ready && "url" in ready && (
              <p className="-mt-2 text-center text-xs text-muted">Kalau gambar tidak tersimpan, tekan lama gambar di atas, lalu pilih Simpan gambar.</p>
            )}
            <div className="grid gap-2">
              {ready && "url" in ready ? (
                <>
                  <Button asChild className="min-h-11">
                    <a href={ready.url} download={fileName(product.name)}>
                      <RiDownloadLine aria-hidden className="size-5 shrink-0" />
                      Unduh gambar
                    </a>
                  </Button>
                  {canShare(ready.blob, product.name) && (
                    <Button type="button" variant="secondary" className="min-h-11" onClick={() => shareImage(ready.blob, product.name)}>
                      <RiShareLine aria-hidden className="size-5 shrink-0" />
                      Simpan ke galeri atau bagikan
                    </Button>
                  )}
                </>
              ) : (
                <Button disabled className="min-h-11">
                  <RiDownloadLine aria-hidden className="size-5 shrink-0" />
                  Unduh gambar
                </Button>
              )}
              {whatsapp ? (
                <Button asChild className="min-h-11 border-[#1f8f4e] bg-[#1f8f4e] hover:bg-[#1a7a43]">
                  <a
                    href={whatsappLink(whatsapp, `Halo ${shop}, saya mau pesan ${product.name} (perkiraan ${formatRupiah(product.price)}). Gambarnya saya kirim di sini.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <RiWhatsappLine aria-hidden className="size-5 shrink-0" />
                    Chat di WhatsApp
                  </a>
                </Button>
              ) : (
                <p className="rounded-xl bg-field px-3 py-2.5 text-[13px] text-muted">
                  Di katalog akun asli, tombol <b className="text-ink">Chat di WhatsApp</b> muncul di sini.
                </p>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

const fileName = (name: string) => `${catalogSlug(name) || "pesanan"}.jpg`;
const imageFile = (blob: Blob, name: string) => new File([blob], fileName(name), { type: blob.type });

/** Phones with file sharing (iPhone, Android): the share menu saves to the photo gallery or sends straight to WhatsApp. */
const canShare = (blob: Blob, name: string) => matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [imageFile(blob, name)] });

function shareImage(blob: Blob, name: string) {
  navigator.share({ files: [imageFile(blob, name)] }).catch(() => {}); // closing the menu is not an error
}

/**
 * Fetches the photo fresh (no cache), so a copy the grid already loaded without CORS
 * cannot block the canvas (Safari); the canvas then reads a same-origin blob: URL.
 */
async function loadImage(src: string) {
  const response = await fetch(src, { cache: "no-store" });
  if (!response.ok) throw new Error(`photo ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 60_000); // after the canvas has drawn it
  }
}

/** Cuts text with "…" so it fits `width`. */
function fit(context: CanvasRenderingContext2D, text: string, width: number) {
  if (context.measureText(text).width <= width) return text;
  let cut = text;
  while (cut && context.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** The order image, 1080 × 1350 JPEG (about 5 times smaller than PNG, quicker on phones): photo, name, estimated price, business name and contact. */
async function orderImage(product: CatalogProduct, shop: string, contact: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const serif = css.getPropertyValue("--font-dm-serif").trim() || "Georgia, serif";
  const sans = css.getPropertyValue("--font-nunito").trim() || "sans-serif";
  await Promise.all([document.fonts.load(`72px ${serif}`), document.fonts.load(`800 64px ${sans}`), document.fonts.load(`700 32px ${sans}`)]);

  context.fillStyle = "#fbf1e6";
  context.fillRect(0, 0, 1080, 1350);
  const box = { x: 54, y: 54, w: 972, h: 880 };
  context.save();
  context.beginPath();
  context.roundRect(box.x, box.y, box.w, box.h, 40);
  context.clip();
  context.fillStyle = "#fce3e9";
  context.fillRect(box.x, box.y, box.w, box.h);
  if (product.imageUrl) {
    const photo = await loadImage(product.imageUrl);
    // Fill the box like object-fit: cover.
    const scale = Math.max(box.w / photo.width, box.h / photo.height);
    const [w, h] = [photo.width * scale, photo.height * scale];
    context.drawImage(photo, box.x + (box.w - w) / 2, box.y + (box.h - h) / 2, w, h);
  }
  context.restore();

  const left = 64;
  const width = 1080 - left * 2;
  context.fillStyle = "#3b2a30";
  context.font = `72px ${serif}`;
  context.fillText(fit(context, product.name, width), left, 1030);
  context.fillStyle = "#715f64";
  context.font = `700 32px ${sans}`;
  context.fillText("Perkiraan harga", left, 1090);
  context.fillStyle = "#9e2f52";
  context.font = `800 64px ${sans}`;
  context.fillText(formatRupiah(product.price), left, 1160);
  context.strokeStyle = "#e5d0c9";
  context.lineWidth = 3;
  context.setLineDash([10, 10]);
  context.beginPath();
  context.moveTo(left, 1212);
  context.lineTo(1080 - left, 1212);
  context.stroke();
  context.fillStyle = "#715f64";
  context.font = `700 32px ${sans}`;
  context.textAlign = "right";
  context.fillText(contact, 1080 - left, 1272);
  const contactWidth = context.measureText(contact).width;
  context.textAlign = "left";
  context.fillText(fit(context, shop, width - contactWidth - 40), left, 1272);

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/jpeg", 0.9));
}
