"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { conflictErrors, isEmail, parseProfile, passwordErrors, type Errors } from "@/lib/account";
import { roleOf } from "@/lib/roles";
import { createClient, siteOrigin } from "@/lib/supabase/server";

export type AccountState = {
  /** Changes on every save, so the form remounts with the values that were sent. */
  attempt: number;
  values?: Record<string, string>;
  errors?: Errors;
  message?: string;
  /** Shown in green when the change went through. */
  done?: string;
};

const DEMO_MESSAGE = "Akun demo tidak bisa diubah atau dihapus. Daftar untuk membuat akun sendiri.";

async function signedIn() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { supabase, userId: data.claims.sub, email: String(data.claims.email ?? ""), demo: roleOf(data.claims) === "demo" };
}

/** Asks Supabase whether the password is right, for changes that need the owner to prove it is them. */
async function passwordIsRight(supabase: Awaited<ReturnType<typeof createClient>>, email: string, password: string) {
  if (!password) return false;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return !error;
}

export async function saveProfile(state: AccountState, formData: FormData): Promise<AccountState> {
  const { supabase, userId, demo } = await signedIn();
  const { values, data, errors } = parseProfile(formData);
  const failed = (extra: Partial<AccountState>): AccountState => ({ attempt: state.attempt + 1, values, ...extra });
  if (demo) return failed({ message: DEMO_MESSAGE });
  if (Object.keys(errors).length) return failed({ errors });

  const { data: taken } = await supabase.rpc("profile_conflicts", { p_business_name: data.business_name, p_whatsapp: data.whatsapp });
  if (taken?.length) return failed({ errors: conflictErrors(taken) });

  const { error } = await supabase.from("profiles").upsert({ id: userId, ...data });
  // Someone else may have taken the name or number between the check and the save.
  if (error) return failed({ message: error.code === "23505" ? "Nama usaha atau nomor WhatsApp baru saja dipakai akun lain." : "Profil gagal disimpan. Coba lagi." });
  revalidatePath("/", "layout");
  return { attempt: state.attempt + 1, done: "Profil usaha tersimpan." };
}

export async function changeEmail(state: AccountState, formData: FormData): Promise<AccountState> {
  const { supabase, email: current, demo } = await signedIn();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const failed = (extra: Partial<AccountState>): AccountState => ({ attempt: state.attempt + 1, values: { email }, ...extra });
  if (demo) return failed({ message: DEMO_MESSAGE });
  if (!isEmail(email)) return failed({ errors: { email: "Email tidak valid." } });
  if (email === current.toLowerCase()) return failed({ errors: { email: "Ini sudah email Anda." } });

  const { error } = await supabase.auth.updateUser({ email }, { emailRedirectTo: `${await siteOrigin()}/auth/callback` });
  if (error) return failed(error.code === "email_exists" ? { errors: { email: "Email sudah dipakai akun lain." } } : { message: "Email gagal diubah. Coba lagi sebentar lagi." });
  return { attempt: state.attempt + 1, done: `Tautan konfirmasi dikirim ke ${email}. Email berubah setelah tautan itu dibuka.` };
}

export async function changePassword(state: AccountState, formData: FormData): Promise<AccountState> {
  const { supabase, email, demo } = await signedIn();
  const password = String(formData.get("password") ?? "");
  const failed = (extra: Partial<AccountState>): AccountState => ({ attempt: state.attempt + 1, ...extra });
  if (demo) return failed({ message: DEMO_MESSAGE });
  const errors = passwordErrors(password, String(formData.get("password_repeat") ?? ""));
  if (Object.keys(errors).length) return failed({ errors });
  if (!(await passwordIsRight(supabase, email, String(formData.get("current_password") ?? ""))))
    return failed({ errors: { current_password: "Kata sandi salah." } });

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return failed(error.code === "same_password" ? { errors: { password: "Kata sandi baru harus berbeda dari yang lama." } } : { message: "Kata sandi gagal diubah. Coba lagi." });
  return { attempt: state.attempt + 1, done: "Kata sandi diubah." };
}

/** Removes every stored file of the user, then the account; all rows cascade (see delete_my_account). */
export async function deleteAccount(state: AccountState, formData: FormData): Promise<AccountState> {
  const { supabase, userId, email, demo } = await signedIn();
  const failed = (extra: Partial<AccountState>): AccountState => ({ attempt: state.attempt + 1, ...extra });
  if (demo) return failed({ message: DEMO_MESSAGE });
  if (!(await passwordIsRight(supabase, email, String(formData.get("delete_password") ?? ""))))
    return failed({ errors: { delete_password: "Kata sandi salah." } });

  // Files first: once the account is gone, nobody can sign in to remove them any more.
  const bucket = supabase.storage.from("files");
  for (let round = 0; round < 100; round++) {
    const { data: files, error } = await bucket.list(userId, { limit: 1000 });
    if (error) return failed({ message: "File gagal dihapus. Akun belum dihapus. Coba lagi." });
    if (!files.length) break;
    const { error: removeError } = await bucket.remove(files.map((file) => `${userId}/${file.name}`));
    if (removeError) return failed({ message: "File gagal dihapus. Akun belum dihapus. Coba lagi." });
  }

  const { error } = await supabase.rpc("delete_my_account");
  if (error) return failed({ message: "Akun gagal dihapus. File sudah terhapus; data lain masih ada. Coba lagi." });
  await supabase.auth.signOut();
  redirect("/login?akun=dihapus");
}
