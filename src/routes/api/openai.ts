import { createFileRoute } from "@tanstack/react-router";

// Server-side proxy for OpenAI. The API key lives in the server environment
// (OPENAI_API_KEY) and is injected here, so it is NEVER shipped to the browser.
// A visitor may optionally supply their own key via the X-OpenAI-Key header
// (from the in-app Settings dialog); when present it takes precedence.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-OpenAI-Key",
};

const BASE = "https://api.openai.com/v1";

export const Route = createFileRoute("/api/openai")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        const apiKey = request.headers.get("x-openai-key") || process.env.OPENAI_API_KEY || "";
        if (!apiKey) {
          return new Response(
            JSON.stringify({
              error:
                "No OpenAI API key configured. Set OPENAI_API_KEY on the server or add one in Settings.",
            }),
            { status: 400, headers: { "Content-Type": "application/json", ...CORS } },
          );
        }

        const { messages, jsonMode, model, temperature } = (await request.json()) as {
          messages: unknown;
          jsonMode?: boolean;
          model?: string;
          temperature?: number;
        };

        const body: Record<string, unknown> = {
          model: model || process.env.OPENAI_MODEL || "gpt-5.5",
          messages,
        };
        if (temperature !== undefined) body.temperature = temperature;
        if (jsonMode) body.response_format = { type: "json_object" };

        const upstream = await fetch(`${BASE}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(body),
        });

        const resBody = await upstream.text();
        return new Response(resBody, {
          status: upstream.status,
          statusText: upstream.statusText,
          headers: {
            "Content-Type": upstream.headers.get("content-type") || "application/json",
            ...CORS,
          },
        });
      },
    },
  },
});
