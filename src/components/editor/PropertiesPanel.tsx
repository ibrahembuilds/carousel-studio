"use client";

import { AlignCenter, AlignLeft, AlignRight, Bold, Italic } from "lucide-react";
import { FONTS } from "@/lib/templates/schema";
import { useEditorStore } from "@/stores/editorStore";
import { cn } from "@/lib/utils";
import { AiMenu } from "./AiMenu";

const label = "mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500";
const input =
  "w-full rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-sm text-neutral-100 outline-none focus:border-indigo-500";

function Num({
  ariaLabel,
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  ariaLabel: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <input
      aria-label={ariaLabel}
      type="number"
      className={input}
      value={Math.round(value * 100) / 100}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (!Number.isNaN(v)) onChange(v);
      }}
    />
  );
}

function Slider({
  ariaLabel,
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
}: {
  ariaLabel: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        aria-label={ariaLabel}
        type="range"
        className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-500"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <span className="w-10 text-right text-xs tabular-nums text-neutral-400">
        {Math.round(value * 100)}%
      </span>
    </div>
  );
}

function ColorField({ ariaLabel, value, onChange }: { ariaLabel: string; value: string; onChange: (c: string) => void }) {
  const recentColors = useEditorStore((s) => s.recentColors);
  const trackColor = useEditorStore((s) => s.trackColor);
  return (
    <div>
      <input
        aria-label={ariaLabel}
        type="color"
        value={value}
        onChange={(e) => { onChange(e.target.value); trackColor(e.target.value); }}
        className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-transparent"
      />
      {recentColors.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-0.5">
          {recentColors.slice(0, 8).map((c) => (
            <button
              key={c}
              aria-label={`Use color ${c}`}
              onClick={() => { onChange(c); trackColor(c); }}
              className={cn("h-4 w-4 rounded-sm border", c === value ? "border-indigo-500" : "border-neutral-700 hover:border-neutral-500")}
              style={{ background: c }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function PropertiesPanel({ allowAI = true }: { allowAI?: boolean }) {
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const selectedId = useEditorStore((s) => s.selectedId);
  const updateLayer = useEditorStore((s) => s.updateLayer);

  const layer = slides[current]?.layers.find((l) => l.id === selectedId);

  return (
    <div className="editor-properties-panel flex h-full w-64 flex-col overflow-y-auto border-l border-neutral-800 bg-neutral-950 p-3 text-sm text-neutral-200">
      {!layer ? (
        <div className="space-y-3 text-xs text-neutral-600">
          <p>Select a layer on the canvas to edit its properties, or double-click text to edit it inline.</p>
          <div className="rounded-lg border border-neutral-800 p-2.5">
            <p className="mb-1.5 font-semibold text-neutral-400">Shortcuts</p>
            <div className="space-y-1 text-neutral-500">
              <div className="flex justify-between"><span>Copy</span><kbd className="text-neutral-600">Ctrl+C</kbd></div>
              <div className="flex justify-between"><span>Paste</span><kbd className="text-neutral-600">Ctrl+V</kbd></div>
              <div className="flex justify-between"><span>Duplicate</span><kbd className="text-neutral-600">Ctrl+D</kbd></div>
              <div className="flex justify-between"><span>Nudge</span><kbd className="text-neutral-600">↑↓←→</kbd></div>
              <div className="flex justify-between"><span>Nudge 10px</span><kbd className="text-neutral-600">Shift+↑↓←→</kbd></div>
              <div className="flex justify-between"><span>Grid</span><kbd className="text-neutral-600">Ctrl+G</kbd></div>
              <div className="flex justify-between"><span>Undo</span><kbd className="text-neutral-600">Ctrl+Z</kbd></div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2">
            <div>
              <span className={label}>X</span>
              <Num ariaLabel="Layer X position" value={layer.x} onChange={(v) => updateLayer(layer.id, { x: v })} />
            </div>
            <div>
              <span className={label}>Y</span>
              <Num ariaLabel="Layer Y position" value={layer.y} onChange={(v) => updateLayer(layer.id, { y: v })} />
            </div>
            <div>
              <span className={label}>Width</span>
              <Num ariaLabel="Layer width" value={layer.width} min={10} onChange={(v) => updateLayer(layer.id, { width: v })} />
            </div>
            <div>
              <span className={label}>Height</span>
              <Num ariaLabel="Layer height" value={layer.height} min={10} onChange={(v) => updateLayer(layer.id, { height: v })} />
            </div>
            <div>
              <span className={label}>Rotation</span>
              <Num ariaLabel="Layer rotation" value={layer.rotation} onChange={(v) => updateLayer(layer.id, { rotation: v })} />
            </div>
          </div>

          <div className="mb-3">
            <span className={label}>Opacity</span>
            <Slider ariaLabel="Layer opacity" value={layer.opacity} onChange={(v) => updateLayer(layer.id, { opacity: v })} />
          </div>

          {layer.type === "text" && (
            <div className="mb-3 space-y-3 border-t border-neutral-800 pt-3">
              <div>
                <span className={label}>Text</span>
                <textarea
                  aria-label="Layer text"
                  className={cn(input, "h-20 resize-none")}
                  value={layer.text}
                  onChange={(e) => updateLayer(layer.id, { text: e.target.value })}
                />
              </div>
              <div>
                <span className={label}>Font</span>
                <select
                  aria-label="Text font"
                  className={input}
                  value={layer.fontFamily}
                  onChange={(e) => updateLayer(layer.id, { fontFamily: e.target.value })}
                >
                  {FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className={label}>Size</span>
                  <Num
                    ariaLabel="Font size"
                    value={layer.fontSize}
                    min={8}
                    onChange={(v) => updateLayer(layer.id, { fontSize: v })}
                  />
                </div>
                <div>
                  <span className={label}>Color</span>
                  <ColorField ariaLabel="Text color" value={layer.fill} onChange={(c) => updateLayer(layer.id, { fill: c })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className={label}>Line height</span>
                  <input
                    aria-label="Line height"
                    type="range"
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-neutral-700 accent-indigo-500 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-500"
                    min={0.8}
                    max={3}
                    step={0.05}
                    value={layer.lineHeight}
                    onChange={(e) => updateLayer(layer.id, { lineHeight: parseFloat(e.target.value) })}
                  />
                  <span className="mt-0.5 block text-right text-[10px] tabular-nums text-neutral-500">{layer.lineHeight.toFixed(2)}</span>
                </div>
                <div>
                  <span className={label}>Letter spacing</span>
                  <Num
                    ariaLabel="Letter spacing"
                    value={(layer as Record<string, unknown>).letterSpacing as number ?? 0}
                    min={-5}
                    max={20}
                    step={0.5}
                    onChange={(v) => updateLayer(layer.id, { letterSpacing: v } as Partial<typeof layer>)}
                  />
                </div>
              </div>
              <div className="flex gap-1">
                {(
                  [
                    ["left", AlignLeft],
                    ["center", AlignCenter],
                    ["right", AlignRight],
                  ] as const
                ).map(([align, Icon]) => (
                  <button
                    key={align}
                    aria-label={`Align text ${align}`}
                    aria-pressed={layer.align === align}
                    onClick={() => updateLayer(layer.id, { align })}
                    className={cn(
                      "rounded-md border border-neutral-700 p-1.5",
                      layer.align === align
                        ? "bg-indigo-600 text-white"
                        : "text-neutral-400 hover:bg-neutral-800"
                    )}
                  >
                    <Icon size={14} />
                  </button>
                ))}
                <button
                  aria-label="Bold text"
                  aria-pressed={layer.fontStyle.includes("bold")}
                  onClick={() =>
                    updateLayer(layer.id, {
                      fontStyle: layer.fontStyle.includes("bold")
                        ? layer.fontStyle.replace("bold", "").trim() || "normal"
                        : layer.fontStyle === "normal"
                          ? "bold"
                          : `bold ${layer.fontStyle}`,
                    })
                  }
                  className={cn(
                    "rounded-md border border-neutral-700 p-1.5",
                    layer.fontStyle.includes("bold")
                      ? "bg-indigo-600 text-white"
                      : "text-neutral-400 hover:bg-neutral-800"
                  )}
                >
                  <Bold size={14} />
                </button>
                <button
                  aria-label="Italic text"
                  aria-pressed={layer.fontStyle.includes("italic")}
                  onClick={() =>
                    updateLayer(layer.id, {
                      fontStyle: layer.fontStyle.includes("italic")
                        ? layer.fontStyle.replace("italic", "").trim() || "normal"
                        : layer.fontStyle === "normal"
                          ? "italic"
                          : `${layer.fontStyle} italic`,
                    })
                  }
                  className={cn(
                    "rounded-md border border-neutral-700 p-1.5",
                    layer.fontStyle.includes("italic")
                      ? "bg-indigo-600 text-white"
                      : "text-neutral-400 hover:bg-neutral-800"
                  )}
                >
                  <Italic size={14} />
                </button>
              </div>
            </div>
          )}

          {layer.type === "shape" && (
            <div className="mb-3 space-y-3 border-t border-neutral-800 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className={label}>Fill</span>
                  <ColorField ariaLabel="Shape fill color" value={layer.fill} onChange={(c) => updateLayer(layer.id, { fill: c })} />
                </div>
                <div>
                  <span className={label}>Radius</span>
                  <Num
                    ariaLabel="Shape corner radius"
                    value={layer.cornerRadius}
                    min={0}
                    onChange={(v) => updateLayer(layer.id, { cornerRadius: v })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className={label}>Stroke</span>
                  <ColorField ariaLabel="Stroke color" value={layer.stroke ?? "#000000"} onChange={(c) => updateLayer(layer.id, { stroke: c })} />
                </div>
                <div>
                  <span className={label}>Stroke width</span>
                  <Num
                    ariaLabel="Stroke width"
                    value={layer.strokeWidth}
                    min={0}
                    max={50}
                    onChange={(v) => updateLayer(layer.id, { strokeWidth: v })}
                  />
                </div>
              </div>
            </div>
          )}

          {layer.type === "image" && (
            <div className="mb-3 space-y-3 border-t border-neutral-800 pt-3">
              <div>
                <span className={label}>Image URL</span>
                <input
                  aria-label="Image URL"
                  className={input}
                  value={layer.src}
                  onChange={(e) => updateLayer(layer.id, { src: e.target.value })}
                />
              </div>
              <div>
                <span className={label}>Corner radius</span>
                <Num
                  ariaLabel="Image corner radius"
                  value={layer.cornerRadius}
                  min={0}
                  onChange={(v) => updateLayer(layer.id, { cornerRadius: v })}
                />
              </div>
            </div>
          )}

          {allowAI && <AiMenu layer={layer} />}
        </>
      )}
    </div>
  );
}
