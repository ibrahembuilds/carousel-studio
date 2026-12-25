"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type Konva from "konva";
import { Layer, Line, Rect, Stage, Transformer } from "react-konva";
import { useEditorStore } from "@/stores/editorStore";
import type { Layer as LayerType, TextLayer } from "@/lib/templates/schema";
import { computeSnap } from "@/lib/snapGuides";
import { clamp, isGradient, parseGradient, gradientToKonva } from "@/lib/utils";
import { LayerNode } from "./LayerNode";

const MIN_ZOOM = 0.15;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.08;

export function CanvasStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [containerSize, setContainerSize] = useState({ w: 800, h: 600 });
  const [zoom, setZoom] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });

  const width = useEditorStore((s) => s.width);
  const height = useEditorStore((s) => s.height);
  const slides = useEditorStore((s) => s.slides);
  const current = useEditorStore((s) => s.current);
  const selectedId = useEditorStore((s) => s.selectedId);
  const editingTextId = useEditorStore((s) => s.editingTextId);
  const select = useEditorStore((s) => s.select);
  const setEditingText = useEditorStore((s) => s.setEditingText);
  const updateLayer = useEditorStore((s) => s.updateLayer);
  const snapGuides = useEditorStore((s) => s.snapGuides);
  const setSnapGuides = useEditorStore((s) => s.setSnapGuides);
  const showGrid = useEditorStore((s) => s.showGrid);
  const gridSize = useEditorStore((s) => s.gridSize);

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

  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    const layer = slides[current]?.layers.find((l) => l.id === selectedId);
    const node = selectedId && layer && !layer.locked ? stage.findOne(`#${selectedId}`) : null;
    tr.nodes(node && !editingTextId ? [node] : []);
    tr.getLayer()?.batchDraw();
  }, [selectedId, editingTextId, slides, current]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = -e.deltaY * 0.002;
      setZoom((z) => clamp(+(z + delta).toFixed(3), MIN_ZOOM, MAX_ZOOM));
    } else {
      setPanOffset((p) => ({
        x: p.x - e.deltaX * 0.5,
        y: p.y - e.deltaY * 0.5,
      }));
    }
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      isPanning.current = true;
      panStart.current = { x: e.clientX - panOffset.x, y: e.clientY - panOffset.y };
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      e.preventDefault();
    }
  }, [panOffset]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isPanning.current) return;
    setPanOffset({
      x: e.clientX - panStart.current.x,
      y: e.clientY - panStart.current.y,
    });
  }, []);

  const handlePointerUp = useCallback(() => {
    isPanning.current = false;
  }, []);

  const handleDragMove = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>, layer: LayerType) => {
      const node = e.target;
      const currentSlide = useEditorStore.getState().slides[useEditorStore.getState().current];
      if (!currentSlide) return;
      const others = currentSlide.layers.filter((l) => l.id !== layer.id);
      const moving = { ...layer, x: Math.round(node.x()), y: Math.round(node.y()) };
      const snap = computeSnap(
        moving,
        others,
        useEditorStore.getState().width,
        useEditorStore.getState().height,
        useEditorStore.getState().showGrid ? useEditorStore.getState().gridSize : undefined,
      );
      node.x(snap.x);
      node.y(snap.y);
      setSnapGuides(snap.guides);
    },
    [setSnapGuides]
  );

  const handleDragEnd = useCallback(
    (e: Konva.KonvaEventObject<DragEvent>, layer: LayerType) => {
      updateLayer(layer.id, { x: Math.round(e.target.x()), y: Math.round(e.target.y()) });
      setSnapGuides([]);
    },
    [updateLayer, setSnapGuides]
  );

  const fitZoom = useCallback(() => {
    setZoom(1);
    setPanOffset({ x: 0, y: 0 });
  }, []);

  if (!slide) return <div ref={containerRef} className="flex-1" />;

  const editingLayer =
    editingTextId != null
      ? (slide.layers.find((l) => l.id === editingTextId && l.type === "text") as
          | TextLayer
          | undefined)
      : undefined;

  const stageW = width * scale;
  const stageH = height * scale;
  const offsetX = Math.max(0, (containerSize.w - stageW) / 2) + panOffset.x;
  const offsetY = Math.max(0, (containerSize.h - stageH) / 2) + panOffset.y;

  const gridLines: React.ReactNode[] = [];
  if (showGrid && gridSize > 0) {
    for (let x = gridSize; x < width; x += gridSize) {
      gridLines.push(
        <Line key={`gv${x}`} points={[x, 0, x, height]} stroke="#4444cc" strokeWidth={0.5} opacity={0.4} dash={[4, 4]} listening={false} />
      );
    }
    for (let y = gridSize; y < height; y += gridSize) {
      gridLines.push(
        <Line key={`gh${y}`} points={[0, y, width, y]} stroke="#4444cc" strokeWidth={0.5} opacity={0.4} dash={[4, 4]} listening={false} />
      );
    }
  }

  return (
    <div
      ref={containerRef}
      className="editor-canvas relative min-w-0 flex-1 overflow-hidden"
      style={{ background: "repeating-conic-gradient(#1a1d23 0% 25%, #15181e 0% 50%) 0 0 / 20px 20px", cursor: isPanning.current ? "grabbing" : undefined }}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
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
              {...(() => {
                const g = isGradient(slide.background) ? parseGradient(slide.background) : null;
                return g ? gradientToKonva(g, width, height) : { fill: slide.background };
              })()}
            />
            {gridLines}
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
                onDragMove={(e) => handleDragMove(e, layer)}
                onDragEnd={(e) => handleDragEnd(e, layer)}
              />
            ))}

            {snapGuides.map((guide, i) =>
              guide.orientation === "v" ? (
                <Line key={`sg${i}`} points={[guide.position, 0, guide.position, height]} stroke="#ff3366" strokeWidth={1 / scale} dash={[6 / scale, 4 / scale]} listening={false} />
              ) : (
                <Line key={`sg${i}`} points={[0, guide.position, width, guide.position]} stroke="#ff3366" strokeWidth={1 / scale} dash={[6 / scale, 4 / scale]} listening={false} />
              )
            )}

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

      <div className="editor-status-bar absolute bottom-0 left-0 right-0 flex items-center justify-between border-t border-neutral-800/60 bg-neutral-950/80 px-3 py-1 text-[10px] text-neutral-500 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span>{width} × {height}</span>
          <span>Slide {current + 1}/{slides.length}</span>
          {selectedId && (() => {
            const sel = slide.layers.find((l) => l.id === selectedId);
            return sel ? <span className="text-indigo-400">{sel.name} · {Math.round(sel.width)}×{Math.round(sel.height)} at ({Math.round(sel.x)},{Math.round(sel.y)})</span> : null;
          })()}
        </div>
        <div className="flex items-center gap-1">
          <button
            aria-label="Zoom out"
            className="px-1.5 py-0.5 hover:text-white"
            onClick={() => setZoom((z) => clamp(+(z - ZOOM_STEP).toFixed(2), MIN_ZOOM, MAX_ZOOM))}
          >
            −
          </button>
          <select
            aria-label="Zoom level"
            className="w-16 cursor-pointer appearance-none bg-transparent text-center text-[10px] tabular-nums text-neutral-400 outline-none hover:text-white"
            value={Math.round(zoom * 100)}
            onChange={(e) => setZoom(clamp(Number(e.target.value) / 100, MIN_ZOOM, MAX_ZOOM))}
          >
            {[25, 50, 75, 100, 150, 200, 300].map((z) => (
              <option key={z} value={z} className="bg-neutral-900">{z}%</option>
            ))}
            {![25, 50, 75, 100, 150, 200, 300].includes(Math.round(zoom * 100)) && (
              <option value={Math.round(zoom * 100)} className="bg-neutral-900">{Math.round(zoom * 100)}%</option>
            )}
          </select>
          <button
            aria-label="Zoom in"
            className="px-1.5 py-0.5 hover:text-white"
            onClick={() => setZoom((z) => clamp(+(z + ZOOM_STEP).toFixed(2), MIN_ZOOM, MAX_ZOOM))}
          >
            +
          </button>
          <button aria-label="Fit canvas" className="px-1.5 py-0.5 hover:text-white" onClick={fitZoom}>
            fit
          </button>
        </div>
      </div>
    </div>
  );
}
