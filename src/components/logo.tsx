import { cx } from "@/lib/utils";

/** The Craftoria mark: a yarn ball on a wine square. Same drawing as src/app/icon.svg. */
/** `px` sets a fixed size, for the generated phone icon, which cannot use classes. `light` is the blush version for the rose menu. */
export function YarnBall({ className, px, light = false }: { className?: string; px?: number; light?: boolean }) {
  const [back, front] = light ? ["#fce3e9", "#c1446a"] : ["#a00a3f", "#fdf2f6"];
  return (
    <svg viewBox="0 0 110 110" aria-hidden className={className} width={px} height={px}>
      <rect width="110" height="110" rx={light ? 30 : 26} fill={back} />
      <g transform="translate(5 5)">
        <circle cx="50" cy="50" r="28" fill={front} />
        <path
          d="M29 41 Q50 30 73 44 M26 53 Q50 42 77 56 M30 65 Q50 56 72 69 M45 23 Q34 50 47 78"
          stroke={back}
          strokeWidth="3.5"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M73 69 Q86 78 76 88" stroke={front} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Mark and name together, for the menu and the sign-in pages. */
export function Logo({ className, size = "md" }: { className?: string; size?: "md" | "lg" }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5 font-semibold text-brand-900", size === "lg" ? "text-2xl" : "text-lg", className)}>
      <YarnBall className={size === "lg" ? "size-10" : "size-8"} />
      Craftoria
    </span>
  );
}
