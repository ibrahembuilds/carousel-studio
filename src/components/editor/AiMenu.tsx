"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { Layer } from "@/lib/templates/schema";
import { useEditorStore } from "@/stores/editorStore";
import { cn } from "@/lib/utils";

const btn =
  "rounded-md border border-neutral-700 px-2 py-1 text-xs text-neutral-300 hover:bg-neutral-800 disabled:opacity-50";

export function AiMenu({ layer }: { layer: Layer }) {
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function rewrite(action: string, instruction?: string) {
    if (layer.type !== "text") return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, text: layer.text, instruction }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Edit failed");
      updateLayer(layer.id, { text: data.text });
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  }

  async function regenerateImage(prompt: string) {
    if (layer.type !== "image") return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Image generation failed");
      updateLayer(layer.id, { src: data.url });
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-neutral-800 pt-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-indigo-400">
        <Sparkles size={13} /> AI edit
        {busy && <Loader2 size={13} className="animate-spin" />}
      </div>

      {layer.type === "text" && (
        <>
          <div className="mb-2 flex flex-wrap gap-1">
            <button disabled={busy} className={btn} onClick={() => rewrite("shorter")}>
              Shorter
            </button>
            <button disabled={busy} className={btn} onClick={() => rewrite("longer")}>
              Longer
            </button>
            <button disabled={busy} className={btn} onClick={() => rewrite("punchier")}>
              Punchier
            </button>
            <button disabled={busy} className={btn} onClick={() => rewrite("professional")}>
              Professional
            </button>
            <button disabled={busy} className={btn} onClick={() => rewrite("casual")}>
              Casual
            </button>
          </div>
          <div className="flex gap-1">
            <input
              className="min-w-0 flex-1 rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1 text-xs text-neutral-100 outline-none focus:border-indigo-500"
              placeholder="Custom: e.g. translate to Arabic"
              aria-label="Custom AI text instruction"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && custom.trim()) rewrite("custom", custom);
              }}
            />
            <button
              disabled={busy || !custom.trim()}
              className={cn(btn, "shrink-0")}
              onClick={() => rewrite("custom", custom)}
            >
              Go
            </button>
          </div>
        </>
      )}

      {layer.type === "image" && (
        <div className="flex gap-1">
          <input
            className="min-w-0 flex-1 rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1 text-xs text-neutral-100 outline-none focus:border-indigo-500"
            placeholder="Describe a new image…"
            aria-label="AI image description"
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && custom.trim()) regenerateImage(custom);
            }}
          />
          <button
            disabled={busy || !custom.trim()}
            className={cn(btn, "shrink-0")}
            onClick={() => regenerateImage(custom)}
          >
            Generate
          </button>
        </div>
      )}

      {layer.type === "shape" && (
        <div className="text-xs text-neutral-600">
          AI edits are available for text and image layers.
        </div>
      )}

      {error && <div className="mt-2 text-xs text-red-400">{error}</div>}
    </div>
  );
}
