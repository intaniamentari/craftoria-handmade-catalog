import { RiLoader2Fill } from "@remixicon/react";

/** Covers the page while data is being saved or deleted, so nothing is clicked twice. */
export function LoadingScreen({ text }: { text: string }) {
  return (
    <div role="status" aria-live="assertive" className="fixed inset-0 z-[100] grid place-items-center bg-white/70 backdrop-blur-[2px]">
      <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-5 py-4 shadow-lg">
        <RiLoader2Fill aria-hidden className="size-6 shrink-0 animate-spin text-brand-500" />
        <span className="text-base font-medium text-gray-900">{text}</span>
      </div>
    </div>
  );
}
