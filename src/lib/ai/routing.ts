import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChatUsage } from "./openrouter";

export type AiTask = "write" | "research" | "image" | "edit";

export const AI_TASKS: { id: AiTask; label: string; hint: string }[] = [
  { id: "write", label: "Writing", hint: "Carousel copy, captions, hashtags" },
  { id: "research", label: "Research", hint: "Web-aware topic research (:online models work well)" },
  { id: "image", label: "Images", hint: "Must be an image-output model" },
  { id: "edit", label: "Quick edits", hint: "Rewrites, tone changes, translation" },
];

// Auto-mode defaults; users override per task in Settings or per generation.
export const DEFAULT_ROUTING: Record<AiTask, string> = {
  write: "anthropic/claude-sonnet-4.5",
  research: "perplexity/sonar",
  image: "openai/gpt-5.4-image-2",
  edit: "google/gemini-2.5-flash",
};

export async function resolveModel(
  supabase: SupabaseClient,
  userId: string,
  task: AiTask,
  override?: string | null
): Promise<string> {
  if (override) return override;
  const { data } = await supabase
    .from("model_routing")
    .select("model")
    .eq("user_id", userId)
    .eq("task", task)
    .maybeSingle();
  return data?.model ?? DEFAULT_ROUTING[task];
}

export async function logGeneration(
  supabase: SupabaseClient,
  userId: string,
  task: AiTask,
  model: string,
  status: "success" | "error",
  usage?: ChatUsage,
  error?: string
): Promise<void> {
  await supabase.from("generations").insert({
    user_id: userId,
    task,
    model,
    status,
    prompt_tokens: usage?.prompt_tokens ?? null,
    completion_tokens: usage?.completion_tokens ?? null,
    error: error?.slice(0, 500) ?? null,
  });
}
