import { z } from "zod";
import { canStoreProviderKeys, providerKey, storeProviderKey } from "@/lib/ai/credentials";
import { AI_PROVIDERS, providerIds } from "@/lib/ai/providers";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/workspace/auth";

const schema = z.object({ provider: z.enum(["openrouter", "anthropic", "deepseek"]),
  key: z.string().trim().min(12).max(1024).regex(/^\S+$/).nullable() });

async function signedIn() {
  const client = await createClient();
  return Boolean((await client.auth.getUser()).data.user);
}

export async function GET() {
  if (!(await signedIn())) return new Response(null, { status: 401 });
  const editable = await canStoreProviderKeys();
  const providers = await Promise.all(providerIds.map(async (id) => ({
    id, ...AI_PROVIDERS[id], configured: await providerKey(id).then(Boolean).catch(() => false),
  })));
  return Response.json({ editable, providers }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!sameOrigin(request) || !(await signedIn())) return new Response(null, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Enter a complete provider key." }, { status: 400 });
  try {
    await storeProviderKey(input.data.provider, input.data.key);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error && error.message.startsWith("Set ")
      ? error.message : "Could not update this provider key." }, { status: 400 });
  }
}
