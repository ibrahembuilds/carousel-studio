"use client";

import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { cn } from "@/lib/utils";

export function SlideStrip() {
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const setCurrent = useEditorStore((s) => s.setCurrent);
  const addSlide = useEditorStore((s) => s.addSlide);
  const duplicateSlide = useEditorStore((s) => s.duplicateSlide);
  const removeSlide = useEditorStore((s) => s.removeSlide);
  const moveSlide = useEditorStore((s) => s.moveSlide);
  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);

  const thumbW = 72;
  const thumbH = Math.round((thumbW * height) / width);

  return (
    <div className="flex items-center gap-2 overflow-x-auto border-t border-neutral-800 bg-neutral-950 px-3 py-2.5">
      {slides.map((slide, i) => {
        const headline = slide.layers.find(
          (l) => l.type === "text" && (l.slot === "headline" || !l.slot)
        );
        return (
          <div key={slide.id} className="group relative shrink-0">
            <button
              onClick={() => setCurrent(i)}
              className={cn(
                "flex flex-col items-stretch overflow-hidden rounded-md border-2 p-0 text-left",
                i === current ? "border-indigo-500" : "border-neutral-700 hover:border-neutral-500"
              )}
              style={{ width: thumbW, height: thumbH, background: slide.background }}
              title={`Slide ${i + 1}`}
            >
              <span
                className="m-1.5 line-clamp-3 text-[7px] leading-tight"
                style={{
                  color: headline && headline.type === "text" ? headline.fill : "#888",
                }}
              >
                {headline && headline.type === "text" ? headline.text : ""}
              </span>
            </button>
            <span className="absolute bottom-0.5 right-1 text-[9px] text-neutral-400">
              {i + 1}
            </span>
            <div className="absolute -top-7 left-1/2 hidden -translate-x-1/2 items-center gap-0.5 rounded-md border border-neutral-700 bg-neutral-900 px-1 py-0.5 group-hover:flex">
              <button className="p-0.5 text-neutral-400 hover:text-white" title="Move left" onClick={() => moveSlide(i, -1)}>
                <ChevronLeft size={12} />
              </button>
              <button className="p-0.5 text-neutral-400 hover:text-white" title="Duplicate" onClick={() => duplicateSlide(i)}>
                <Copy size={12} />
              </button>
              <button className="p-0.5 text-neutral-400 hover:text-red-400" title="Delete" onClick={() => removeSlide(i)}>
                <Trash2 size={12} />
              </button>
              <button className="p-0.5 text-neutral-400 hover:text-white" title="Move right" onClick={() => moveSlide(i, 1)}>
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
        );
      })}
      <button
        onClick={addSlide}
        className="flex shrink-0 items-center justify-center rounded-md border-2 border-dashed border-neutral-700 text-neutral-500 hover:border-neutral-500 hover:text-neutral-300"
        style={{ width: thumbW, height: thumbH }}
        title="Add slide"
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
