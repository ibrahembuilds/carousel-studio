"use client";

import { useState } from "react";
import { Loader2, X } from "lucide-react";
import { exportCarousel, type ExportFormat } from "@/lib/export/exporters";
import { useEditorStore } from "@/stores/editorStore";
import { cn } from "@/lib/utils";

const FORMATS: { id: ExportFormat; label: string; hint: string }[] = [
  { id: "png", label: "PNG", hint: "Best quality — zipped when multiple slides" },
  { id: "jpg", label: "JPG", hint: "Smaller files — zipped when multiple slides" },
  { id: "pdf", label: "PDF", hint: "One page per slide" },
  { id: "pptx", label: "PPTX", hint: "Editable PowerPoint / Google Slides" },
];

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const title = useEditorStore((s) => s.title);
  const slides = useEditorStore((s) => s.slides);
  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);

  const [format, setFormat] = useState<ExportFormat>("png");
  const [pixelRatio, setPixelRatio] = useState(2);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      await exportCarousel({
        title,
        slides,
        width,
        height,
        format,
        pixelRatio,
        onProgress: (done, total) => setProgress([done, total]),
      });
      onClose();
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl border border-neutral-700 bg-neutral-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Export carousel</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFormat(f.id)}
              className={cn(
                "rounded-lg border p-3 text-left",
                format === f.id
                  ? "border-indigo-500 bg-indigo-600/15"
                  : "border-neutral-700 hover:border-neutral-500"
              )}
            >
              <div className="text-sm font-semibold text-white">{f.label}</div>
              <div className="mt-0.5 text-xs text-neutral-400">{f.hint}</div>
            </button>
          ))}
        </div>

        {(format === "png" || format === "jpg" || format === "pdf") && (
          <div className="mb-4">
            <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-neutral-500">
              Resolution
            </div>
            <div className="flex gap-1.5">
              {[1, 2, 3].map((r) => (
                <button
                  key={r}
                  onClick={() => setPixelRatio(r)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-sm",
                    pixelRatio === r
                      ? "border-indigo-500 bg-indigo-600/15 text-white"
                      : "border-neutral-700 text-neutral-300 hover:border-neutral-500"
                  )}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <div className="mb-3 text-sm text-red-400">{error}</div>}

        <button
          onClick={run}
          disabled={busy || slides.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {busy && <Loader2 size={15} className="animate-spin" />}
          {busy && progress
            ? `Rendering slide ${progress[0]}/${progress[1]}…`
            : `Export ${slides.length} slide${slides.length === 1 ? "" : "s"}`}
        </button>
      </div>
    </div>
  );
}
