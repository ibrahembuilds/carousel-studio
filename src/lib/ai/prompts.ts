import type { ChatMessage } from "./openrouter";
import { PLAYBOOKS, type PlaybookId } from "@/lib/templates/playbooks";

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
    name: "Before - After - Bridge",
    description:
      "Before (life with the problem), After (life once it's solved), Bridge (the exact path from before to after).",
  },
  {
    id: "listicle",
    name: "Listicle",
    description:
      "Hook promising N concrete tips/mistakes/tools, then one crisp point per slide, then a recap + CTA.",
  },
  {
    id: "explainer",
    name: "Clear explainer",
    description:
      "Open with what the reader will understand, define the idea simply, break it into logical parts with a concrete example, recap the takeaway, then end with a relevant action.",
  },
];

// Strict JSON schema for structured output (all keys required; empty string = not applicable).
export const COPY_JSON_SCHEMA = {
  name: "carousel_copy",
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["title", "slides", "hooks", "caption", "hashtags"],
    properties: {
      title: { type: "string", description: "Short internal title for the carousel" },
      slides: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["headline", "body", "cta", "icon", "stat", "emoji", "visualType", "visualPrompt"],
          properties: {
            headline: { type: "string", description: "Max ~8 words, punchy" },
            body: { type: "string", description: "1-3 short sentences. On a premium cover, use one short promise; otherwise it may be empty." },
            cta: { type: "string", description: "Only on the final slide, otherwise empty string" },
            icon: { type: "string", description: "One simple symbol such as ✓, →, ★, !, +, or empty string" },
            stat: { type: "string", description: "A short number or key fact such as 3x or 42%, otherwise empty string" },
            emoji: { type: "string", description: "At most one clean, relevant emoji, or empty string" },
            visualType: {
              type: "string",
              enum: ["icon", "infographic", "image", "brand", "emoji", "none"],
              description: "The strongest visual treatment for this slide",
            },
            visualPrompt: {
              type: "string",
              description: "A precise, text-free image prompt when visualType is image, otherwise empty string",
            },
          },
        },
      },
      hooks: { type: "array", items: { type: "string" }, description: "Two alternatives to slide one's headline, each with different opening words and an angle that stays within the brief" },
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
  visualStyle?: "mixed" | "icons" | "infographic" | "images" | "brand" | "emoji" | "minimal";
  language?: string;
  creatorType?: string;
  contentGoal?: string;
  tone?: string;
  templateId?: string;
  goal?: PlaybookId;
  audience?: string;
  desiredAction?: string;
}): ChatMessage[] {
  const framework =
    FRAMEWORKS.find((f) => f.id === opts.frameworkId) ?? FRAMEWORKS[0];

  const system = [
    "Write like an editor producing a short, useful carousel for one particular reader.",
    `Write for ${opts.platform}. Mobile readers, ~3 seconds per slide.`,
    `Write every visible word, the caption, and hashtags in ${opts.language || "English"}.`,
    `This is for a ${opts.creatorType || "personal brand"}. Optimize it to ${opts.contentGoal || "explain and teach"}.`,
    `Tone: ${opts.tone || "clear, confident, and human"}.`,
    `Structure the carousel with the "${framework.name}" framework: ${framework.description}`,
    opts.goal ? PLAYBOOKS[opts.goal].direction : "",
    "Rules:",
    "- Lead with a concrete object, constraint, sentence, or situation from the brief. Name the detail on the cover. Give slide two a standalone headline and get to something useful immediately.",
    "- Replace boilerplate openings about secrets, common mistakes, or losing sales with the actual detail that changes the reader’s decision.",
    "- Offer two alternative cover headlines in hooks. Neither can repeat the primary headline. Frame the same promise from different angles, such as an observable detail and a specific question.",
    "- Give each slide one job. Use headlines of roughly 4–8 words and bodies of roughly 12–32 words.",
    "- Include at least one concrete detail, worked example, or action the reader could repeat. Avoid generic motivational language, filler questions, jargon, and repeated tips.",
    "- Use only claims supplied in the brief or supported by research. Without evidence, avoid claiming sales were lost, an audience behaves a certain way, or a fix improved results. Replace unsupported claims about 'most' people with an observable detail or a question.",
    "- Never invent testimonials, metrics, product specs, prices, discounts, or personal stories. Label a hypothetical or worked example plainly as an example. Describe a real customer, incident, or result only when supplied.",
    "- Build to one next action. The final slide and caption ask for the same thing. Never stack follow, like, share and subscribe. Preserve the user's explicit action or link when supplied. Do not invent a destination or imply that printed links are tappable.",
    `- There are ${Math.max(1, opts.slideCount - 2)} content slides between the cover and CTA. If the hook promises a numbered list or steps, promise exactly that many and include every item before the CTA.`,
    "- Never leave a promised step, tip, reason, or item unfinished.",
    opts.visualStyle === "mixed" && !opts.templateId?.startsWith("studio-") ? "- Choose the visual, including none, that best explains each slide. Use icons or images only where they make the point clearer." : "",
    opts.visualStyle === "icons" ? "- Set visualType to icon on content slides. Describe one simple text-free icon in visualPrompt, and provide a matching emoji in icon for use if the image is unavailable." : "",
    opts.visualStyle === "infographic" ? "- Set visualType to infographic on content slides. Use only accurate, source-supported stats or a truthful process number." : "",
    opts.visualStyle === "images" ? "- Set visualType to image on content slides and write a specific, text-free visualPrompt that directly explains the slide." : "",
    opts.visualStyle === "brand" ? "- Set visualType to brand. The product will use the user's uploaded brand logo and palette. Never invent or imitate a third-party logo." : "",
    opts.visualStyle === "emoji" ? "- Set visualType to emoji and use one tasteful, familiar emoji that clarifies the idea. Never use emoji strings or clutter." : "",
    opts.visualStyle === "minimal" ? "- Set visualType to none and keep icon, stat, emoji, and visualPrompt empty unless a visual is essential." : "",
    "- For image visuals, describe one strong subject, a clean editorial composition, useful negative space, no words, no letters, no watermark, and no fabricated logos.",
    "- Keep emoji empty unless visualType is emoji. Keep visualPrompt empty unless visualType is image or icon.",
    opts.templateId?.startsWith("studio-") && ["mixed", "images"].includes(opts.visualStyle || "mixed")
      ? "- Art direct the cover as one original editorial photograph. Use the cover headline and a one-line promise. Under Automatic, keep the remaining slides typographic unless a visual is essential to understanding."
      : opts.templateId?.includes("premium-business") && ["mixed", "images"].includes(opts.visualStyle || "mixed")
      ? "- This uses the premium Business Editorial template. Give the cover a short promise in body. Set the cover and at least three content slides to visualType image. Request confident editorial business photography with a person, product, workspace, or service scene directly relevant to that slide. Vary the camera angle and composition. Keep the final CTA type-led."
      : "- The cover and final CTA should normally use visualType none unless a real brand treatment is requested.",
    "- Fill every JSON field; use an empty string when a field does not apply.",
    opts.brandVoice ? `Brand voice: ${opts.brandVoice}` : "",
    "Respond ONLY with JSON matching the provided schema.",
  ]
    .filter(Boolean)
    .join("\n");

  const user = [
    `Topic: ${opts.topic}`,
    `Number of slides: exactly ${opts.slideCount}.`,
    `Audience / account type: ${opts.creatorType || "Personal brand"}.`,
    opts.audience ? `Intended reader: ${opts.audience}.` : "",
    `Carousel goal: ${opts.contentGoal || "Explain and teach"}.`,
    opts.desiredAction ? `Requested closing action: ${opts.desiredAction}` : "",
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
        "You edit short pieces of social media carousel copy. Return ONLY the rewritten text: no quotes, no explanation, no markdown.",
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
    `Create a premium, high-resolution editorial visual for this social carousel slide: ${opts.prompt}`,
    opts.style ? `Style: ${opts.style}.` : "",
    opts.brandColors?.length
      ? `Use this color palette where natural: ${opts.brandColors.join(", ")}.`
      : "",
    "The visual must explain the idea at a glance, with one clear subject and generous negative space.",
    "No text, letters, numbers, captions, interface, watermark, signature, or fabricated logo. No clutter.",
    "Polished art direction, crisp edges, controlled lighting, premium commercial quality for a modern carousel.",
  ]
    .filter(Boolean)
    .join(" ");
}
