"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Circle,
  Download,
  Grid3x3,
  ImageIcon,
  Loader2,
  Minus,
  Redo2,
  Sparkles,
  Square,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uid } from "@/lib/utils";
import { isLocalWorkspace, workspaceAssetUrl } from "@/lib/workspace/mode";
import type { GuestControls } from "./EditorClient";
import { useEditorStore } from "@/stores/editorStore";
import { CANVAS_PRESETS } from "@/lib/templates/schema";
import type { ImageLayer, ShapeLayer, TextLayer } from "@/lib/templates/schema";

const tbtn =
  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-neutral-300 hover:bg-neutral-800 disabled:opacity-40";

export function Toolbar({ onExport, onRetrySave, guest }: { onExport: () => void; onRetrySave: () => void; guest?: GuestControls }) {
  const title = useEditorStore((s) => s.title);
  const setTitle = useEditorStore((s) => s.setTitle);
  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);
  const setCanvasSize = useEditorStore((s) => s.setCanvasSize);
  const addLayer = useEditorStore((s) => s.addLayer);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const saveState = useEditorStore((s) => s.saveState);
  const dirty = useEditorStore((s) => s.dirty);
  const projectId = useEditorStore((s) => s.projectId);

  const fileRef = useRef<HTMLInputElement>(null);
  const visualDialog = useRef<HTMLDialogElement>(null);
  const urlDialog = useRef<HTMLDialogElement>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [kind, setKind] = useState<"photo" | "icon" | "illustration">("photo");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [local, setLocal] = useState(false);

  useEffect(() => { setLocal(isLocalWorkspace(window.location.host)); }, []);

  useEffect(() => {
    if (aiOpen) visualDialog.current?.showModal();
  }, [aiOpen]);

  useEffect(() => {
    if (urlOpen) urlDialog.current?.showModal();
  }, [urlOpen]);

  function addImageFromUrl() {
    const url = imageUrl.trim();
    if (!url) return;
    const layer: ImageLayer = {
      id: uid("l"),
      name: "Image",
      type: "image",
      src: url,
      x: Math.round(width * 0.15),
      y: Math.round(height * 0.2),
      width: Math.round(width * 0.7),
      height: Math.round(width * 0.5),
      rotation: 0,
      opacity: 1,
      locked: false,
      cornerRadius: 0,
    };
    addLayer(layer);
    setUrlOpen(false);
    setImageUrl("");
  }

  function addText() {
    const layer: TextLayer = {
      id: uid("l"),
      name: "Text",
      type: "text",
      text: "Double-click to edit",
      x: Math.round(width * 0.1),
      y: Math.round(height * 0.4),
      width: Math.round(width * 0.8),
      height: 120,
      rotation: 0,
      opacity: 1,
      locked: false,
      fontFamily: "Inter",
      fontSize: 56,
      fontStyle: "bold",
      fill: "#111111",
      align: "left",
      lineHeight: 1.2,
    };
    addLayer(layer);
  }

  function addShape(shape: "rect" | "circle" | "line" = "rect") {
    const size = Math.round(width * 0.4);
    const layer: ShapeLayer = {
      id: uid("l"),
      name: shape === "rect" ? "Rectangle" : shape === "circle" ? "Circle" : "Line",
      type: "shape",
      shape,
      x: Math.round((width - size) / 2),
      y: Math.round((height - (shape === "line" ? 4 : Math.round(width * 0.25))) / 2),
      width: size,
      height: shape === "line" ? 4 : Math.round(width * 0.25),
      rotation: 0,
      opacity: 1,
      locked: false,
      fill: shape === "line" ? "#64748b" : "#6366f1",
      strokeWidth: 0,
      cornerRadius: shape === "circle" ? size / 2 : 16,
    };
    addLayer(layer);
  }

  async function uploadImage(file: File) {
    const state = useEditorStore.getState();
    const slideId = state.slides[state.current]?.id;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const ext = file.name.split(".").pop() || "png";
    const path = `${user.id}/uploads/${uid("up")}.${ext}`;
    const { error } = await supabase.storage.from("brand-assets").upload(path, file);
    if (error) {
      alert(`Upload failed: ${error.message}`);
      return;
    }
    const {
      data: { publicUrl },
    } = supabase.storage.from("brand-assets").getPublicUrl(path);
    const layer: ImageLayer = {
      id: uid("l"),
      name: "Image",
      type: "image",
      src: workspaceAssetUrl(publicUrl),
      x: Math.round(width * 0.2),
      y: Math.round(height * 0.25),
      width: Math.round(width * 0.6),
      height: Math.round(width * 0.6),
      rotation: 0,
      opacity: 1,
      locked: false,
      cornerRadius: 0,
    };
    if (useEditorStore.getState().projectId === state.projectId && slideId) addLayer(layer, slideId);
  }

  async function generateAiImage() {
    if (aiBusy) return;
    const state = useEditorStore.getState();
    const slideId = state.slides[state.current]?.id;
    if (!slideId) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt, kind }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error ?? "Generation failed");
      const size = Math.round(Math.min(width, height) * (kind === "icon" ? 0.22 : 0.5));
      const layer: ImageLayer = {
        id: uid("l"),
        name: kind === "icon" ? "Generated icon" : kind === "illustration" ? "Generated illustration" : "Generated image",
        type: "image",
        src: data.url,
        x: Math.round((width - size) / 2),
        y: Math.round((height - size) / 2),
        width: size,
        height: size,
        rotation: 0,
        opacity: 1,
        locked: false,
        cornerRadius: 0,
      };
      if (useEditorStore.getState().projectId === state.projectId) addLayer(layer, slideId);
      setAiOpen(false);
      setAiPrompt("");
    } catch (e) {
      setAiError(String(e instanceof Error ? e.message : e));
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="editor-toolbar relative flex shrink-0 items-center gap-1 overflow-x-auto border-b border-neutral-800 bg-neutral-950 px-3 py-2">
      <Link href={guest ? "/" : "/dashboard"} className={`${tbtn} editor-toolbar-top`} title={guest ? "Back to home" : "Back to projects"} aria-label={guest ? "Back to home" : "Back to projects"}
        onNavigate={(event) => {
          if (useEditorStore.getState().dirty && !window.confirm("Leave before the latest changes are saved?")) event.preventDefault();
        }}>
        <ArrowLeft size={16} />
      </Link>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Project title"
        className="editor-toolbar-top editor-title w-56 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-neutral-100 outline-none hover:border-neutral-700 focus:border-indigo-500"
      />
      <span className="editor-save-state mr-2 whitespace-nowrap text-xs text-neutral-500" aria-live="polite">
        {saveState === "error" ? "Save failed" : saveState === "saving" ? "Saving…" : dirty ? "Unsaved changes" : guest ? "Saved in this browser" : local ? "Saved on this computer" : "Saved"}
      </span>
      {!guest && saveState === "error" && <button type="button" className={tbtn} onClick={onRetrySave}>Retry save</button>}

      <div className="mx-2 h-5 w-px bg-neutral-800" />

      <button className={tbtn} onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
        <Undo2 size={16} />
      </button>
      <button className={tbtn} onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)" aria-label="Redo">
        <Redo2 size={16} />
      </button>

      <div className="mx-2 h-5 w-px bg-neutral-800" />

      <button className={tbtn} onClick={addText}>
        <Type size={16} /> Text
      </button>
      <button className={tbtn} onClick={() => addShape("rect")} title="Add rectangle">
        <Square size={16} /> Rect
      </button>
      <button className={tbtn} onClick={() => addShape("circle")} title="Add circle">
        <Circle size={16} /> Circle
      </button>
      <button className={tbtn} onClick={() => addShape("line")} title="Add line">
        <Minus size={16} /> Line
      </button>
      {!guest && <><button className={tbtn} onClick={() => fileRef.current?.click()}>
        <Upload size={16} /> Upload
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) uploadImage(f);
          e.target.value = "";
        }}
      />
      <button
        className={`${tbtn} text-indigo-300`}
        onClick={() => setAiOpen((v) => !v)}
      >
        <Sparkles size={16} /> Generate visual
      </button></>}
      {guest && <button className={tbtn} onClick={() => setUrlOpen(true)} title="Add image by URL">
        <ImageIcon size={16} /> Image URL
      </button>}

      <div className="mx-2 h-5 w-px bg-neutral-800" />
      <button
        className={tbtn}
        onClick={() => useEditorStore.getState().toggleGrid()}
        title="Toggle grid (Ctrl+G)"
        aria-pressed={useEditorStore.getState().showGrid}
      >
        <Grid3x3 size={16} />
      </button>
      <select
        aria-label="Canvas size preset"
        title="Canvas size"
        className="rounded-md border border-neutral-700 bg-neutral-900 px-1.5 py-1 text-xs text-neutral-300 outline-none hover:border-neutral-500 focus:border-indigo-500"
        value={`${width}×${height}`}
        onChange={(e) => {
          const [w, h] = e.target.value.split("×").map(Number);
          if (w && h) setCanvasSize(w, h);
        }}
      >
        {CANVAS_PRESETS.map((p) => (
          <option key={p.label} value={`${p.width}×${p.height}`}>
            {p.label} ({p.width}×{p.height})
          </option>
        ))}
        {!CANVAS_PRESETS.some((p) => p.width === width && p.height === height) && (
          <option value={`${width}×${height}`}>Custom ({width}×{height})</option>
        )}
      </select>

      <div className="editor-spacer flex-1" />
      {guest && <button type="button" className={`${tbtn} editor-toolbar-top`} disabled={guest.busy} onClick={guest.save}>{guest.busy ? "Saving…" : "Save to workspace"}</button>}
      {!guest && projectId && (dirty
        ? <button type="button" className={`${tbtn} editor-toolbar-top`} disabled title="Wait for the latest slide changes to save">Publish</button>
        : <Link href={`/publish?project=${projectId}`} className={`${tbtn} editor-toolbar-top`}>Publish</Link>)}

      <button
        onClick={onExport}
        className="editor-toolbar-top flex items-center gap-1.5 rounded-md bg-[var(--studio-blue)] px-3 py-1.5 text-sm font-medium text-[#fff] hover:bg-[var(--studio-blue-hover)]"
      >
        <Download size={15} /> Export
      </button>

      {aiOpen && (
        <dialog ref={visualDialog} onCancel={(event) => { event.preventDefault(); if (!aiBusy) setAiOpen(false); }}
          aria-labelledby="ai-image-title" className="fixed inset-0 m-auto w-[min(92vw,420px)] rounded-xl border border-neutral-700 bg-neutral-900 p-4 text-neutral-100 shadow-2xl backdrop:bg-black/75">
          <div id="ai-image-title" className="mb-2 flex items-center gap-1.5 text-sm font-medium text-neutral-200">
            <ImageIcon size={15} className="text-indigo-400" /> Generate a slide visual
          </div>
          <label className="mb-3 block text-sm">Visual type
            <select aria-label="Visual type" className="mt-1 w-full rounded-md border border-neutral-700 bg-neutral-950 p-2" value={kind}
              disabled={aiBusy} onChange={(event) => setKind(event.target.value as typeof kind)}>
              <option value="photo">Photo</option><option value="icon">Icon</option><option value="illustration">Illustration</option>
            </select>
          </label>
          <textarea
            aria-label="AI image prompt"
            autoFocus
            maxLength={2000}
            disabled={aiBusy}
            className="mb-2 h-20 w-full resize-none rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1.5 text-sm text-neutral-100 outline-none focus:border-indigo-500"
            placeholder="e.g. abstract gradient waves, dark blue and purple, minimal…"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
          />
          {aiError && <div role="alert" className="mb-2 text-xs text-red-400">{aiError}</div>}
          <div className="flex justify-end gap-2">
            <button
              className="rounded-md px-3 py-1.5 text-sm text-neutral-400 hover:bg-neutral-800"
              onClick={() => setAiOpen(false)}
              disabled={aiBusy}
            >
              Cancel
            </button>
            <button
              disabled={aiBusy || !aiPrompt.trim()}
              onClick={generateAiImage}
              className="flex items-center gap-1.5 rounded-md bg-[var(--studio-blue)] px-3 py-1.5 text-sm font-medium text-[#fff] hover:bg-[var(--studio-blue-hover)] disabled:opacity-50"
            >
              {aiBusy && <Loader2 size={14} className="animate-spin" />} {aiBusy ? "Generating…" : "Add visual"}
            </button>
          </div>
        </dialog>
      )}

      {urlOpen && (
        <dialog ref={urlDialog} onCancel={() => setUrlOpen(false)}
          aria-labelledby="url-image-title" className="fixed inset-0 m-auto w-[min(92vw,400px)] rounded-xl border border-neutral-700 bg-neutral-900 p-4 text-neutral-100 shadow-2xl backdrop:bg-black/75">
          <div id="url-image-title" className="mb-3 text-sm font-medium text-neutral-200">Add image from URL</div>
          <input
            autoFocus
            aria-label="Image URL"
            type="url"
            placeholder="https://example.com/image.jpg"
            className="mb-3 w-full rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1.5 text-sm text-neutral-100 outline-none focus:border-indigo-500"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") addImageFromUrl(); }}
          />
          <div className="flex justify-end gap-2">
            <button className="rounded-md px-3 py-1.5 text-sm text-neutral-400 hover:bg-neutral-800" onClick={() => setUrlOpen(false)}>Cancel</button>
            <button disabled={!imageUrl.trim()} onClick={addImageFromUrl}
              className="rounded-md bg-[var(--studio-blue)] px-3 py-1.5 text-sm font-medium text-[#fff] hover:bg-[var(--studio-blue-hover)] disabled:opacity-50">
              Add image
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
