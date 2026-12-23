"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { RiImageLine } from "@remixicon/react";
import { EmptyState } from "@/components/empty-state";
import { ListHeader, matchesSearch } from "@/components/list-parts";
import { formatRupiah } from "@/lib/format";
import { cx, focusRing } from "@/lib/utils";

const tileColors = ["bg-brand-100", "bg-sun-soft", "bg-sage-soft"];

export type GalleryItem = { id: number; name: string; price: number; imageUrl?: string };

export function Gallery({ items }: { items: GalleryItem[] }) {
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
