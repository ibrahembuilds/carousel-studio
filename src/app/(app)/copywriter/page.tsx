"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Copy, Loader2, PenLine, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PLATFORMS } from "@/lib/templates/platforms";
import { formatCaption, publishingDraftKey, socialCopySchema, type SocialCopy } from "@/lib/socialCopy";

const field = "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-neutral-100";
const secondary = "inline-flex items-center gap-2 rounded-lg border border-neutral-700 px-3 py-2 text-sm font-medium hover:border-indigo-400 disabled:opacity-50";
const primary = "inline-flex items-center gap-2 rounded-lg bg-[var(--studio-blue)] px-4 py-2 text-sm font-medium text-[#fff] hover:bg-[var(--studio-blue-hover)] disabled:opacity-50";
const tones = ["Conversational", "Professional", "Bold", "Educational", "Storytelling"];
type Project = { id: string; title: string; platform: string };

export default function CopywriterPage() {
  const router = useRouter();
  const params = useSearchParams();
  const [projectId, setProjectId] = useState(params.get("project") ?? "");
  const [projects, setProjects] = useState<Project[]>([]);
  const [brandKits, setBrandKits] = useState<{ id: string; name: string }[]>([]);
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [tone, setTone] = useState(tones[0]);
  const [brandKitId, setBrandKitId] = useState("");
  const [copy, setCopy] = useState<SocialCopy | null>(null);
  const [selected, setSelected] = useState(0);
  const [includeTags, setIncludeTags] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const db = createClient();
    void Promise.all([
      db.from("projects").select("id, title, platform").order("updated_at", { ascending: false }),
      db.from("brand_kits").select("id, name").order("name"),
    ]).then(([projectResult, brandResult]) => {
      const rows = projectResult.data ?? [];
      setProjects(rows);
      setBrandKits(brandResult.data ?? []);
      const project = rows.find((item) => item.id === params.get("project"));
      if (project) {
        setTopic((value) => value || project.title);
        setPlatform(project.platform);
      }
    });
  }, [params]);

  const draft = copy?.drafts[selected];
  const caption = draft ? formatCaption(draft.hook, draft.flow, draft.cta, includeTags ? copy?.hashtags : []) : "";
  async function generate(event: FormEvent) {
    event.preventDefault();
    if (busy || !topic.trim()) return;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch("/api/ai/copy", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, goal, platform, tone, brandKitId: brandKitId || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not write a draft.");
      setCopy(socialCopySchema.parse(data));
      setSelected(0);
      setStatus("Drafts ready.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not write a draft.");
    } finally {
      setBusy(false);
    }
  }

  function edit(piece: "hook" | "flow" | "cta", value: string) {
    setCopy((current) => current && ({
      ...current,
      drafts: current.drafts.map((item, index) => index === selected
        ? { ...item, [piece]: piece === "flow" ? value.split("\n\n") : value }
        : item),
    }));
    setStatus("");
  }

  function useCaption() {
    setError("");
    try {
      sessionStorage.setItem(publishingDraftKey(projectId), caption);
      router.push(projectId ? `/publish?project=${projectId}&caption=1` : "/publish?caption=1");
    } catch {
      setError("Allow browser storage to send this caption to Publishing, or copy it first.");
    }
  }

  return <div className="studio-page studio-page-wide">
    <h1 className="flex items-center gap-2 text-2xl font-semibold"><PenLine size={22} className="text-indigo-400" /> Social writer</h1>
    <p className="mt-1 text-sm text-neutral-400">Write a hook, develop the story, and give readers one clear next step.</p>
    <div className="mt-6 grid min-w-0 gap-5 lg:grid-cols-2">
      <form onSubmit={generate} className="min-w-0 self-start space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5">
        {projects.length > 0 && <label className="block space-y-1 text-sm">Carousel
          <select className={field} value={projectId} onChange={(event) => {
            const id = event.target.value;
            setProjectId(id);
            const project = projects.find((item) => item.id === id);
            if (project) { setTopic((value) => value || project.title); setPlatform(project.platform); }
          }}><option value="">No carousel selected</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select>
        </label>}
        <label className="block space-y-1 text-sm">Topic or rough draft
          <textarea className={field} required rows={4} maxLength={6000} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="What do you want readers to know?" />
        </label>
        <label className="block space-y-1 text-sm">Desired action <span className="text-neutral-400">(optional)</span>
          <input className={field} maxLength={250} value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="Save the post, book a call, visit a link…" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1 text-sm">Platform<select className={field} value={platform} onChange={(event) => setPlatform(event.target.value)}>
            {PLATFORMS.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select></label>
          <label className="block space-y-1 text-sm">Tone<select className={field} value={tone} onChange={(event) => setTone(event.target.value)}>
            {tones.map((item) => <option key={item}>{item}</option>)}
          </select></label>
        </div>
        {brandKits.length > 0 && <label className="block space-y-1 text-sm">Brand voice
          <select className={field} value={brandKitId} onChange={(event) => setBrandKitId(event.target.value)}>
            <option value="">No brand voice</option>{brandKits.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>}
        <button className={primary} disabled={busy || !topic.trim()}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {busy ? "Writing…" : "Generate drafts"}
        </button>
      </form>
      <section className="min-w-0 space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-5" aria-labelledby="writer-preview-title">
        <h2 id="writer-preview-title" className="text-lg font-semibold">Post draft</h2>
        {!draft || !copy ? <p className="text-sm text-neutral-400">{busy ? "Writing your hook, story, and call to action…" : "Generate drafts to edit and preview them here."}</p> : <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Writing angles">{copy.drafts.map((item, index) =>
            <button type="button" key={index} className={`${secondary} ${index === selected ? "border-indigo-500 bg-indigo-500/15" : ""}`}
              aria-pressed={index === selected} onClick={() => { setSelected(index); setStatus(""); }}>{item.angle}</button>
          )}</div>
          <label className="block space-y-1 text-sm">Hook<textarea aria-label="Hook" className={field} rows={2} value={draft.hook} onChange={(event) => edit("hook", event.target.value)} /></label>
          <label className="block space-y-1 text-sm">Post flow<textarea aria-label="Post flow" className={field} rows={5} value={draft.flow.join("\n\n")} onChange={(event) => edit("flow", event.target.value)} /></label>
          <label className="block space-y-1 text-sm">Call to action<textarea aria-label="Call to action" className={field} rows={2} value={draft.cta} onChange={(event) => edit("cta", event.target.value)} /></label>
          {copy.hashtags.length > 0 && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeTags} onChange={(event) => setIncludeTags(event.target.checked)} /> Include hashtags</label>}
          <details className="text-sm"><summary className="cursor-pointer font-medium">Preview full caption</summary><p className="mt-2 whitespace-pre-wrap break-words text-neutral-300">{caption}</p></details>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={!caption} onClick={async () => {
              setError("");
              try { await navigator.clipboard.writeText(caption); setStatus("Caption copied."); }
              catch { setError("Clipboard unavailable. Select and copy the preview text."); }
            }}><Copy size={14} /> Copy caption</button>
            <button type="button" className={primary} disabled={!caption} onClick={useCaption}>Use in Publishing <ArrowRight size={15} /></button>
          </div>
        </>}
      </section>
    </div>
    {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
    {status && <p role="status" className="mt-3 text-sm text-neutral-300">{status}</p>}
    <Link className="mt-5 inline-block text-sm underline" href="/publish">Open Publishing</Link>
  </div>;
}
