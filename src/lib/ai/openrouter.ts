// Server-only OpenRouter client. One API covers every text model and
// image-output models (e.g. google/gemini-2.5-flash-image).
const BASE = "https://openrouter.ai/api/v1";

function requireKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set. Add it to .env.local");
  return key;
}

function headers(): HeadersInit {
  return {
    Authorization: `Bearer ${requireKey()}`,
    "Content-Type": "application/json",
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    "X-Title": "Carousel Studio",
  };
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type ChatUsage = { prompt_tokens?: number; completion_tokens?: number };

export async function chatCompletion(opts: {
  model: string;
  messages: ChatMessage[];
  jsonSchema?: { name: string; schema: Record<string, unknown> };
  temperature?: number;
}): Promise<{ content: string; usage?: ChatUsage }> {
  const body: Record<string, unknown> = {
    model: opts.model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.8,
  };
  if (opts.jsonSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: opts.jsonSchema.name, strict: true, schema: opts.jsonSchema.schema },
    };
  }

  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 500)}`);
  }
  const data = await res.json();
  const content: string = data.choices?.[0]?.message?.content ?? "";
  return { content, usage: data.usage };
}

// Image generation goes through the same chat endpoint with image modality.
export async function generateImage(opts: {
  model: string;
  prompt: string;
}): Promise<{ dataUrl: string; usage?: ChatUsage }> {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      model: opts.model,
      messages: [{ role: "user", content: opts.prompt }],
      modalities: ["image", "text"],
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 500)}`);
  }
  const data = await res.json();
  const dataUrl: string | undefined =
    data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!dataUrl) {
    throw new Error(
      `Model "${opts.model}" returned no image. Pick an image-capable model (e.g. google/gemini-2.5-flash-image) in Settings.`
    );
  }
  return { dataUrl, usage: data.usage };
}

// Models are parsed as JSON even when a provider wraps them in prose/fences.
export function extractJson<T>(content: string): T {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (fenced) return JSON.parse(fenced[1]) as T;
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) return JSON.parse(trimmed.slice(start, end + 1)) as T;
    throw new Error("Model did not return valid JSON.");
  }
}

export type OpenRouterModel = {
  id: string;
  name: string;
  imageOutput: boolean;
  contextLength: number | null;
};

let modelsCache: { at: number; data: OpenRouterModel[] } | null = null;

export async function listModels(): Promise<OpenRouterModel[]> {
  if (modelsCache && Date.now() - modelsCache.at < 60 * 60 * 1000) {
    return modelsCache.data;
  }
  const res = await fetch(`${BASE}/models`, { headers: headers() });
  if (!res.ok) throw new Error(`OpenRouter models ${res.status}`);
  const data = await res.json();
  const models: OpenRouterModel[] = (data.data ?? []).map(
    (m: {
      id: string;
      name?: string;
      context_length?: number;
      architecture?: { output_modalities?: string[] };
    }) => ({
      id: m.id,
      name: m.name ?? m.id,
      imageOutput: m.architecture?.output_modalities?.includes("image") ?? false,
      contextLength: m.context_length ?? null,
    })
  );
  models.sort((a, b) => a.id.localeCompare(b.id));
  modelsCache = { at: Date.now(), data: models };
  return models;
}
