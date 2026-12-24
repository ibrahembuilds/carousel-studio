import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import pptxgen from "pptxgenjs";
import type { Slide } from "@/lib/templates/schema";
import { isGradient, parseGradient } from "@/lib/utils";
import { renderSlideToDataURL } from "./renderSlide";

export type ExportFormat = "png" | "jpg" | "pdf" | "pptx" | "svg";

function escSvg(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function slideToSvg(slide: Slide, width: number, height: number): string {
  let content = "";
  for (const l of slide.layers) {
    if (l.type === "shape") {
      if (l.shape === "circle") {
        const cx = l.x + l.width / 2;
        const cy = l.y + l.height / 2;
        content += `<ellipse cx="${cx}" cy="${cy}" rx="${l.width / 2}" ry="${l.height / 2}" fill="${escSvg(l.fill)}" opacity="${l.opacity}"${l.stroke ? ` stroke="${escSvg(l.stroke)}" stroke-width="${l.strokeWidth}"` : ""}${l.rotation ? ` transform="rotate(${l.rotation} ${cx} ${cy})"` : ""}/>\n`;
      } else {
        content += `<rect x="${l.x}" y="${l.y}" width="${l.width}" height="${l.height}" rx="${l.cornerRadius}" fill="${escSvg(l.fill)}" opacity="${l.opacity}"${l.stroke ? ` stroke="${escSvg(l.stroke)}" stroke-width="${l.strokeWidth}"` : ""}${l.rotation ? ` transform="rotate(${l.rotation} ${l.x + l.width / 2} ${l.y + l.height / 2})"` : ""}/>\n`;
      }
    } else if (l.type === "text") {
      const anchor = l.align === "center" ? "middle" : l.align === "right" ? "end" : "start";
      const tx = l.align === "center" ? l.x + l.width / 2 : l.align === "right" ? l.x + l.width : l.x;
      const weight = l.fontStyle.includes("bold") ? ' font-weight="bold"' : "";
      const italic = l.fontStyle.includes("italic") ? ' font-style="italic"' : "";
      content += `<text x="${tx}" y="${l.y + l.fontSize}" font-family="${escSvg(l.fontFamily)}" font-size="${l.fontSize}"${weight}${italic} fill="${escSvg(l.fill)}" text-anchor="${anchor}" opacity="${l.opacity}"${l.rotation ? ` transform="rotate(${l.rotation} ${l.x + l.width / 2} ${l.y + l.height / 2})"` : ""}>${escSvg(l.text)}</text>\n`;
    } else if (l.type === "image") {
      content += `<image href="${escSvg(l.src)}" x="${l.x}" y="${l.y}" width="${l.width}" height="${l.height}" preserveAspectRatio="xMidYMid slice"${l.cornerRadius ? ` clip-path="inset(0 round ${l.cornerRadius}px)"` : ""} opacity="${l.opacity}"${l.rotation ? ` transform="rotate(${l.rotation} ${l.x + l.width / 2} ${l.y + l.height / 2})"` : ""}/>\n`;
    }
  }
  let defs = "";
  let bgFill = escSvg(slide.background);
  const grad = isGradient(slide.background) ? parseGradient(slide.background) : null;
  if (grad) {
    const id = "bg-grad";
    const rad = ((grad.angle - 90) * Math.PI) / 180;
    const x1 = Math.round((50 - Math.cos(rad) * 50) * 100) / 100;
    const y1 = Math.round((50 - Math.sin(rad) * 50) * 100) / 100;
    const x2 = Math.round((50 + Math.cos(rad) * 50) * 100) / 100;
    const y2 = Math.round((50 + Math.sin(rad) * 50) * 100) / 100;
    defs = `<defs><linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"><stop offset="0%" stop-color="${escSvg(grad.stops[0])}"/><stop offset="100%" stop-color="${escSvg(grad.stops[1])}"/></linearGradient></defs>\n`;
    bgFill = `url(#${id})`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n${defs}<rect width="${width}" height="${height}" fill="${bgFill}"/>\n${content}</svg>`;
}

function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  a.click();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function safeName(title: string): string {
  return title.replace(/[^\w\-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "carousel";
}

type RenderOptions = {
  slides: Slide[]; width: number; height: number; pixelRatio: number;
  onProgress?: (done: number, total: number) => void;
};

export async function carouselPdf({ slides, width, height, pixelRatio, onProgress, compact = false }: RenderOptions & { compact?: boolean }): Promise<Blob> {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < slides.length; i++) {
    const dataUrl = await renderSlideToDataURL(slides[i], width, height, {
      pixelRatio, mime: compact ? "image/jpeg" : "image/png", quality: compact ? 0.82 : undefined, requireImages: compact,
    });
    const image = compact ? await pdf.embedJpg(dataUrl) : await pdf.embedPng(dataUrl);
    const page = pdf.addPage([width, height]);
    page.drawImage(image, { x: 0, y: 0, width, height });
    onProgress?.(i + 1, slides.length);
  }
  const bytes = await pdf.save();
  return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}

export async function carouselShareImages({ title, slides, width, height, pixelRatio, onProgress }: RenderOptions & { title: string }): Promise<File[]> {
  const files: File[] = [];
  for (let i = 0; i < slides.length; i++) {
    const dataUrl = await renderSlideToDataURL(slides[i], width, height, {
      pixelRatio, mime: "image/jpeg", quality: 0.9, requireImages: true,
    });
    const blob = await (await fetch(dataUrl)).blob();
    files.push(new File([blob], `${safeName(title)}-${String(i + 1).padStart(2, "0")}.jpg`, { type: "image/jpeg" }));
    onProgress?.(i + 1, slides.length);
  }
  return files;
}

async function urlToDataUrl(src: string): Promise<string> {
  if (src.startsWith("data:")) return src;
  const res = await fetch(src);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function exportCarousel(opts: {
  title: string;
  slides: Slide[];
  width: number;
  height: number;
  format: ExportFormat;
  pixelRatio: number;
  // Original 1-based slide numbers, so a partial export keeps its numbering.
  slideNumbers?: number[];
  onProgress?: (done: number, total: number) => void;
}): Promise<void> {
  const { title, slides, width, height, format, pixelRatio, slideNumbers, onProgress } = opts;
  const name = safeName(title);
  const numberOf = (i: number) => String(slideNumbers?.[i] ?? i + 1).padStart(2, "0");

  if (format === "png" || format === "jpg") {
    const mime = format === "png" ? "image/png" : "image/jpeg";
    if (slides.length === 1) {
      const dataUrl = await renderSlideToDataURL(slides[0], width, height, { pixelRatio, mime });
      const suffix = slideNumbers?.length ? `-${numberOf(0)}` : "";
      downloadDataUrl(dataUrl, `${name}${suffix}.${format}`);
      onProgress?.(1, 1);
      return;
    }
    const zip = new JSZip();
    for (let i = 0; i < slides.length; i++) {
      const dataUrl = await renderSlideToDataURL(slides[i], width, height, { pixelRatio, mime });
      zip.file(`${name}-${numberOf(i)}.${format}`, dataUrl.split(",")[1], {
        base64: true,
      });
      onProgress?.(i + 1, slides.length);
    }
    downloadBlob(await zip.generateAsync({ type: "blob" }), `${name}.zip`);
    return;
  }

  if (format === "pdf") {
    downloadBlob(await carouselPdf({ slides, width, height, pixelRatio, onProgress }), `${name}.pdf`);
    return;
  }

  if (format === "svg") {
    if (slides.length === 1) {
      const svg = slideToSvg(slides[0], width, height);
      const suffix = slideNumbers?.length ? `-${numberOf(0)}` : "";
      downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `${name}${suffix}.svg`);
      onProgress?.(1, 1);
      return;
    }
    const zip = new JSZip();
    for (let i = 0; i < slides.length; i++) {
      zip.file(`${name}-${numberOf(i)}.svg`, slideToSvg(slides[i], width, height));
      onProgress?.(i + 1, slides.length);
    }
    downloadBlob(await zip.generateAsync({ type: "blob" }), `${name}-svg.zip`);
    return;
  }

  // PPTX native mapping keeps text editable in PowerPoint and Google Slides.
  const pres = new pptxgen();
  const wIn = width / 96;
  const hIn = height / 96;
  pres.defineLayout({ name: "CAROUSEL", width: wIn, height: hIn });
  pres.layout = "CAROUSEL";
  const px = (v: number) => v / 96; // px → inches
  const hex = (c: string) => c.replace("#", "").slice(0, 6).toUpperCase();

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const s = pres.addSlide();
    s.background = { color: hex(slide.background) };
    for (const l of slide.layers) {
      if (l.type === "shape") {
        s.addShape(l.shape === "circle" ? "ellipse" : l.cornerRadius > 0 ? "roundRect" : "rect", {
          x: px(l.x),
          y: px(l.y),
          w: px(l.width),
          h: px(l.height),
          fill: { color: hex(l.fill), transparency: Math.round((1 - l.opacity) * 100) },
          line: l.stroke ? { color: hex(l.stroke), width: l.strokeWidth } : { type: "none" },
          rectRadius: l.cornerRadius > 0 ? Math.min(px(l.cornerRadius), px(Math.min(l.width, l.height)) / 2) : 0,
          rotate: l.rotation,
        });
      } else if (l.type === "text") {
        s.addText(l.text, {
          x: px(l.x),
          y: px(l.y),
          w: px(l.width),
          h: px(l.height),
          fontFace: l.fontFamily,
          fontSize: Math.round(l.fontSize * 0.75),
          color: hex(l.fill),
          bold: l.fontStyle.includes("bold"),
          italic: l.fontStyle.includes("italic"),
          align: l.align,
          valign: "top",
          lineSpacingMultiple: l.lineHeight,
          rotate: l.rotation,
          transparency: Math.round((1 - l.opacity) * 100),
        });
      } else {
        try {
          const data = await urlToDataUrl(l.src);
          s.addImage({
            data,
            x: px(l.x),
            y: px(l.y),
            w: px(l.width),
            h: px(l.height),
            rotate: l.rotation,
          });
        } catch {
          // skip unloadable images
        }
      }
    }
    onProgress?.(i + 1, slides.length);
  }
  await pres.writeFile({ fileName: `${name}.pptx` });
}
