import { createFileRoute } from "@tanstack/react-router";

// Server-side proxy for Tavily. The API key lives in the server environment
// (TAVILY_API_KEY) and is injected here, so it is NEVER shipped to the browser.
// A visitor may optionally supply their own key via the X-Tavily-Key header
// (from the in-app Settings dialog); when present it takes precedence.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Tavily-Key",
};

const BASE = "https://api.tavily.com";

export const Route = createFileRoute("/api/tavily")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        const apiKey = request.headers.get("x-tavily-key") || process.env.TAVILY_API_KEY || "";
        if (!apiKey) {
          return new Response(
            JSON.stringify({
              error:
                "No Tavily API key configured. Set TAVILY_API_KEY on the server or add one in Settings.",
            }),
            { status: 400, headers: { "Content-Type": "application/json", ...CORS } },
          );
        }

        const { action, query, url } = (await request.json()) as {
          action: "search" | "extract";
          query?: string;
          url?: string;
        };

        let endpoint: string;
        let payload: Record<string, unknown>;
        if (action === "extract") {
          endpoint = `${BASE}/extract`;
          payload = { api_key: apiKey, urls: [url] };
        } else {
          endpoint = `${BASE}/search`;
          payload = {
            api_key: apiKey,
            query,
            search_depth: "advanced",
            include_answer: true,
            max_results: 8,
          };
        }

        const upstream = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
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
