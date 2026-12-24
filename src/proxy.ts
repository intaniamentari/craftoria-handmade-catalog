import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/** Pages for signed-out visitors; signed-in users are sent from them to the dashboard. */
const signedOutPages = ["/login", "/daftar", "/demo"];

/** Refreshes the login session and sends logged-out visitors to /login. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    supabaseUrl,
    supabaseKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          // Stops a CDN from caching one person's session cookie for someone else.
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  // Email links land here before there is a session; catalogs (/k/<name>) are public for everyone.
  if (path === "/auth/callback" || path.startsWith("/k/")) return response;
  const onSignedOutPage = signedOutPages.includes(path);
  const target = !data?.claims && !onSignedOutPage ? "/login" : data?.claims && onSignedOutPage ? "/" : null;
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  response.headers.forEach((value, key) => key !== "set-cookie" && redirect.headers.set(key, value));
  return redirect;
}

export const config = {
  // Icons are public: a signed-out visitor's browser tab needs them too.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon).*)"],
};
