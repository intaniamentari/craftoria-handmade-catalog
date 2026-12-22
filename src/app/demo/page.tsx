import type { Metadata } from "next";
import { connection } from "next/server";
import { demoEmail } from "@/app/login/actions";
import { LoginForm } from "@/app/login/login-form";
import { Callout } from "@/components/tremor/callout";

export const metadata: Metadata = { title: "Demo" };

/** Only the demo email is shown; the server signs in with DEMO_PASSWORD, so the password never reaches the browser. */
export default async function Page() {
  // Read the settings on each visit, so changing them in Vercel needs no new build.
  await connection();
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <LoginForm
        demo
        text="Coba Craftoria dengan data contoh. Tidak perlu kata sandi."
        email={await demoEmail()}
        notice={<Callout variant="neutral" title="Akun demo dipakai bersama. Data contoh bisa diubah siapa saja." />}
        links={[
          { href: "/daftar", label: "Daftar akun" },
          { href: "/login", label: "Masuk dengan akun" },
        ]}
      />
    </main>
  );
}
