export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | Array<Record<string, unknown>>;
}

// Requests go through the /api/openai server proxy so the OpenAI key stays on
// the server and is never bundled into the client. The actual model is chosen
// server-side (OPENAI_MODEL env var); this constant is only a display default.
export const DEFAULT_MODEL = "gpt-5.5";

export async function openaiChat(
  apiKey: string,
  messages: ChatMessage[],
  opts: { jsonMode?: boolean; model?: string; temperature?: number } = {},
): Promise<string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  // Only forward a key if the visitor supplied their own; otherwise the server
  // uses its configured key.
  if (apiKey) headers["X-OpenAI-Key"] = apiKey;

  const res = await fetch("/api/openai", {
    method: "POST",
    headers,
    body: JSON.stringify({
      messages,
      jsonMode: opts.jsonMode,
      model: opts.model,
      temperature: opts.temperature,
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenAI failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}
