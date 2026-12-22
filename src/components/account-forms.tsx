"use client";

import { useActionState, useState } from "react";
import { RiDeleteBinLine } from "@remixicon/react";
import { changeEmail, changePassword, deleteAccount, saveProfile, type AccountState } from "@/app/(app)/akun/actions";
import { FieldError } from "@/components/form-shell";
import { AskSheet } from "@/components/list-parts";
import { LoadingScreen } from "@/components/loading-screen";
import { Button } from "@/components/tremor/button";
import { Callout } from "@/components/tremor/callout";
import { Card } from "@/components/tremor/card";
import { signOutToRegister } from "@/app/login/actions";
import { Input } from "@/components/tremor/input";
import { Label } from "@/components/tremor/label";

type Action = (state: AccountState, formData: FormData) => Promise<AccountState>;

function TextField({
  name,
  label,
  type = "text",
  value,
  error,
  hint,
  autoComplete,
}: {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "tel";
  value?: string;
  error?: string;
  hint?: string;
  autoComplete?: string;
}) {
  const id = `field-${name}`;
  return (
    <div className="grid content-start gap-2">
      <Label htmlFor={id} className="font-medium">
        {label}
      </Label>
      <Input
        id={id}
        name={name}
        type={type}
        defaultValue={value}
        autoComplete={autoComplete}
        inputMode={type === "tel" ? "tel" : undefined}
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
}

/** One titled card with its own form, Save button and result message. */
function Section({
  title,
  text,
  action,
  button,
  children,
}: {
  title: string;
  text: string;
  action: Action;
  button: string;
  children: (state: AccountState) => React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, { attempt: 0 });
  return (
    <Card className="p-4 lg:p-6">
      <form key={state.attempt} action={formAction} noValidate className="grid gap-4">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <p className="text-sm text-gray-500">{text}</p>
        </div>
        {state.done && <Callout variant="success" title={state.done} role="status" />}
        {state.message && <Callout variant="error" title={state.message} role="alert" />}
        <fieldset className="grid gap-4 lg:grid-cols-2">
          {children(state)}
        </fieldset>
        <div>
          <Button type="submit" isLoading={pending} loadingText="Menyimpan...">
            {button}
          </Button>
        </div>
        {pending && <LoadingScreen text="Menyimpan..." />}
      </form>
    </Card>
  );
}

export function AccountForms({
  email,
  profile,
  demo,
}: {
  email: string;
  profile: { business_name: string; whatsapp: string } | null;
  demo: boolean;
}) {
  // The shared demo account cannot be changed (the database refuses too), so it only gets the way to a real account.
  if (demo)
    return (
      <Card className="grid max-w-xl justify-items-start gap-3">
        <h2 className="text-base font-semibold text-gray-900">Ini akun demo</h2>
        <p className="text-sm text-gray-600">Akun demo dipakai bersama, jadi datanya tidak bisa diubah atau dihapus. Daftar untuk membuat akun Craftoria sendiri.</p>
        <form action={signOutToRegister}>
          <Button type="submit">Daftar akun</Button>
        </form>
      </Card>
    );
  return (
    <div className="grid max-w-3xl gap-4">
      {!profile && <Callout variant="warning" title="Lengkapi nama usaha dan nomor WhatsApp Anda." />}

      <Section title="Profil usaha" text="Nama usaha dan nomor WhatsApp tidak boleh sama dengan akun lain." action={saveProfile} button="Simpan profil">
        {(state) => (
          <>
            <TextField name="business_name" label="Nama usaha" value={state.values?.business_name ?? profile?.business_name} error={state.errors?.business_name} autoComplete="organization" />
            <TextField
              name="whatsapp"
              label="Nomor WhatsApp"
              type="tel"
              value={state.values?.whatsapp ?? profile?.whatsapp}
              error={state.errors?.whatsapp}
              hint="Contoh: 0812-3456-7890."
              autoComplete="tel"
            />
          </>
        )}
      </Section>

      <Section title="Email" text={`Email sekarang: ${email}. Email baru harus dikonfirmasi lewat tautan yang kami kirim.`} action={changeEmail} button="Ubah email">
        {(state) => <TextField name="email" label="Email baru" type="email" value={state.values?.email} error={state.errors?.email} autoComplete="email" />}
      </Section>

      <Section title="Kata sandi" text="Minimal 8 karakter." action={changePassword} button="Ubah kata sandi">
        {(state) => (
          <>
            <div className="lg:col-span-2">
              <TextField name="current_password" label="Kata sandi sekarang" type="password" error={state.errors?.current_password} autoComplete="current-password" />
            </div>
            <TextField name="password" label="Kata sandi baru" type="password" error={state.errors?.password} autoComplete="new-password" />
            <TextField name="password_repeat" label="Ulangi kata sandi baru" type="password" error={state.errors?.password_repeat} autoComplete="new-password" />
          </>
        )}
      </Section>

      <DeleteAccount />
    </div>
  );
}

function DeleteAccount() {
  const [state, formAction, pending] = useActionState(deleteAccount, { attempt: 0 });
  const [asking, setAsking] = useState(false);
  return (
    <Card className="border-red-200 p-4 lg:p-6">
      <form id="delete-account" key={state.attempt} action={formAction} noValidate className="grid gap-4" onSubmit={() => setAsking(false)}>
        <div>
          <h2 className="text-lg font-semibold text-red-700">Hapus akun</h2>
          <p className="text-sm text-gray-500">
            Akun dan semua datanya dihapus untuk selamanya: profil, benang, bahan, ongkir, produk, pola, pesanan, foto dan file. Tidak bisa dibatalkan.
          </p>
        </div>
        {state.message && <Callout variant="error" title={state.message} role="alert" />}
        <fieldset className="grid gap-4 lg:grid-cols-2">
          <TextField name="delete_password" label="Kata sandi untuk konfirmasi" type="password" error={state.errors?.delete_password} autoComplete="current-password" />
        </fieldset>
        <div>
          <Button type="button" variant="destructive" isLoading={pending} loadingText="Menghapus akun..." onClick={() => setAsking(true)}>
            <RiDeleteBinLine aria-hidden className="size-4 shrink-0" />
            Hapus akun
          </Button>
        </div>
      </form>
      <AskSheet open={asking} onOpenChange={setAsking} title="Hapus akun untuk selamanya?" text="Semua data dan file Anda dihapus dan tidak bisa dikembalikan.">
        {/* The sheet is outside the form on the page, so the button names the form it sends. */}
        <Button type="submit" form="delete-account" variant="destructive">
          Ya, hapus akun
        </Button>
      </AskSheet>
      {pending && <LoadingScreen text="Menghapus akun dan semua data..." />}
    </Card>
  );
}
