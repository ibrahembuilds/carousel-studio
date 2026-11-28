import { createClient, type User } from "@supabase/supabase-js";
import { localApiPath, localUserId } from "./mode";

const user: User = {
  id: localUserId, aud: "authenticated", role: "authenticated",
  app_metadata: {}, user_metadata: {}, created_at: "1970-01-01T00:00:00.000Z",
};

// Share the app's query and upload client between the on-device and hosted workspaces.
export function createLocalClient(origin: string, fetcher?: typeof fetch, authenticated = true) {
  const client = createClient(`${origin}${localApiPath}`, "carousel-studio-local", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "X-Studio-Local": "1" }, fetch: fetcher },
  });
  if (authenticated) client.auth.getUser = async () => ({ data: { user }, error: null });
  return client;
}
