import { openaiChat } from "./openai";
import { tavilyExtract, tavilySearch } from "./tavily";
import { VerdictSchema, type VerdictResult, type PipelineStep } from "./types";

export interface RunOptions {
  tavilyKey: string;
  openaiKey: string;
  onStep?: (step: PipelineStep) => void;
}

function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

async function extractClaim(openaiKey: string, raw: string): Promise<string> {
  const trimmed = raw.trim();
  if (trimmed.length < 200) return trimmed;
  const out = await openaiChat(openaiKey, [
    {
      role: "system",
      content:
        "You extract a single concise factual claim from the user's text. Reply with the claim only, no preface, max 280 characters.",
    },
    { role: "user", content: trimmed.slice(0, 6000) },
  ]);
  return out.trim();
}

export async function runFactCheck(rawInput: string, opts: RunOptions): Promise<VerdictResult> {
  const { tavilyKey, openaiKey, onStep } = opts;
  // Keys may be empty here: the /api/* proxies fall back to keys configured on
  // the server. If neither side has a key the proxy returns a clear error.

  onStep?.("extracting");
  const claim = await extractClaim(openaiKey, rawInput);

  onStep?.("searching");
  const { results, answer } = await tavilySearch(tavilyKey, claim);

  onStep?.("analyzing");
  const evidence = results
    .map(
      (r, i) =>
        `[${i + 1}] ${r.title}\nURL: ${r.url}\nDate: ${r.published_date ?? "unknown"}\nSnippet: ${r.content?.slice(0, 600) ?? ""}`,
    )
    .join("\n\n");

  const system = `You are a rigorous fact-checker. Given a CLAIM and numbered EVIDENCE snippets with URLs, decide whether the claim is True, False, Misleading, Partly True, or Unverified.

Cite sources by their bracket number (e.g. [1], [3]) inside the "reasoning" field. Every quote in "supporting" and "contradicting" MUST be a verbatim excerpt taken from one of the evidence snippets, and MUST include the matching "sourceIndex" (1-based, matching the [N] of the evidence). For every evidence item you used, include an entry in "sources" with a short "excerpt" (<=240 chars) copied from that snippet, a "relevance" score (0-100) reflecting how directly it bears on the claim, and a "stance" of "supports", "contradicts", or "neutral".

ALWAYS fill the "truth" field with a 1-3 sentence plain statement of what the evidence shows is actually true about the topic — even when the claim is True (restate the correct fact precisely), False or Misleading (state the real fact that corrects it), or Unverified (state what is known so far). Never leave "truth" empty. Cite [N] inside "truth" when possible.

Reply with STRICT JSON only matching this schema:
{
  "verdict": "True|False|Misleading|Partly True|Unverified",
  "confidence": 0-100,
  "claim": "the claim you evaluated",
  "summary": "1-2 sentence plain-English summary",
  "reasoning": "analysis with inline [N] citations",
  "truth": "the real, correct fact with [N] citations",
  "supporting": [{"quote": "verbatim excerpt", "url": "...", "sourceIndex": 1}],
  "contradicting": [{"quote": "verbatim excerpt", "url": "...", "sourceIndex": 2}],
  "sources": [{"title": "...", "url": "...", "domain": "...", "date": "...", "excerpt": "...", "relevance": 0-100, "stance": "supports|contradicts|neutral"}]
}
Use only the provided URLs. If evidence is thin or conflicting, set verdict to Unverified with low confidence. No prose outside the JSON.`;

  const user = `CLAIM:\n${claim}\n\nTAVILY ANSWER (optional context): ${answer ?? "n/a"}\n\nEVIDENCE:\n${evidence}`;

  let raw = await openaiChat(
    openaiKey,
    [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    { jsonMode: true },
  );

  let parsed: VerdictResult;
  try {
    parsed = VerdictSchema.parse(JSON.parse(raw));
  } catch {
    raw = await openaiChat(
      openaiKey,
      [
        { role: "system", content: system + "\nReturn valid JSON only. No code fences." },
        { role: "user", content: user },
      ],
      { jsonMode: true },
    );
    parsed = VerdictSchema.parse(JSON.parse(raw));
  }

  // Backfill domains, excerpts, and relevance from Tavily search results
  const byUrl = new Map(results.map((r) => [r.url, r]));
  parsed.sources = parsed.sources.map((s) => {
    const tv = byUrl.get(s.url);
    return {
      ...s,
      domain: s.domain || domainOf(s.url),
      excerpt: s.excerpt || (tv?.content ?? "").slice(0, 240),
      relevance:
        s.relevance && s.relevance > 0
          ? s.relevance
          : Math.round(((tv?.score ?? 0) as number) * 100),
      stance: s.stance ?? "neutral",
    };
  });
  if (parsed.sources.length === 0) {
    parsed.sources = results.map((r) => ({
      title: r.title,
      url: r.url,
      domain: domainOf(r.url),
      date: r.published_date ?? "",
      excerpt: (r.content ?? "").slice(0, 240),
      relevance: Math.round(((r.score ?? 0) as number) * 100),
      stance: "neutral" as const,
    }));
  }

  onStep?.("done");
  return parsed;
}

export async function runFactCheckFromUrl(url: string, opts: RunOptions): Promise<VerdictResult> {
  opts.onStep?.("extracting");
  const content = await tavilyExtract(opts.tavilyKey, url);
  const input = content ? `Article URL: ${url}\n\n${content.slice(0, 6000)}` : url;
  return runFactCheck(input, { ...opts, onStep: opts.onStep });
}

export async function runFactCheckFromImage(file: File, opts: RunOptions): Promise<VerdictResult> {
  opts.onStep?.("extracting");
  const b64 = await fileToBase64(file);
  const extracted = await openaiChat(opts.openaiKey, [
    {
      role: "user",
      content: [
        {
          type: "text",
          text: "Extract any factual claim or news statement visible in this image. Reply with just the text, no preface.",
        },
        { type: "image_url", image_url: { url: b64 } },
      ] as any,
    },
  ]).catch(() => {
    throw new Error(
      "Couldn't read the image with OpenAI. Make sure your key has access to a vision-capable model, or paste the text from the image into the Text tab.",
    );
  });
  if (!extracted.trim()) throw new Error("No readable claim found in the image.");
  return runFactCheck(extracted, opts);
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
