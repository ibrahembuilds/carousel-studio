import type { ChatMessage } from "./openrouter";

export const FRAMEWORKS: { id: string; name: string; description: string }[] = [
  {
    id: "hpsc",
    name: "Hook → Problem → Solution → CTA",
    description:
      "Slide 1 is a scroll-stopping hook. Then agitate the problem, walk through the solution step by step, and end with a clear call to action.",
  },
  {
    id: "aida",
    name: "AIDA",
    description:
      "Attention (bold hook), Interest (why it matters to the reader), Desire (benefits, proof, outcomes), Action (what to do next).",
  },
  {
    id: "pas",
    name: "PAS",
    description:
      "Problem (name the pain precisely), Agitate (make the cost of inaction vivid), Solution (present the fix clearly, step by step).",
  },
  {
    id: "bab",
    name: "Before – After – Bridge",
    description:
      "Before (life with the problem), After (life once it's solved), Bridge (the exact path from before to after).",
  },
  {
    id: "listicle",
    name: "Listicle",
    description:
      "Hook promising N concrete tips/mistakes/tools, then one crisp point per slide, then a recap + CTA.",
  },
];

// Strict JSON schema for structured output (all keys required; empty string = not applicable).
export const COPY_JSON_SCHEMA = {
  name: "carousel_copy",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "slides", "caption", "hashtags"],
    properties: {
      title: { type: "string", description: "Short internal title for the carousel" },
      slides: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["headline", "body", "cta"],
          properties: {
            headline: { type: "string", description: "Max ~8 words, punchy" },
            body: { type: "string", description: "1-3 short sentences. Empty string on the cover slide." },
            cta: { type: "string", description: "Only on the final slide, otherwise empty string" },
          },
        },
      },
      caption: { type: "string", description: "Post caption for the platform" },
      hashtags: { type: "array", items: { type: "string" } },
    },
  },
} as const;

export function buildWriterMessages(opts: {
  topic: string;
  frameworkId: string;
  slideCount: number;
  platform: string;
  brandVoice?: string | null;
  research?: string | null;
}): ChatMessage[] {
  const framework =
    FRAMEWORKS.find((f) => f.id === opts.frameworkId) ?? FRAMEWORKS[0];

  const system = [
    "You are an elite social media copywriter who writes carousels that earn saves, shares, and follows.",
    `Write for ${opts.platform}. Mobile readers, ~3 seconds per slide.`,
    `Structure the carousel with the "${framework.name}" framework: ${framework.description}`,
    "Rules:",
    "- Slide 1 headline is the hook: specific, curiosity-driven, no clickbait lies.",
    "- One idea per slide. Headlines max ~8 words. Bodies max 3 short sentences.",
    "- Concrete beats abstract: numbers, examples, verbs.",
    "- Final slide is the CTA (follow/save/share or the user's goal).",
    "- Fill every JSON field; use an empty string when a field does not apply.",
    opts.brandVoice ? `Brand voice: ${opts.brandVoice}` : "",
    "Respond ONLY with JSON matching the provided schema.",
  ]
    .filter(Boolean)
    .join("\n");

  const user = [
    `Topic: ${opts.topic}`,
    `Number of slides: exactly ${opts.slideCount}.`,
    opts.research ? `Use these research notes:\n${opts.research}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

export function buildResearchMessages(topic: string): ChatMessage[] {
  return [
    {
      role: "system",
      content:
        "You are a sharp researcher. Return 6-10 concise bullet points of accurate, current, specific facts, stats, and insights on the topic. No fluff, no intro, just bullets.",
    },
    { role: "user", content: `Research this topic for a social media carousel: ${topic}` },
  ];
}

export type EditAction = "shorter" | "longer" | "punchier" | "professional" | "casual" | "translate" | "custom";

export function buildEditMessages(opts: {
  action: EditAction;
  text: string;
  instruction?: string;
}): ChatMessage[] {
  const instructions: Record<EditAction, string> = {
    shorter: "Rewrite this text to be roughly half as long while keeping the core message.",
    longer: "Expand this text slightly with one more concrete detail. Keep it punchy.",
    punchier: "Rewrite this text to be punchier and more scroll-stopping.",
    professional: "Rewrite this text in a professional, credible tone.",
    casual: "Rewrite this text in a casual, friendly tone.",
    translate: `Translate this text to ${opts.instruction || "Arabic"}. Keep the tone.`,
    custom: opts.instruction || "Improve this text.",
  };
  return [
    {
      role: "system",
      content:
        "You edit short pieces of social media carousel copy. Return ONLY the rewritten text — no quotes, no explanation, no markdown.",
    },
    { role: "user", content: `${instructions[opts.action]}\n\nText:\n${opts.text}` },
  ];
}

export function buildImagePrompt(opts: {
  prompt: string;
  brandColors?: string[];
  style?: string;
}): string {
  return [
    opts.prompt,
    opts.style ? `Style: ${opts.style}.` : "",
    opts.brandColors?.length
      ? `Use this color palette where natural: ${opts.brandColors.join(", ")}.`
      : "",
    "No text or lettering in the image. Clean composition suitable as a social media carousel background.",
  ]
    .filter(Boolean)
    .join(" ");
}
