import Link from "next/link";
import { AlertTriangle, CheckCircle2, Circle, Database, ExternalLink, Sparkles } from "lucide-react";
import { supabaseConfigured, supabaseUrl } from "@/lib/env";
import { databaseSchemaReady } from "@/lib/supabase/readiness";
import { requestWorkspaceIsLocal } from "@/lib/supabase/server";
import { workspaceDirectory } from "@/lib/workspace/disk";
import { isPortableWorkspace } from "@/lib/workspace/mode";
import { workspacePassword } from "@/lib/workspace/auth";
import { workspaceStore } from "@/lib/workspace/store";

export const dynamic = "force-dynamic";

function Check({ ok }: { ok: boolean }) {
  return ok ? <CheckCircle2 size={19} className="shrink-0 text-emerald-400" /> : <Circle size={19} className="shrink-0 text-neutral-600" />;
}

export default async function SetupPage() {
  if (await requestWorkspaceIsLocal()) {
    const ready = await databaseSchemaReady();
    return <main className="mx-auto grid min-h-dvh max-w-2xl content-center gap-4 px-6">
      <h1 className="text-3xl font-semibold">Local workspace</h1>
      <p>{ready ? "Projects and images are saved to this folder." : "Studio could not open the data folder. Check that it is writable and restart the app."}</p>
      <code className="break-all rounded-lg border border-[var(--studio-line)] bg-[var(--studio-soft)] p-3 text-sm">{workspaceDirectory()}</code>
      <p className="text-sm">Add an API key in <Link className="underline" href="/settings">Settings</Link> to generate with AI. Templates, manual editing and exports work right away.</p>
      <Link className="w-fit font-semibold underline" href="/dashboard">Open workspace</Link>
    </main>;
  }
  if (isPortableWorkspace()) {
    const database = await workspaceStore().then(() => true, () => false);
    const signIn = Boolean(workspacePassword());
    const encryption = (process.env.STUDIO_SECRET?.length ?? 0) >= 24;
    return <main className="mx-auto grid min-h-dvh max-w-2xl content-center gap-4 px-6">
      <h1 className="text-3xl font-semibold">Hosted workspace setup</h1>
      <div className="flex gap-3"><Check ok={database} /><p>{database ? "Neon Postgres is ready." : "Connect Neon and add a valid DATABASE_URL to this deployment."}</p></div>
      <div className="flex gap-3"><Check ok={signIn} /><p>{signIn ? "Workspace password is set." : "Set STUDIO_PASSWORD to a generated password of at least 24 characters."}</p></div>
      <div className="flex gap-3"><Check ok={encryption} /><p>{encryption ? "API key encryption is ready." : "Set a separate STUDIO_SECRET to save provider keys from the app."}</p></div>
      <div className="flex gap-4"><Link className="underline" href="/login">Open workspace</Link><Link className="underline" href="/deploy">Deployment options</Link></div>
    </main>;
  }
  const hasSupabase = supabaseConfigured();
  const hasSchema = hasSupabase && await databaseSchemaReady();
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);
  const projectRef = (() => { try { return new URL(supabaseUrl()).hostname.split(".")[0]; } catch { return ""; } })();
  const sqlEditorUrl = projectRef ? `https://supabase.com/dashboard/project/${projectRef}/sql/new` : "https://supabase.com/dashboard";
  const ready = hasSupabase && hasSchema && hasOpenRouter;

  return <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 py-12 text-neutral-100">
    <div className="w-full max-w-2xl">
      <Link href="/" className="mb-6 flex items-center gap-2 text-lg font-bold text-white"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600"><Sparkles size={16} /></span>Carousel Studio setup</Link>

      {!hasSchema && hasSupabase && <div className="mb-4 flex gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
        <AlertTriangle size={20} className="shrink-0 text-amber-400" />
        <div><strong className="block text-white">Database schema is missing</strong><p className="mt-1 text-amber-100/70">The Supabase connection works, but the application tables have not been created. This is why the app opens but its tools do not work.</p></div>
      </div>}

      <div className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 text-sm">
        <div className="flex gap-3 rounded-xl border border-neutral-800 p-4"><Check ok={hasSupabase} /><div><div className="font-medium text-white">Supabase connection</div><p className="mt-1 text-neutral-400">{hasSupabase ? "Project URL and public key are configured and reachable." : "Add the project URL and publishable key to .env.local."}</p></div></div>

        <div className="flex gap-3 rounded-xl border border-neutral-800 p-4"><Check ok={hasSchema} /><div className="min-w-0 flex-1"><div className="font-medium text-white">Application database tables</div>{hasSchema ? <p className="mt-1 text-neutral-400">The Carousel Studio schema is installed.</p> : <><p className="mt-1 text-neutral-400">In the SQL Editor, run <code>supabase/migrations/0001_init.sql</code> first, then run <code>supabase/migrations/0002_signature.sql</code>.</p><a href={sqlEditorUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 font-medium text-white hover:bg-indigo-500"><Database size={15} /> Open this project&apos;s SQL Editor <ExternalLink size={13} /></a></>}</div></div>

        <div className="flex gap-3 rounded-xl border border-neutral-800 p-4"><Check ok={hasOpenRouter} /><div><div className="font-medium text-white">OpenRouter AI key</div><p className="mt-1 text-neutral-400">{hasOpenRouter ? "The AI key is configured." : "Add OPENROUTER_API_KEY to .env.local, then restart the app."}</p></div></div>

        {ready ? <div className="rounded-xl bg-emerald-500/10 p-4 text-emerald-300"><strong>Everything is ready.</strong> <Link href="/dashboard" className="underline">Open the dashboard</Link>.</div> : <p className="text-neutral-500">After completing the unchecked item, refresh this page. The status is tested live.</p>}
      </div>
    </div>
  </main>;
}
