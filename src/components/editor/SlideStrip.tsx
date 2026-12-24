"use client";

import { useRef, useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";
import { cn } from "@/lib/utils";
import { SlidePreview } from "@/components/SlidePreview";

export function SlideStrip() {
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const setCurrent = useEditorStore((s) => s.setCurrent);
  const addSlide = useEditorStore((s) => s.addSlide);
  const duplicateSlide = useEditorStore((s) => s.duplicateSlide);
  const removeSlide = useEditorStore((s) => s.removeSlide);
  const reorderSlide = useEditorStore((s) => s.reorderSlide);
  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);

  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dropIdx, setDropIdx] = useState<number | null>(null);
  const stripRef = useRef<HTMLDivElement>(null);

  const thumbW = 72;
  const thumbH = Math.round((thumbW * height) / width);

  function handleDragStart(i: number) {
    setDragIdx(i);
  }

  function handleDragOver(e: React.DragEvent, i: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDropIdx(i);
  }

  function handleDrop(e: React.DragEvent, i: number) {
    e.preventDefault();
    if (dragIdx !== null && dragIdx !== i) {
      reorderSlide(dragIdx, i);
    }
    setDragIdx(null);
    setDropIdx(null);
  }

  function handleDragEnd() {
    setDragIdx(null);
    setDropIdx(null);
  }

  return (
    <div ref={stripRef} className="editor-slide-strip flex shrink-0 items-center gap-2 overflow-x-auto border-t border-neutral-800 bg-neutral-950 px-3 py-2.5">
      {slides.map((slide, i) => {
        const isDragging = dragIdx === i;
        const isDropTarget = dropIdx === i && dragIdx !== i;
        return (
          <div
            key={slide.id}
            className={cn("group relative shrink-0 transition-transform", isDragging && "opacity-40", isDropTarget && "scale-105")}
            draggable
            onDragStart={() => handleDragStart(i)}
            onDragOver={(e) => handleDragOver(e, i)}
            onDrop={(e) => handleDrop(e, i)}
            onDragEnd={handleDragEnd}
          >
            {isDropTarget && (
              <div className="absolute -left-1.5 top-0 bottom-0 w-0.5 rounded-full bg-indigo-500" />
            )}
            <button
              onClick={() => setCurrent(i)}
              className={cn(
                "flex flex-col items-stretch overflow-hidden rounded-md border-2 p-0 text-left transition-colors",
                i === current ? "border-indigo-500" : "border-neutral-700 hover:border-neutral-500"
              )}
              style={{ width: thumbW, height: thumbH, background: slide.background }}
              title={`Slide ${i + 1} · Drag to reorder`}
              aria-label={`Select slide ${i + 1}`}
              aria-current={i === current ? "true" : undefined}
            >
              <div aria-hidden="true"><SlidePreview slide={slide} width={width} height={height} displayWidth={thumbW - 4} /></div>
            </button>
            <span className="absolute bottom-0.5 right-1 text-[9px] text-neutral-400">
              {i + 1}
            </span>
            <div className="absolute top-1 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-md border border-neutral-700 bg-neutral-900 px-1 py-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <button aria-label={`Duplicate slide ${i + 1}`} className="p-0.5 text-neutral-400 hover:text-white" title="Duplicate" onClick={() => duplicateSlide(i)}>
                <Copy size={12} />
              </button>
              <button aria-label={`Delete slide ${i + 1}`} className="p-0.5 text-neutral-400 hover:text-red-400" title="Delete" onClick={() => removeSlide(i)}>
                <Trash2 size={12} />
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
        aria-label="Add slide"
      >
        <Plus size={18} />
      </button>
    </div>
  );
}
