import { createFileRoute } from "@tanstack/react-router";

// Reports which API keys are already configured on the server, WITHOUT ever
// exposing the key values. The client uses this so visitors don't have to paste
// their own keys when the deployment already has them.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export const Route = createFileRoute("/api/config")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
      GET: async () =>
        new Response(
          JSON.stringify({
            // Also accept VITE_-prefixed names for backward compatibility with
            // existing deployments. These are read server-side only and are
            // never bundled into the client.
            tavily: !!(process.env.TAVILY_API_KEY || process.env.VITE_TAVILY_API_KEY),
            openai: !!(process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY),
            hive: !!(process.env.HIVE_API_KEY || process.env.VITE_HIVE_API_KEY),
          }),
          { headers: { "Content-Type": "application/json", ...CORS } },
        ),
    },
  },
});
