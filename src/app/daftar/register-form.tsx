"use client";

import Link from "next/link";
import { useActionState } from "react";
import { demoSignUp, signUp } from "@/app/login/actions";
import { FieldError } from "@/components/form-shell";
import { LoadingScreen } from "@/components/loading-screen";
import { Button } from "@/components/tremor/button";
import { Callout } from "@/components/tremor/callout";
import { Card } from "@/components/tremor/card";
import { Input } from "@/components/tremor/input";
import { Logo } from "@/components/logo";
import { Label } from "@/components/tremor/label";

const fields = [
  { name: "business_name", label: "Nama usaha", type: "text", autoComplete: "organization" },
  { name: "whatsapp", label: "Nomor WhatsApp", type: "tel", autoComplete: "tel", hint: "Contoh: 0812-3456-7890." },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "password", label: "Kata sandi", type: "password", autoComplete: "new-password", hint: "Minimal 8 karakter." },
  { name: "password_repeat", label: "Ulangi kata sandi", type: "password", autoComplete: "new-password" },
] as const;

/** demo: shown inside the demo account; after sign-up the demo is signed out and sent to login. */
export function RegisterForm({ demo = false }: { demo?: boolean }) {
  const [state, formAction, pending] = useActionState(demo ? demoSignUp : signUp, { attempt: 0 });
  if (state.done)
    return (
      <Card className="grid max-w-sm gap-4">
        <h1 className="text-2xl font-semibold text-gray-900">Cek email Anda</h1>
        <Callout variant="success" title={state.done} role="status" />
        <Link href="/login" className="text-center text-sm font-medium text-brand-600 underline-offset-4 hover:underline">
          Ke halaman masuk
        </Link>
      </Card>
    );
  return (
    <Card asChild className="grid max-w-sm gap-5">
      <form key={state.attempt} action={formAction} noValidate>
        <div>
          <Logo size="lg" />
          <h1 className="mt-4 text-xl font-semibold text-gray-900">{demo ? "Buat akun" : "Daftar akun"}</h1>
          <p className="mt-1 text-sm text-gray-500">{demo && "Setelah akun dibuat, mode demo ditutup dan Anda diarahkan ke halaman masuk. "}Nama usaha, nomor WhatsApp dan email tidak boleh sama dengan akun lain.</p>
        </div>
        {state.message && <Callout role="alert" variant="error" title={state.message} />}
        {fields.map((field) => {
          const id = `field-${field.name}`;
          const error = state.errors?.[field.name];
          const hint = "hint" in field ? field.hint : undefined;
          return (
            <div key={field.name} className="grid gap-2">
              <Label htmlFor={id} className="font-medium">
                {field.label}
              </Label>
              <Input
                id={id}
                name={field.name}
                type={field.type}
                autoComplete={field.autoComplete}
                defaultValue={field.type === "password" ? undefined : state.values?.[field.name]}
                hasError={!!error}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
              />
              {hint && !error && (
                <p id={`${id}-hint`} className="text-xs text-gray-500">
                  {hint}
                </p>
              )}
              <FieldError id={`${id}-error`} error={error} />
            </div>
          );
        })}
        <Button type="submit" isLoading={pending} loadingText="Mendaftar...">
          Daftar
        </Button>
        {!demo && (
        <p className="text-center text-sm text-gray-500">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-medium text-brand-600 underline-offset-4 hover:underline">
            Masuk
          </Link>
        </p>
        )}
        {pending && <LoadingScreen text="Mendaftarkan akun..." />}
      </form>
    </Card>
  );
}
