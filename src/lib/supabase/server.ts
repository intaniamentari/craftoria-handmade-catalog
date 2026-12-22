import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import type { Database } from "@/lib/database.types";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Server Components cannot set cookies; the proxy refreshes the session instead.
          }
        },
      },
    },
  );
}

/** The logged-in user's id. The proxy already sends logged-out visitors to /login. */
export async function currentUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) throw new Error("Not logged in");
  return { supabase, userId: id };
}

/** This site's address, for links in emails (sign-up and email change), which come back to /auth/callback. */
export async function siteOrigin() {
  const list = await headers();
  return list.get("origin") ?? `https://${list.get("host")}`;
}

/** Temporary links for private files, keyed by storage path. */
export async function signedUrls(paths: (string | null)[]) {
  const wanted = [...new Set(paths.filter((path): path is string => !!path))];
  if (!wanted.length) return {} as Record<string, string>;
  const supabase = await createClient();
  const { data } = await supabase.storage.from("files").createSignedUrls(wanted, 60 * 60);
  return Object.fromEntries((data ?? []).flatMap((item) => (item.path && item.signedUrl ? [[item.path, item.signedUrl]] : [])));
}
