import type { Metadata } from "next";
import Link from "next/link";
import { RiArrowRightSLine, RiTruckLine, RiUserAddLine, RiUserLine } from "@remixicon/react";
import { PageHeading } from "@/components/page-heading";
import { SignOutButton } from "@/components/sign-out-button";
import { roleOf } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Lainnya" };

export default async function Page() {
  const { data } = await (await createClient()).auth.getClaims();
  const demo = roleOf(data?.claims) === "demo";
  const AccountIcon = demo ? RiUserAddLine : RiUserLine;
  return (
    <>
      <PageHeading>Lainnya</PageHeading>
      <Link href="/ongkir" className="flex min-h-14 items-center gap-3 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-900 shadow-xs hover:bg-gray-50">
        <RiTruckLine aria-hidden className="size-5 text-gray-500" />
        Ongkir
        <RiArrowRightSLine aria-hidden className="ml-auto size-5 text-gray-400" />
      </Link>
      <Link href="/akun" className="flex min-h-14 items-center gap-3 rounded-lg border border-gray-200 px-4 text-sm font-medium text-gray-900 shadow-xs hover:bg-gray-50">
        <AccountIcon aria-hidden className="size-5 text-gray-500" />
        {demo ? "Buat akun" : "Akun"}
        <RiArrowRightSLine aria-hidden className="ml-auto size-5 text-gray-400" />
      </Link>
      <SignOutButton className="min-h-14 rounded-lg border border-gray-200 px-4 text-sm font-medium shadow-xs" />
    </>
  );
}
