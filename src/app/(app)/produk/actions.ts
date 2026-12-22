"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/(app)/resource-actions";
import { parseProductForm, productFields } from "@/lib/products";
import { currentUserId } from "@/lib/supabase/server";

const errorText: Record<string, string> = {
  YARN_REQUIRED: "Pilih minimal 1 benang.",
  PRODUCT_NOT_FOUND: "Produk ini sudah tidak ada.",
};

export async function saveProduct(id: number | null, state: FormState, formData: FormData): Promise<FormState> {
  if (id !== null && !Number.isSafeInteger(id)) throw new Error("Bad id");
  const { supabase, userId } = await currentUserId();
  const parsed = parseProductForm(formData, userId);
  const sent = Object.fromEntries(productFields.map((field) => [field.name, String(formData.get(field.name) ?? "")]));
  const failed = (extra: Partial<FormState>): FormState => ({ attempt: state.attempt + 1, values: sent, ...extra });
  if (Object.keys(parsed.errors).length) return failed({ errors: parsed.errors, message: "Periksa isian yang ditandai." });

  const v = parsed.values;
  const { data, error } = await supabase.rpc("save_product", {
    p_id: id as number,
    p_name: v.name as string,
    p_image: parsed.image as string,
    p_processing_time: v.processing_time as number,
    p_hour_rate: v.hour_rate as number,
    p_percentage_profit: v.percentage_profit as number,
    p_yarns: parsed.yarns,
    p_materials: parsed.materials,
    p_new_patterns: parsed.newPatterns,
    p_removed_patterns: parsed.removedPatterns,
  });
  if (error) {
    // 42501: a chosen yarn or material is not the user's (or was deleted meanwhile).
    const message = errorText[error.message] ?? (error.code === "42501" || error.code === "23503" ? "Benang atau bahan yang dipilih sudah tidak ada. Muat ulang halaman." : "Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    return failed({ message });
  }

  const removed = (data as unknown as { removed_files: string[] }).removed_files;
  if (removed.length) await supabase.storage.from("files").remove(removed);
  revalidatePath("/", "layout");
  redirect("/galeri");
}

export async function deleteProduct(id: number) {
  if (!Number.isSafeInteger(id)) throw new Error("Bad id");
  const { supabase } = await currentUserId();
  const { data: product } = await supabase.from("products").select("image, patterns(type, pattern)").eq("id", id).maybeSingle();
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return { message: "Gagal menghapus. Periksa koneksi lalu coba lagi." };

  const files = [product?.image, ...(product?.patterns ?? []).filter((p) => p.type === "image" || p.type === "pdf").map((p) => p.pattern)];
  const paths = files.filter((path): path is string => !!path);
  if (paths.length) await supabase.storage.from("files").remove(paths);
  revalidatePath("/", "layout");
  redirect("/galeri");
}
