"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  RiDashboardLine,
  RiFileList3Line,
  RiLayoutGridLine,
  RiMenuLine,
  RiShapesLine,
  RiStackLine,
  RiTeamLine,
  RiTruckLine,
  RiUserLine,
} from "@remixicon/react";
import { SignOutButton } from "@/components/sign-out-button";
import { cx, focusRing } from "@/lib/utils";

/** Desktop: the add button of the page that is open sits at the top of the sidebar. */
const desktopItems = [
  { href: "/", label: "Beranda", icon: RiDashboardLine, sections: ["/"] },
  { href: "/galeri", label: "Galeri produk", icon: RiLayoutGridLine, sections: ["/galeri", "/produk"] },
  { href: "/benang", label: "Benang", icon: RiStackLine, sections: ["/benang"] },
  { href: "/bahan", label: "Bahan", icon: RiShapesLine, sections: ["/bahan"] },
  { href: "/ongkir", label: "Ongkir", icon: RiTruckLine, sections: ["/ongkir"] },
  { href: "/pesanan", label: "Pesanan", icon: RiFileList3Line, sections: ["/pesanan"] },
  { href: "/akun", label: "Akun", icon: RiUserLine, sections: ["/akun"] },
];

/** An admin only manages users, so the craft pages are left out of the menu. */
const adminItems = [
  { href: "/pengguna", label: "Pengguna", icon: RiTeamLine, sections: ["/pengguna"] },
  { href: "/akun", label: "Akun", icon: RiUserLine, sections: ["/akun"] },
];

const mobileItems = [
  { href: "/", label: "Beranda", icon: RiDashboardLine, sections: ["/"] },
  { href: "/galeri", label: "Galeri", icon: RiLayoutGridLine, sections: ["/galeri", "/produk"] },
  { href: "/benang", label: "Stok", icon: RiStackLine, sections: ["/benang", "/bahan"] },
  { href: "/pesanan", label: "Pesanan", icon: RiFileList3Line, sections: ["/pesanan"] },
  { href: "/lainnya", label: "Lainnya", icon: RiMenuLine, sections: ["/lainnya", "/ongkir", "/akun"] },
];

function isInSection(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNav({ admin = false }: { admin?: boolean }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Menu utama"
      className="sticky top-0 hidden h-dvh flex-col gap-1 border-r border-gray-200 bg-gray-50 p-4 lg:flex"
    >
      <p className="px-2 pb-4 text-lg font-semibold text-gray-900">Craftoria</p>
      {(admin ? adminItems : desktopItems).map(({ href, label, icon: Icon, sections }) => {
        const active = sections.some((section) => isInSection(pathname, section));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cx(
              "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-200/50 hover:text-gray-900",
              active && "bg-brand-50 text-brand-700 hover:bg-brand-50 hover:text-brand-700",
              focusRing,
            )}
          >
            <Icon aria-hidden className={cx("size-4 shrink-0", active ? "text-brand-600" : "text-gray-500")} />
            {label}
          </Link>
        );
      })}
      <SignOutButton className="mt-auto rounded-md px-2 py-1.5 text-sm font-medium" />
    </nav>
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

/** Mobile only: the "Stok" tab covers both yarn and materials. */
export function StockTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Jenis stok" className="grid grid-cols-2 border-b border-gray-200 lg:hidden">
      {desktopItems.slice(2, 4).map(({ href, label }) => {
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
