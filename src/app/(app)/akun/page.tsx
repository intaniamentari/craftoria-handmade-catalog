import type { Metadata } from "next";
import { AccountForms } from "@/components/account-forms";
import { PageHeading } from "@/components/page-heading";
import { RegisterForm } from "@/app/daftar/register-form";
import { formatWhatsapp } from "@/lib/account";
import { roleOf } from "@/lib/roles";
import { currentUserId } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Akun" };

export default async function Page() {
  const { supabase, userId } = await currentUserId();
  const [{ data: claims }, { data: profile, error }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("profiles").select("business_name, whatsapp").eq("id", userId).maybeSingle(),
  ]);
  if (error) throw new Error(error.message);
  const email = String(claims?.claims.email ?? "");
  // The shared demo account cannot be changed; its Akun page offers a real account instead.
  if (roleOf(claims?.claims) === "demo") return <RegisterForm demo />;
  return (
    <>
      <PageHeading>Akun</PageHeading>
      <AccountForms
        email={email}
        profile={profile && { business_name: profile.business_name, whatsapp: formatWhatsapp(profile.whatsapp) }}
      />
    </>
  );
}
