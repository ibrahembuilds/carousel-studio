"use client";

import { useEffect, useState } from "react";
import { Loader2, Route } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AI_TASKS, DEFAULT_ROUTING, type AiTask } from "@/lib/ai/routing";

type Model = { id: string; name: string; imageOutput: boolean };

export default function SettingsPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai/models")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Failed to load models");
        setModels(d.models ?? []);
      })
      .catch((e) => setModelsError(String(e instanceof Error ? e.message : e)));

    createClient()
      .from("model_routing")
      .select("task, model")
      .then(({ data }) => {
        const map: Record<string, string> = {};
        for (const row of data ?? []) map[row.task] = row.model;
        setOverrides(map);
      });
  }, []);

  async function save() {
    setBusy(true);
    setSaved(false);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    for (const task of Object.keys(DEFAULT_ROUTING) as AiTask[]) {
      const value = overrides[task]?.trim();
      if (value) {
        await supabase
          .from("model_routing")
          .upsert({ user_id: user.id, task, model: value }, { onConflict: "user_id,task" });
      } else {
        await supabase.from("model_routing").delete().eq("user_id", user.id).eq("task", task);
      }
    }
    setBusy(false);
    setSaved(true);
  }

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <div className="mt-6 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6">
        <div className="mb-1 flex items-center gap-2 font-medium">
          <Route size={16} className="text-indigo-400" /> AI model routing
        </div>
        <p className="mb-5 text-sm text-neutral-500">
          Auto mode routes each task to a sensible default. Override any task with any
          OpenRouter model ID — {models.length > 0 ? `${models.length} models available` : "loading model list…"}.
        </p>
        {modelsError && (
          <p className="mb-4 text-sm text-amber-400">
            Could not load the model list ({modelsError}). You can still type model IDs manually.
          </p>
        )}

        <div className="space-y-4">
          {AI_TASKS.map((t) => (
            <div key={t.id}>
              <label className="mb-1 block text-sm font-medium">{t.label}</label>
              <input
                className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-indigo-500"
                list={t.id === "image" ? "image-models" : "text-models"}
                placeholder={`Auto — ${DEFAULT_ROUTING[t.id]}`}
                value={overrides[t.id] ?? ""}
                onChange={(e) => setOverrides({ ...overrides, [t.id]: e.target.value })}
              />
              <p className="mt-1 text-xs text-neutral-500">{t.hint}</p>
            </div>
          ))}
        </div>

        <datalist id="text-models">
          {models.filter((m) => !m.imageOutput).map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </datalist>
        <datalist id="image-models">
          {models.filter((m) => m.imageOutput).map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </datalist>

        <div className="mt-6 flex items-center gap-3">
          <button
            onClick={save}
            disabled={busy}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {busy && <Loader2 size={14} className="animate-spin" />} Save routing
          </button>
          {saved && <span className="text-sm text-emerald-400">Saved ✓</span>}
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6 text-sm text-neutral-500">
        <p>
          Your OpenRouter API key is configured server-side in <code className="text-neutral-300">.env.local</code>{" "}
          (<code className="text-neutral-300">OPENROUTER_API_KEY</code>) and is never sent to the browser.
        </p>
      </div>
    </div>
  );
}
