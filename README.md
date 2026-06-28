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

All API calls go directly from your browser to each provider — there is no
backend storing your data.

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

- **`.env` file** — copy `.env.example` to `.env` and fill in the values.
- **In-app Settings** — click the gear icon and paste keys (saved to your
  browser's `localStorage`).

If both are set, the Settings value wins.

| Variable              | Required | Purpose                           |
| --------------------- | -------- | --------------------------------- |
| `VITE_TAVILY_API_KEY` | yes      | Web search / evidence             |
| `VITE_OPENAI_API_KEY` | yes      | Reasoning over evidence           |
| `VITE_OPENAI_MODEL`   | no       | Model name (default `gpt-5.5`)    |
| `VITE_HIVE_API_KEY`   | no       | "AI or Original?" image detection |

> **Security note:** `VITE_`-prefixed variables are bundled into the client, so
> the keys are visible to anyone who can load the page. This is fine for local /
> personal use. Don't deploy a build containing real keys to a public host.

## Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `bun dev`         | Start the dev server         |
| `bun run build`   | Production build             |
| `bun run preview` | Preview the production build |
| `bun run lint`    | Lint                         |
| `bun run format`  | Format with Prettier         |

## Project layout

- `src/routes/` — pages (file-based routing) and the `/api/hive-detect` proxy.
- `src/components/` — UI (`SettingsDialog`, `VerdictCard`, `PipelineStatus`, plus
  the shadcn primitives in `components/ui/`).
- `src/lib/factcheck/` — the pipeline: `tavily.ts`, `openai.ts`, `pipeline.ts`,
  `parseDocument.ts`, `detectAi.ts`, `exportPdf.ts`, `types.ts`.
- `src/hooks/useApiKeys.ts` — reads keys from `.env` / `localStorage`.
