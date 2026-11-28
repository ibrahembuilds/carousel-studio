const TAVILY_URL = "https://api.tavily.com/search";

type TavilyResult = { title?: string; url?: string; content?: string };

export async function researchTopic(topic: string): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    throw new Error("Research is not configured yet. Add TAVILY_API_KEY to the server environment.");
  }

  const response = await fetch(TAVILY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query: topic,
      search_depth: "advanced",
      max_results: 6,
      include_answer: true,
    }),
  });

  if (!response.ok) {
    throw new Error(`Research service returned ${response.status}`);
  }

  const data = (await response.json()) as { answer?: string; results?: TavilyResult[] };
  const sources = (data.results ?? [])
    .map((result) => [result.title, result.content, result.url].filter(Boolean).join(" | "))
    .join("\n");

  return [data.answer, sources].filter(Boolean).join("\n\n").slice(0, 12000);
}
