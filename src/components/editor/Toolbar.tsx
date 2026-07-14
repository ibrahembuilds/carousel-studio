"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  ImageIcon,
  Loader2,
  Redo2,
  Sparkles,
  Square,
  Type,
  Undo2,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { uid } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";
import type { ImageLayer, ShapeLayer, TextLayer } from "@/lib/templates/schema";

const tbtn =
  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-neutral-300 hover:bg-neutral-800 disabled:opacity-40";

export function Toolbar({ onExport }: { onExport: () => void }) {
  const title = useEditorStore((s) => s.title);
  const setTitle = useEditorStore((s) => s.setTitle);
  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);
  const addLayer = useEditorStore((s) => s.addLayer);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const saveState = useEditorStore((s) => s.saveState);
  const dirty = useEditorStore((s) => s.dirty);

  const fileRef = useRef<HTMLInputElement>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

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

  function addShape() {
    const layer: ShapeLayer = {
      id: uid("l"),
      name: "Rectangle",
      type: "shape",
      shape: "rect",
      x: Math.round(width * 0.3),
      y: Math.round(height * 0.35),
      width: Math.round(width * 0.4),
      height: Math.round(width * 0.25),
      rotation: 0,
      opacity: 1,
      locked: false,
      fill: "#6366f1",
      strokeWidth: 0,
      cornerRadius: 16,
    };
    addLayer(layer);
  }

  async function uploadImage(file: File) {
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
      src: publicUrl,
      x: Math.round(width * 0.2),
      y: Math.round(height * 0.25),
      width: Math.round(width * 0.6),
      height: Math.round(width * 0.6),
      rotation: 0,
      opacity: 1,
      locked: false,
      cornerRadius: 0,
    };
    addLayer(layer);
  }

  async function generateAiImage() {
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed");
      const layer: ImageLayer = {
        id: uid("l"),
        name: "AI image",
        type: "image",
        src: data.url,
        x: 0,
        y: 0,
        width,
        height,
        rotation: 0,
        opacity: 1,
        locked: false,
        cornerRadius: 0,
      };
      addLayer(layer);
      setAiOpen(false);
      setAiPrompt("");
    } catch (e) {
      setAiError(String(e instanceof Error ? e.message : e));
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="relative flex items-center gap-1 border-b border-neutral-800 bg-neutral-950 px-3 py-2">
      <Link href="/dashboard" className={tbtn} title="Back to dashboard">
        <ArrowLeft size={16} />
      </Link>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="w-56 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-neutral-100 outline-none hover:border-neutral-700 focus:border-indigo-500"
      />
      <span className="mr-2 text-xs text-neutral-500">
        {saveState === "saving" ? "Saving…" : dirty ? "Unsaved changes" : saveState === "error" ? "Save failed" : "Saved"}
      </span>

      <div className="mx-2 h-5 w-px bg-neutral-800" />

      <button className={tbtn} onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
        <Undo2 size={16} />
      </button>
      <button className={tbtn} onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Y)">
        <Redo2 size={16} />
      </button>

      <div className="mx-2 h-5 w-px bg-neutral-800" />

      <button className={tbtn} onClick={addText}>
        <Type size={16} /> Text
      </button>
      <button className={tbtn} onClick={addShape}>
        <Square size={16} /> Shape
      </button>
      <button className={tbtn} onClick={() => fileRef.current?.click()}>
        <Upload size={16} /> Image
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
        <Sparkles size={16} /> AI image
      </button>

      <div className="flex-1" />

      <button
        onClick={onExport}
        className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
      >
        <Download size={15} /> Export
      </button>

      {aiOpen && (
        <div className="absolute left-1/2 top-full z-20 mt-2 w-96 -translate-x-1/2 rounded-xl border border-neutral-700 bg-neutral-900 p-3 shadow-2xl">
          <div className="mb-2 flex items-center gap-1.5 text-sm font-medium text-neutral-200">
            <ImageIcon size={15} className="text-indigo-400" /> Generate an image with AI
          </div>
          <textarea
            autoFocus
            className="mb-2 h-20 w-full resize-none rounded-md border border-neutral-700 bg-neutral-950 px-2 py-1.5 text-sm text-neutral-100 outline-none focus:border-indigo-500"
            placeholder="e.g. abstract gradient waves, dark blue and purple, minimal"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
          />
          {aiError && <div className="mb-2 text-xs text-red-400">{aiError}</div>}
          <div className="flex justify-end gap-2">
            <button
              className="rounded-md px-3 py-1.5 text-sm text-neutral-400 hover:bg-neutral-800"
              onClick={() => setAiOpen(false)}
            >
              Cancel
            </button>
            <button
              disabled={aiBusy || !aiPrompt.trim()}
              onClick={generateAiImage}
              className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {aiBusy && <Loader2 size={14} className="animate-spin" />} Generate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
