import { z } from "zod";
import { projectDataSchema, type CarouselCopy, type Slide } from "@/lib/templates/schema";
import { getTemplate, SEED_TEMPLATES } from "@/lib/templates/seeds";
import { templateExample } from "@/lib/templates/examples";
import { buildProjectFromTemplate } from "@/lib/templates/mapCopy";
import type { ProjectRow } from "@/stores/editorStore";

const lastDraft = "carousel-studio:last-draft";
const key = (id: string) => `carousel-studio:draft:${id}`;
const schema = z.object({
  id: z.string().uuid(), title: z.string(), platform: z.string(),
  width: z.number().positive(), height: z.number().positive(), data: projectDataSchema,
});

export function readGuestDraft(id?: string): ProjectRow | null {
  const draftId = id || localStorage.getItem(lastDraft);
  if (!draftId) return null;
  const raw = localStorage.getItem(key(draftId));
  if (!raw) return null;
  const result = schema.safeParse(JSON.parse(raw));
  return result.success && result.data.id === draftId ? result.data : null;
}

export function writeGuestDraft(project: ProjectRow) {
  localStorage.setItem(key(project.id), JSON.stringify(project));
  localStorage.setItem(lastDraft, project.id);
}

const fieldNotes = [
  { headline: "Take the scenic route", body: "A weekend hiking guide" },
  { headline: "Pick a short loop", body: "Choose a trail with a clear landmark and enough time to stop along the way." },
  { headline: "Pack the essentials", body: "Bring water and a snack, an offline map, and a layer for the wind." },
  { headline: "Leave room for daylight", cta: "Check sunset, set a turnaround time, and share your route with someone." },
];

function photoCover(slide: Slide, width: number, height: number): Slide {
  const frame = { x: 0, y: 0, width, height, rotation: 0, locked: false };
  return { ...slide, layers: [
    { ...frame, id: "cover-photo", name: "Alpine ridge", opacity: 1, type: "image", src: "/samples/weekend-trail.webp", cornerRadius: 0 },
    { ...frame, id: "cover-shade", name: "Photo tint", opacity: .35, type: "shape", shape: "rect", fill: "#142e2b", strokeWidth: 0, cornerRadius: 0 },
    ...slide.layers.filter(layer => layer.type === "text").map(layer => ({
      ...layer, fill: "#ffffff", text: layer.slot === "kicker" ? "WEEKEND FIELD NOTES" : layer.text,
    })),
  ] };
}

export function createGuestDraft(lines?: string[], platform = "instagram"): ProjectRow {
  const templateId = platform === "linkedin" ? "li-minimal-slate" : platform === "tiktok" ? "tt-bold-night" : "ig-minimal-paper";
  const template = SEED_TEMPLATES.find(item => item.id === templateId)!;
  const sample = !lines?.length;
  const slides = sample ? fieldNotes : lines.map(headline => ({ headline, body: "", cta: "" }));
  const title = slides[0].headline;
  const copy: CarouselCopy = { title, slides };
  const data = buildProjectFromTemplate(template, copy);
  if (sample) data.slides[0] = photoCover(data.slides[0], template.width, template.height);
  return { id: crypto.randomUUID(), title, platform: template.platform, width: template.width, height: template.height, data };
}

export function createGuestExample(templateId: string): ProjectRow | null {
  const template = getTemplate(templateId);
  if (!template) return null;
  return {
    id: crypto.randomUUID(), title: `${template.name} example`, platform: template.platform,
    width: template.width, height: template.height, data: { slides: templateExample(template) },
  };
}
