import { RiLogoutBoxRLine } from "@remixicon/react";
import { signOut } from "@/app/login/actions";
import { cx } from "@/lib/utils";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button type="submit" className={cx("flex w-full items-center gap-2.5 text-gray-700 hover:bg-gray-100", className)}>
        <RiLogoutBoxRLine aria-hidden className="size-5 shrink-0 text-gray-500" />
        Keluar
      </button>
    </form>
  );
}
