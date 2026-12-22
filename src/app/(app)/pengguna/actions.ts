"use server";

import { revalidatePath } from "next/cache";
import { parseProfile } from "@/lib/account";
import type { AccountState } from "@/app/(app)/akun/actions";
import { roleOf } from "@/lib/roles";
import { createClient } from "@/lib/supabase/server";

const NOT_ADMIN = "Hanya admin yang bisa mengelola pengguna.";

/** The database checks the role again in every admin_* function; this only gives a clear message early. */
async function admin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, ok: roleOf(data?.claims) === "admin" };
}

export async function adminSaveProfile(userId: string, state: AccountState, formData: FormData): Promise<AccountState> {
  const { supabase, ok } = await admin();
  const { values, data, errors } = parseProfile(formData);
  const failed = (extra: Partial<AccountState>): AccountState => ({ attempt: state.attempt + 1, values, ...extra });
  if (!ok) return failed({ message: NOT_ADMIN });
  if (Object.keys(errors).length) return failed({ errors });

  const { error } = await supabase.rpc("admin_save_profile", { p_user: userId, p_business_name: data.business_name, p_whatsapp: data.whatsapp });
  if (error)
    return failed({
      message:
        error.code === "23505"
          ? "Nama usaha atau nomor WhatsApp sudah dipakai akun lain."
          : error.message === "DEMO_LOCKED"
            ? "Akun demo tidak bisa diubah."
            : "Profil gagal disimpan. Coba lagi.",
    });
  revalidatePath("/pengguna");
  return { attempt: state.attempt + 1, done: "Profil tersimpan." };
}

/** Removes the user's files, then the account and all its rows (see admin_delete_user). */
export async function adminDeleteUser(userId: string): Promise<{ message: string | null }> {
  const { supabase, ok } = await admin();
  if (!ok) return { message: NOT_ADMIN };

  // Files first, like deleting your own account: once the account is gone nothing points to them.
  const bucket = supabase.storage.from("files");
  for (let round = 0; round < 100; round++) {
    const { data: files, error } = await bucket.list(userId, { limit: 1000 });
    if (error) return { message: "File gagal dihapus. Akun belum dihapus. Coba lagi." };
    if (!files.length) break;
    const { error: removeError } = await bucket.remove(files.map((file) => `${userId}/${file.name}`));
    if (removeError) return { message: "File gagal dihapus. Akun belum dihapus. Coba lagi." };
  }

  const { error } = await supabase.rpc("admin_delete_user", { p_user: userId });
  if (error)
    return {
      message:
        error.message === "DEMO_LOCKED"
          ? "Akun demo tidak bisa dihapus."
          : error.message === "CANNOT_DELETE_SELF"
            ? "Akun Anda sendiri tidak bisa dihapus dari sini."
            : "Akun gagal dihapus. Coba lagi.",
    };
  revalidatePath("/pengguna");
  return { message: null };
}
