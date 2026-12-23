"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUserId } from "@/lib/supabase/server";
import { databaseErrorMessage, getResource, parseFields } from "@/lib/resources";

export type FormState = {
  /** Changes on every failed save, so the form remounts with the values that were sent. */
  attempt: number;
  values?: Record<string, string>;
  errors?: Record<string, string>;
  message?: string;
  /** Extra lines under the message. */
  lines?: string[];
  /** Saved, for a form in a pop-up, which closes instead of moving to another page. */
  done?: boolean;
};

function check(path: string, id: number | null) {
  const resource = getResource(path);
  if (!resource || (id !== null && !Number.isSafeInteger(id))) throw new Error("Unknown resource");
  return resource;
}

export async function saveResource(path: string, id: number | null, state: FormState, formData: FormData): Promise<FormState> {
  const resource = check(path, id);
  const { values, errors } = parseFields(resource.fields, formData);
  const sent = Object.fromEntries(resource.fields.map((field) => [field.name, String(formData.get(field.name) ?? "")]));
  const { supabase } = await currentUserId();
  const failed = (extra: Partial<FormState>): FormState => ({ attempt: state.attempt + 1, values: sent, ...extra });
  if (Object.keys(errors).length) return failed({ errors, message: "Periksa isian yang ditandai." });

  const table = supabase.from(resource.table);
  let result;
  if (id === null) {
    result = await table.insert(values as never).select("id");
  } else {
    result = await table.update(values as never).eq("id", id).select("id");
  }

  if (result.error) return failed({ message: databaseErrorMessage(result.error.code) });
  if (!result.data.length) {
    return failed({ message: "Data ini sudah berubah sejak halaman dibuka. Muat ulang halaman lalu coba lagi." });
  }

  revalidatePath("/", "layout");
  if (formData.get("in_dialog")) return { attempt: state.attempt + 1, done: true };
  redirect(`/${path}`);
}

export async function deleteResource(path: string, id: number) {
  const resource = check(path, id);
  const { supabase } = await currentUserId();
  const { error } = await supabase.from(resource.table).delete().eq("id", id);
  if (error) return { message: error.code === "23503" ? databaseErrorMessage(error.code) : "Gagal menghapus. Periksa koneksi lalu coba lagi." };
  revalidatePath("/", "layout");
  return { message: null };
}
