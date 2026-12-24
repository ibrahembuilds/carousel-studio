import type { Layer } from "./templates/schema";
import type { SnapGuide } from "@/stores/editorStore";

const SNAP_THRESHOLD = 6;

type Rect = { x: number; y: number; width: number; height: number };

function layerRect(l: Layer): Rect {
  return { x: l.x, y: l.y, width: l.width, height: l.height };
}

function rectEdges(r: Rect) {
  return {
    left: r.x,
    right: r.x + r.width,
    top: r.y,
    bottom: r.y + r.height,
    centerX: r.x + r.width / 2,
    centerY: r.y + r.height / 2,
  };
}

export type SnapResult = {
  x: number;
  y: number;
  guides: SnapGuide[];
};

export function computeSnap(
  dragging: Layer,
  others: Layer[],
  canvasWidth: number,
  canvasHeight: number,
  gridSize?: number,
): SnapResult {
  const moving = rectEdges(layerRect(dragging));
  const guides: SnapGuide[] = [];
  let snapX = dragging.x;
  let snapY = dragging.y;
  let bestDx = SNAP_THRESHOLD + 1;
  let bestDy = SNAP_THRESHOLD + 1;

  const targets: Rect[] = others
    .filter((l) => l.id !== dragging.id && !l.locked)
    .map(layerRect);

  targets.push({ x: 0, y: 0, width: canvasWidth, height: canvasHeight });

  for (const target of targets) {
    const t = rectEdges(target);

    const hPairs: [number, number][] = [
      [moving.left, t.left],
      [moving.left, t.centerX],
      [moving.left, t.right],
      [moving.centerX, t.left],
      [moving.centerX, t.centerX],
      [moving.centerX, t.right],
      [moving.right, t.left],
      [moving.right, t.centerX],
      [moving.right, t.right],
    ];

    for (const [src, dst] of hPairs) {
      const dist = Math.abs(src - dst);
      if (dist < bestDx) {
        bestDx = dist;
        snapX = dragging.x + (dst - src);
        guides.length = 0;
        guides.push({ orientation: "v", position: dst });
      } else if (dist === bestDx && dist <= SNAP_THRESHOLD) {
        guides.push({ orientation: "v", position: dst });
      }
    }

    const vPairs: [number, number][] = [
      [moving.top, t.top],
      [moving.top, t.centerY],
      [moving.top, t.bottom],
      [moving.centerY, t.top],
      [moving.centerY, t.centerY],
      [moving.centerY, t.bottom],
      [moving.bottom, t.top],
      [moving.bottom, t.centerY],
      [moving.bottom, t.bottom],
    ];

    for (const [src, dst] of vPairs) {
      const dist = Math.abs(src - dst);
      if (dist < bestDy) {
        bestDy = dist;
        snapY = dragging.y + (dst - src);
        const existing = guides.filter((g) => g.orientation === "v");
        guides.length = 0;
        guides.push(...existing, { orientation: "h", position: dst });
      } else if (dist === bestDy && dist <= SNAP_THRESHOLD) {
        guides.push({ orientation: "h", position: dst });
      }
    }
  }

  if (bestDx > SNAP_THRESHOLD) {
    snapX = dragging.x;
    const removed = guides.filter((g) => g.orientation !== "v");
    guides.length = 0;
    guides.push(...removed);
  }
  if (bestDy > SNAP_THRESHOLD) {
    snapY = dragging.y;
    const removed = guides.filter((g) => g.orientation !== "h");
    guides.length = 0;
    guides.push(...removed);
  }

  if (gridSize && gridSize > 0 && guides.length === 0) {
    snapX = Math.round(snapX / gridSize) * gridSize;
    snapY = Math.round(snapY / gridSize) * gridSize;
  }

  return { x: Math.round(snapX), y: Math.round(snapY), guides };
}
