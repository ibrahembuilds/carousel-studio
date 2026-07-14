"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Loader2, PenLine, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PLATFORMS } from "@/lib/templates/platforms";
import { cn } from "@/lib/utils";

type BrandKit = { id: string; name: string };

const TONES = ["Engaging", "Professional", "Casual", "Bold", "Storytelling", "Educational"];

const input =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2.5 text-sm text-neutral-100 outline-none focus:border-indigo-500";

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="flex items-center gap-1 rounded-md border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
    >
      {done ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
      {done ? "Copied!" : label}
    </button>
  );
}

export default function CopywriterPage() {
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("instagram");
  const [tone, setTone] = useState("Engaging");
  const [brandKitId, setBrandKitId] = useState("");
  const [brandKits, setBrandKits] = useState<BrandKit[]>([]);

  const [captions, setCaptions] = useState<string[]>([]);
  const [hooks, setHooks] = useState<string[]>([]);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [improving, setImproving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    createClient()
      .from("brand_kits")
      .select("id, name")
      .then(({ data }) => setBrandKits((data as BrandKit[]) ?? []));
  }, []);

  async function generate() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, platform, tone, brandKitId: brandKitId || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      setCaptions(data.captions ?? []);
      setHooks(data.hooks ?? []);
      setHashtags(data.hashtags ?? []);
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  }

  async function improve(index: number, instruction: string) {
    setImproving(index);
    try {
      const res = await fetch("/api/ai/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "custom", text: captions[index], instruction }),
      });
      const data = await res.json();
      if (res.ok) {
        setCaptions((cur) => cur.map((c, i) => (i === index ? data.text : c)));
      }
    } finally {
      setImproving(null);
    }
  }

  const hashtagText = hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ");

  return (
    <div className="mx-auto max-w-3xl p-8">
      <h1 className="flex items-center gap-2 text-2xl font-semibold">
        <PenLine size={22} className="text-indigo-400" /> AI Copywriter
      </h1>
      <p className="mt-1 text-sm text-neutral-500">
        Captions, hooks, and hashtags — copy them as-is or edit any text before copying.
      </p>

      <div className="mt-6 space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/60 p-6">
        <div>
          <label className="mb-1.5 block text-sm font-medium">Topic or paste a rough caption</label>
          <textarea
            className={cn(input, "h-24 resize-none")}
            placeholder="e.g. why consistency beats talent for content creators — or paste your draft caption to rewrite it"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Platform</label>
            <select className={input} value={platform} onChange={(e) => setPlatform(e.target.value)}>
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Tone</label>
            <select className={input} value={tone} onChange={(e) => setTone(e.target.value)}>
              {TONES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Brand voice</label>
            <select className={input} value={brandKitId} onChange={(e) => setBrandKitId(e.target.value)}>
              <option value="">None</option>
              {brandKits.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          onClick={generate}
          disabled={busy || !topic.trim()}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
          {busy ? "Writing…" : "Generate copy"}
        </button>
      </div>

      {captions.length > 0 && (
        <>
          <h2 className="mt-8 text-lg font-semibold">Captions</h2>
          <p className="text-xs text-neutral-500">Edit the text directly, then copy.</p>
          <div className="mt-3 space-y-4">
            {captions.map((c, i) => (
              <div key={i} className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
                <textarea
                  className="h-40 w-full resize-y rounded-lg border border-neutral-800 bg-neutral-950 p-3 text-sm leading-relaxed text-neutral-100 outline-none focus:border-indigo-500"
                  value={c}
                  onChange={(e) =>
                    setCaptions((cur) => cur.map((x, j) => (j === i ? e.target.value : x)))
                  }
                />
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <CopyButton text={c} label="Copy caption" />
                  <CopyButton text={`${c}\n\n${hashtagText}`} label="Copy + hashtags" />
                  <span className="mx-1 h-4 w-px bg-neutral-800" />
                  {improving === i ? (
                    <Loader2 size={13} className="animate-spin text-indigo-400" />
                  ) : (
                    <>
                      <button onClick={() => improve(i, "Make it shorter and punchier.")} className="rounded-md px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white">
                        ✨ Shorter
                      </button>
                      <button onClick={() => improve(i, "Add tasteful emojis.")} className="rounded-md px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white">
                        ✨ Emojis
                      </button>
                      <button onClick={() => improve(i, "Make the hook (first line) more scroll-stopping.")} className="rounded-md px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white">
                        ✨ Stronger hook
                      </button>
                      <button onClick={() => improve(i, "Translate to Arabic, keep the tone and formatting.")} className="rounded-md px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-white">
                        ✨ Arabic
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <h2 className="mt-8 text-lg font-semibold">Hooks</h2>
          <div className="mt-3 space-y-2">
            {hooks.map((h, i) => (
              <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-2.5">
                <span className="text-sm text-neutral-200">{h}</span>
                <CopyButton text={h} />
              </div>
            ))}
          </div>

          <h2 className="mt-8 text-lg font-semibold">Hashtags</h2>
          <div className="mt-3 rounded-xl border border-neutral-800 bg-neutral-900/60 p-4">
            <p className="text-sm leading-relaxed text-indigo-300">{hashtagText}</p>
            <div className="mt-2.5">
              <CopyButton text={hashtagText} label="Copy all" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
