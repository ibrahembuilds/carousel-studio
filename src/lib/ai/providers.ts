export const AI_PROVIDERS = {
  openrouter: { name: "OpenRouter", keyName: "OPENROUTER_API_KEY", images: true },
  anthropic: { name: "Anthropic", keyName: "ANTHROPIC_API_KEY", images: false },
  deepseek: { name: "DeepSeek", keyName: "DEEPSEEK_API_KEY", images: false },
} as const;

export type Provider = keyof typeof AI_PROVIDERS;
export const providerIds = Object.keys(AI_PROVIDERS) as Provider[];

export function providerOf(value: string) {
  const explicit = providerIds.find((id) => value.startsWith(`${id}:`));
  return { provider: explicit ?? "openrouter" as const, model: explicit ? value.slice(explicit.length + 1) : value };
}
