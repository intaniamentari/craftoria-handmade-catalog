"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { RiExternalLinkLine, RiFileCopyLine, RiImageLine, RiLinkM, RiShareLine } from "@remixicon/react";
import { EmptyState } from "@/components/empty-state";
import { ListHeader, matchesSearch, sheetClass } from "@/components/list-parts";
import { Button } from "@/components/tremor/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/tremor/dialog";
import { formatRupiah } from "@/lib/format";
import { cx, focusRing } from "@/lib/utils";

const tileColors = ["bg-brand-100", "bg-sun-soft", "bg-sage-soft"];

export type GalleryItem = { id: number; name: string; price: number; imageUrl?: string };

/** catalogPath: the owner's public catalog (/k/<name>); missing while the account has no business name. */
export function Gallery({ items, catalogPath }: { items: GalleryItem[]; catalogPath?: string }) {
  const [search, setSearch] = useState("");
  const shown = items.filter((item) => matchesSearch(item.name, search));
  return (
    <>
      <ListHeader
        title="Galeri produk"
        addHref="/produk/baru"
        addLabel="Tambah produk"
        search={search}
        onSearch={items.length ? setSearch : undefined}
        searchLabel="Cari produk"
        extra={catalogPath && <ShareCatalog path={catalogPath} />}
      />
      {items.length === 0 ? (
        <EmptyState>Belum ada produk.</EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState>Tidak ada produk yang cocok.</EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {/* Same tile as "Produk terlaris" on Beranda: colored tile, round photo, serif name, price below. */}
          {shown.map((item, index) => (
            <Link
              key={item.id}
              href={`/produk/${item.id}`}
              className={cx("flex min-w-0 flex-col gap-0.5 rounded-[26px] px-2.5 pt-2.5 pb-4 transition hover:brightness-[.97]", tileColors[index % tileColors.length], focusRing)}
            >
              <div className="relative mb-2.5 aspect-square w-full overflow-hidden rounded-[18px] bg-white">
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt="" fill unoptimized sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
                ) : (
                  <RiImageLine aria-hidden className="absolute inset-0 m-auto size-8 text-muted" />
                )}
              </div>
              <span title={item.name} className="truncate px-2 font-serif text-[19px] leading-snug text-ink">{item.name}</span>
              <span className="px-2 text-[13px] font-bold text-muted tabular-nums">{formatRupiah(item.price)}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}

/** Bagikan katalog: the public link, with Salin link and Buka katalog. */
function ShareCatalog({ path }: { path: string }) {
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        className="border-brand-500 text-brand-600"
        onClick={() => {
          setCopied(false);
          setLink(`${window.location.origin}${path}`);
        }}
      >
        <RiShareLine aria-hidden className="size-4 shrink-0" />
        Bagikan katalog
      </Button>
      <Dialog open={!!link} onOpenChange={(open) => !open && setLink(null)}>
        <DialogContent className={cx(sheetClass, "gap-4 lg:max-w-md")}>
          <DialogHeader>
            <DialogTitle>Bagikan katalog</DialogTitle>
            <DialogDescription className="text-sm text-muted">
              Pembeli bisa melihat semua produk dan perkiraan harganya, tanpa masuk akun. Kalau nama usaha diubah di Akun, link ini ikut berubah.
            </DialogDescription>
          </DialogHeader>
          <p className="flex min-w-0 items-center gap-2 rounded-[10px] bg-field px-3 py-2.5 text-[13px] font-bold">
            <RiLinkM aria-hidden className="size-4 shrink-0" />
            <span className="truncate">{link?.replace(/^https?:\/\//, "")}</span>
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              className="min-h-11"
              onClick={() => link && navigator.clipboard.writeText(link).then(() => setCopied(true))}
            >
              <RiFileCopyLine aria-hidden className="size-4 shrink-0" />
              {copied ? "Tersalin" : "Salin link"}
            </Button>
            <Button asChild variant="secondary" className="min-h-11">
              <a href={path} target="_blank" rel="noopener noreferrer">
                <RiExternalLinkLine aria-hidden className="size-4 shrink-0" />
                Buka katalog
              </a>
            </Button>
          </div>
          <span aria-live="polite" className="sr-only">{copied ? "Link tersalin" : ""}</span>
        </DialogContent>
      </Dialog>
    </>
  );
}
