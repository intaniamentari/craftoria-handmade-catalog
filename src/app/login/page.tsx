import type { Metadata } from "next";
import { Callout } from "@/components/tremor/callout";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

const notices: Record<string, { variant: "success" | "error"; title: string }> = {
  dihapus: { variant: "success", title: "Akun dan semua data Anda sudah dihapus." },
  gagal: { variant: "error", title: "Tautan tidak berlaku atau sudah dipakai. Masuk, atau daftar lagi." },
};

export default async function Page({ searchParams }: PageProps<"/login">) {
  const { akun, tautan } = await searchParams;
  const notice = notices[akun === "dihapus" ? "dihapus" : tautan === "gagal" ? "gagal" : ""];
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <LoginForm
        notice={notice && <Callout role="status" variant={notice.variant} title={notice.title} />}
        links={[
          { href: "/daftar", label: "Daftar akun baru" },
          { href: "/demo", label: "Coba demo" },
        ]}
      />
    </main>
  );
}
