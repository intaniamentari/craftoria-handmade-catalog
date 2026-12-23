"use server";

import { redirect } from "next/navigation";
import { conflictErrors, isEmail, parseProfile, passwordErrors, type Errors } from "@/lib/account";
import { createClient, siteOrigin } from "@/lib/supabase/server";

export async function signIn(_state: { message: string; email: string }, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { message: "Isi email dan kata sandi.", email };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const message =
      error.code === "email_not_confirmed"
        ? "Email belum dikonfirmasi. Buka tautan yang kami kirim ke email Anda."
        : error.status === 400
          ? "Email atau kata sandi salah."
          : "Gagal masuk. Coba lagi sebentar lagi.";
    return { message, email };
  }
  redirect("/");
}

/** The shared demo account. Its password stays on the server (DEMO_PASSWORD) and never reaches the page. */
export const demoEmail = async () => process.env.DEMO_EMAIL || "demo@craftoria.test";

export async function signInDemo() {
  const email = await demoEmail();
  const password = process.env.DEMO_PASSWORD;
  if (!password) {
    // Visitors see a general message; the reason goes to the server log.
    console.error("Demo login: DEMO_PASSWORD is not set on the server.");
    return { message: "Demo sedang tidak bisa dipakai. Coba lagi sebentar lagi.", email };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error(`Demo login failed for ${email}: ${error.code ?? error.message}. Check DEMO_PASSWORD.`);
    return { message: "Demo sedang tidak bisa dipakai. Coba lagi sebentar lagi.", email };
  }
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/** From the demo account straight to the sign-up form. */
export async function signOutToRegister() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/daftar");
}

export type RegisterState = { attempt: number; values?: Record<string, string>; errors?: Errors; message?: string; done?: string };

async function createAccount(state: RegisterState, formData: FormData): Promise<RegisterState & { session?: boolean }> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const profile = parseProfile(formData);
  const values = { email, ...profile.values };
  const failed = (extra: Partial<RegisterState>): RegisterState => ({ attempt: state.attempt + 1, values, ...extra });
  const errors = {
    ...(isEmail(email) ? {} : { email: "Email tidak valid." }),
    ...passwordErrors(password, String(formData.get("password_repeat") ?? "")),
    ...profile.errors,
  };
  if (Object.keys(errors).length) return failed({ errors });

  const supabase = await createClient();
  const { data: taken } = await supabase.rpc("profile_conflicts", { p_business_name: profile.data.business_name, p_whatsapp: profile.data.whatsapp });
  if (taken?.length) return failed({ errors: conflictErrors(taken) });

  // The database creates the profile from this data in the same step (create_profile_for_new_user).
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback`, data: profile.data },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") return failed({ errors: { email: "Email sudah terdaftar. Silakan masuk." } });
    if (error.code === "weak_password") return failed({ errors: { password: "Kata sandi terlalu lemah. Pakai huruf dan angka." } });
    if (error.code === "signup_disabled") return failed({ message: "Pendaftaran sedang ditutup." });
    // The profile insert failed inside sign-up: the name or number was taken just now.
    if (error.status === 500) return failed({ message: "Nama usaha atau nomor WhatsApp baru saja dipakai akun lain." });
    return failed({ message: "Pendaftaran gagal. Coba lagi sebentar lagi." });
  }
  if (data.session) return { attempt: state.attempt + 1, session: true };
  return { attempt: state.attempt + 1, done: `Hampir selesai. Buka tautan konfirmasi yang kami kirim ke ${email}, lalu masuk.` };
}

export async function signUp(state: RegisterState, formData: FormData): Promise<RegisterState> {
  const result = await createAccount(state, formData);
  if (result.session) redirect("/");
  return result;
}

/** Sign-up from inside the demo: the new account is made, the demo is signed out, and login says what to do next. */
export async function demoSignUp(state: RegisterState, formData: FormData): Promise<RegisterState> {
  const result = await createAccount(state, formData);
  if (!result.session && !result.done) return result;
  await (await createClient()).auth.signOut();
  redirect(result.session ? "/login?akun=dibuat" : "/login?akun=cek-email");
}
