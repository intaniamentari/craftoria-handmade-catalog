import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { UserList } from "@/components/user-list";
import { formatWhatsapp } from "@/lib/account";
import { roleOf } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pengguna" };

export default async function Page() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (roleOf(claims?.claims) !== "admin") notFound();
  // shortcut: lists every account at once, fine for a small app; add paging past a few hundred users.
  const { data, error } = await supabase.rpc("admin_list_users");
  if (error) throw new Error(error.message);
  return (
    <>
      <PageHeading>Pengguna</PageHeading>
      <UserList
        myId={claims!.claims.sub}
        users={data.map((user) => ({ ...user, whatsapp: user.whatsapp ? formatWhatsapp(user.whatsapp) : null }))}
      />
    </>
  );
}
