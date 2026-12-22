import { RiLoader2Fill } from "@remixicon/react";

/** Shown in the content area while a page loads its data; the menu stays usable. */
export default function Loading() {
  return (
    <div role="status" className="grid min-h-[60dvh] place-items-center">
      <div className="flex items-center gap-3 text-gray-500">
        <RiLoader2Fill aria-hidden className="size-6 shrink-0 animate-spin text-brand-500" />
        <span className="text-base">Memuat...</span>
      </div>
    </div>
  );
}
