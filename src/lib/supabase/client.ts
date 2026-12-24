import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { supabaseKey, supabaseUrl } from "./env";

export const createClient = () =>
  createBrowserClient<Database>(supabaseUrl, supabaseKey);

const extensions: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

/** Uploads straight from the browser into the user's folder (FileDrop shrinks product photos first). The bucket also enforces type and size. */
// shortcut: a file uploaded in a form that is then cancelled stays in storage; add a cleanup job if storage use grows.
/** Upload limits in MB: photos are shrunk after picking, pattern files are stored as they are (most pattern PDFs are 0.5–3 MB). */
export const MAX_MB = { photo: 10, pattern: 5 };

export async function uploadFile(file: File, userId: string, imagesOnly = false) {
  const ext = extensions[file.type];
  if (!ext || (imagesOnly && ext === "pdf")) return { error: imagesOnly ? "Foto harus JPEG, PNG atau WebP." : "File harus JPEG, PNG, WebP atau PDF." };
  const maxMb = imagesOnly ? MAX_MB.photo : MAX_MB.pattern;
  if (file.size > maxMb * 1024 * 1024) return { error: `Ukuran file maksimal ${maxMb} MB.` };
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createClient().storage.from("files").upload(path, file);
  return error ? { error: "Upload gagal. Coba lagi." } : { path };
}
