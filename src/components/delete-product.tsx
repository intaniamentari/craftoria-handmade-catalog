"use client";

import { useState, useTransition } from "react";
import { LoadingScreen } from "@/components/loading-screen";
import { RiDeleteBinLine } from "@remixicon/react";
import { deleteProduct } from "@/app/(app)/produk/actions";
import { AskSheet } from "@/components/list-parts";
import { Button } from "@/components/tremor/button";

export function DeleteProduct({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <div className="grid justify-items-start gap-2 border-t border-gray-200 pt-5">
      <Button type="button" variant="secondary" className="text-red-600" onClick={() => setOpen(true)}>
        <RiDeleteBinLine aria-hidden className="size-4 shrink-0" />
        Hapus produk
      </Button>
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <AskSheet
        open={open}
        onOpenChange={setOpen}
        title={`Hapus ${name}?`}
        text="Produk, pola dan file-nya dihapus. Stok tidak berubah. Pesanan yang sudah ada tetap menyimpan nama dan harganya."
      >
        <Button
          variant="destructive"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await deleteProduct(id);
              setError(result.message);
              setOpen(false);
            })
          }
        >
          {pending ? "Menghapus..." : "Hapus"}
        </Button>
      </AskSheet>
      {pending && <LoadingScreen text={`Menghapus ${name}...`} />}
    </div>
  );
}
