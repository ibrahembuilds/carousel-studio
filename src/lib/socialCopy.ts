import { z } from "zod";

const line = z.string().trim().min(1);
export const socialCopySchema = z.object({
  drafts: z.array(z.object({
    angle: line,
    hook: line,
    flow: z.array(line).min(1).max(6),
    cta: line,
  })).min(1).max(3),
  hashtags: z.array(z.string()).max(20),
});
export type SocialCopy = z.infer<typeof socialCopySchema>;

export function formatCaption(hook: string, body: string[], cta: string, hashtags: string[] = []): string {
  const tags = hashtags.map((tag) => tag.trim().replace(/^#+/, "").replace(/\s+/g, "")).filter(Boolean);
  return [hook, ...body, cta, [...new Set(tags)].map((tag) => `#${tag}`).join(" ")]
    .map((part) => part.trim()).filter(Boolean).join("\n\n");
}

export const publishingDraftKey = (projectId: string) => `carousel-studio:publishing-caption:${projectId}`;
