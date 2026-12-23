"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { RiArrowRightSLine, RiCloseLine } from "@remixicon/react";
import { useState } from "react";
import { PatternView, type SavedPattern } from "@/components/product-form";
import { formatNumber, formatRupiah } from "@/lib/format";
import { cx, focusRing } from "@/lib/utils";

export type PanelProduct = {
  key: string;
  name: string;
  quantity: number;
  /** Price of this line: unit price copied into the order × quantity. */
  total: number;
  /** False when the product was deleted after the order was made. */
  found: boolean;
  photo?: string;
  yarns: { name: string; amount: number }[];
  materials: { name: string; amount: number }[];
  patterns: SavedPattern[];
};

/** The order's products, top of the order form. Clicking one slides a read-only panel in from the right, like a side peek: its photo, yarn, materials and patterns. */
export function OrderProducts({ products }: { products: PanelProduct[] }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  // Kept while the panel slides out, so its content does not vanish mid-animation.
  const [shownKey, setShownKey] = useState<string | null>(null);
  const product = products.find((row) => row.key === shownKey);
  const open = (key: string) => {
    setShownKey(key);
    setOpenKey(key);
  };
  return (
    <section className="grid gap-2 lg:col-span-2">
      <h2 className="text-sm font-medium text-gray-900">Produk</h2>
      <ul className="grid gap-2 lg:grid-cols-2">
        {products.map((row) => (
          <li key={row.key}>
            <button
              type="button"
              onClick={() => open(row.key)}
              aria-label={`Lihat detail ${row.name}`}
              className={cx("flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-2.5 text-left hover:bg-field/60", focusRing)}
            >
              {row.photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- signed Supabase link, expires
                <img src={row.photo} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
              ) : (
                <span aria-hidden className="size-12 shrink-0 rounded-xl bg-field" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{row.name}</span>
                <span className="block text-sm text-muted">
                  {row.quantity} buah · {formatRupiah(row.total)}
                </span>
              </span>
              <RiArrowRightSLine aria-hidden className="size-5 shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-gray-500">Produk dan jumlah tidak bisa diubah setelah pesanan dibuat. Klik produk untuk melihat benang, bahan dan polanya.</p>
      <Dialog open={openKey !== null} onClose={() => setOpenKey(null)} className="relative z-50">
        {/* Light shade only: the order stays readable beside the panel. Clicking it closes the panel. */}
        <div aria-hidden className="fixed inset-0 bg-ink/10" />
        <DialogPanel
          transition
          className="fixed inset-y-0 right-0 flex w-full flex-col bg-white shadow-2xl transition duration-200 ease-out data-closed:translate-x-full sm:w-[440px] sm:rounded-l-[26px] motion-reduce:transition-none"
        >
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <DialogTitle className="min-w-0 flex-1 font-serif text-2xl break-words">{product?.name}</DialogTitle>
            <button type="button" aria-label="Tutup" onClick={() => setOpenKey(null)} className={cx("grid size-10 place-items-center rounded-full hover:bg-field", focusRing)}>
              <RiCloseLine aria-hidden className="size-5" />
            </button>
          </div>
          <div className="grid flex-1 content-start gap-6 overflow-y-auto px-5 py-5">
            {product && (
              <section className="grid gap-4">
                {product.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- signed Supabase link, expires
                  <img src={product.photo} alt="" className="aspect-square w-full rounded-2xl border border-line object-cover" />
                ) : (
                  <span aria-hidden className="aspect-square w-full rounded-2xl bg-field" />
                )}
                <p className="text-sm text-muted">
                  {product.quantity} buah · {formatRupiah(product.total)}
                </p>
                {!product.found ? (
                  <p className="text-sm text-muted">Produk ini sudah dihapus, jadi benang, bahan dan polanya tidak ada lagi.</p>
                ) : (
                  <>
                    <Part title="Benang" rows={product.yarns.map((yarn) => [yarn.name, `${formatNumber(yarn.amount)} gulung`])} />
                    <Part title="Bahan" rows={product.materials.map((material) => [material.name, formatNumber(material.amount)])} />
                    <div className="grid gap-2">
                      <h4 className="text-xs font-extrabold tracking-[.14em] text-brand-600 uppercase">Pola</h4>
                      {product.patterns.length === 0 ? (
                        <p className="text-sm text-muted">Belum ada pola.</p>
                      ) : (
                        <ul className="grid gap-2">
                          {product.patterns.map((pattern) => (
                            <li key={pattern.id} className="rounded-xl border border-line p-3">
                              {pattern.type === "image" && pattern.url ? (
                                <a href={pattern.url} target="_blank" rel="noopener noreferrer" className={cx("block rounded-lg", focusRing)}>
                                  {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase link, expires */}
                                  <img src={pattern.url} alt="Gambar pola" className="w-full rounded-lg" />
                                </a>
                              ) : (
                                <PatternView pattern={pattern} />
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        </DialogPanel>
      </Dialog>
    </section>
  );
}

function Part({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <div className="grid gap-2">
      <h4 className="text-xs font-extrabold tracking-[.14em] text-brand-600 uppercase">{title}</h4>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">Tidak ada.</p>
      ) : (
        <ul className="grid gap-1.5">
          {rows.map(([name, amount]) => (
            <li key={name} className="flex justify-between gap-3 rounded-xl bg-field px-3 py-2 text-sm">
              <span className="min-w-0 break-words">{name}</span>
              <span className="shrink-0 font-bold tabular-nums">{amount}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
