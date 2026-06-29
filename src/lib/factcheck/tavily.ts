import type { TavilyResult } from "./types";

// Requests go through the /api/tavily server proxy so the Tavily key stays on
// the server and is never bundled into the client. A visitor may supply their
// own key, which is forwarded via the X-Tavily-Key header.

function headersFor(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers["X-Tavily-Key"] = apiKey;
  return headers;
}

export async function tavilySearch(
  apiKey: string,
  query: string,
): Promise<{ results: TavilyResult[]; answer?: string }> {
  const res = await fetch("/api/tavily", {
    method: "POST",
    headers: headersFor(apiKey),
    body: JSON.stringify({ action: "search", query }),
  });
  if (!res.ok) throw new Error(`Tavily search failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  return { results: data.results ?? [], answer: data.answer };
}

export async function tavilyExtract(apiKey: string, url: string): Promise<string> {
  const res = await fetch("/api/tavily", {
    method: "POST",
    headers: headersFor(apiKey),
    body: JSON.stringify({ action: "extract", url }),
  });
  if (!res.ok) throw new Error(`Tavily extract failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const first = data.results?.[0];
  return first?.raw_content ?? first?.content ?? "";
}
