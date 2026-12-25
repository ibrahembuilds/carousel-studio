import { z } from "zod";
import type { PlaybookId } from "./playbooks";

// Slots let AI-generated copy flow into any template.
export const slotSchema = z.enum([
  "kicker",
  "headline",
  "body",
  "cta",
  "pagenum",
  "logo",
  "image",
  "background",
]);
export type Slot = z.infer<typeof slotSchema>;

export const shadowSchema = z.object({
  color: z.string().default("rgba(0,0,0,0.3)"),
  blur: z.number().default(10),
  offsetX: z.number().default(4),
  offsetY: z.number().default(4),
}).optional();

const layerBase = z.object({
  id: z.string(),
  name: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  rotation: z.number().default(0),
  opacity: z.number().default(1),
  locked: z.boolean().default(false),
  visible: z.boolean().optional(),
  flipX: z.boolean().optional(),
  flipY: z.boolean().optional(),
  shadow: shadowSchema,
  slot: slotSchema.optional(),
});

export const textLayerSchema = layerBase.extend({
  type: z.literal("text"),
  text: z.string(),
  fontFamily: z.string().default("Inter"),
  fontSize: z.number().default(48),
  fontStyle: z.string().default("normal"), // normal | bold | italic | bold italic
  fill: z.string().default("#0f172a"),
  align: z.enum(["left", "center", "right"]).default("left"),
  lineHeight: z.number().default(1.2),
  letterSpacing: z.number().optional(),
  textDecoration: z.string().optional(),
  textTransform: z.enum(["none", "uppercase", "lowercase", "capitalize"]).optional(),
  textBg: z.string().optional(),
});

export const imageLayerSchema = layerBase.extend({
  type: z.literal("image"),
  src: z.string(),
  cornerRadius: z.number().default(0),
});

export const shapeLayerSchema = layerBase.extend({
  type: z.literal("shape"),
  shape: z.enum(["rect", "circle", "line"]),
  fill: z.string().default("#6366f1"),
  stroke: z.string().optional(),
  strokeWidth: z.number().default(0),
  cornerRadius: z.number().default(0),
  dash: z.array(z.number()).optional(),
});

export const layerSchema = z.discriminatedUnion("type", [
  textLayerSchema,
  imageLayerSchema,
  shapeLayerSchema,
]);

export const slideSchema = z.object({
  id: z.string(),
  background: z.string().default("#ffffff"),
  layers: z.array(layerSchema),
});

export const projectDataSchema = z.object({
  slides: z.array(slideSchema),
  caption: z.string().optional(),
  visualNotice: z.string().optional(),
});

export type TextLayer = z.infer<typeof textLayerSchema>;
export type ImageLayer = z.infer<typeof imageLayerSchema>;
export type ShapeLayer = z.infer<typeof shapeLayerSchema>;
export type Layer = z.infer<typeof layerSchema>;
export type Slide = z.infer<typeof slideSchema>;
export type ProjectData = z.infer<typeof projectDataSchema>;

export type Palette = {
  bg: string;
  primary: string;
  text: string;
  accent: string;
  muted: string;
};

// A template ships three blueprint slides: [cover, content, cta].
// Content is repeated for however many middle slides the AI writes.
export type Template = {
  id: string;
  name: string;
  category: string;
  platform: string;
  width: number;
  height: number;
  palette: Palette;
  slides: Slide[];
  playbook?: PlaybookId;
};

// Copy produced by the AI Writer, mapped into template slots.
export type CarouselCopy = {
  title: string;
  hooks?: string[];
  slides: {
    headline: string;
    body?: string;
    cta?: string;
    icon?: string;
    stat?: string;
    emoji?: string;
    visualType?: "icon" | "infographic" | "image" | "brand" | "emoji" | "none";
    visualPrompt?: string;
  }[];
  caption?: string;
  hashtags?: string[];
};

export const CANVAS_PRESETS = [
  { label: "Instagram Post", width: 1080, height: 1350 },
  { label: "Instagram Story", width: 1080, height: 1920 },
  { label: "LinkedIn Post", width: 1080, height: 1080 },
  { label: "Twitter / X", width: 1600, height: 900 },
  { label: "Facebook Post", width: 1200, height: 630 },
  { label: "YouTube Thumb", width: 1280, height: 720 },
  { label: "Widescreen", width: 1920, height: 1080 },
  { label: "Square", width: 1080, height: 1080 },
] as const;

export const FONTS = [
  "Inter",
  "Poppins",
  "Space Grotesk",
  "DM Sans",
  "Playfair Display",
  "Georgia",
  "Arial",
  "Arial Black",
  "Courier New",
];
