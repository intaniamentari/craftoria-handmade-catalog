import { DemoBar } from "@/components/demo-bar";
import { DesktopNav, MobileNav } from "@/components/nav";
import { roleOf } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { data } = await (await createClient()).auth.getClaims();
  const role = roleOf(data?.claims);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[96px_minmax(0,1fr)]">
      <DesktopNav admin={role === "admin"} demo={role === "demo"} email={data?.claims.email ?? ""} />
      <main className="grid min-w-0 grid-cols-1 content-start gap-5 p-4 pb-24 lg:px-[34px] lg:py-[30px]">
        {role === "demo" && <DemoBar />}
        {children}
      </main>
      <MobileNav admin={role === "admin"} />
    </div>
  );
}
