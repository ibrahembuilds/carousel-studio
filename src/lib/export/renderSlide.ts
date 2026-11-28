// Offscreen Konva renderer: turns slide JSON into image data URLs.
// Client-side only (imported from the editor, which is loaded with ssr: false).
import Konva from "konva";
import type { Slide } from "@/lib/templates/schema";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    const timeout = setTimeout(() => fail(), 12000);
    function fail() {
      clearTimeout(timeout);
      reject(new Error("An image could not be loaded."));
    }
    img.onload = () => { clearTimeout(timeout); resolve(img); };
    img.onerror = fail;
    img.src = src;
  });
}

function coverCrop(image: HTMLImageElement, width: number, height: number) {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const boxRatio = width / height;
  if (imageRatio > boxRatio) {
    const cropWidth = image.naturalHeight * boxRatio;
    return { x: (image.naturalWidth - cropWidth) / 2, y: 0, width: cropWidth, height: image.naturalHeight };
  }
  const cropHeight = image.naturalWidth / boxRatio;
  return { x: 0, y: (image.naturalHeight - cropHeight) / 2, width: image.naturalWidth, height: cropHeight };
}

export async function renderSlideToDataURL(
  slide: Slide,
  width: number,
  height: number,
  opts: { pixelRatio?: number; mime?: "image/png" | "image/jpeg"; quality?: number; requireImages?: boolean } = {}
): Promise<string> {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-99999px";
  container.style.top = "0";
  document.body.appendChild(container);

  const stage = new Konva.Stage({ container, width, height });
  const layer = new Konva.Layer();
  stage.add(layer);

  try {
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
            crop: coverCrop(img, l.width, l.height),
            cornerRadius: l.cornerRadius,
          })
        );
      } catch {
        if (opts.requireImages) throw new Error(`Could not load “${l.name}”. Open the editor to replace or remove that image before sharing.`);
        // skip images that fail to load rather than failing the whole export
      }
    }
  }

  layer.draw();
  return stage.toDataURL({
    pixelRatio: opts.pixelRatio ?? 2,
    mimeType: opts.mime ?? "image/png",
    quality: opts.quality ?? 0.95,
  });
  } finally {
    stage.destroy();
    container.remove();
  }
}
