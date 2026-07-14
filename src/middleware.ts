import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/env";

type CookieToSet = { name: string; value: string; options?: CookieOptions };

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/editor",
  "/templates",
  "/brand",
  "/publish",
  "/analytics",
  "/settings",
  "/new",
  "/onboarding",
  "/copywriter",
];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Not configured yet → send everything except /setup to the setup guide.
  if (!supabaseConfigured()) {
    if (request.nextUrl.pathname === "/setup") return response;
    const redirect = request.nextUrl.clone();
    redirect.pathname = "/setup";
    redirect.search = "";
    return NextResponse.redirect(redirect);
  }

  const supabase = createServerClient(supabaseUrl(), supabaseKey(), {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((p) => path.startsWith(p));

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  if (user && (path === "/login" || path === "/signup")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // skip Next internals, API routes (they check auth themselves), and static files
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|.*\\..*).*)"],
};
