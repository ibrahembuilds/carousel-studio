import { createBrowserClient } from "@supabase/ssr";
import { AuthSessionMissingError } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "@/lib/env";
import { createLocalClient } from "@/lib/workspace/client";
import { isLocalWorkspace, isPortableWorkspace } from "@/lib/workspace/mode";

let localClient: ReturnType<typeof createLocalClient> | undefined;

export function createClient() {
  if (typeof window !== "undefined" && (isLocalWorkspace(window.location.host) || isPortableWorkspace())) {
    if (isPortableWorkspace() && !localClient) {
      localClient = createLocalClient(window.location.origin);
      localClient.auth.getUser = withWorkspaceSession(localClient.auth.getUser.bind(localClient.auth));
    }
    return localClient ??= createLocalClient(window.location.origin);
  }
  return createBrowserClient(supabaseUrl(), supabaseKey());
}

function withWorkspaceSession(getUser: ReturnType<typeof createLocalClient>["auth"]["getUser"]): typeof getUser {
  return async () => {
    const response = await fetch("/api/workspace/session", { cache: "no-store" }).catch(() => null);
    if (response?.ok) return getUser();
    return { data: { user: null }, error: new AuthSessionMissingError() };
  };
}
