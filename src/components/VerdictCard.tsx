import { CheckCircle2, Download, ExternalLink, ThumbsDown, ThumbsUp } from "lucide-react";
import type { VerdictResult } from "@/lib/factcheck/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { exportVerdictPdf } from "@/lib/factcheck/exportPdf";

function verdictColor(v: VerdictResult["verdict"]) {
  switch (v) {
    case "True":
      return "var(--verdict-true)";
    case "False":
      return "var(--verdict-false)";
    case "Misleading":
      return "var(--verdict-misleading)";
    case "Partly True":
      return "var(--verdict-partly)";
    default:
      return "var(--verdict-unverified)";
  }
}

function stanceColor(stance?: string) {
  if (stance === "supports") return "var(--verdict-true)";
  if (stance === "contradicts") return "var(--verdict-false)";
  return "var(--verdict-unverified)";
}

export function VerdictCard({
  result,
  truthOnly = false,
}: {
  result: VerdictResult;
  truthOnly?: boolean;
}) {
  const color = verdictColor(result.verdict);
  const truthColor = "var(--verdict-true)";
  const claimIsTrue = result.verdict === "True";
  const truthHeadline = truthOnly
    ? claimIsTrue
      ? "Confirmed true"
      : result.verdict === "False"
        ? "Here's the real fact"
        : result.verdict === "Unverified"
          ? "What we know so far"
          : "The corrected fact"
    : "The real story";
  return (
    <article className="space-y-6 rounded-2xl border border-border bg-card p-6 md:p-8">
      {truthOnly ? (
        <header className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {claimIsTrue ? "Verified" : "The truth"}
            </p>
            <h2
              className="font-serif text-3xl md:text-4xl leading-tight"
              style={{ color: claimIsTrue ? truthColor : color }}
            >
              {truthHeadline}
            </h2>
            <p className="pt-2 text-lg leading-relaxed">
              {renderWithCitations(result.truth || result.summary, result.sources)}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() => exportVerdictPdf(result)}
          >
            <Download className="h-4 w-4" />
            Export PDF
          </Button>
        </header>
      ) : (
        <header className="space-y-4">
          <div className="flex items-baseline justify-between gap-4 flex-wrap">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Verdict</p>
              <h2 className="font-serif text-4xl md:text-5xl" style={{ color }}>
                {result.verdict}
              </h2>
            </div>
            <div className="flex items-start gap-4">
              <div className="text-right">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Confidence
                </p>
                <p className="font-serif text-3xl" style={{ color }}>
                  {Math.round(result.confidence)}%
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() => exportVerdictPdf(result)}
              >
                <Download className="h-4 w-4" />
                Export PDF
              </Button>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${result.confidence}%`, backgroundColor: color }}
            />
          </div>
        </header>
      )}

      <section
        className="space-y-2 border-l-2 pl-4"
        style={{ borderColor: truthOnly ? "var(--border)" : color }}
      >
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Claim evaluated</p>
        <p className="text-base font-medium">{result.claim}</p>
      </section>

      {result.truth ? (
        <section
          className="rounded-xl border-2 p-5 space-y-2"
          style={{
            borderColor: truthColor,
            backgroundColor: "color-mix(in srgb, var(--verdict-true) 6%, transparent)",
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" style={{ color: truthColor }} />
            <p className="text-xs uppercase tracking-[0.18em]" style={{ color: truthColor }}>
              What's actually true
            </p>
          </div>
          <p className="text-lg leading-relaxed">
            {renderWithCitations(result.truth, result.sources)}
          </p>
        </section>
      ) : null}

      {!truthOnly && (
        <section className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Summary</p>
          <p className="text-lg leading-relaxed">{result.summary}</p>
        </section>
      )}

      {!truthOnly && (
        <section className="space-y-2">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Reasoning</p>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
            {renderWithCitations(result.reasoning, result.sources)}
          </p>
        </section>
      )}

      {!truthOnly && (
        <div className="grid gap-6 md:grid-cols-2">
          <EvidenceList
            title="Supporting"
            items={result.supporting}
            icon={<ThumbsUp className="h-4 w-4" />}
            color="var(--verdict-true)"
            sources={result.sources}
          />
          <EvidenceList
            title="Contradicting"
            items={result.contradicting}
            icon={<ThumbsDown className="h-4 w-4" />}
            color="var(--verdict-false)"
            sources={result.sources}
          />
        </div>
      )}

      {result.sources.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Sources</p>
          <ul className="space-y-3">
            {result.sources.map((s, i) => {
              const sc = stanceColor(s.stance);
              const rel = Math.max(0, Math.min(100, Math.round(s.relevance ?? 0)));
              return (
                <li
                  key={i}
                  className="rounded-xl border border-border p-4 hover:bg-accent/30 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: sc }}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium hover:underline line-clamp-2"
                        >
                          {s.title || s.url}
                        </a>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {s.domain}
                        {s.date ? ` · ${s.date}` : ""}
                        {s.stance && s.stance !== "neutral" ? (
                          <span
                            className="ml-2 rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wider"
                            style={{ color: sc, border: `1px solid ${sc}` }}
                          >
                            {s.stance}
                          </span>
                        ) : null}
                      </p>
                      {s.excerpt ? (
                        <p className="mt-2 text-sm italic text-foreground/80 line-clamp-3">
                          "{s.excerpt}"
                        </p>
                      ) : null}
                      <div className="mt-3 flex items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${rel}%`, backgroundColor: sc }}
                          />
                        </div>
                        <span className="text-[10px] tabular-nums text-muted-foreground w-20 text-right">
                          {rel}% relevance
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}

function EvidenceList({
  title,
  items,
  icon,
  color,
  sources,
}: {
  title: string;
  items: { quote: string; url: string; sourceIndex?: number }[];
  icon: React.ReactNode;
  color: string;
  sources: VerdictResult["sources"];
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <span
          className={cn("flex h-6 w-6 items-center justify-center rounded-full text-white")}
          style={{ backgroundColor: color }}
        >
          {icon}
        </span>
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{title}</p>
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground italic">None found.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((it, i) => {
            const found = sources.findIndex((s) => s.url === it.url);
            const idx = it.sourceIndex ?? (found >= 0 ? found + 1 : null);
            let host = "";
            try {
              host = new URL(it.url).hostname.replace(/^www\./, "");
            } catch {}
            return (
              <li key={i} className="rounded-lg border border-border p-3 text-sm">
                <div className="flex items-start gap-2">
                  {idx ? (
                    <span
                      className="mt-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[10px] font-semibold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {idx}
                    </span>
                  ) : null}
                  <p className="leading-relaxed">"{it.quote}"</p>
                </div>
                <a
                  href={it.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground hover:underline"
                >
                  {host || it.url}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function renderWithCitations(text: string, sources: VerdictResult["sources"]) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, i) => {
    const m = part.match(/^\[(\d+)\]$/);
    if (!m) return <span key={i}>{part}</span>;
    const n = parseInt(m[1], 10);
    const src = sources[n - 1];
    if (!src) return <span key={i}>{part}</span>;
    return (
      <a
        key={i}
        href={src.url}
        target="_blank"
        rel="noreferrer"
        title={src.title || src.url}
        className="mx-0.5 inline-flex items-center rounded bg-accent px-1 text-[10px] font-semibold align-super hover:bg-accent/70"
        style={{ color: stanceColor(src.stance) }}
      >
        [{n}]
      </a>
    );
  });
}
