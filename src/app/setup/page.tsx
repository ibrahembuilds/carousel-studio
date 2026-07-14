import { CheckCircle2, Circle, Sparkles } from "lucide-react";
import { supabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

function Check({ ok }: { ok: boolean }) {
  return ok ? (
    <CheckCircle2 size={18} className="shrink-0 text-emerald-400" />
  ) : (
    <Circle size={18} className="shrink-0 text-neutral-600" />
  );
}

export default function SetupPage() {
  const hasSupabase = supabaseConfigured();
  const hasOpenRouter = Boolean(process.env.OPENROUTER_API_KEY);

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 py-12 text-neutral-100">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center gap-2 text-lg font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
            <Sparkles size={16} />
          </span>
          Carousel Studio — first-time setup
        </div>

        <div className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 text-sm leading-relaxed">
          <p className="text-neutral-300">
            Almost there — the app needs two free accounts connected via{" "}
            <code className="rounded bg-neutral-800 px-1.5 py-0.5">.env.local</code>{" "}
            (already created in your project folder).
          </p>

          <div className="flex gap-3 rounded-xl border border-neutral-800 p-4">
            <Check ok={hasSupabase} />
            <div>
              <div className="font-medium text-white">1. Supabase (database + accounts)</div>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-neutral-400">
                <li>
                  Create a free project at{" "}
                  <a href="https://supabase.com/dashboard" className="text-indigo-400 underline" target="_blank">
                    supabase.com/dashboard
                  </a>
                </li>
                <li>
                  Open <strong>SQL Editor</strong>, paste the whole file{" "}
                  <code className="rounded bg-neutral-800 px-1.5 py-0.5">supabase/migrations/0001_init.sql</code>, and Run it
                </li>
                <li>
                  Go to <strong>Settings → API</strong> and copy the <em>Project URL</em> and{" "}
                  <em>anon public</em> key into{" "}
                  <code className="rounded bg-neutral-800 px-1.5 py-0.5">.env.local</code>
                </li>
                <li>
                  (Recommended) <strong>Authentication → Settings</strong>: turn off “Confirm email” for easy local testing
                </li>
              </ol>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl border border-neutral-800 p-4">
            <Check ok={hasOpenRouter} />
            <div>
              <div className="font-medium text-white">2. OpenRouter (all AI models, one key)</div>
              <p className="mt-1.5 text-neutral-400">
                Create a key at{" "}
                <a href="https://openrouter.ai/keys" className="text-indigo-400 underline" target="_blank">
                  openrouter.ai/keys
                </a>
                , add a few dollars of credit, and put it in{" "}
                <code className="rounded bg-neutral-800 px-1.5 py-0.5">.env.local</code> as{" "}
                <code className="rounded bg-neutral-800 px-1.5 py-0.5">OPENROUTER_API_KEY</code>.
              </p>
            </div>
          </div>

          <p className="text-neutral-400">
            Then <strong className="text-white">stop and restart</strong>{" "}
            <code className="rounded bg-neutral-800 px-1.5 py-0.5">npm run dev</code> (env
            changes need a restart) and refresh this page — it will take you to the app.
          </p>
        </div>
      </div>
    </main>
  );
}
