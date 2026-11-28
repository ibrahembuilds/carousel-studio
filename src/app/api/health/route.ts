import { NextResponse } from "next/server";
import { supabaseConfigured } from "@/lib/env";
import { databaseSchemaReady } from "@/lib/supabase/readiness";
import { requestWorkspaceIsLocal } from "@/lib/supabase/server";
import { isPortableWorkspace } from "@/lib/workspace/mode";
import { workspaceStore } from "@/lib/workspace/store";
import { workspacePassword } from "@/lib/workspace/auth";

export async function GET() {
  const local = await requestWorkspaceIsLocal();
  const portable = isPortableWorkspace();
  const databaseConfigured = portable ? Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL) : local || supabaseConfigured();
  const database = databaseConfigured && (portable ? await workspaceStore().then(() => true, () => false) : await databaseSchemaReady());
  const creation = Boolean(process.env.OPENROUTER_API_KEY || process.env.ANTHROPIC_API_KEY || process.env.DEEPSEEK_API_KEY);
  const signIn = !portable || Boolean(workspacePassword());
  return NextResponse.json({
    ok: database && signIn,
    storage: portable ? "postgres" : local ? "local" : "cloud",
    services: { database, databaseConfigured, signIn, creation, research: Boolean(process.env.TAVILY_API_KEY) },
  }, { headers: { "Cache-Control": "no-store" } });
}
