import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Hive-Key",
};

const HIVE_ENDPOINT =
  "https://api.thehive.ai/api/v3/hive/ai-generated-and-deepfake-content-detection";

export const Route = createFileRoute("/api/hive-detect")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      POST: async ({ request }) => {
        // The key lives server-side (HIVE_API_KEY) and is never shipped to the
        // browser; a visitor may override it via the X-Hive-Key header.
        const hiveKey = request.headers.get("x-hive-key") || process.env.HIVE_API_KEY || "";
        if (!hiveKey) {
          return new Response(
            JSON.stringify({
              error:
                "No Hive API key configured. Set HIVE_API_KEY on the server or add one in Settings.",
            }),
            {
              status: 400,
              headers: { "Content-Type": "application/json", ...CORS },
            },
          );
        }
        const reqBody = await request.text();
        const upstream = await fetch(HIVE_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${hiveKey}`,
            "Content-Type": "application/json",
            accept: "application/json",
          },
          body: reqBody,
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
