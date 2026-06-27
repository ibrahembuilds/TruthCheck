import type { TavilyResult } from "./types";

const BASE = "https://api.tavily.com";

export async function tavilySearch(
  apiKey: string,
  query: string,
): Promise<{ results: TavilyResult[]; answer?: string }> {
  const res = await fetch(`${BASE}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "advanced",
      include_answer: true,
      max_results: 8,
    }),
  });
  if (!res.ok) throw new Error(`Tavily search failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return { results: data.results ?? [], answer: data.answer };
}

export async function tavilyExtract(apiKey: string, url: string): Promise<string> {
  const res = await fetch(`${BASE}/extract`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: apiKey, urls: [url] }),
  });
  if (!res.ok) throw new Error(`Tavily extract failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const first = data.results?.[0];
  return first?.raw_content ?? first?.content ?? "";
}
