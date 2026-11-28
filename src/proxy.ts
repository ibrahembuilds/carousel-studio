import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/env";
import { authDestination } from "@/lib/authDestination";
import { isLocalWorkspace, isPortableWorkspace } from "@/lib/workspace/mode";
import { hasWorkspaceSession, workspaceCookie } from "@/lib/workspace/auth";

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

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const path = request.nextUrl.pathname;
  if (["/", "/try", "/examples", "/deploy", "/connect"].includes(path)) return response;
  if (isPortableWorkspace()) {
    const signedIn = hasWorkspaceSession(request.cookies.get(workspaceCookie)?.value);
    if (path === "/signup") {
      const url = request.nextUrl.clone(); url.pathname = "/login";
      return NextResponse.redirect(url);
    }
    if (!signedIn && (PROTECTED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`)) || path === "/start")) {
      const url = request.nextUrl.clone(); url.pathname = "/login"; url.search = "";
      url.searchParams.set("next", path + request.nextUrl.search);
      return NextResponse.redirect(url);
    }
    if (signedIn && path === "/login") return NextResponse.redirect(new URL(authDestination(request.nextUrl.searchParams.get("next")), request.url));
    return response;
  }
  if (isLocalWorkspace(request.headers.get("host"))) {
    if (path === "/login" || path === "/signup" || path === "/auth/callback") {
      return NextResponse.redirect(new URL(authDestination(request.nextUrl.searchParams.get("next")), request.url));
    }
    return response;
  }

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

  const isProtected = PROTECTED_PREFIXES.some((p) => path.startsWith(p));

  const starting = path === "/start";
  if (!user && (isProtected || starting)) {
    const url = request.nextUrl.clone();
    url.pathname = starting ? "/signup" : "/login";
    url.search = "";
    url.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(url);
  }

  if (user && (path === "/login" || path === "/signup")) {
    const dest = authDestination(request.nextUrl.searchParams.get("next"));
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return response;
}

export const config = {
  // skip Next internals, API routes (they check auth themselves), and static files
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api/|.*\\..*).*)"],
};
