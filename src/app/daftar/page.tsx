import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Daftar" };

export default function Page() {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <RegisterForm />
    </main>
  );
}
