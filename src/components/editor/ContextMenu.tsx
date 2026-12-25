"use client";

import { useEffect, useRef } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Clipboard,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  Lock,
  LockOpen,
  Scissors,
  Trash2,
} from "lucide-react";
import { useEditorStore } from "@/stores/editorStore";

type Props = {
  x: number;
  y: number;
  layerId: string;
  onClose: () => void;
};

const item =
  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-neutral-200 hover:bg-neutral-700 disabled:opacity-40";

export function ContextMenu({ x, y, layerId, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const layer = slides[current]?.layers.find((l) => l.id === layerId);

  useEffect(() => {
    function close(e: MouseEvent | KeyboardEvent) {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      onClose();
    }
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", close);
    };
  }, [onClose]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.right > window.innerWidth) el.style.left = `${x - rect.width}px`;
    if (rect.bottom > window.innerHeight) el.style.top = `${y - rect.height}px`;
  }, [x, y]);

  if (!layer) return null;

  const s = useEditorStore.getState();

  function act(fn: () => void) {
    fn();
    onClose();
  }

  return (
    <div
      ref={ref}
      role="menu"
      className="editor-context-menu fixed z-[60] min-w-[180px] rounded-lg border border-neutral-700 bg-neutral-800 p-1 shadow-2xl"
      style={{ left: x, top: y }}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button role="menuitem" className={item} onClick={() => act(() => s.copyLayer())}>
        <Copy size={13} /> Copy <span className="ml-auto text-neutral-500">Ctrl+C</span>
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.cutLayer())}>
        <Scissors size={13} /> Cut <span className="ml-auto text-neutral-500">Ctrl+X</span>
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.pasteLayer())} disabled={!s.clipboard}>
        <Clipboard size={13} /> Paste <span className="ml-auto text-neutral-500">Ctrl+V</span>
      </button>
      <div className="my-1 h-px bg-neutral-700" />
      <button role="menuitem" className={item} onClick={() => act(() => s.duplicateLayer(layerId))}>
        <Copy size={13} /> Duplicate <span className="ml-auto text-neutral-500">Ctrl+D</span>
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.removeLayer(layerId))}>
        <Trash2 size={13} /> Delete <span className="ml-auto text-neutral-500">Del</span>
      </button>
      <div className="my-1 h-px bg-neutral-700" />
      <button role="menuitem" className={item} onClick={() => act(() => s.updateLayer(layerId, { locked: !layer.locked }))}>
        {layer.locked ? <LockOpen size={13} /> : <Lock size={13} />}
        {layer.locked ? "Unlock" : "Lock"}
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.toggleLayerVisibility(layerId))}>
        {layer.visible === false ? <Eye size={13} /> : <EyeOff size={13} />}
        {layer.visible === false ? "Show" : "Hide"}
      </button>
      <div className="my-1 h-px bg-neutral-700" />
      <button role="menuitem" className={item} onClick={() => act(() => s.flipLayer(layerId, "x"))}>
        <FlipHorizontal2 size={13} /> Flip horizontal
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.flipLayer(layerId, "y"))}>
        <FlipVertical2 size={13} /> Flip vertical
      </button>
      <div className="my-1 h-px bg-neutral-700" />
      <button role="menuitem" className={item} onClick={() => act(() => s.moveLayer(layerId, "top"))}>
        <ChevronsUp size={13} /> Bring to front
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.moveLayer(layerId, "up"))}>
        <ArrowUp size={13} /> Bring forward <span className="ml-auto text-neutral-500">Ctrl+]</span>
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.moveLayer(layerId, "down"))}>
        <ArrowDown size={13} /> Send backward <span className="ml-auto text-neutral-500">Ctrl+[</span>
      </button>
      <button role="menuitem" className={item} onClick={() => act(() => s.moveLayer(layerId, "bottom"))}>
        <ChevronsDown size={13} /> Send to back
      </button>
    </div>
  );
}
