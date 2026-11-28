import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChatUsage } from "./openrouter";
import { automaticModel } from "./gateway";
import { DEFAULT_ROUTING, type AiTask } from "./routing-options";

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
  return data?.model ?? await automaticModel(DEFAULT_ROUTING[task], task).catch(() => DEFAULT_ROUTING[task]);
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
