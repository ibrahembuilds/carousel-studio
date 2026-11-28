import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { supabaseKey, supabaseUrl } from "@/lib/env";
import { createLocalClient } from "@/lib/workspace/client";
import { isLocalWorkspace, isPortableWorkspace } from "@/lib/workspace/mode";
import { hasWorkspaceSession, workspaceCookie } from "@/lib/workspace/auth";
import { localTransport } from "@/lib/workspace/transport";

type CookieToSet = { name: string; value: string; options?: CookieOptions };

export async function createClient() {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host");
  if (isLocalWorkspace(host) || isPortableWorkspace()) {
    const origin = requestHeaders.get("origin");
    if (origin && origin !== `http://${host}` && origin !== `https://${host}`) {
      return createLocalClient("http://localhost", async () => Response.json({ message: "Invalid request origin." }, { status: 403 }), false);
    }
    const allowed = !isPortableWorkspace() || hasWorkspaceSession((await cookies()).get(workspaceCookie)?.value);
    return createLocalClient(`http://${host}`, (input, options) => allowed
      ? localTransport(new Request(input, options))
      : Promise.resolve(Response.json({ message: "Sign in to open this workspace." }, { status: 401 })), allowed);
  }
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl(), supabaseKey(), {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component; middleware refreshes sessions instead.
          }
        },
      },
    }
  );
}

export async function requestWorkspaceIsLocal() {
  return isLocalWorkspace((await headers()).get("host"));
}
