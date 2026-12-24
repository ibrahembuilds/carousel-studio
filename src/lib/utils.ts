export function uid(prefix = ""): string {
  return `${prefix}${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Perceived brightness of a #rrggbb color, 0 (black) to 255 (white). */
export function luminance(hex: string): number {
  const c = hex.replace("#", "");
  if (c.length < 6) return 0;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isDarkColor(hex: string): boolean {
  return luminance(hex) < 140;
}

export type ParsedGradient = {
  angle: number;
  stops: [string, string];
};

const GRAD_RE = /^linear-gradient\(\s*(\d+)deg\s*,\s*(#[0-9a-fA-F]{3,8})\s*,\s*(#[0-9a-fA-F]{3,8})\s*\)$/;

export function isGradient(bg: string): bg is `linear-gradient(${string})` {
  return bg.startsWith("linear-gradient(");
}

export function parseGradient(bg: string): ParsedGradient | null {
  const m = GRAD_RE.exec(bg);
  if (!m) return null;
  return { angle: Number(m[1]), stops: [m[2], m[3]] };
}

export function buildGradient(angle: number, c1: string, c2: string): string {
  return `linear-gradient(${angle}deg, ${c1}, ${c2})`;
}

export function gradientToKonva(
  parsed: ParsedGradient,
  w: number,
  h: number,
): {
  fillLinearGradientStartPoint: { x: number; y: number };
  fillLinearGradientEndPoint: { x: number; y: number };
  fillLinearGradientColorStops: (string | number)[];
} {
  const rad = ((parsed.angle - 90) * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const diag = Math.sqrt(w * w + h * h) / 2;
  return {
    fillLinearGradientStartPoint: { x: cx - Math.cos(rad) * diag, y: cy - Math.sin(rad) * diag },
    fillLinearGradientEndPoint: { x: cx + Math.cos(rad) * diag, y: cy + Math.sin(rad) * diag },
    fillLinearGradientColorStops: [0, parsed.stops[0], 1, parsed.stops[1]],
  };
}
