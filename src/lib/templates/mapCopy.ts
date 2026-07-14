import { uid } from "@/lib/utils";
import type {
  CarouselCopy,
  Layer,
  ProjectData,
  Slide,
  Template,
  TextLayer,
} from "./schema";

// Rough text-fitting: shrink the font until estimated wrapped height fits the box.
export function fitFontSize(layer: TextLayer): number {
  let size = layer.fontSize;
  const minSize = 18;
  while (size > minSize) {
    const charsPerLine = Math.max(1, Math.floor(layer.width / (size * 0.55)));
    const lines = layer.text
      .split("\n")
      .reduce((acc, l) => acc + Math.max(1, Math.ceil(l.length / charsPerLine)), 0);
    if (lines * size * layer.lineHeight <= layer.height) break;
    size -= 2;
  }
  return size;
}

function cloneSlide(slide: Slide): Slide {
  return {
    ...structuredClone(slide),
    id: uid("s"),
    layers: slide.layers.map((l) => ({ ...structuredClone(l), id: uid("l") })),
  };
}

function fillSlots(
  slide: Slide,
  values: Partial<Record<string, string>>,
  pageLabel: string
): Slide {
  const layers = slide.layers.map((layer): Layer => {
    if (layer.type !== "text" || !layer.slot) return layer;
    let value: string | undefined;
    if (layer.slot === "pagenum") value = pageLabel;
    else value = values[layer.slot];
    if (value === undefined) return layer;
    const updated: TextLayer = { ...layer, text: value };
    updated.fontSize = fitFontSize(updated);
    return updated;
  });
  return { ...slide, layers };
}

// Build editable project data from a template, optionally filling AI copy into slots.
export function buildProjectFromTemplate(
  template: Template,
  copy?: CarouselCopy,
  brand?: { colors?: string[]; logoUrl?: string | null }
): ProjectData {
  const [cover, content, cta] = [
    template.slides[0],
    template.slides[1] ?? template.slides[0],
    template.slides[template.slides.length - 1],
  ];

  let slides: Slide[];

  if (!copy || copy.slides.length === 0) {
    slides = template.slides.map(cloneSlide);
  } else {
    const total = copy.slides.length;
    slides = copy.slides.map((s, i) => {
      const isFirst = i === 0;
      const isLast = i === total - 1;
      const blueprint = isFirst ? cover : isLast && total > 2 ? cta : content;
      const num = String(i + 1).padStart(2, "0");
      return fillSlots(cloneSlide(blueprint), {
        headline: s.headline,
        body: s.body,
        cta: s.cta ?? (isLast ? s.body ?? s.headline : undefined),
        kicker: isFirst ? undefined : num,
      }, `${i + 1}/${total}`);
    });
  }

  // Apply first brand color as accent on shapes if provided.
  if (brand?.colors?.length) {
    const accent = brand.colors[0];
    slides = slides.map((slide) => ({
      ...slide,
      layers: slide.layers.map((l) =>
        l.type === "shape" && l.fill === template.palette.accent
          ? { ...l, fill: accent }
          : l
      ),
    }));
  }

  return { slides };
}
