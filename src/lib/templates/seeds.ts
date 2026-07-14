import type { Palette, Slide, Template, TextLayer, ShapeLayer } from "./schema";

// ---------- layer factories ----------
let n = 0;
const lid = () => `tpl_${(n++).toString(36)}`;

type TextInit = Partial<TextLayer> & {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

function text(p: TextInit): TextLayer {
  return {
    id: lid(),
    name: p.slot ? `Text (${p.slot})` : "Text",
    type: "text",
    rotation: 0,
    opacity: 1,
    locked: false,
    fontFamily: "Inter",
    fontSize: 48,
    fontStyle: "normal",
    fill: "#0f172a",
    align: "left",
    lineHeight: 1.2,
    ...p,
  };
}

type ShapeInit = Partial<ShapeLayer> & {
  x: number;
  y: number;
  width: number;
  height: number;
};

function shape(p: ShapeInit): ShapeLayer {
  return {
    id: lid(),
    name: "Shape",
    type: "shape",
    shape: "rect",
    rotation: 0,
    opacity: 1,
    locked: false,
    fill: "#6366f1",
    strokeWidth: 0,
    cornerRadius: 0,
    ...p,
  };
}

const slide = (background: string, layers: Slide["layers"]): Slide => ({
  id: lid(),
  background,
  layers,
});

// ---------- palettes ----------
const PALETTES: Record<string, Palette> = {
  indigoNight: { bg: "#0f172a", primary: "#6366f1", text: "#f8fafc", accent: "#a5b4fc", muted: "#94a3b8" },
  paper: { bg: "#faf7f2", primary: "#1c1917", text: "#1c1917", accent: "#ea580c", muted: "#78716c" },
  mint: { bg: "#ecfdf5", primary: "#065f46", text: "#064e3b", accent: "#10b981", muted: "#6b7280" },
  crimson: { bg: "#fef2f2", primary: "#991b1b", text: "#450a0a", accent: "#ef4444", muted: "#9f8383" },
  slatePro: { bg: "#ffffff", primary: "#0f172a", text: "#0f172a", accent: "#3b82f6", muted: "#64748b" },
  sunset: { bg: "#1c1210", primary: "#f97316", text: "#fff7ed", accent: "#fdba74", muted: "#a8a29e" },
};

// ---------- layout styles ----------
// Each style returns blueprint slides [cover, content, cta] for a given canvas size.

function minimalStyle(w: number, h: number, p: Palette): Slide[] {
  const m = Math.round(w * 0.09);
  const cw = w - m * 2;
  const cover = slide(p.bg, [
    shape({ x: m, y: m, width: Math.round(w * 0.12), height: 14, fill: p.accent, name: "Accent bar" }),
    text({ slot: "kicker", text: "SWIPE TO LEARN", x: m, y: m + 40, width: cw, height: 40, fontSize: 30, fill: p.muted, fontStyle: "bold" }),
    text({ slot: "headline", text: "Your big idea goes here", x: m, y: Math.round(h * 0.32), width: cw, height: Math.round(h * 0.35), fontSize: Math.round(w * 0.085), fontStyle: "bold", fill: p.text, lineHeight: 1.1 }),
    text({ slot: "pagenum", text: "01", x: w - m - 120, y: h - m - 40, width: 120, height: 40, fontSize: 30, fill: p.muted, align: "right" }),
  ]);
  const content = slide(p.bg, [
    text({ slot: "kicker", text: "02", x: m, y: m, width: 160, height: 60, fontSize: 44, fill: p.accent, fontStyle: "bold" }),
    text({ slot: "headline", text: "Point headline", x: m, y: Math.round(h * 0.2), width: cw, height: Math.round(h * 0.2), fontSize: Math.round(w * 0.06), fontStyle: "bold", fill: p.text, lineHeight: 1.15 }),
    text({ slot: "body", text: "Supporting detail that explains this point clearly and simply.", x: m, y: Math.round(h * 0.45), width: cw, height: Math.round(h * 0.35), fontSize: Math.round(w * 0.036), fill: p.muted, lineHeight: 1.45 }),
    text({ slot: "pagenum", text: "2/5", x: w - m - 120, y: h - m - 40, width: 120, height: 40, fontSize: 30, fill: p.muted, align: "right" }),
  ]);
  const cta = slide(p.primary, [
    text({ slot: "headline", text: "Found this useful?", x: m, y: Math.round(h * 0.28), width: cw, height: Math.round(h * 0.2), fontSize: Math.round(w * 0.07), fontStyle: "bold", fill: "#ffffff", align: "center", lineHeight: 1.15 }),
    text({ slot: "cta", text: "Follow for more • Save this post", x: m, y: Math.round(h * 0.55), width: cw, height: Math.round(h * 0.15), fontSize: Math.round(w * 0.04), fill: "#ffffff", align: "center", lineHeight: 1.4 }),
  ]);
  return [cover, content, cta];
}

function boldBlockStyle(w: number, h: number, p: Palette): Slide[] {
  const m = Math.round(w * 0.08);
  const cw = w - m * 2;
  const bandH = Math.round(h * 0.42);
  const cover = slide(p.bg, [
    shape({ x: 0, y: 0, width: w, height: bandH, fill: p.accent, name: "Header band", locked: false }),
    text({ slot: "kicker", text: "NEW GUIDE", x: m, y: Math.round(bandH * 0.18), width: cw, height: 44, fontSize: 30, fill: p.bg, fontStyle: "bold" }),
    text({ slot: "headline", text: "A bold statement that stops the scroll", x: m, y: Math.round(bandH * 0.3), width: cw, height: Math.round(bandH * 0.65), fontSize: Math.round(w * 0.065), fontStyle: "bold", fill: p.bg, lineHeight: 1.12 }),
    text({ slot: "body", text: "One line that promises the value inside this carousel.", x: m, y: bandH + Math.round(h * 0.08), width: cw, height: Math.round(h * 0.2), fontSize: Math.round(w * 0.038), fill: p.text, lineHeight: 1.4 }),
    text({ slot: "pagenum", text: "→ swipe", x: m, y: h - m - 44, width: cw, height: 44, fontSize: 32, fill: p.accent, fontStyle: "bold" }),
  ]);
  const content = slide(p.bg, [
    shape({ x: 0, y: 0, width: 18, height: h, fill: p.accent, name: "Edge bar" }),
    text({ slot: "headline", text: "Point headline", x: m, y: m, width: cw, height: Math.round(h * 0.22), fontSize: Math.round(w * 0.058), fontStyle: "bold", fill: p.text, lineHeight: 1.15 }),
    text({ slot: "body", text: "The explanation goes here. Keep it short, punchy, and easy to read on a phone.", x: m, y: Math.round(h * 0.38), width: cw, height: Math.round(h * 0.4), fontSize: Math.round(w * 0.037), fill: p.muted, lineHeight: 1.5 }),
    text({ slot: "pagenum", text: "2/5", x: w - m - 120, y: h - m - 40, width: 120, height: 40, fontSize: 30, fill: p.muted, align: "right" }),
  ]);
  const cta = slide(p.accent, [
    text({ slot: "headline", text: "Want more like this?", x: m, y: Math.round(h * 0.3), width: cw, height: Math.round(h * 0.2), fontSize: Math.round(w * 0.068), fontStyle: "bold", fill: p.bg, align: "center", lineHeight: 1.15 }),
    text({ slot: "cta", text: "Follow • Like • Share", x: m, y: Math.round(h * 0.56), width: cw, height: Math.round(h * 0.12), fontSize: Math.round(w * 0.042), fill: p.bg, align: "center", fontStyle: "bold" }),
  ]);
  return [cover, content, cta];
}

function cardStyle(w: number, h: number, p: Palette): Slide[] {
  const m = Math.round(w * 0.06);
  const pad = Math.round(w * 0.08);
  const cardX = m;
  const cardW = w - m * 2;
  const cardH = h - m * 2;
  const innerW = cardW - pad * 2;
  const card = () =>
    shape({ x: cardX, y: m, width: cardW, height: cardH, fill: p.bg === "#ffffff" ? "#f1f5f9" : "#ffffff", cornerRadius: 40, name: "Card" });
  const cover = slide(p.primary, [
    card(),
    text({ slot: "kicker", text: "QUICK TIPS", x: cardX + pad, y: m + pad, width: innerW, height: 40, fontSize: 28, fill: p.accent, fontStyle: "bold" }),
    text({ slot: "headline", text: "The headline of your carousel", x: cardX + pad, y: Math.round(h * 0.3), width: innerW, height: Math.round(h * 0.32), fontSize: Math.round(w * 0.07), fontStyle: "bold", fill: "#0f172a", lineHeight: 1.12 }),
    text({ slot: "pagenum", text: "swipe →", x: cardX + pad, y: m + cardH - pad - 40, width: innerW, height: 40, fontSize: 28, fill: "#64748b" }),
  ]);
  const content = slide(p.primary, [
    card(),
    text({ slot: "kicker", text: "02", x: cardX + pad, y: m + pad, width: 140, height: 56, fontSize: 42, fill: p.accent, fontStyle: "bold" }),
    text({ slot: "headline", text: "Point headline", x: cardX + pad, y: Math.round(h * 0.24), width: innerW, height: Math.round(h * 0.18), fontSize: Math.round(w * 0.052), fontStyle: "bold", fill: "#0f172a", lineHeight: 1.15 }),
    text({ slot: "body", text: "Explain the point in one or two short sentences that are easy to scan.", x: cardX + pad, y: Math.round(h * 0.45), width: innerW, height: Math.round(h * 0.32), fontSize: Math.round(w * 0.034), fill: "#475569", lineHeight: 1.5 }),
    text({ slot: "pagenum", text: "2/5", x: cardX + cardW - pad - 120, y: m + cardH - pad - 40, width: 120, height: 40, fontSize: 28, fill: "#94a3b8", align: "right" }),
  ]);
  const cta = slide(p.primary, [
    card(),
    text({ slot: "headline", text: "Save this for later", x: cardX + pad, y: Math.round(h * 0.32), width: innerW, height: Math.round(h * 0.2), fontSize: Math.round(w * 0.06), fontStyle: "bold", fill: "#0f172a", align: "center", lineHeight: 1.15 }),
    text({ slot: "cta", text: "Follow for more tips like this", x: cardX + pad, y: Math.round(h * 0.55), width: innerW, height: Math.round(h * 0.12), fontSize: Math.round(w * 0.036), fill: "#475569", align: "center" }),
  ]);
  return [cover, content, cta];
}

function splitStyle(w: number, h: number, p: Palette): Slide[] {
  const colW = Math.round(w * 0.16);
  const m = Math.round(w * 0.08);
  const cx = colW + m;
  const cw = w - cx - m;
  const cover = slide(p.bg, [
    shape({ x: 0, y: 0, width: colW, height: h, fill: p.accent, name: "Side column" }),
    text({ slot: "kicker", text: "PLAYBOOK", x: cx, y: m, width: cw, height: 44, fontSize: 30, fill: p.accent, fontStyle: "bold" }),
    text({ slot: "headline", text: "A framework your audience will save", x: cx, y: Math.round(h * 0.3), width: cw, height: Math.round(h * 0.36), fontSize: Math.round(w * 0.066), fontStyle: "bold", fill: p.text, lineHeight: 1.12 }),
    text({ slot: "pagenum", text: "01", x: cx, y: h - m - 44, width: cw, height: 44, fontSize: 30, fill: p.muted }),
  ]);
  const content = slide(p.bg, [
    shape({ x: 0, y: 0, width: colW, height: h, fill: p.accent, opacity: 0.15, name: "Side column" }),
    shape({ x: 0, y: Math.round(h * 0.12), width: colW, height: 16, fill: p.accent, name: "Marker" }),
    text({ slot: "headline", text: "Point headline", x: cx, y: Math.round(h * 0.12), width: cw, height: Math.round(h * 0.2), fontSize: Math.round(w * 0.054), fontStyle: "bold", fill: p.text, lineHeight: 1.15 }),
    text({ slot: "body", text: "Details for this step of the framework, written to be skimmed in seconds.", x: cx, y: Math.round(h * 0.38), width: cw, height: Math.round(h * 0.4), fontSize: Math.round(w * 0.035), fill: p.muted, lineHeight: 1.5 }),
    text({ slot: "pagenum", text: "2/5", x: cx, y: h - m - 40, width: cw, height: 40, fontSize: 28, fill: p.muted }),
  ]);
  const cta = slide(p.bg, [
    shape({ x: 0, y: 0, width: w, height: h, fill: p.accent, opacity: 0.12, name: "Wash" }),
    text({ slot: "headline", text: "That's the playbook.", x: m, y: Math.round(h * 0.3), width: w - m * 2, height: Math.round(h * 0.2), fontSize: Math.round(w * 0.062), fontStyle: "bold", fill: p.text, align: "center", lineHeight: 1.15 }),
    text({ slot: "cta", text: "Follow for a new one every week", x: m, y: Math.round(h * 0.54), width: w - m * 2, height: Math.round(h * 0.12), fontSize: Math.round(w * 0.038), fill: p.muted, align: "center" }),
  ]);
  return [cover, content, cta];
}

function editorialStyle(w: number, h: number, p: Palette): Slide[] {
  const m = Math.round(w * 0.1);
  const cw = w - m * 2;
  const rule = (y: number) => shape({ x: m, y, width: cw, height: 4, fill: p.text, opacity: 0.25, name: "Rule" });
  const cover = slide(p.bg, [
    rule(m),
    text({ slot: "kicker", text: "No. 01 — Essay", x: m, y: m + 28, width: cw, height: 40, fontSize: 28, fill: p.muted, fontFamily: "Georgia" }),
    text({ slot: "headline", text: "An elegant idea, stated plainly", x: m, y: Math.round(h * 0.3), width: cw, height: Math.round(h * 0.36), fontSize: Math.round(w * 0.075), fill: p.text, fontFamily: "Playfair Display", lineHeight: 1.15, align: "center" }),
    rule(h - m - 4),
  ]);
  const content = slide(p.bg, [
    rule(m),
    text({ slot: "headline", text: "Point headline", x: m, y: Math.round(h * 0.18), width: cw, height: Math.round(h * 0.18), fontSize: Math.round(w * 0.05), fill: p.text, fontFamily: "Playfair Display", lineHeight: 1.2 }),
    text({ slot: "body", text: "A considered paragraph that develops the idea with clarity and restraint.", x: m, y: Math.round(h * 0.4), width: cw, height: Math.round(h * 0.38), fontSize: Math.round(w * 0.034), fill: p.muted, fontFamily: "Georgia", lineHeight: 1.6 }),
    text({ slot: "pagenum", text: "II", x: m, y: h - m - 40, width: cw, height: 40, fontSize: 30, fill: p.muted, align: "center", fontFamily: "Georgia" }),
  ]);
  const cta = slide(p.bg, [
    text({ slot: "headline", text: "Fin.", x: m, y: Math.round(h * 0.34), width: cw, height: Math.round(h * 0.16), fontSize: Math.round(w * 0.08), fill: p.text, fontFamily: "Playfair Display", align: "center" }),
    text({ slot: "cta", text: "Follow for the next essay", x: m, y: Math.round(h * 0.56), width: cw, height: Math.round(h * 0.1), fontSize: Math.round(w * 0.032), fill: p.muted, align: "center", fontFamily: "Georgia" }),
  ]);
  return [cover, content, cta];
}

// ---------- template registry ----------
type StyleFn = (w: number, h: number, p: Palette) => Slide[];

const make = (
  id: string,
  name: string,
  category: string,
  platform: string,
  w: number,
  h: number,
  style: StyleFn,
  palette: Palette
): Template => ({
  id,
  name,
  category,
  platform,
  width: w,
  height: h,
  palette,
  slides: style(w, h, palette),
});

export const SEED_TEMPLATES: Template[] = [
  // Instagram 1080×1350
  make("ig-minimal-night", "Midnight Minimal", "personal-branding", "instagram", 1080, 1350, minimalStyle, PALETTES.indigoNight),
  make("ig-minimal-paper", "Paper Minimal", "education", "instagram", 1080, 1350, minimalStyle, PALETTES.paper),
  make("ig-bold-sunset", "Sunset Bold", "marketing", "instagram", 1080, 1350, boldBlockStyle, PALETTES.sunset),
  make("ig-card-slate", "Clean Card", "business", "instagram", 1080, 1350, cardStyle, PALETTES.slatePro),
  make("ig-editorial", "The Essay", "personal-branding", "instagram", 1080, 1350, editorialStyle, PALETTES.paper),
  // LinkedIn 1080×1350
  make("li-split-slate", "Consultant Split", "business", "linkedin", 1080, 1350, splitStyle, PALETTES.slatePro),
  make("li-minimal-slate", "Executive Minimal", "business", "linkedin", 1080, 1350, minimalStyle, PALETTES.slatePro),
  make("li-bold-crimson", "Crimson Bold", "marketing", "linkedin", 1080, 1350, boldBlockStyle, PALETTES.crimson),
  make("li-card-mint", "Mint Card", "finance", "linkedin", 1080, 1350, cardStyle, PALETTES.mint),
  make("li-editorial-night", "Night Editorial", "technology", "linkedin", 1080, 1350, editorialStyle, PALETTES.indigoNight),
  // X 1600×900
  make("x-minimal-night", "X Thread Minimal", "technology", "x", 1600, 900, minimalStyle, PALETTES.indigoNight),
  make("x-bold-slate", "X Bold Blue", "marketing", "x", 1600, 900, boldBlockStyle, PALETTES.slatePro),
  make("x-split-sunset", "X Sunset Split", "ai", "x", 1600, 900, splitStyle, PALETTES.sunset),
  // TikTok 1080×1920
  make("tt-bold-night", "TikTok Night", "fitness", "tiktok", 1080, 1920, boldBlockStyle, PALETTES.indigoNight),
  make("tt-card-crimson", "TikTok Card", "education", "tiktok", 1080, 1920, cardStyle, PALETTES.crimson),
  // Facebook 1080×1350
  make("fb-card-slate", "Facebook Card", "business", "facebook", 1080, 1350, cardStyle, PALETTES.slatePro),
  make("fb-minimal-sunset", "Facebook Sunset", "marketing", "facebook", 1080, 1350, minimalStyle, PALETTES.sunset),
  // Pinterest 1000×1500
  make("pin-editorial", "Pin Editorial", "fashion", "pinterest", 1000, 1500, editorialStyle, PALETTES.paper),
  make("pin-card-mint", "Pin Mint Card", "education", "pinterest", 1000, 1500, cardStyle, PALETTES.mint),
];

export function getTemplate(id: string): Template | undefined {
  return SEED_TEMPLATES.find((t) => t.id === id);
}

export const TEMPLATE_CATEGORIES = Array.from(
  new Set(SEED_TEMPLATES.map((t) => t.category))
).sort();
