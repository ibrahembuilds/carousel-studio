"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Route } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AI_TASKS, type AiTask } from "@/lib/ai/routing-options";
import { AI_PROVIDERS, providerOf, type Provider } from "@/lib/ai/providers";

type Model = { id: string; name: string; imageOutput: boolean };
type KeyStatus = { id: Provider; name: string; configured: boolean; keyName: string };

export function ModelRoutingCard() {
  const [models, setModels] = useState<Model[] | null>(null);
  const [routing, setRouting] = useState<Partial<Record<AiTask, string>>>({});
  const [saving, setSaving] = useState<AiTask | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [providers, setProviders] = useState<KeyStatus[]>([]);
  const [editable, setEditable] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<Provider>("openrouter");
  const [key, setKey] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [notice, setNotice] = useState("");

  const refreshModels = useCallback(async () => {
    const [keys, available] = await Promise.all([
      fetch("/api/ai/providers", { cache: "no-store" }).then((res) => res.json()).catch(() => null),
      fetch("/api/ai/models", { cache: "no-store" }).then((res) => res.json()).catch(() => null),
    ]);
    if (keys?.providers) { setProviders(keys.providers); setEditable(keys.editable); }
    setModels(available?.models ?? []);
    setError(available?.warnings?.length ? available.warnings.join(" ") : available?.models ? null : "Could not load the model list.");
  }, []);

  useEffect(() => {
    let alive = true;
    void refreshModels();
    createClient().from("model_routing").select("task, model").then(({ data }) => {
      if (alive && data) setRouting(Object.fromEntries(data.map((row) => [row.task, row.model])));
    });
    return () => { alive = false; };
  }, [refreshModels]);

  async function updateKey(value: string | null) {
    setSavingKey(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch("/api/ai/providers", { method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: selectedProvider, key: value }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Could not save the key.");
      setKey("");
      setNotice(value ? "Provider key saved." : "Saved key removed.");
      await refreshModels();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the key.");
    } finally { setSavingKey(false); }
  }

  async function update(task: AiTask, model: string) {
    setSaving(task); setError(null);
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSaving(null); return; }
    const { error: writeError } = model
      ? await supabase.from("model_routing").upsert({ user_id: user.id, task, model })
      : await supabase.from("model_routing").delete().eq("user_id", user.id).eq("task", task);
    if (writeError) setError(writeError.message);
    else setRouting((prev) => ({ ...prev, [task]: model || undefined }));
    setSaving(null);
  }

  return (
    <section className="settings-card settings-routing">
      <div className="settings-icon"><Route size={19} /></div>
      <div className="settings-copy">
        <h2>AI providers and models</h2>
        <p>Use your provider API keys. Choose a writing model and, separately, an image model.</p>
        {error && <p className="routing-error">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        <ul className="my-3 flex flex-wrap gap-2 text-xs">
          {providers.map((provider) => <li key={provider.id} className="rounded-lg border border-[var(--studio-line)] px-2 py-1">
            {provider.name} · {provider.configured ? "Key configured" : "Add a key"}
          </li>)}
        </ul>
        {editable && <form onSubmit={(event) => { event.preventDefault(); void updateKey(key.trim()); }} className="routing-grid my-4">
          <label><strong>Provider</strong><select value={selectedProvider} onChange={(event) => { setSelectedProvider(event.target.value as Provider); setKey(""); }}>
            {providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}
          </select></label>
          <label><strong>API key</strong><input type="password" value={key} autoComplete="off" maxLength={1024}
            onChange={(event) => setKey(event.target.value)} className="rounded-md border border-[var(--studio-line)] px-2 py-1.5" /></label>
          <div className="flex flex-wrap items-center gap-2">
            <button disabled={savingKey || !key.trim()} className="rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-[#fff] disabled:opacity-50">Save key</button>
            <button type="button" disabled={savingKey || !providers.some((provider) => provider.id === selectedProvider && provider.configured)}
              className="rounded-md border border-[var(--studio-line)] px-3 py-2 text-xs disabled:opacity-50" onClick={() => void updateKey(null)}>Remove saved key</button>
          </div>
        </form>}
        <div className="routing-grid">
          {AI_TASKS.map((task) => {
            const options = models?.filter((m) => task.id === "image" ? m.imageOutput : !m.imageOutput) ?? [];
            return (
              <label key={task.id}>
                <strong>{task.label} {saving === task.id && <Loader2 size={11} className="animate-spin" />}</strong>
                <select
                  value={routing[task.id] ?? ""}
                  disabled={!models}
                  onChange={(e) => update(task.id, e.target.value)}
                >
                  <option value="">{models ? "Auto" : "Loading models…"}</option>
                  {routing[task.id] && !options.some((model) => model.id === routing[task.id]) && <option value={routing[task.id]}>Unavailable · {routing[task.id]}</option>}
                  {options.map((m) => <option key={m.id} value={m.id}>{AI_PROVIDERS[providerOf(m.id).provider].name} · {m.name}</option>)}
                </select>
                <small>{task.hint}</small>
              </label>
            );
          })}
        </div>
      </div>
    </section>
  );
}
