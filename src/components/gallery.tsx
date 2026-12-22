"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { RiImageLine } from "@remixicon/react";
import { EmptyState } from "@/components/empty-state";
import { ListHeader, matchesSearch } from "@/components/list-parts";
import { Badge } from "@/components/tremor/badge";
import { Card } from "@/components/tremor/card";
import { formatRupiah } from "@/lib/format";
import { cx, focusRing } from "@/lib/utils";

export type GalleryItem = { id: number; name: string; price: number; canMake: boolean; imageUrl?: string };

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
          {shown.map((item) => (
            <Card key={item.id} asChild className={cx("grid min-w-0 grid-rows-[auto_1fr] overflow-hidden p-0 hover:bg-gray-50", focusRing)}>
              <Link href={`/produk/${item.id}`}>
                <div className="relative">
                  <div className={cx("relative aspect-[10/7] border-b border-gray-200 bg-gray-100", !item.canMake && "grayscale")}>
                    {item.imageUrl ? (
                      <Image src={item.imageUrl} alt="" fill unoptimized sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover" />
                    ) : (
                      <RiImageLine aria-hidden className="absolute inset-0 m-auto size-8 text-gray-400" />
                    )}
                  </div>
                  {/* Only the problem is flagged; outside the grey photo so it keeps its red. */}
                  {!item.canMake && (
                    <Badge variant="error" className="absolute top-2 right-2 bg-red-50 shadow-sm">
                      Stok tidak cukup
                    </Badge>
                  )}
                </div>
                <div className="grid min-w-0 content-start gap-1 p-3">
                  <span className={cx("text-sm font-semibold break-words", item.canMake ? "text-gray-900" : "text-gray-500")}>{item.name}</span>
                  <span className={cx("text-sm", item.canMake ? "text-gray-700" : "text-gray-500")}>{formatRupiah(item.price)}</span>
                </div>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
