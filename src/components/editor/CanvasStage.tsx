"use client";

import { useEffect, useRef, useState } from "react";
import type Konva from "konva";
import { Layer, Rect, Stage, Transformer } from "react-konva";
import { useEditorStore } from "@/stores/editorStore";
import type { TextLayer } from "@/lib/templates/schema";
import { LayerNode } from "./LayerNode";

export function CanvasStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [containerSize, setContainerSize] = useState({ w: 800, h: 600 });
  const [zoom, setZoom] = useState(1);

  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const selectedId = useEditorStore((s) => s.selectedId);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const select = useEditorStore((s) => s.select);
  const setEditingText = useEditorStore((s) => s.setEditingText);
  const updateLayer = useEditorStore((s) => s.updateLayer);

  const slide = slides[current];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setContainerSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = Math.max(
    0.02,
    Math.min((containerSize.w - 48) / width, (containerSize.h - 48) / height) * zoom
  );

  // attach transformer to the selected node (never to locked layers)
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const layer = slides[current]?.layers.find((l) => l.id === selectedId);
    const node = selectedId && layer && !layer.locked ? stage.findOne(`#${selectedId}`) : null;
    tr.nodes(node && !editingTextId ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedId, editingTextId, slides, current]);

  if (!slide) return <div ref={containerRef} className="flex-1" />;

  const editingLayer =
    editingTextId != null
      ? (slide.layers.find((l) => l.id === editingTextId && l.type === "text") as
          | TextLayer
          | undefined)
      : undefined;

  const stageW = width * scale;
  const stageH = height * scale;
  const offsetX = Math.max(0, (containerSize.w - stageW) / 2);
  const offsetY = Math.max(0, (containerSize.h - stageH) / 2);

  return (
    <div
      ref={containerRef}
      className="editor-canvas relative min-w-0 flex-1 overflow-auto bg-neutral-900"
    >
      <div
        className="absolute shadow-2xl"
        style={{ left: offsetX, top: offsetY, width: stageW, height: stageH }}
      >
        <Stage
          ref={stageRef}
          width={stageW}
          height={stageH}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={(e) => {
            if (e.target === e.target.getStage() || e.target.name() === "slide-bg") {
              select(null);
              setEditingText(null);
            }
          }}
        >
          <Layer>
            <Rect
              name="slide-bg"
              x={0}
              y={0}
              width={width}
              height={height}
              fill={slide.background}
            />
            {slide.layers.map((layer) => (
              <LayerNode
                key={layer.id}
                layer={layer}
                isEditing={editingTextId === layer.id}
                onSelect={() => select(layer.id)}
                onChange={(patch) => updateLayer(layer.id, patch)}
                onEditText={() => {
                  select(layer.id);
                  setEditingText(layer.id);
                }}
              />
            ))}
            <Transformer
              ref={trRef}
              rotateEnabled
              flipEnabled={false}
              boundBoxFunc={(oldBox, newBox) =>
                newBox.width < 10 || newBox.height < 10 ? oldBox : newBox
              }
            />
          </Layer>
        </Stage>

        {editingLayer && (
          <textarea
            autoFocus
            defaultValue={editingLayer.text}
            onFocus={(e) => e.target.select()}
            onBlur={(e) => {
              updateLayer(editingLayer.id, { text: e.target.value });
              setEditingText(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setEditingText(null);
              } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                (e.target as HTMLTextAreaElement).blur();
              }
              e.stopPropagation();
            }}
            className="absolute resize-none border-2 border-indigo-500 bg-transparent outline-none"
            style={{
              left: editingLayer.x * scale,
              top: editingLayer.y * scale,
              width: editingLayer.width * scale,
              height: Math.max(editingLayer.height * scale, 40),
              fontFamily: editingLayer.fontFamily,
              fontSize: editingLayer.fontSize * scale,
              fontWeight: editingLayer.fontStyle.includes("bold") ? 700 : 400,
              fontStyle: editingLayer.fontStyle.includes("italic") ? "italic" : "normal",
              color: editingLayer.fill,
              textAlign: editingLayer.align,
              lineHeight: editingLayer.lineHeight,
            }}
          />
        )}
      </div>

      <div className="editor-zoom-controls absolute bottom-3 right-3 flex items-center gap-1 rounded-lg bg-neutral-800/90 px-2 py-1 text-sm text-neutral-200">
        <button
          aria-label="Zoom out"
          className="px-2 py-0.5 hover:text-white"
          onClick={() => setZoom((z) => Math.max(0.3, +(z - 0.15).toFixed(2)))}
        >
          −
        </button>
        <span className="w-12 text-center tabular-nums">{Math.round(zoom * 100)}%</span>
        <button
          aria-label="Zoom in"
          className="px-2 py-0.5 hover:text-white"
          onClick={() => setZoom((z) => Math.min(3, +(z + 0.15).toFixed(2)))}
        >
          +
        </button>
        <button aria-label="Fit canvas" className="px-2 py-0.5 hover:text-white" onClick={() => setZoom(1)}>
          fit
        </button>
      </div>
    </div>
  );
}
