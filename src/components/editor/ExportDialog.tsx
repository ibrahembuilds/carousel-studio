"use client";

import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { exportCarousel, type ExportFormat } from "@/lib/export/exporters";
import { useEditorStore } from "@/stores/editorStore";
import { SlidePreview } from "@/components/SlidePreview";
import { cn } from "@/lib/utils";

const FORMATS: { id: ExportFormat; label: string; hint: string }[] = [
  { id: "png", label: "PNG", hint: "Best quality. Zipped when multiple slides" },
  { id: "jpg", label: "JPG", hint: "Smaller files. Zipped when multiple slides" },
  { id: "pdf", label: "PDF", hint: "One page per slide" },
  { id: "pptx", label: "PPTX", hint: "Editable PowerPoint / Google Slides" },
  { id: "svg", label: "SVG", hint: "Scalable vector. Editable in design tools" },
];

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const title = useEditorStore((s) => s.title);
  const slides = useEditorStore((s) => s.slides);
  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);

  const [format, setFormat] = useState<ExportFormat>("png");
  const [pixelRatio, setPixelRatio] = useState(2);
  const [selected, setSelected] = useState<number[]>(() => slides.map((_, i) => i));
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allSelected = selected.length === slides.length;

  function toggle(index: number) {
    setSelected((current) =>
      current.includes(index) ? current.filter((i) => i !== index) : [...current, index].sort((a, b) => a - b)
    );
  }

  async function run() {
    setBusy(true);
    setError(null);
    try {
      await exportCarousel({
        title,
        slides: selected.map((i) => slides[i]),
        width,
        height,
        format,
        pixelRatio,
        slideNumbers: allSelected ? undefined : selected.map((i) => i + 1),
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
    <div className="editor-export-dialog fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="export-dialog-title" className="w-full max-w-md rounded-2xl border border-neutral-700 bg-neutral-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="export-dialog-title" className="text-lg font-semibold text-white">Export carousel</h2>
          <button onClick={onClose} aria-label="Close export dialog" className="text-neutral-400 hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          {FORMATS.map((f) => (
            <button
              key={f.id}
              aria-pressed={format === f.id}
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

        {slides.length > 1 && (
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">Slides</span>
              <button
                onClick={() => setSelected(allSelected ? [] : slides.map((_, i) => i))}
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
              >
                {allSelected ? "Clear selection" : "Select all"}
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1.5">
              {slides.map((slide, i) => {
                const on = selected.includes(i);
                return (
                  <button
                    key={slide.id}
                    aria-pressed={on}
                    aria-label={`Slide ${i + 1}`}
                    onClick={() => toggle(i)}
                    className={cn(
                      "relative shrink-0 overflow-hidden rounded-md border-2",
                      on ? "border-indigo-500" : "border-neutral-700 opacity-45 hover:opacity-80"
                    )}
                  >
                    <SlidePreview slide={slide} width={width} height={height} displayWidth={56} />
                    <span className="absolute bottom-0.5 left-1 text-[9px] font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,.9)]">{i + 1}</span>
                    {on && (
                      <span className="absolute right-0.5 top-0.5 grid h-4 w-4 place-items-center rounded-full bg-indigo-500 text-white">
                        <Check size={10} strokeWidth={3.5} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(format === "png" || format === "jpg" || format === "pdf") && (
          <div className="mb-4">
            <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-neutral-500">
              Resolution
            </div>
            <div className="flex gap-1.5">
              {[1, 2, 3].map((r) => (
                <button
                  key={r}
                  aria-pressed={pixelRatio === r}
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
          disabled={busy || selected.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {busy && <Loader2 size={15} className="animate-spin" />}
          {busy && progress
            ? `Rendering slide ${progress[0]}/${progress[1]}…`
            : selected.length === 0
              ? "Select at least one slide"
              : allSelected
                ? `Export all ${slides.length} slide${slides.length === 1 ? "" : "s"}`
                : `Export ${selected.length} of ${slides.length} slides`}
        </button>
      </div>
    </div>
  );
}
