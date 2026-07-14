// Offscreen Konva renderer — turns slide JSON into image data URLs.
// Client-side only (imported from the editor, which is loaded with ssr: false).
import Konva from "konva";
import type { Slide } from "@/lib/templates/schema";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src.slice(0, 80)}`));
    img.src = src;
  });
}

export async function renderSlideToDataURL(
  slide: Slide,
  width: number,
  height: number,
  opts: { pixelRatio?: number; mime?: "image/png" | "image/jpeg" } = {}
): Promise<string> {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-99999px";
  container.style.top = "0";
  document.body.appendChild(container);

  const stage = new Konva.Stage({ container, width, height });
  const layer = new Konva.Layer();
  stage.add(layer);

  layer.add(new Konva.Rect({ x: 0, y: 0, width, height, fill: slide.background }));

  for (const l of slide.layers) {
    const common = { x: l.x, y: l.y, rotation: l.rotation, opacity: l.opacity };
    if (l.type === "text") {
      layer.add(
        new Konva.Text({
          ...common,
          width: l.width,
          height: l.height,
          text: l.text,
          fontFamily: l.fontFamily,
          fontSize: l.fontSize,
          fontStyle: l.fontStyle,
          fill: l.fill,
          align: l.align,
          lineHeight: l.lineHeight,
          wrap: "word",
        })
      );
    } else if (l.type === "shape") {
      layer.add(
        new Konva.Rect({
          ...common,
          width: l.width,
          height: l.height,
          fill: l.fill,
          stroke: l.stroke,
          strokeWidth: l.strokeWidth,
          cornerRadius:
            l.shape === "circle" ? Math.min(l.width, l.height) / 2 : l.cornerRadius,
        })
      );
    } else {
      try {
        const img = await loadImage(l.src);
        layer.add(
          new Konva.Image({
            ...common,
            image: img,
            width: l.width,
            height: l.height,
            cornerRadius: l.cornerRadius,
          })
        );
      } catch {
        // skip images that fail to load rather than failing the whole export
      }
    }
  }

  layer.draw();
  const dataUrl = stage.toDataURL({
    pixelRatio: opts.pixelRatio ?? 2,
    mimeType: opts.mime ?? "image/png",
    quality: 0.95,
  });
  stage.destroy();
  container.remove();
  return dataUrl;
}
