"use client";

import { ArrowDown, ArrowUp, Copy, Lock, LockOpen, Trash2 } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { cn } from "@/lib/utils";

export function LayersPanel() {
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const selectedId = useEditorStore((s) => s.selectedId);
  const select = useEditorStore((s) => s.select);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const removeLayer = useEditorStore((s) => s.removeLayer);
  const duplicateLayer = useEditorStore((s) => s.duplicateLayer);
  const moveLayer = useEditorStore((s) => s.moveLayer);
  const setSlideBackground = useEditorStore((s) => s.setSlideBackground);

  const slide = slides[current];
  if (!slide) return null;

  // top-most first
  const layers = [...slide.layers].reverse();

  return (
    <div className="editor-layers-panel flex h-full w-56 flex-col border-r border-neutral-800 bg-neutral-950 text-sm">
      <div className="border-b border-neutral-800 p-3">
        <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-neutral-500">
          Slide background
        </div>
        <input
          aria-label="Slide background color"
          type="color"
          value={slide.background}
          onChange={(e) => setSlideBackground(e.target.value)}
          className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-transparent"
        />
      </div>
      <div className="p-3 pb-1 text-xs font-medium uppercase tracking-wide text-neutral-500">
        Layers
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {layers.map((layer) => (
          <div
            key={layer.id}
            onClick={() => select(layer.id)}
            className={cn(
              "group mb-1 flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5",
              selectedId === layer.id
                ? "bg-indigo-600/20 text-indigo-200"
                : "text-neutral-300 hover:bg-neutral-800"
            )}
          >
            <span className="flex-1 truncate">
              {layer.type === "text"
                ? (layer.text || "Text").slice(0, 22)
                : layer.name}
            </span>
            <button
              title={layer.locked ? "Unlock" : "Lock"}
              aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
              onClick={(e) => {
                e.stopPropagation();
                updateLayer(layer.id, { locked: !layer.locked });
              }}
              className="opacity-0 text-neutral-500 transition-opacity hover:text-white group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
            >
              {layer.locked ? <Lock size={13} /> : <LockOpen size={13} />}
            </button>
            <button
              title="Move up"
              aria-label={`Move ${layer.name} up`}
              onClick={(e) => {
                e.stopPropagation();
                moveLayer(layer.id, "up");
              }}
              className="opacity-0 text-neutral-500 transition-opacity hover:text-white group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
            >
              <ArrowUp size={13} />
            </button>
            <button
              title="Move down"
              aria-label={`Move ${layer.name} down`}
              onClick={(e) => {
                e.stopPropagation();
                moveLayer(layer.id, "down");
              }}
              className="opacity-0 text-neutral-500 transition-opacity hover:text-white group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
            >
              <ArrowDown size={13} />
            </button>
            <button
              title="Duplicate"
              aria-label={`Duplicate ${layer.name}`}
              onClick={(e) => {
                e.stopPropagation();
                duplicateLayer(layer.id);
              }}
              className="opacity-0 text-neutral-500 transition-opacity hover:text-white group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
            >
              <Copy size={13} />
            </button>
            <button
              title="Delete"
              aria-label={`Delete ${layer.name}`}
              onClick={(e) => {
                e.stopPropagation();
                removeLayer(layer.id);
              }}
              className="opacity-0 text-neutral-500 transition-opacity hover:text-red-400 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        {layers.length === 0 && (
          <div className="px-2 py-4 text-xs text-neutral-600">
            No layers yet. Add text or shapes from the toolbar.
          </div>
        )}
      </div>
    </div>
  );
}
