import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";

export const createClient = () =>
  createBrowserClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);

const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

/** Uploads straight from the browser into the user's folder (FileDrop shrinks product photos first). The bucket also enforces type and size. */
// shortcut: a file uploaded in a form that is then cancelled stays in storage; add a cleanup job if storage use grows.
export async function uploadFile(file: File, userId: string, imagesOnly = false) {
  const ext = extensions[file.type];
  if (!ext || (imagesOnly && ext === "pdf")) return { error: imagesOnly ? "Foto harus JPEG, PNG atau WebP." : "File harus JPEG, PNG, WebP atau PDF." };
  if (file.size > 10 * 1024 * 1024) return { error: "Ukuran file maksimal 10 MB." };
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createClient().storage.from("files").upload(path, file);
  return error ? { error: "Upload gagal. Coba lagi." } : { path };
}
