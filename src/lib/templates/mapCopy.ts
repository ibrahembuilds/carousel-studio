import { uid } from "@/lib/utils";
import { formatCaption } from "@/lib/socialCopy";
import type {
  CarouselCopy,
  ImageLayer,
  Layer,
  ProjectData,
  ShapeLayer,
  Slide,
  Template,
  TextLayer,
} from "./schema";

function addVisualBadge(slide: Slide, value?: string): Slide {
  if (!value?.trim()) return slide;
  const width = slide.layers.reduce((max, layer) => Math.max(max, layer.x + layer.width), 0) || 1080;
  const height = slide.layers.reduce((max, layer) => Math.max(max, layer.y + layer.height), 0) || 1350;
  const size = Math.round(Math.min(width, 1080) * 0.16);
  const x = Math.round(width - size - width * 0.08);
  const y = Math.round(height * 0.53);
  const badge: ShapeLayer = {
    id: uid("l"), name: "Visual badge", type: "shape", shape: "circle",
    x, y, width: size, height: size, rotation: 0, opacity: 1, locked: false,
    fill: "#6366f1", strokeWidth: 0, cornerRadius: 0,
  };
  const label: TextLayer = {
    id: uid("l"), name: "Visual value", type: "text", text: Array.from(value).slice(0, 6).join(""),
    x, y: y + Math.round(size * 0.12), width: size, height: Math.round(size * 0.76),
    rotation: 0, opacity: 1, locked: false, fontFamily: "Inter",
    fontSize: value.length > 3 ? Math.round(size * 0.28) : Math.round(size * 0.42),
    fontStyle: "bold", fill: "#ffffff", align: "center", lineHeight: 1.1,
  };
  return { ...slide, layers: [...makeRoomForVisual(slide.layers, x), badge, label] };
}

function makeRoomForVisual(layers: Layer[], visualX: number): Layer[] {
  return layers.map((layer) => {
    if (layer.type !== "text" || layer.slot !== "body" || layer.x >= visualX) return layer;
    const available = visualX - layer.x - 34;
    if (available < 180 || layer.width <= available) return layer;
    const updated: TextLayer = { ...layer, width: available };
    updated.fontSize = fitFontSize(updated);
    return updated;
  });
}

function addInfographic(slide: Slide, value: string | undefined, width: number, height: number): Slide {
  const x = Math.round(width * 0.62);
  const y = Math.round(height * 0.5);
  const panelW = Math.round(width * 0.29);
  const panelH = Math.round(height * 0.26);
  const baseLayers = makeRoomForVisual(slide.layers, x);
  const panel: ShapeLayer = {
    id: uid("l"), name: "Infographic panel", type: "shape", shape: "rect",
    x, y, width: panelW, height: panelH, rotation: 0, opacity: 1, locked: false,
    fill: "#eef2ff", stroke: "#c7d2fe", strokeWidth: 2, cornerRadius: Math.round(width * 0.025),
  };
  const metric: TextLayer = {
    id: uid("l"), name: "Key metric", type: "text", text: (value || "01").slice(0, 12),
    x: x + Math.round(panelW * 0.09), y: y + Math.round(panelH * 0.09),
    width: Math.round(panelW * 0.82), height: Math.round(panelH * 0.3), rotation: 0,
    opacity: 1, locked: false, fontFamily: "Inter", fontSize: Math.round(width * 0.055),
    fontStyle: "bold", fill: "#2439a8", align: "left", lineHeight: 1,
  };
  const rule: ShapeLayer = {
    id: uid("l"), name: "Metric underline", type: "shape", shape: "rect",
    x: x + Math.round(panelW * 0.09), y: y + Math.round(panelH * 0.55),
    width: Math.round(panelW * 0.32), height: Math.max(8, Math.round(height * 0.009)),
    rotation: 0, opacity: 1, locked: false, fill: "#245cff",
    strokeWidth: 0, cornerRadius: 999,
  };
  return { ...slide, layers: [...baseLayers, panel, metric, rule] };
}

function addImageVisual(slide: Slide, src: string, width: number, height: number): Slide {
  const zoneIndex = slide.layers.findIndex((layer) => layer.type === "shape" && layer.name.startsWith("Visual zone"));
  if (zoneIndex >= 0) {
    const zone = slide.layers[zoneIndex];
    const image: ImageLayer = {
      id: uid("l"), name: "AI visual", type: "image", src,
      x: zone.x, y: zone.y, width: zone.width, height: zone.height,
      rotation: zone.rotation, opacity: 1, locked: false,
      cornerRadius: zone.type === "shape" ? zone.cornerRadius : 0,
    };
    const layers = [...slide.layers];
    layers.splice(zoneIndex, 1, image);
    return { ...slide, layers };
  }
  const x = Math.round(width * 0.59);
  const y = Math.round(height * 0.46);
  const imageW = Math.round(width * 0.33);
  const imageH = Math.round(height * 0.31);
  const backing: ShapeLayer = {
    id: uid("l"), name: "Visual frame", type: "shape", shape: "rect",
    x: x - 10, y: y - 10, width: imageW + 20, height: imageH + 20,
    rotation: 0, opacity: 1, locked: false, fill: "#ffffff", stroke: "#dbe2ee",
    strokeWidth: 2, cornerRadius: Math.round(width * 0.03),
  };
  const image: ImageLayer = {
    id: uid("l"), name: "AI visual", type: "image", src,
    x, y, width: imageW, height: imageH, rotation: 0, opacity: 1, locked: false,
    cornerRadius: Math.round(width * 0.022),
  };
  return { ...slide, layers: [...makeRoomForVisual(slide.layers, x), backing, image] };
}

function addBrandLogo(slide: Slide, logoUrl: string, width: number, height: number): Slide {
  const logoW = Math.round(width * 0.13);
  const image: ImageLayer = {
    id: uid("l"), name: "Brand logo", type: "image", src: logoUrl,
    x: width - logoW - Math.round(width * 0.075), y: Math.round(height * 0.055),
    width: logoW, height: logoW, rotation: 0, opacity: 1, locked: false,
    cornerRadius: Math.round(width * 0.016),
  };
  return { ...slide, layers: [...slide.layers, image] };
}

export type Signature = {
  name?: string | null;
  handle?: string | null;
  tagline?: string | null;
  logoUrl?: string | null;
};

function luminance(hex: string): number {
  const c = hex.replace("#", "");
  if (c.length < 6) return 0;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isDarkColor(hex: string): boolean {
  return luminance(hex) < 140;
}

// The accent, unless it would vanish against this background — then flip to contrast.
function contrastAccent(accent: string, background: string): string {
  if (Math.abs(luminance(accent) - luminance(background)) >= 60) return accent;
  return isDarkColor(background) ? "#ffffff" : "#16181d";
}

// Instagram-style progress dots along the bottom, current slide in the accent color.
function addProgressDots(slide: Slide, index: number, total: number, accent: string, width: number, height: number): Slide {
  if (total < 2 || total > 12) return slide;
  const dark = isDarkColor(slide.background);
  const activeFill = contrastAccent(accent, slide.background);
  const dot = Math.max(8, Math.round(width * 0.011));
  const spacing = Math.round(dot * 2.2);
  const rowWidth = (total - 1) * spacing + dot;
  const startX = Math.round((width - rowWidth) / 2);
  const y = height - Math.round(height * 0.042);
  const dots: ShapeLayer[] = Array.from({ length: total }, (_, dotIndex) => ({
    id: uid("l"), name: dotIndex === index ? "Progress dot (current)" : "Progress dot",
    type: "shape", shape: "circle",
    x: startX + dotIndex * spacing, y, width: dot, height: dot,
    rotation: 0, opacity: dotIndex === index ? 1 : dark ? 0.32 : 0.2, locked: false,
    fill: dotIndex === index ? activeFill : dark ? "#ffffff" : "#16181d",
    strokeWidth: 0, cornerRadius: 0,
  }));
  return { ...slide, layers: [...slide.layers, ...dots] };
}

// "Swipe →" cue in the cover corner so the carousel invites interaction.
function addSwipeCue(slide: Slide, accent: string, width: number, height: number, language?: string): Slide {
  const cue: TextLayer = {
    id: uid("l"), name: "Swipe cue", type: "text",
    text: !language || language === "English" ? "Swipe  →" : "→",
    x: Math.round(width * 0.6), y: height - Math.round(height * 0.052),
    width: Math.round(width * 0.33), height: Math.round(height * 0.035),
    rotation: 0, opacity: 1, locked: false, fontFamily: "Inter",
    fontSize: Math.max(20, Math.round(width * 0.024)), fontStyle: "bold",
    fill: contrastAccent(accent, slide.background), align: "right", lineHeight: 1.1,
  };
  return { ...slide, layers: [...slide.layers, cue] };
}

// Filled accent chip behind the kicker, like a "STEP 1" marker highlight.
function addStepBadge(slide: Slide, accent: string): Slide {
  const kickerIndex = slide.layers.findIndex((layer) => layer.type === "text" && layer.slot === "kicker");
  if (kickerIndex < 0) return slide;
  const kicker = slide.layers[kickerIndex] as TextLayer;
  if (!kicker.text.trim()) return slide;
  const chipFill = contrastAccent(accent, slide.background);
  const padX = Math.round(kicker.fontSize * 0.55);
  const padY = Math.round(kicker.fontSize * 0.32);
  const textWidth = Math.round(kicker.text.trim().length * kicker.fontSize * 0.66);
  const chip: ShapeLayer = {
    id: uid("l"), name: "Step chip", type: "shape", shape: "rect",
    x: kicker.x - padX,
    y: kicker.y - padY,
    width: Math.min(textWidth + padX * 2, kicker.width + padX * 2),
    height: Math.round(kicker.fontSize * 1.15) + padY * 2,
    rotation: 0, opacity: 1, locked: false,
    fill: chipFill, strokeWidth: 0, cornerRadius: 0,
  };
  const layers = [...slide.layers];
  layers[kickerIndex] = { ...kicker, fill: isDarkColor(chipFill) ? "#ffffff" : "#16181d" };
  layers.splice(kickerIndex, 0, chip);
  return { ...slide, layers };
}

// Small creator handle at the top of every slide (like a page header).
function addSignatureHandle(slide: Slide, handle: string, accent: string, width: number, height: number): Slide {
  const label: TextLayer = {
    id: uid("l"), name: "Signature handle", type: "text", text: handle,
    x: Math.round(width * 0.3), y: Math.round(height * 0.036),
    width: Math.round(width * 0.4), height: Math.round(height * 0.03),
    rotation: 0, opacity: 0.92, locked: false, fontFamily: "Inter",
    fontSize: Math.max(18, Math.round(width * 0.02)), fontStyle: "bold",
    fill: contrastAccent(accent, slide.background), align: "center", lineHeight: 1.1,
  };
  return { ...slide, layers: [...slide.layers, label] };
}

// Follow block on the closing slide: round logo, tagline, and bold handle.
function addSignatureBlock(slide: Slide, sig: Signature, accent: string, width: number, height: number): Slide {
  const dark = isDarkColor(slide.background);
  const layers: Layer[] = [...slide.layers];
  let y = Math.round(height * (sig.logoUrl ? 0.66 : 0.7));
  if (sig.logoUrl) {
    const size = Math.round(width * 0.12);
    layers.push({
      id: uid("l"), name: "Signature logo", type: "image", src: sig.logoUrl,
      x: Math.round((width - size) / 2), y, width: size, height: size,
      rotation: 0, opacity: 1, locked: false, cornerRadius: Math.round(size / 2),
    });
    y += size + Math.round(height * 0.02);
  }
  const tagline = sig.tagline?.trim() || "Follow for more tips";
  layers.push({
    id: uid("l"), name: "Signature tagline", type: "text", text: tagline,
    x: Math.round(width * 0.15), y, width: Math.round(width * 0.7),
    height: Math.round(height * 0.032), rotation: 0, opacity: 0.85, locked: false,
    fontFamily: "Inter", fontSize: Math.max(20, Math.round(width * 0.024)),
    fontStyle: "normal", fill: dark ? "#f1f1ef" : "#3c3f45", align: "center", lineHeight: 1.2,
  });
  if (sig.handle?.trim()) {
    y += Math.round(height * 0.036);
    layers.push({
      id: uid("l"), name: "Signature handle", type: "text", text: sig.handle.trim(),
      x: Math.round(width * 0.15), y, width: Math.round(width * 0.7),
      height: Math.round(height * 0.038), rotation: 0, opacity: 1, locked: false,
      fontFamily: "Inter", fontSize: Math.max(24, Math.round(width * 0.03)),
      fontStyle: "bold", fill: dark ? "#ffffff" : "#16181d", align: "center", lineHeight: 1.2,
    });
  }
  return { ...slide, layers };
}

function addEditorialCredit(slide: Slide, handle: string | undefined, logo: string | null | undefined, width: number, height: number): Slide {
  if (!handle && !logo) return slide;
  const size = Math.round(Math.min(width * .046, height * .056));
  const right = Math.round(width * .925);
  const handleRight = logo ? right - size - 12 : right;
  const x = Math.round(width * .48);
  const layers = [...slide.layers];
  if (handle) {
    const name: TextLayer = {
      id: uid("l"), type: "text", name: "Signature handle", text: handle,
      x, y: Math.round(height * .937), width: handleRight - x, height: Math.round(height * .037),
      opacity: 1, rotation: 0, locked: false, fontFamily: "Courier New", fontStyle: "bold",
      fontSize: Math.round(Math.min(width * .022, height * .026)), align: "right", lineHeight: 1.05,
      fill: isDarkColor(slide.background) ? "#f7f3eb" : "#20242d",
    };
    layers.push({ ...name, fontSize: fitFontSize(name) });
  }
  if (logo) layers.push({
    id: uid("l"), type: "image", name: "Signature logo", src: logo,
    x: right - size, y: Math.round(height * .947 - size / 2), width: size, height: size,
    opacity: 1, rotation: 0, locked: false, cornerRadius: Math.round(size * .14),
  });
  return { ...slide, layers };
}

// Turn plain dashes/bullets in body copy into checklist marks.
function toChecklist(body?: string): string | undefined {
  return body?.replace(/^\s*[-–•*]\s+/gm, "✓  ");
}

function removeVisualZone(slide: Slide): Slide {
  return {
    ...slide,
    layers: slide.layers.filter(
      (layer) => !(layer.type === "shape" && layer.name.startsWith("Visual zone"))
    ),
  };
}

function estimatedLineCount(text: string, charsPerLine: number): number {
  return text.split("\n").reduce((total, paragraph) => {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return total + 1;
    let lines = 1;
    let used = 0;
    for (const word of words) {
      const length = word.length;
      if (length > charsPerLine) {
        if (used > 0) lines += 1;
        lines += Math.max(0, Math.ceil(length / charsPerLine) - 1);
        used = length % charsPerLine;
      } else if (used === 0) {
        used = length;
      } else if (used + 1 + length <= charsPerLine) {
        used += 1 + length;
      } else {
        lines += 1;
        used = length;
      }
    }
    return total + lines;
  }, 0);
}

// Conservative word-aware text fitting for bold editorial headlines and body copy.
export function fitFontSize(layer: TextLayer): number {
  let size = layer.fontSize;
  const minSize = 18;
  const isHeavyDisplay = layer.fontFamily.toLowerCase().includes("arial black");
  const widthFactor = isHeavyDisplay ? 0.68 : layer.fontStyle.includes("bold") ? 0.6 : 0.54;
  const longestWord = layer.text.split(/\s+/).reduce((max, word) => Math.max(max, word.length), 0);
  while (size > minSize) {
    const charsPerLine = Math.max(1, Math.floor(layer.width / (size * widthFactor)));
    const lines = estimatedLineCount(layer.text, charsPerLine);
    const longestWordFits = longestWord * size * widthFactor <= layer.width;
    if (longestWordFits && lines * size * layer.lineHeight <= layer.height) break;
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
  brand?: { colors?: string[]; logoUrl?: string | null },
  options?: { visualUrls?: Record<number, string>; language?: string; signature?: Signature | null }
): ProjectData {
  const [cover, content, cta] = [
    template.slides[0],
    template.slides[1] ?? template.slides[0],
    template.slides[template.slides.length - 1],
  ];
  const contentBlueprints = template.slides.length > 3
    ? template.slides.slice(1, -1)
    : [content];

  let slides: Slide[];

  const accent = brand?.colors?.[0] ?? template.palette.accent;
  const signature = options?.signature;
  const english = !options?.language || options.language === "English";

  if (!copy || copy.slides.length === 0) {
    slides = template.slides.map(cloneSlide);
  } else {
    const total = copy.slides.length;
    slides = copy.slides.map((s, i) => {
      const isFirst = i === 0;
      const isLast = i === total - 1;
      const blueprint = isFirst
        ? cover
        : isLast && total > 2
          ? cta
          : contentBlueprints[(i - 1) % contentBlueprints.length];
      const num = String(i + 1).padStart(2, "0");
      const filled = fillSlots(cloneSlide(blueprint), {
        headline: s.headline,
        body: template.playbook ? s.body ?? "" : toChecklist(s.body),
        cta: s.cta ?? (isLast ? s.body ?? s.headline : undefined),
        kicker: template.playbook
          ? isFirst || isLast ? "" : num
          : isFirst ? undefined : isLast ? num : english ? `STEP ${i}` : num,
      }, `${i + 1}/${total}`);
      let designed = filled;
      const hasVisualZone = designed.layers.some((layer) => layer.type === "shape" && layer.name.startsWith("Visual zone"));
      if (!isLast && (!isFirst || hasVisualZone)) {
        const visualUrl = options?.visualUrls?.[i];
        if (visualUrl) {
          designed = addImageVisual(designed, visualUrl, template.width, template.height);
        } else if (s.visualType === "image") {
          designed = removeVisualZone(designed);
        } else if (s.visualType === "infographic" && s.stat) {
          designed = addInfographic(removeVisualZone(designed), s.stat, template.width, template.height);
        } else if (s.visualType === "brand" && brand?.logoUrl) {
          designed = template.playbook
            ? removeVisualZone(designed)
            : addBrandLogo(designed, brand.logoUrl, template.width, template.height);
        } else {
          const badge = s.visualType === "icon" ? s.icon || s.emoji : s.emoji || s.stat || s.icon;
          designed = addVisualBadge(removeVisualZone(designed), s.visualType === "none" ? undefined : badge);
        }
      }
      if (template.playbook && isFirst && !options?.visualUrls?.[i]) {
        designed = {
          ...designed,
          layers: designed.layers.map((layer) => {
            if (layer.type !== "text" || (layer.slot !== "headline" && layer.slot !== "body")) return layer;
            const headline = layer.slot === "headline";
            const updated = {
              ...layer,
              width: Math.round(template.width * (headline ? .85 : .8)),
              y: Math.round(template.height * (headline ? .27 : .68)),
              height: Math.round(template.height * (headline ? .37 : .17)),
              fontSize: Math.round(layer.fontSize * (headline ? 1.22 : 1.1)),
            };
            return { ...updated, fontSize: fitFontSize(updated) };
          }),
        };
      }
      if (!template.playbook && brand?.logoUrl && s.visualType !== "brand") {
        designed = addBrandLogo(designed, brand.logoUrl, template.width, template.height);
      }

      // Interactive layer: step chips, swipe cue, progress dots, and signature.
      if (!template.playbook && !isFirst && !isLast) designed = addStepBadge(designed, accent);
      if (!template.playbook && isFirst) designed = addSwipeCue(designed, accent, template.width, template.height, options?.language);
      if (!template.playbook && isLast && signature && (signature.handle || signature.logoUrl)) {
        designed = addSignatureBlock(designed, signature, accent, template.width, template.height);
      }
      if (!template.playbook && signature?.handle?.trim() && !isLast) {
        designed = addSignatureHandle(designed, signature.handle.trim(), accent, template.width, template.height);
      }
      if (template.playbook) {
        const logo = isLast ? signature?.logoUrl || brand?.logoUrl : brand?.logoUrl;
        designed = addEditorialCredit(designed, signature?.handle?.trim(), logo, template.width, template.height);
      }
      if (!template.playbook) designed = addProgressDots(designed, i, total, accent, template.width, template.height);
      if (["Arabic", "Urdu", "Persian", "Hebrew"].includes(options?.language || "")) {
        designed = {
          ...designed,
          layers: designed.layers.map((layer) => layer.type === "text" && layer.slot && layer.slot !== "pagenum" ? { ...layer, align: "right" as const } : layer),
        };
      }
      return designed;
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

  return { slides, caption: copy?.caption ? formatCaption("", [copy.caption], "", copy.hashtags) : undefined };
}
