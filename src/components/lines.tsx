import { cx } from "@/lib/utils";

/**
 * Loose yarn lines behind the income card and empty cards (design system "pola garis"). Drawn wide (400×140) and scaled
 * evenly to cover the card, cropping the rest, so the dots stay round and the lines keep one thickness at any card size.
 */
export function Lines({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice" aria-hidden className={cx("absolute inset-0 size-full", className)}>
      <g fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke">
        <path d="M250 -10 C250 45 300 62 410 62" vectorEffect="non-scaling-stroke" />
        <path d="M280 -10 C280 32 320 48 410 48" vectorEffect="non-scaling-stroke" />
        <path d="M-10 98 C80 98 140 82 175 150" vectorEffect="non-scaling-stroke" />
        <path d="M300 150 C300 112 340 98 410 98" vectorEffect="non-scaling-stroke" />
      </g>
      <circle cx="262" cy="36" r="2.2" fill="currentColor" />
      <circle cx="104" cy="94" r="2.2" fill="currentColor" />
    </svg>
  );
}
