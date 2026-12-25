"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Lock, LockOpen, Trash2 } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { cn, isGradient, parseGradient, buildGradient } from "@/lib/utils";

const PRESETS = [
  { angle: 135, stops: ["#667eea", "#764ba2"] as [string, string] },
  { angle: 135, stops: ["#f093fb", "#f5576c"] as [string, string] },
  { angle: 135, stops: ["#4facfe", "#00f2fe"] as [string, string] },
  { angle: 135, stops: ["#43e97b", "#38f9d7"] as [string, string] },
  { angle: 135, stops: ["#fa709a", "#fee140"] as [string, string] },
  { angle: 135, stops: ["#a18cd1", "#fbc2eb"] as [string, string] },
];

function BackgroundSection({ background, onChange }: { background: string; onChange: (v: string) => void }) {
  const grad = isGradient(background) ? parseGradient(background) : null;
  const [mode, setMode] = useState<"solid" | "gradient">(grad ? "gradient" : "solid");

  const solidColor = grad ? grad.stops[0] : background;

  function switchMode(next: "solid" | "gradient") {
    setMode(next);
    if (next === "solid") {
      onChange(grad ? grad.stops[0] : background);
    } else {
      onChange(buildGradient(135, solidColor, "#764ba2"));
    }
  }

  return (
    <div className="border-b border-neutral-800 p-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">Background</span>
        <div className="flex gap-0.5 rounded-md border border-neutral-700 p-0.5 text-[10px]">
          {(["solid", "gradient"] as const).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={cn(
                "rounded px-1.5 py-0.5 capitalize",
                mode === m ? "bg-indigo-600 text-white" : "text-neutral-400 hover:text-white"
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {mode === "solid" ? (
        <input
          aria-label="Slide background color"
          type="color"
          value={background.startsWith("#") ? background : "#ffffff"}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-transparent"
        />
      ) : (
        <div className="space-y-2">
          <div
            className="h-8 w-full rounded border border-neutral-700"
            style={{ background }}
          />
          <div className="grid grid-cols-2 gap-1.5">
            <input
              aria-label="Gradient start color"
              type="color"
              value={grad?.stops[0] ?? "#667eea"}
              onChange={(e) => onChange(buildGradient(grad?.angle ?? 135, e.target.value, grad?.stops[1] ?? "#764ba2"))}
              className="h-7 w-full cursor-pointer rounded border border-neutral-700 bg-transparent"
            />
            <input
              aria-label="Gradient end color"
              type="color"
              value={grad?.stops[1] ?? "#764ba2"}
              onChange={(e) => onChange(buildGradient(grad?.angle ?? 135, grad?.stops[0] ?? "#667eea", e.target.value))}
              className="h-7 w-full cursor-pointer rounded border border-neutral-700 bg-transparent"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-neutral-500">Angle</span>
            <input
              aria-label="Gradient angle"
              type="range"
              min={0}
              max={360}
              step={15}
              value={grad?.angle ?? 135}
              onChange={(e) => onChange(buildGradient(Number(e.target.value), grad?.stops[0] ?? "#667eea", grad?.stops[1] ?? "#764ba2"))}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-500"
            />
            <span className="w-8 text-right text-[10px] tabular-nums text-neutral-400">{grad?.angle ?? 135}°</span>
          </div>
          <div className="flex gap-1">
            {PRESETS.map((p, i) => (
              <button
                key={i}
                aria-label={`Gradient preset ${i + 1}`}
                onClick={() => onChange(buildGradient(p.angle, p.stops[0], p.stops[1]))}
                className="h-5 flex-1 rounded border border-neutral-700 hover:border-neutral-500"
                style={{ background: buildGradient(p.angle, p.stops[0], p.stops[1]) }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function LayersPanel() {
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const selectedId = useEditorStore((s) => s.selectedId);
  const select = useEditorStore((s) => s.select);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const removeLayer = useEditorStore((s) => s.removeLayer);
  const duplicateLayer = useEditorStore((s) => s.duplicateLayer);
  const moveLayer = useEditorStore((s) => s.moveLayer);
  const toggleLayerVisibility = useEditorStore((s) => s.toggleLayerVisibility);
  const setSlideBackground = useEditorStore((s) => s.setSlideBackground);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const renameRef = useRef<HTMLInputElement>(null);

  const slide = slides[current];
  if (!slide) return null;

  // top-most first
  const layers = [...slide.layers].reverse();

  return (
    <div className="editor-layers-panel flex h-full w-56 flex-col border-r border-neutral-800 bg-neutral-950 text-sm">
      <BackgroundSection background={slide.background} onChange={setSlideBackground} />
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
                : "text-neutral-300 hover:bg-neutral-800",
              layer.visible === false && "opacity-40"
            )}
          >
            {renamingId === layer.id ? (
              <input
                ref={renameRef}
                autoFocus
                className="flex-1 truncate rounded bg-neutral-800 px-1 text-xs outline-none focus:ring-1 focus:ring-indigo-500"
                defaultValue={layer.name}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== layer.name) updateLayer(layer.id, { name: v });
                  setRenamingId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  if (e.key === "Escape") setRenamingId(null);
                  e.stopPropagation();
                }}
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <span
                className="flex-1 truncate"
                onDoubleClick={(e) => { e.stopPropagation(); setRenamingId(layer.id); }}
                title="Double-click to rename"
              >
                {layer.type === "text"
                  ? (layer.text || "Text").slice(0, 22)
                  : layer.name}
              </span>
            )}
            <button
              title={layer.visible === false ? "Show" : "Hide"}
              aria-label={layer.visible === false ? `Show ${layer.name}` : `Hide ${layer.name}`}
              onClick={(e) => {
                e.stopPropagation();
                toggleLayerVisibility(layer.id);
              }}
              className="text-neutral-500 transition-opacity hover:text-white opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus:opacity-100"
            >
              {layer.visible === false ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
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
