// Server-only OpenRouter client. One API covers every text model and
// image-output models (e.g. google/gemini-2.5-flash-image).
const BASE = "https://openrouter.ai/api/v1";

function timeoutSignal(fallbackMs: number): AbortSignal {
  const configured = Number(process.env.OPENROUTER_TIMEOUT_MS);
  const timeout = Number.isFinite(configured)
    ? Math.min(Math.max(configured, 10_000), 110_000)
    : fallbackMs;
  return AbortSignal.timeout(timeout);
}

function providerError(error: unknown, operation: string): Error {
  if (error instanceof Error && error.name === "TimeoutError") {
    return new Error(`${operation} timed out. Try again or choose a faster model in Settings.`);
  }
  return error instanceof Error ? error : new Error(String(error));
}

async function friendlyHttpError(res: Response): Promise<string> {
  const text = (await res.text()).slice(0, 500);
  if (res.status === 402) {
    return "Your OpenRouter account is out of credits (or the balance is too low for this model). Add credits at openrouter.ai/settings/credits, or pick a cheaper model in Settings.";
  }
  if (res.status === 401) {
    return "OpenRouter rejected the API key. Check OPENROUTER_API_KEY in .env.local.";
  }
  if (res.status === 429) {
    return "The model is rate-limited right now. Wait a moment and try again, or pick another model in Settings.";
  }
  return `OpenRouter ${res.status}: ${text}`;
}

function requireKey(): string {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("OPENROUTER_API_KEY is not set. Add it to .env.local");
  return key;
}

function headers(key?: string): HeadersInit {
  return {
    Authorization: `Bearer ${key || requireKey()}`,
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
  maxTokens?: number;
}, key?: string): Promise<{ content: string; usage?: ChatUsage }> {
  const body: Record<string, unknown> = {
    model: opts.model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.8,
    // Without a cap OpenRouter reserves the model's full output budget up
    // front, which 402s on small credit balances. Carousel copy fits well
    // inside this limit.
    max_tokens: opts.maxTokens ?? 8_000,
  };
  if (opts.jsonSchema) {
    body.response_format = {
      type: "json_schema",
      json_schema: { name: opts.jsonSchema.name, strict: true, schema: opts.jsonSchema.schema },
    };
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: headers(key),
      body: JSON.stringify(body),
      signal: timeoutSignal(60_000),
    });
  } catch (error) {
    throw providerError(error, "AI request");
  }
  if (!res.ok) {
    throw new Error(await friendlyHttpError(res));
  }
  const data = await res.json();
  const content: string = data.choices?.[0]?.message?.content ?? "";
  return { content, usage: data.usage };
}

export async function generateImage(opts: {
  model: string;
  prompt: string;
}, key?: string): Promise<{ dataUrl: string; usage?: ChatUsage }> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/images`, {
      method: "POST",
      headers: headers(key),
      body: JSON.stringify({
        model: opts.model,
        prompt: opts.prompt,
      }),
      signal: timeoutSignal(110_000),
    });
  } catch (error) {
    throw providerError(error, "Image generation");
  }
  if (!res.ok) {
    throw new Error(await friendlyHttpError(res));
  }
  const data = await res.json();
  const result = data.data?.[0];
  if (typeof result?.b64_json !== "string" || !result.b64_json) {
    throw new Error(
      `Model "${opts.model}" returned no image. Pick an image-capable model (e.g. google/gemini-2.5-flash-image) in Settings.`
    );
  }
  const bytes = Buffer.from(result.b64_json.slice(0, 24), "base64");
  const mime = bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) ? "image/png"
    : bytes.subarray(0, 2).equals(Buffer.from([0xff, 0xd8])) ? "image/jpeg"
      : bytes.toString("ascii", 8, 12) === "WEBP" ? "image/webp"
        : bytes.toString("ascii", 0, 3) === "GIF" ? "image/gif" : null;
  if (!mime) throw new Error("Choose an image model that produces PNG, JPEG, WebP, or GIF.");
  return { dataUrl: `data:${mime};base64,${result.b64_json}`, usage: data.usage };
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

export async function listModels(key?: string): Promise<OpenRouterModel[]> {
  if (modelsCache && Date.now() - modelsCache.at < 60 * 60 * 1000) {
    return modelsCache.data;
  }
  let res: Response;
  let imageModels: Response | null;
  try {
    const options = { headers: headers(key), signal: timeoutSignal(20_000) };
    [res, imageModels] = await Promise.all([
      fetch(`${BASE}/models`, options),
      fetch(`${BASE}/images/models`, options).catch(() => null),
    ]);
  } catch (error) {
    throw providerError(error, "Model list request");
  }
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
  const merged = new Map(models.map((model) => [model.id, model]));
  if (imageModels?.ok) {
    const images: { data?: { id: string; name?: string }[] } = await imageModels.json().catch(() => ({}));
    for (const model of images.data ?? []) {
      merged.set(model.id, { id: model.id, name: model.name ?? merged.get(model.id)?.name ?? model.id,
        imageOutput: true, contextLength: merged.get(model.id)?.contextLength ?? null });
    }
  }
  const sorted = [...merged.values()].sort((a, b) => a.id.localeCompare(b.id));
  modelsCache = { at: Date.now(), data: sorted };
  return sorted;
}
