const BASE = "https://api.openai.com/v1";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string | Array<Record<string, unknown>>;
}

// Override the model from .env with VITE_OPENAI_MODEL (e.g. gpt-4o, gpt-4o-mini).
export const DEFAULT_MODEL = import.meta.env.VITE_OPENAI_MODEL || "gpt-5.5";

export async function openaiChat(
  apiKey: string,
  messages: ChatMessage[],
  opts: { jsonMode?: boolean; model?: string; temperature?: number } = {},
): Promise<string> {
  const body: Record<string, unknown> = {
    model: opts.model ?? DEFAULT_MODEL,
    messages,
  };
  if (opts.temperature !== undefined) body.temperature = opts.temperature;
  if (opts.jsonMode) body.response_format = { type: "json_object" };

  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`OpenAI failed: ${res.status} ${await res.text()}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}
