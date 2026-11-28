import { chatCompletion as routerChat, generateImage as routerImage, listModels as routerModels } from "./openrouter";
import { providerKey } from "./credentials";
import { AI_PROVIDERS, providerIds, providerOf, type Provider } from "./providers";

type DirectProvider = "anthropic" | "deepseek";
type ChatOptions = Parameters<typeof routerChat>[0];
type Model = Awaited<ReturnType<typeof routerModels>>[number];

const direct = {
  anthropic: { base: "https://api.anthropic.com/v1", chatPath: "/messages" },
  deepseek: { base: "https://api.deepseek.com", chatPath: "/chat/completions" },
} as const;

function directHeaders(provider: DirectProvider, key: string): Record<string, string> {
  return provider === "anthropic"
    ? { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" }
    : { "content-type": "application/json", authorization: `Bearer ${key}` };
}

async function requestDirect(provider: DirectProvider, key: string, path: string, body?: unknown) {
  const res = await fetch(direct[provider].base + path, {
    method: body ? "POST" : "GET", headers: directHeaders(provider, key),
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(body ? 105_000 : 15_000),
    cache: "no-store",
  });
  if (!res.ok) {
    const label = AI_PROVIDERS[provider].name;
    if (res.status === 401 || res.status === 403) throw new Error(`${label} rejected the configured API key.`);
    if (res.status === 429) throw new Error(`${label} is rate-limiting this key. Try again shortly.`);
    throw new Error(`${label} returned HTTP ${res.status}. Check your model and API account.`);
  }
  return res.json();
}

async function listProvider(provider: Provider, key: string): Promise<Model[]> {
  if (provider === "openrouter") return routerModels(key);
  const response = await requestDirect(provider, key, "/models");
  return (response.data ?? []).map((model: { id: string; display_name?: string }) => ({
    id: `${provider}:${model.id}`, name: model.display_name ?? model.id, contextLength: null, imageOutput: false,
  }));
}

export async function listModels() {
  const results = await Promise.all(providerIds.map(async (provider) => {
    try {
      const key = await providerKey(provider);
      return { provider, models: key ? await listProvider(provider, key) : [] };
    } catch {
      return { provider, models: [], error: `Could not load ${AI_PROVIDERS[provider].name} models.` };
    }
  }));
  return { models: results.flatMap((result) => result.models), warnings: results.flatMap((result) => result.error ? [result.error] : []) };
}

export async function automaticModel(preferred: string, task: "image" | "write" | "edit" | "research") {
  if (await providerKey("openrouter") || task === "image" || task === "research") return preferred;
  for (const provider of ["anthropic", "deepseek"] as const) {
    const key = await providerKey(provider).catch(() => null);
    if (!key) continue;
    const choices = await listProvider(provider, key).catch(() => []);
    const picked = choices.find((choice) => /sonnet|flash|chat/i.test(choice.id)) ?? choices[0];
    if (picked) return picked.id;
  }
  return preferred;
}

export async function chatCompletion(options: ChatOptions) {
  const { provider, model } = providerOf(options.model);
  const key = await providerKey(provider);
  if (!key) throw new Error(`Add an ${AI_PROVIDERS[provider].name} API key in Settings to use this model.`);
  if (provider === "openrouter") return routerChat({ ...options, model }, key);
  if (provider === "anthropic") {
    const reply = await requestDirect(provider, key, direct[provider].chatPath, {
      model, max_tokens: options.maxTokens ?? 8000,
      system: options.messages.filter((message) => message.role === "system").map((message) => message.content).join("\n"),
      messages: options.messages.filter((message) => message.role !== "system"),
      ...(options.jsonSchema ? { output_config: { format: { type: "json_schema", schema: options.jsonSchema.schema } } } : {}),
    });
    return {
      content: (reply.content ?? []).filter((block: { type: string }) => block.type === "text").map((block: { text: string }) => block.text).join(""),
      usage: { prompt_tokens: reply.usage?.input_tokens, completion_tokens: reply.usage?.output_tokens },
    };
  }
  const messages = options.jsonSchema
    ? [{ role: "system", content: `Return a JSON object matching this schema. ${JSON.stringify(options.jsonSchema.schema)}` }, ...options.messages]
    : options.messages;
  const reply = await requestDirect(provider, key, direct[provider].chatPath, {
    model, messages, max_tokens: options.maxTokens ?? 8000,
    ...(options.jsonSchema ? { response_format: { type: "json_object" } } : {}),
  });
  return { content: reply.choices?.[0]?.message?.content ?? "", usage: reply.usage };
}

export async function generateImage(options: Parameters<typeof routerImage>[0]) {
  const { provider, model } = providerOf(options.model);
  if (provider !== "openrouter") throw new Error("Choose an image model from OpenRouter in Settings.");
  const key = await providerKey(provider);
  if (!key) throw new Error("Add an OpenRouter API key in Settings to generate images.");
  return routerImage({ ...options, model }, key);
}
