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

export function PropertiesPanel({ allowAI = true }: { allowAI?: boolean }) {
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const selectedId = useEditorStore((s) => s.selectedId);
  const updateLayer = useEditorStore((s) => s.updateLayer);

  const layer = slides[current]?.layers.find((l) => l.id === selectedId);

  return (
    <div className="editor-properties-panel flex h-full w-64 flex-col overflow-y-auto border-l border-neutral-800 bg-neutral-950 p-3 text-sm text-neutral-200">
      {!layer ? (
        <div className="text-xs text-neutral-600">
          Select a layer on the canvas to edit its properties, or double-click text to
          edit it inline.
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
            <div>
              <span className={label}>Opacity</span>
              <Num
                ariaLabel="Layer opacity"
                value={layer.opacity}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) => updateLayer(layer.id, { opacity: v })}
              />
            </div>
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
                  <input
                    aria-label="Text color"
                    type="color"
                    value={layer.fill}
                    onChange={(e) => updateLayer(layer.id, { fill: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-transparent"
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
                  <input
                    aria-label="Shape fill color"
                    type="color"
                    value={layer.fill}
                    onChange={(e) => updateLayer(layer.id, { fill: e.target.value })}
                    className="h-8 w-full cursor-pointer rounded border border-neutral-700 bg-transparent"
                  />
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
