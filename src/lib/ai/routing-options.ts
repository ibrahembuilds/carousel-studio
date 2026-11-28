export type AiTask = "write" | "research" | "image" | "edit";

export const AI_TASKS: { id: AiTask; label: string; hint: string }[] = [
  { id: "write", label: "Writing", hint: "Carousel copy, captions, hashtags" },
  { id: "image", label: "Images", hint: "Choose an image-capable OpenRouter model" },
  { id: "edit", label: "Quick edits", hint: "Rewrites, tone changes, translation" },
];

export const DEFAULT_ROUTING: Record<AiTask, string> = {
  write: "anthropic/claude-sonnet-4.5",
  research: "perplexity/sonar",
  image: "google/gemini-3.1-flash-image",
  edit: "google/gemini-2.5-flash",
};
