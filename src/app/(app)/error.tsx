"use client";

import { useEffect } from "react";
import { Button } from "@/components/tremor/button";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="grid justify-items-start gap-3">
      <h1 className="text-3xl font-bold text-gray-900">Data tidak bisa dimuat</h1>
      <p className="text-sm text-gray-500">Periksa koneksi internet, lalu coba lagi.</p>
      <Button onClick={retry}>Coba lagi</Button>
    </div>
  );
}
