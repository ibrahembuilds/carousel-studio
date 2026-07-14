"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SEED_TEMPLATES } from "@/lib/templates/seeds";
import { buildProjectFromTemplate } from "@/lib/templates/mapCopy";
import { PLATFORMS } from "@/lib/templates/platforms";
import { FRAMEWORKS } from "@/lib/ai/prompts";
import type { CarouselCopy } from "@/lib/templates/schema";
import { SlidePreview } from "@/components/SlidePreview";
import { cn } from "@/lib/utils";

type BrandKit = { id: string; name: string; colors: string[]; voice: string | null };
type Model = { id: string; name: string; imageOutput: boolean };

const input =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-indigo-500";

export default function NewCarouselPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  const [platform, setPlatform] = useState("instagram");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [frameworkId, setFrameworkId] = useState("hpsc");
  const [topic, setTopic] = useState("");
  const [slideCount, setSlideCount] = useState(6);
  const [research, setResearch] = useState(false);
  const [brandKitId, setBrandKitId] = useState<string>("");
  const [model, setModel] = useState("");

  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [copy, setCopy] = useState<CarouselCopy | null>(null);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const templates = useMemo(
    () => SEED_TEMPLATES.filter((t) => t.platform === platform),
    [platform]
  );
  const template = SEED_TEMPLATES.find((t) => t.id === templateId) ?? null;
  const brand = brandKits.find((b) => b.id === brandKitId);

  useEffect(() => {
    createClient()
      .from("brand_kits")
      .select("id, name, colors, voice")
      .then(({ data }) => setBrandKits((data as BrandKit[]) ?? []));
    fetch("/api/ai/models")
      .then((r) => r.json())
      .then((d) => setModels(d.models ?? []))
      .catch(() => {});
  }, []);

  // keep template valid when platform changes
  useEffect(() => {
    if (template && template.platform !== platform) setTemplateId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform]);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          frameworkId,
          slideCount,
          platform,
          research,
          brandKitId: brandKitId || undefined,
          model: model || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setCopy(data.copy);
      setStep(4);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  }

  async function createProject() {
    if (!template || !copy) return;
    setCreating(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data: project, error } = await supabase
      .from("projects")
      .insert({
        user_id: user.id,
        title: copy.title || topic.slice(0, 60),
        platform,
        width: template.width,
        height: template.height,
        template_id: template.id,
        data: buildProjectFromTemplate(template, copy, brand ? { colors: brand.colors } : undefined),
      })
      .select("id")
      .single();
    setCreating(false);
    if (error) setError(error.message);
    else if (project) router.push(`/editor/${project.id}`);
  }

  const steps = ["Platform", "Template", "Content", "Review"];

  return (
    <div className="mx-auto max-w-4xl p-8">
      <h1 className="text-2xl font-semibold">New carousel</h1>
      <div className="mt-4 flex items-center gap-2 text-sm">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                step > i + 1
                  ? "bg-indigo-600 text-white"
                  : step === i + 1
                    ? "border border-indigo-500 text-indigo-300"
                    : "border border-neutral-700 text-neutral-500"
              )}
            >
              {i + 1}
            </span>
            <span className={step === i + 1 ? "text-white" : "text-neutral-500"}>{s}</span>
            {i < steps.length - 1 && <span className="mx-1 text-neutral-700">—</span>}
          </div>
        ))}
      </div>

      <div className="mt-8">
        {step === 1 && (
          <div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPlatform(p.id)}
                  className={cn(
                    "rounded-xl border p-4 text-left",
                    platform === p.id
                      ? "border-indigo-500 bg-indigo-600/15"
                      : "border-neutral-800 hover:border-neutral-600"
                  )}
                >
                  <div className="font-medium">{p.name}</div>
                  <div className="mt-0.5 text-xs text-neutral-500">
                    {p.width}×{p.height} · up to {p.maxSlides} slides
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setStep(2)}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
              >
                Continue <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            {templates.length === 0 ? (
              <p className="text-neutral-500">No templates for this platform yet.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTemplateId(t.id)}
                    className={cn(
                      "overflow-hidden rounded-xl border text-left",
                      templateId === t.id
                        ? "border-indigo-500 ring-1 ring-indigo-500"
                        : "border-neutral-800 hover:border-neutral-600"
                    )}
                  >
                    <div className="flex h-44 items-center justify-center bg-neutral-900">
                      <SlidePreview slide={t.slides[0]} width={t.width} height={t.height} displayWidth={125} />
                    </div>
                    <div className="border-t border-neutral-800 p-2.5 text-sm">{t.name}</div>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-6 flex justify-between">
              <button onClick={() => setStep(1)} className="flex items-center gap-1.5 rounded-lg border border-neutral-700 px-5 py-2.5 text-sm text-neutral-300 hover:border-neutral-500">
                <ArrowLeft size={15} /> Back
              </button>
              <button
                onClick={() => setStep(3)}
                disabled={!templateId}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                Continue <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-sm font-medium">What is this carousel about?</label>
              <textarea
                className={cn(input, "h-24 resize-none")}
                placeholder="e.g. 5 mistakes founders make when hiring their first engineer"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Copywriting framework</label>
                <select className={input} value={frameworkId} onChange={(e) => setFrameworkId(e.target.value)}>
                  {FRAMEWORKS.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-neutral-500">
                  {FRAMEWORKS.find((f) => f.id === frameworkId)?.description}
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Slides: {slideCount}</label>
                <input
                  type="range"
                  min={3}
                  max={12}
                  value={slideCount}
                  onChange={(e) => setSlideCount(parseInt(e.target.value))}
                  className="w-full accent-indigo-500"
                />
                <label className="mt-3 flex items-center gap-2 text-sm text-neutral-300">
                  <input
                    type="checkbox"
                    checked={research}
                    onChange={(e) => setResearch(e.target.checked)}
                    className="accent-indigo-500"
                  />
                  Research the topic first (web-aware model)
                </label>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Brand kit</label>
                <select className={input} value={brandKitId} onChange={(e) => setBrandKitId(e.target.value)}>
                  <option value="">None</option>
                  {brandKits.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Writing model</label>
                <input
                  className={input}
                  list="or-models"
                  placeholder="Auto (recommended)"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
                <datalist id="or-models">
                  {models.filter((m) => !m.imageOutput).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </datalist>
                <p className="mt-1 text-xs text-neutral-500">
                  Leave empty for auto routing. Any OpenRouter model ID works.
                </p>
              </div>
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <div className="flex justify-between">
              <button onClick={() => setStep(2)} className="flex items-center gap-1.5 rounded-lg border border-neutral-700 px-5 py-2.5 text-sm text-neutral-300 hover:border-neutral-500">
                <ArrowLeft size={15} /> Back
              </button>
              <button
                onClick={generate}
                disabled={busy || !topic.trim()}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                {busy ? (research ? "Researching & writing…" : "Writing…") : "Generate with AI"}
              </button>
            </div>
          </div>
        )}

        {step === 4 && copy && (
          <div>
            <div className="mb-4 rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
              <div className="text-sm font-medium text-indigo-300">{copy.title}</div>
              <div className="mt-3 space-y-2">
                {copy.slides.map((s, i) => (
                  <div key={i} className="rounded-lg bg-neutral-900 p-3">
                    <div className="text-xs text-neutral-500">Slide {i + 1}</div>
                    <div className="mt-0.5 font-semibold">{s.headline}</div>
                    {s.body && <div className="mt-1 text-sm text-neutral-400">{s.body}</div>}
                    {s.cta && <div className="mt-1 text-sm text-indigo-300">{s.cta}</div>}
                  </div>
                ))}
              </div>
            </div>

            {(copy.caption || copy.hashtags?.length) && (
              <div className="mb-4 rounded-xl border border-neutral-800 bg-neutral-900/60 p-4 text-sm">
                <div className="mb-1 text-xs font-medium uppercase tracking-wide text-neutral-500">
                  Caption & hashtags
                </div>
                {copy.caption && <p className="text-neutral-300">{copy.caption}</p>}
                {copy.hashtags && copy.hashtags.length > 0 && (
                  <p className="mt-2 text-indigo-300">
                    {copy.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}
                  </p>
                )}
                <button
                  className="mt-2 text-xs text-neutral-400 underline hover:text-white"
                  onClick={() =>
                    navigator.clipboard.writeText(
                      `${copy.caption ?? ""}\n\n${(copy.hashtags ?? [])
                        .map((h) => (h.startsWith("#") ? h : `#${h}`))
                        .join(" ")}`
                    )
                  }
                >
                  Copy caption
                </button>
              </div>
            )}

            {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

            <div className="flex justify-between">
              <button
                onClick={() => setStep(3)}
                className="flex items-center gap-1.5 rounded-lg border border-neutral-700 px-5 py-2.5 text-sm text-neutral-300 hover:border-neutral-500"
              >
                <ArrowLeft size={15} /> Regenerate
              </button>
              <button
                onClick={createProject}
                disabled={creating}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {creating && <Loader2 size={15} className="animate-spin" />}
                Open in editor →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
