import { z } from "zod";
import { getPlatform, PLATFORMS } from "./platforms";
import { getTemplate } from "./seeds";
import { buildProjectFromTemplate } from "./mapCopy";

const trimmed = (max: number) => z.string().trim().min(1).max(max);
export const carouselImport = z.object({
  title: trimmed(100),
  platform: z.enum(["instagram", "linkedin", "x", "tiktok", "facebook", "pinterest"]),
  goal: z.enum(["inquiries", "saves", "clicks"]).default("inquiries"),
  caption: z.string().trim().max(2000).optional(),
  slides: z.array(z.object({
    headline: trimmed(135),
    body: z.string().trim().max(350).optional(),
    cta: z.string().trim().max(260).optional(),
  })).min(3).max(12),
}).superRefine(({ platform, slides }, context) => {
  if (slides.length > (PLATFORMS.find((item) => item.id === platform)?.maxSlides ?? 12)) {
    context.addIssue({ code: "custom", path: ["slides"], message: "Use fewer slides for this platform." });
  }
  if (!slides.at(-1)?.cta) context.addIssue({ code: "custom", path: ["slides", slides.length - 1, "cta"], message: "Add one action to the final slide." });
});

export function buildImportedProject(input: z.infer<typeof carouselImport>) {
  const platform = getPlatform(input.platform);
  const template = getTemplate(`studio-${input.goal}-${platform.id}`)!;
  return {
    id: crypto.randomUUID(), title: input.title, platform: platform.id, width: template.width, height: template.height,
    data: buildProjectFromTemplate(template, {
      ...input, slides: input.slides.map((slide) => ({ ...slide, visualType: "none" })),
    }),
  };
}

export function readImportFragment(fragment: string) {
  const encoded = new URLSearchParams(fragment.slice(1)).get("carousel");
  if (!encoded) return null;
  if (encoded.length > 36_000) throw new Error("This carousel link is too large.");
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const decoded = new TextDecoder().decode(Uint8Array.from(atob(base64), (value) => value.charCodeAt(0)));
  return buildImportedProject(carouselImport.parse(JSON.parse(decoded)));
}
