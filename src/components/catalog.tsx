"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { RiDownloadLine, RiImageLine, RiShareLine, RiWhatsappLine } from "@remixicon/react";
import { EmptyState } from "@/components/empty-state";
import { matchesSearch, sheetClass } from "@/components/list-parts";
import { YarnBall } from "@/components/logo";
import { Button } from "@/components/tremor/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/tremor/dialog";
import { Input } from "@/components/tremor/input";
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
  const pathname = usePathname();
  const [status, setStatus] = useState<{ id: number; ok: boolean; blob?: Blob } | null>(null);
  const src = product && `${pathname}/gambar/${product.id}`;
  const ready = product && status?.id === product.id ? status : null;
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
              {/* eslint-disable-next-line @next/next/no-img-element -- made by the server route, not a static asset */}
              <img
                key={src}
                src={src!}
                alt={`Gambar pesanan ${product.name}`}
                className={cx("col-start-1 row-start-1 size-full", !ready?.ok && "invisible")}
                onLoad={() => {
                  setStatus({ id: product.id, ok: true });
                  // Ready before the tap: iPhone only opens the share menu straight from the tap.
                  fetch(src!).then((response) => response.blob()).then((blob) => setStatus((now) => (now?.id === product.id ? { ...now, blob } : now)), () => {});
                }}
                onError={() => setStatus({ id: product.id, ok: false })}
              />
              {!ready?.ok && (
                <span role="status" className="col-start-1 row-start-1 px-4 text-center text-sm text-muted">
                  {ready ? "Gambar belum bisa dibuat. Coba tutup dan buka lagi." : "Membuat gambar..."}
                </span>
              )}
            </div>
            {ready?.ok && (
              <p className="-mt-2 text-center text-xs text-muted">Kalau gambar tidak tersimpan, tekan lama gambar di atas, lalu pilih Simpan gambar.</p>
            )}
            <div className="grid gap-2">
              {ready?.ok ? (
                <>
                  <Button asChild className="min-h-11">
                    <a href={src!} download={fileName(product.name)}>
                      <RiDownloadLine aria-hidden className="size-5 shrink-0" />
                      Unduh gambar
                    </a>
                  </Button>
                  {ready.blob && canShare() && (
                    <Button type="button" variant="secondary" className="min-h-11" onClick={() => shareImage(ready.blob!, product.name)}>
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

/** Phones with file sharing (iPhone, Android): the share menu saves to the photo gallery or sends straight to WhatsApp. */
const canShare = () =>
  matchMedia("(pointer: coarse)").matches && !!navigator.canShare?.({ files: [new File([], "a.png", { type: "image/png" })] });

function shareImage(blob: Blob, name: string) {
  navigator.share({ files: [new File([blob], fileName(name), { type: blob.type })] }).catch(() => {}); // closing the menu is not an error
}
