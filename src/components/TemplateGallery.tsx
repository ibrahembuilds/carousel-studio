"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { EditionGallery } from "@/components/EditionGallery";
import { SlidePreview } from "@/components/SlidePreview";
import { templateExample } from "@/lib/templates/examples";
import { getPlatform, PLATFORMS } from "@/lib/templates/platforms";
import { SEED_TEMPLATES } from "@/lib/templates/seeds";
import type { Template } from "@/lib/templates/schema";
import styles from "./TemplateGallery.module.css";

const button = "rounded-lg border border-[var(--studio-line)] px-3 py-2 text-sm font-medium hover:border-indigo-400 disabled:opacity-40";

export function TemplateGallery({ workspace = false, onUse, busy = false, error = "" }: {
  workspace?: boolean;
  onUse?: (template: Template) => void;
  busy?: boolean;
  error?: string;
}) {
  const [platform, setPlatform] = useState("all");
  const [preview, setPreview] = useState<Template | null>(null);
  return <>
    <EditionGallery workspace={workspace} onUse={onUse} busy={busy} />
    {!preview && error && <p className="mt-3 text-sm text-red-400" role="alert">{error}</p>}
    <details className={styles.archive}>
    <summary>More templates by platform <ChevronDown size={17} aria-hidden="true" /></summary>
    <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter templates by platform">
      {[{ id: "all", name: "All platforms" }, ...PLATFORMS].map((item) => (
        <button key={item.id} type="button" aria-pressed={platform === item.id}
          className={`${button} ${platform === item.id ? "border-indigo-500 bg-indigo-500/15" : ""}`}
          onClick={() => setPlatform(item.id)}>{item.name}</button>
      ))}
    </div>
    <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      {SEED_TEMPLATES.filter((item) => platform === "all" ? !item.playbook : item.platform === platform).map((item) => {
        const slides = templateExample(item);
        return <button type="button" key={item.id} onClick={() => setPreview(item)}
          aria-label={`Preview ${item.name} for ${getPlatform(item.platform).name}`}
          className="group min-w-0 overflow-hidden rounded-xl border border-[var(--studio-line)] bg-[var(--studio-surface)] text-left text-[var(--studio-ink)] hover:border-indigo-400">
          <div className="relative flex h-44 items-center justify-center overflow-hidden bg-[var(--studio-soft)] px-4 sm:h-52">
            <div aria-hidden="true" className="absolute translate-x-4 rotate-6 overflow-hidden rounded-sm opacity-65 transition-transform group-hover:translate-x-7">
              <SlidePreview slide={slides[1]} width={item.width} height={item.height} displayWidth={100} />
            </div>
            <div aria-hidden="true" className="relative -translate-x-1 -rotate-3 overflow-hidden rounded-sm shadow-md transition-transform group-hover:-translate-x-3">
              <SlidePreview slide={slides[0]} width={item.width} height={item.height} displayWidth={100} />
            </div>
          </div>
          <div className="border-t border-[var(--studio-line)] p-3">
            <div className="font-medium">{item.name}</div>
            <div className="mt-1 flex items-center justify-between gap-1 text-xs text-[var(--studio-muted)]">
              <span>{getPlatform(item.platform).name} · {slides.length} slides</span><ArrowRight size={14} />
            </div>
          </div>
        </button>;
      })}
    </div>
    </details>
    {preview && <TemplateExample key={preview.id} template={preview} onClose={() => setPreview(null)}
      workspace={workspace} onUse={onUse} busy={busy} error={error} />}
  </>;
}

function TemplateExample({ template, workspace, busy, error, onUse, onClose }: {
  template: Template;
  workspace: boolean;
  busy: boolean;
  error: string;
  onUse?: (template: Template) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const [width, setWidth] = useState(200);
  const slides = templateExample(template);
  const selected = slides[current];
  const title = selected.layers.find((layer) => layer.type === "text" && layer.slot === "headline");
  const role = current === 0 ? "Hook" : current === slides.length - 1 ? "Call to action" : "Story";
  useEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    const container = stage.current;
    if (!container) return;
    const resize = new ResizeObserver(([entry]) => {
      setWidth(Math.max(1, Math.floor(Math.min(entry.contentRect.width, 395 * template.width / template.height))));
    });
    resize.observe(container);
    return () => resize.disconnect();
  }, [template]);

  function step(direction: number) {
    setCurrent((index) => Math.min(slides.length - 1, Math.max(0, index + direction)));
  }

  return <dialog ref={dialog} aria-labelledby="template-example-title" onClose={onClose} onCancel={(event) => {
    if (busy) event.preventDefault();
  }} onKeyDown={(event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
    }
  }} className="fixed inset-0 m-auto max-h-[92dvh] w-[min(94vw,580px)] overflow-y-auto rounded-2xl border border-neutral-700 bg-[var(--studio-surface)] p-4 text-[var(--studio-ink)] shadow-2xl backdrop:bg-black/75 sm:p-6">
    <div className="mb-4 flex items-start justify-between gap-2">
      <div><h2 id="template-example-title" className="text-xl font-semibold">{template.name}</h2>
        <p className="text-sm text-[var(--studio-muted)]">{getPlatform(template.platform).name} · {template.width} × {template.height}</p></div>
      <button type="button" className={button} aria-label="Close preview" disabled={busy} onClick={() => dialog.current?.close()}><X size={16} /></button>
    </div>
    <div className="flex items-center gap-2 rounded-xl bg-[var(--studio-soft)] px-2 py-3 sm:gap-4">
      <button type="button" className={`${button} bg-[var(--studio-surface)]`} onClick={() => step(-1)} disabled={current === 0} aria-label="Previous slide"><ChevronLeft size={16} /></button>
      <div ref={stage} className="flex min-w-0 flex-1 justify-center" aria-hidden="true">
        <SlidePreview slide={selected} width={template.width} height={template.height} displayWidth={width} />
      </div>
      <button type="button" className={`${button} bg-[var(--studio-surface)]`} onClick={() => step(1)} disabled={current === slides.length - 1} aria-label="Next slide"><ChevronRight size={16} /></button>
    </div>
    <p className="my-3 text-center text-sm" aria-live="polite">{current + 1} / {slides.length} · {role}
      <span className="sr-only">{title?.type === "text" ? ` · ${title.text}` : ""}</span>
    </p>
    {error && <p role="alert" className="mb-3 text-sm text-red-400">{error}</p>}
    <div className="flex flex-wrap justify-end gap-2">
      {workspace && onUse && <button type="button" className={button} disabled={busy} onClick={() => onUse(template)}>{busy ? "Opening…" : "Edit this example"}</button>}
      {!workspace && <Link className={button} href={`/try?template=${template.id}`}>Edit this example</Link>}
      <Link className="rounded-lg bg-[var(--studio-blue)] px-3 py-2 text-sm font-medium hover:bg-[var(--studio-blue-hover)]" style={{ color: "white" }}
        href={`/new?template=${template.id}`}>Write with AI</Link>
    </div>
  </dialog>;
}
