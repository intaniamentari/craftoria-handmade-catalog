import type { Metadata } from "next";
import { Callout } from "@/components/tremor/callout";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

const notices: Record<string, { variant: "success" | "error"; title: string }> = {
  dihapus: { variant: "success", title: "Akun dan semua data Anda sudah dihapus." },
  dibuat: { variant: "success", title: "Akun sudah dibuat. Silakan masuk." },
  "cek-email": { variant: "success", title: "Akun sudah dibuat. Buka tautan konfirmasi di email Anda, lalu masuk." },
  "sesi-habis": { variant: "error", title: "Sesi Anda sudah berakhir. Silakan masuk lagi." },
  gagal: { variant: "error", title: "Tautan tidak berlaku atau sudah dipakai. Masuk, atau daftar lagi." },
};

export default async function Page({ searchParams }: PageProps<"/login">) {
  const { akun, tautan } = await searchParams;
  const notice = notices[typeof akun === "string" && akun in notices && akun !== "gagal" ? akun : tautan === "gagal" ? "gagal" : ""];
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
