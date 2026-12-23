"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition, type SVGProps } from "react";
import {
  RiLogoutBoxRLine,
  RiMenuLine,
  RiShapesLine,
  RiTeamLine,
  RiTruckLine,
  RiUserAddLine,
  RiUserLine,
} from "@remixicon/react";
import { signOut } from "@/app/login/actions";
import { YarnBall } from "@/components/logo";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/tremor/dropdown-menu";
import { SignOutButton } from "@/components/sign-out-button";
import { cx, focusRing } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: typeof RiUserLine | typeof HomeIcon; sections: string[] };

/* Line icons from the design sample (docs/design-sample.html), 2px strokes like the Remix icons beside them. */
const outline = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2 } as const;
const HomeIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...outline} strokeLinejoin="round" {...props}><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /></svg>
);
const OrderIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...outline} strokeLinejoin="round" {...props}><path d="M6 3h9l3 3v15H6z" /><path d="M9 10h6M9 14h6" /></svg>
);
const GalleryIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...outline} {...props}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" />
  </svg>
);
const YarnIcon = (props: SVGProps<SVGSVGElement>) => (
  <svg {...outline} strokeLinecap="round" {...props}><circle cx="12" cy="12" r="8" /><path d="M6 9c4-2 8-1 12 1M5 13c5-2 9-1 14 1M10 4c-2 5-2 11 1 16" /></svg>
);

/** Desktop menu: a rose icon rail (design system). Groups are split by a thin line; Akun is in the profile menu at the bottom. */
type NavGroup = { title?: string; items: NavItem[] };

const desktopGroups: NavGroup[] = [
  {
    items: [
      { href: "/", label: "Beranda", icon: HomeIcon, sections: ["/"] },
      { href: "/pesanan", label: "Pesanan", icon: OrderIcon, sections: ["/pesanan"] },
      { href: "/galeri", label: "Galeri produk", icon: GalleryIcon, sections: ["/galeri", "/produk"] },
    ],
  },
  {
    title: "Bahan & pengiriman",
    items: [
      { href: "/benang", label: "Benang", icon: YarnIcon, sections: ["/benang"] },
      { href: "/bahan", label: "Bahan", icon: RiShapesLine, sections: ["/bahan"] },
      { href: "/ongkir", label: "Ongkir", icon: RiTruckLine, sections: ["/ongkir"] },
    ],
  },
];

/** An admin only manages users, so the craft pages are left out of the menu. */
const adminGroups: NavGroup[] = [{ items: [{ href: "/pengguna", label: "Pengguna", icon: RiTeamLine, sections: ["/pengguna"] }] }];

/** Mobile bar for an admin; on desktop Akun and Keluar are in the profile menu. */
const adminItems: NavItem[] = [...adminGroups[0].items, { href: "/akun", label: "Akun", icon: RiUserLine, sections: ["/akun"] }];

const stockItems = desktopGroups[1].items.slice(0, 2);

const mobileItems = [
  { href: "/", label: "Beranda", icon: HomeIcon, sections: ["/"] },
  { href: "/galeri", label: "Galeri", icon: GalleryIcon, sections: ["/galeri", "/produk"] },
  { href: "/benang", label: "Bahan", icon: YarnIcon, sections: ["/benang", "/bahan"] },
  { href: "/pesanan", label: "Pesanan", icon: OrderIcon, sections: ["/pesanan"] },
  { href: "/lainnya", label: "Lainnya", icon: RiMenuLine, sections: ["/lainnya", "/ongkir", "/akun"] },
];

function isInSection(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/** Name shown next to a rail icon on hover and keyboard focus; the link itself carries the same name for screen readers. */
const railLabel =
  "pointer-events-none absolute left-full z-20 ml-3 rounded-lg bg-ink px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100";

const railItem = (active: boolean) =>
  cx(
    "group relative grid size-12 place-items-center rounded-2xl text-white transition hover:bg-white/15",
    active && "bg-white text-brand-500 shadow-[0_6px_14px_rgba(59,42,48,.18)] hover:bg-white",
    focusRing,
  );

export function DesktopNav({ admin = false, demo = false, email }: { admin?: boolean; demo?: boolean; email: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu utama" className="sticky top-0 z-30 hidden h-[calc(100dvh/var(--zoom,1))] py-[18px] pl-[18px] lg:block">
      <div className="flex h-full flex-col items-center gap-3.5 rounded-[26px] bg-brand-500 py-[22px]">
        <Link href="/" aria-label="Craftoria, ke beranda" className={cx("mb-4 rounded-[14px]", focusRing)}>
          <YarnBall light className="size-11" />
        </Link>
        {(admin ? adminGroups : desktopGroups).map((group, index) => (
          <ul key={index} className={cx("grid gap-3.5", index > 0 && "border-t border-white/25 pt-3.5")} aria-label={group.title}>
            {group.items.map(({ href, label, icon: Icon, sections }) => {
              const active = sections.some((section) => isInSection(pathname, section));
              return (
                <li key={href}>
                  <Link href={href} aria-label={label} aria-current={active ? "page" : undefined} className={railItem(active)}>
                    <Icon aria-hidden className="size-[22px]" />
                    <span aria-hidden className={railLabel}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
        <span className="flex-1" />
        <ProfileMenu email={email} demo={demo} active={isInSection(pathname, "/akun")} />
      </div>
    </nav>
  );
}

/** Bottom of the rail: Akun and Keluar in a menu that opens to the right. */
function ProfileMenu({ email, demo, active }: { email: string; demo: boolean; active: boolean }) {
  const router = useRouter();
  const [leaving, startLeaving] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`Menu akun ${email}`} className={cx(railItem(active), "data-[state=open]:bg-white/15")}>
          <RiUserLine aria-hidden className="size-[22px]" />
          <span aria-hidden className={railLabel}>Akun</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" sideOffset={12}>
        <DropdownMenuLabel className="max-w-64 truncate">{email}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => router.push("/akun")}>
          {demo ? <RiUserAddLine aria-hidden className="mr-2 size-4 shrink-0 text-gray-500" /> : <RiUserLine aria-hidden className="mr-2 size-4 shrink-0 text-gray-500" />}
          {demo ? "Buat akun" : "Akun"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={leaving} onSelect={() => startLeaving(() => signOut())}>
          <RiLogoutBoxRLine aria-hidden className="mr-2 size-4 shrink-0 text-gray-500" />
          {leaving ? "Keluar..." : "Keluar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MobileNav({ admin = false }: { admin?: boolean }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Menu utama"
      className={cx("fixed inset-x-0 bottom-0 z-10 grid border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden", admin ? "grid-cols-3" : "grid-cols-5")}
    >
      {(admin ? adminItems : mobileItems).map(({ href, label, icon: Icon, sections }) => {
        const active = sections.some((section) => isInSection(pathname, section));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-gray-500",
              active && "font-medium text-brand-600",
            )}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        );
      })}
      {/* An admin has no Lainnya page, so signing out sits in the bar. */}
      {admin && <SignOutButton className="min-h-14 flex-col justify-center gap-0.5 text-xs text-gray-500 hover:bg-transparent" />}
    </nav>
  );
}

/** Mobile only: the "Bahan" tab covers both yarn and materials. */
export function StockTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Jenis bahan" className="grid grid-cols-2 border-b border-gray-200 lg:hidden">
      {stockItems.map(({ href, label }) => {
        const active = isInSection(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "-mb-px grid min-h-11 place-content-center border-b-2 border-transparent text-sm font-medium text-gray-500",
              active && "border-brand-500 text-brand-600",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
