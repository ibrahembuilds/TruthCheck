# TruthCheck

Evidence-first fact-checking. Paste a claim, a URL, an image, or a document and
get a sourced verdict (True / False / Misleading / Partly True / Unverified) with
reasoning, supporting and contradicting evidence, and a list of sources you can
export to PDF. Optionally run "AI or Original?" image detection via Hive.

Built with [TanStack Start](https://tanstack.com/start), React 19, Tailwind CSS,
and shadcn/ui. Evidence retrieval is by [Tavily](https://tavily.com); reasoning
is by [OpenAI](https://platform.openai.com).

## How it works

1. **Extract** a concise checkable claim from your input.
2. **Search** the web for evidence with Tavily.
3. **Analyze** the evidence with OpenAI and return a strict JSON verdict.
4. **Render** the verdict card (and let you download a PDF report).

API calls are proxied through the app's own server routes (`/api/openai`,
`/api/tavily`, `/api/hive-detect`), which inject the keys from server-side
environment variables. The keys are never bundled into the client or exposed to
the browser, so the app is safe to deploy publicly. No request data is stored.

## Setup

Requires [Bun](https://bun.sh) (or npm/pnpm).

```bash
bun install
cp .env.example .env   # then add your keys
bun dev                # http://localhost:3000
```

### API keys

You need a **Tavily** key and an **OpenAI** key. A **Hive** key is optional (only
for the image AI-detection feature). Provide them either way:

- **Server env vars** — copy `.env.example` to `.env` and fill in the values
  (locally), or set the same variables in your host's dashboard when deploying.
  These stay on the server and are used by the `/api/*` proxies.
- **In-app Settings** — click the gear icon and paste keys (saved to your
  browser's `localStorage`). Useful when you want visitors to use their own keys.

If both are set, the per-browser Settings value wins for that visitor.

| Variable          | Required | Purpose                           |
| ----------------- | -------- | --------------------------------- |
| `TAVILY_API_KEY`  | yes      | Web search / evidence             |
| `OPENAI_API_KEY`  | yes      | Reasoning over evidence           |
| `OPENAI_MODEL`    | no       | Model name (default `gpt-5.5`)    |
| `HIVE_API_KEY`    | no       | "AI or Original?" image detection |

> **Security note:** These variables have **no** `VITE_` prefix, so they are not
> bundled into the client — the keys never reach the browser. All provider
> requests are made server-side by the `/api/*` routes. It is safe to deploy this
> app with real keys set in your host's environment.

## Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `bun dev`         | Start the dev server         |
| `bun run build`   | Production build             |
| `bun run preview` | Preview the production build |
| `bun run lint`    | Lint                         |
| `bun run format`  | Format with Prettier         |

## Project layout

- `src/routes/` — pages (file-based routing) and the server proxies under
  `/api/` (`openai`, `tavily`, `hive-detect`, and `config`).
- `src/components/` — UI (`SettingsDialog`, `VerdictCard`, `PipelineStatus`, plus
  the shadcn primitives in `components/ui/`).
- `src/lib/factcheck/` — the pipeline: `tavily.ts`, `openai.ts`, `pipeline.ts`,
  `parseDocument.ts`, `detectAi.ts`, `exportPdf.ts`, `types.ts`.
- `src/hooks/useApiKeys.ts` — reads keys from `.env` / `localStorage`.
