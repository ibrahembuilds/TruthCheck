import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Camera,
  Copy,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Search,
  Settings,
  Sparkles,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SettingsDialog } from "@/components/SettingsDialog";
import { PipelineStatus } from "@/components/PipelineStatus";
import { VerdictCard } from "@/components/VerdictCard";
import { useApiKeys } from "@/hooks/useApiKeys";
import { runFactCheck, runFactCheckFromImage, runFactCheckFromUrl } from "@/lib/factcheck/pipeline";
import { parseDocument } from "@/lib/factcheck/parseDocument";
import type { PipelineStep, VerdictResult } from "@/lib/factcheck/types";
import {
  detectAiImage,
  HiveDetectionError,
  type AiDetectionResult,
} from "@/lib/factcheck/detectAi";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "TruthCheck — Verify any claim with sources" },
      {
        name: "description",
        content:
          "Paste a claim, URL, image, or document. Get a sourced verdict in seconds, powered by Tavily and OpenAI.",
      },
      { property: "og:title", content: "TruthCheck" },
      { property: "og:description", content: "Verify any claim with sources." },
    ],
  }),
  component: Home,
});

function Home() {
  const { tavilyKey, openaiKey, hiveKey, save, clear, hasKeys, hasHive, loaded } = useApiKeys();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tab, setTab] = useState("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [step, setStep] = useState<PipelineStep>("idle");
  const [result, setResult] = useState<VerdictResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiCheck, setAiCheck] = useState<AiDetectionResult | null>(null);
  const [aiChecking, setAiChecking] = useState(false);
  const [aiError, setAiError] = useState<HiveDetectionError | null>(null);
  const [truthOnly, setTruthOnly] = useState(false);

  const running = step !== "idle" && step !== "done" && step !== "error";

  async function go() {
    if (!hasKeys) {
      setSettingsOpen(true);
      toast.message("Add your API keys to get started");
      return;
    }
    setError(null);
    setResult(null);
    try {
      const opts = { tavilyKey, openaiKey, onStep: setStep };
      let r: VerdictResult;
      if (tab === "text") {
        if (!text.trim()) return toast.error("Paste a claim first");
        r = await runFactCheck(text, opts);
      } else if (tab === "url") {
        if (!url.trim()) return toast.error("Paste a URL first");
        r = await runFactCheckFromUrl(url.trim(), opts);
      } else if (tab === "image") {
        if (!image) return toast.error("Choose an image first");
        r = await runFactCheckFromImage(image, opts);
      } else {
        if (!file) return toast.error("Choose a document first");
        setStep("extracting");
        const docText = await parseDocument(file);
        if (!docText.trim()) throw new Error("Couldn't extract text from this document.");
        r = await runFactCheck(docText, opts);
      }
      setResult(r);
      setStep("done");
    } catch (e: any) {
      console.error(e);
      setStep("error");
      setError(e?.message ?? "Something went wrong");
      toast.error(e?.message ?? "Something went wrong");
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-[10px] bg-primary text-primary-foreground shadow-sm shadow-primary/20">
            <div className="h-3.5 w-3.5 rounded-full border-2 border-white" />
          </div>
          <span className="text-[19px] font-semibold tracking-tight">TruthCheck</span>
        </div>
        <button
          onClick={() => setSettingsOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-full text-foreground/70 transition-colors hover:bg-white/70 hover:text-foreground"
          aria-label="Settings"
          title={loaded && hasKeys ? "API keys" : "Add keys"}
        >
          <Settings className="h-[18px] w-[18px]" strokeWidth={1.6} />
        </button>
      </header>

      <main className="mx-auto max-w-3xl px-6 pt-10 pb-16 md:pt-20 md:pb-24 space-y-12">
        <section className="space-y-4 text-center">
          <h1 className="text-5xl md:text-6xl font-bold tracking-[-0.04em] leading-[1.02]">
            Verify anything instantly.
          </h1>
          <p className="mx-auto max-w-xl text-lg md:text-xl text-muted-foreground font-medium leading-relaxed">
            Paste a claim, a link, an image, or a document. Get a sourced verdict in seconds.
          </p>
        </section>

        <section className="overflow-hidden rounded-[28px] border border-white bg-card shadow-[0_20px_50px_-10px_rgba(0,0,0,0.08),0_2px_4px_rgba(0,0,0,0.02)]">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="flex h-auto w-full justify-start gap-7 rounded-none border-b border-border/60 bg-transparent px-7 pt-5 pb-0 text-muted-foreground">
              {[
                { v: "text", label: "Text", Icon: Type },
                { v: "url", label: "URL", Icon: Link2 },
                { v: "image", label: "Image", Icon: ImageIcon },
                { v: "document", label: "Document", Icon: FileText },
              ].map(({ v, label, Icon }) => (
                <TabsTrigger
                  key={v}
                  value={v}
                  className="group relative gap-1.5 rounded-none border-b-2 border-transparent bg-transparent px-0 pb-3 pt-0 text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-foreground shadow-none transition-colors hover:text-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:shadow-none"
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>{label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="text" className="mt-0 p-7">
              <Textarea
                placeholder="E.g. 'The James Webb telescope captured the first image of an exoplanet in 2024.'"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={6}
                className="min-h-[160px] resize-none border-0 bg-transparent p-0 text-lg leading-relaxed shadow-none focus-visible:ring-0 placeholder:text-foreground/25"
              />
            </TabsContent>
            <TabsContent value="url" className="mt-0 p-7">
              <Input
                placeholder="https://example.com/news/article"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                type="url"
                className="h-12 border-0 border-b border-border/70 bg-transparent px-0 text-lg shadow-none rounded-none focus-visible:ring-0 focus-visible:border-primary placeholder:text-foreground/25"
              />
              <p className="mt-3 text-xs text-muted-foreground">
                We'll fetch the article and check its main claims.
              </p>
            </TabsContent>
            <TabsContent value="image" className="mt-0 p-7">
              <FileDrop
                accept="image/*"
                file={image}
                onFile={(f) => {
                  setImage(f);
                  setAiCheck(null);
                  setAiError(null);
                }}
                label="Drop an image (screenshot, headline, post)"
              />
              {image && <ImagePreview file={image} />}
              {image && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    disabled={aiChecking}
                    onClick={async () => {
                      if (!hasHive) {
                        setSettingsOpen(true);
                        toast.message("Add your Hive API key to run AI image detection");
                        return;
                      }
                      setAiCheck(null);
                      setAiError(null);
                      setAiChecking(true);
                      try {
                        const r = await detectAiImage(hiveKey, image);
                        setAiCheck(r);
                      } catch (e: any) {
                        if (e instanceof HiveDetectionError) {
                          setAiError(e);
                          toast.error(`Hive ${e.status ?? ""} — ${e.message}`.trim());
                        } else {
                          setAiError(
                            new HiveDetectionError({
                              message: e?.message ?? "Detection failed",
                              endpoint:
                                "https://api.thehive.ai/api/v3/hive/ai-generated-image-detection",
                              stage: "network",
                              nextFix:
                                "Retry, and if it keeps failing check your network/extensions.",
                            }),
                          );
                          toast.error(e?.message ?? "Detection failed");
                        }
                      } finally {
                        setAiChecking(false);
                      }
                    }}
                  >
                    {aiChecking ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    {aiChecking ? "Analyzing…" : "AI or Original?"}
                  </Button>
                </div>
              )}
              {image && aiError && (
                <HiveErrorPanel error={aiError} onOpenSettings={() => setSettingsOpen(true)} />
              )}
              {image && aiCheck && <AiReport result={aiCheck} />}
            </TabsContent>
            <TabsContent value="document" className="mt-0 p-7">
              <FileDrop
                accept=".pdf,.docx,.txt,.md"
                file={file}
                onFile={setFile}
                label="Drop a PDF, DOCX, or text file"
              />
              {file && <DocumentPreview file={file} />}
            </TabsContent>
          </Tabs>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/60 bg-secondary/60 px-7 py-5">
            <label className="flex cursor-pointer items-center gap-3 select-none">
              <button
                type="button"
                role="switch"
                aria-checked={truthOnly}
                onClick={() => setTruthOnly((v) => !v)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${truthOnly ? "bg-primary" : "bg-foreground/15"}`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${truthOnly ? "translate-x-[22px]" : "translate-x-[2px]"}`}
                />
              </button>
              <span className="text-sm font-medium text-foreground">Truth only mode</span>
              <span className="hidden text-xs text-muted-foreground sm:inline">
                · just the real fact + sources
              </span>
            </label>
            <button
              onClick={go}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-[15px] font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:bg-[oklch(0.62_0.2_257)] active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {running ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" strokeWidth={2.5} />
              )}
              {running ? "Checking…" : "Fact-check"}
            </button>
          </div>
        </section>

        {running && <PipelineStatus step={step} />}

        {error && !running && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        {result && <VerdictCard result={result} truthOnly={truthOnly} />}

        <p className="pt-2 text-center text-sm text-muted-foreground">
          Trusted by journalists and researchers worldwide.
        </p>
      </main>

      <footer className="mx-auto max-w-5xl px-6 pb-8 text-[11px] text-muted-foreground/70 flex justify-between flex-wrap gap-2">
        <span>TruthCheck · Evidence-first fact-checking</span>
        <span>Powered by Tavily · OpenAI gpt-5.5</span>
      </footer>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        tavilyKey={tavilyKey}
        openaiKey={openaiKey}
        hiveKey={hiveKey}
        onSave={save}
        onClear={clear}
      />
    </div>
  );
}

function FileDrop({
  accept,
  file,
  onFile,
  label,
}: {
  accept: string;
  file: File | null;
  onFile: (f: File | null) => void;
  label: string;
}) {
  return (
    <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-secondary/40 px-6 py-12 text-center cursor-pointer transition-colors hover:border-primary/40 hover:bg-secondary/70">
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0] ?? null)}
      />
      <FileText className="h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
      <p className="text-sm font-medium">{file ? file.name : label}</p>
      <p className="text-xs text-muted-foreground">
        {file ? `${(file.size / 1024).toFixed(0)} KB · click to replace` : "Click to choose"}
      </p>
    </label>
  );
}

function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}

function ImagePreview({ file }: { file: File }) {
  const url = useObjectUrl(file);
  if (!url) return null;
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background">
      <img
        src={url}
        alt={file.name}
        className="max-h-[420px] w-full object-contain bg-[repeating-conic-gradient(#f5f5f5_0%_25%,#fafafa_0%_50%)_50%/16px_16px]"
      />
      <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <span className="truncate">{file.name}</span>
        <span className="tabular-nums shrink-0">{(file.size / 1024).toFixed(0)} KB</span>
      </div>
    </div>
  );
}

function DocumentPreview({ file }: { file: File }) {
  const url = useObjectUrl(file);
  const isPdf = useMemo(() => /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name), [file]);
  if (!url) return null;
  if (!isPdf) {
    return (
      <div className="mt-3 flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm">
        <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{file.name}</div>
          <div className="text-xs text-muted-foreground">
            {(file.size / 1024).toFixed(0)} KB · preview only available for PDFs
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background">
      <object data={url} type="application/pdf" className="block h-[520px] w-full">
        <iframe src={url} title={file.name} className="h-[520px] w-full" />
      </object>
      <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <span className="truncate">{file.name}</span>
        <a href={url} target="_blank" rel="noreferrer" className="underline shrink-0">
          Open in new tab
        </a>
      </div>
    </div>
  );
}

function AiReport({ result }: { result: AiDetectionResult }) {
  const isAi = result.origin === "AI-generated" || result.origin === "Likely AI";
  const isOrig = result.origin === "Original" || result.origin === "Likely Original";
  const color = isAi
    ? "var(--verdict-false)"
    : isOrig
      ? "var(--verdict-true)"
      : "var(--verdict-unverified)";
  const Icon = isAi ? Bot : isOrig ? Camera : Sparkles;
  const aiScore = result.aiScore;
  const realScore = 100 - aiScore;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border bg-card" style={{ borderColor: color }}>
      <div
        className="flex items-center gap-3 px-5 py-4"
        style={{ backgroundColor: `color-mix(in oklab, ${color} 8%, transparent)` }}
      >
        <div
          className="grid h-10 w-10 place-items-center rounded-full"
          style={{ backgroundColor: color, color: "white" }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-serif text-lg leading-tight" style={{ color }}>
              {result.origin}
            </span>
            <span className="text-xs text-muted-foreground">· Hive AI</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {isAi
              ? "This image looks machine-generated."
              : isOrig
                ? "This image looks like an authentic photo or screenshot."
                : "Hive can't tell with confidence — verify with other signals."}
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold tabular-nums" style={{ color }}>
            {aiScore}%
          </div>
          <div className="text-[10px] uppercase tracking-wide text-muted-foreground">AI signal</div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-4">
        {/* Dual bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Bot className="h-3 w-3" /> AI-generated
              <span className="tabular-nums font-medium text-foreground">{aiScore}%</span>
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span className="tabular-nums font-medium text-foreground">{realScore}%</span>
              Real <Camera className="h-3 w-3" />
            </span>
          </div>
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full transition-all"
              style={{
                width: `${aiScore}%`,
                backgroundColor: "var(--verdict-false)",
              }}
            />
          </div>
        </div>

        <p className="text-sm leading-relaxed">{result.reasoning}</p>

        {result.generators && result.generators.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Likely model match
            </div>
            <div className="space-y-1.5">
              {result.generators.map((g) => (
                <div key={g.name} className="flex items-center gap-3 text-xs">
                  <span className="w-32 shrink-0 truncate">{g.name}</span>
                  <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full"
                      style={{
                        width: `${Math.max(g.score, 2)}%`,
                        backgroundColor: "var(--verdict-misleading)",
                      }}
                    />
                  </div>
                  <span className="w-10 text-right tabular-nums text-muted-foreground">
                    {g.score}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {result.signals.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {result.signals.map((s, i) => (
              <span
                key={i}
                className="rounded-full border border-border bg-background px-2.5 py-1 text-[11px] text-muted-foreground"
              >
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HiveErrorPanel({
  error,
  onOpenSettings,
}: {
  error: HiveDetectionError;
  onOpenSettings: () => void;
}) {
  const color = "var(--verdict-false)";
  const stageLabel: Record<HiveDetectionError["stage"], string> = {
    network: "Network",
    http: "HTTP",
    parse: "Parse",
    empty: "Empty response",
    config: "Configuration",
  };
  const needsKey = error.stage === "config" || error.status === 401 || error.status === 403;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border bg-card" style={{ borderColor: color }}>
      <div
        className="flex items-start gap-3 px-5 py-4"
        style={{ backgroundColor: `color-mix(in oklab, ${color} 8%, transparent)` }}
      >
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
          style={{ backgroundColor: color, color: "white" }}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif text-lg leading-tight" style={{ color }}>
              Hive detection failed
            </span>
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground"
              style={{ borderColor: color }}
            >
              {stageLabel[error.stage]}
              {error.status != null ? ` · ${error.status}` : ""}
            </span>
          </div>
          <p className="mt-0.5 text-sm">{error.message}</p>
        </div>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-5 py-4 text-xs">
        <dt className="text-muted-foreground">Endpoint</dt>
        <dd className="flex items-center gap-2 min-w-0">
          <code className="truncate rounded bg-muted px-1.5 py-0.5 text-[11px]">
            {error.method} {error.endpoint}
          </code>
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => {
              navigator.clipboard?.writeText(`${error.method} ${error.endpoint}`);
              toast.success("Endpoint copied");
            }}
            title="Copy endpoint"
          >
            <Copy className="h-3 w-3" />
          </button>
        </dd>

        <dt className="text-muted-foreground">Status</dt>
        <dd className="tabular-nums">
          {error.status != null
            ? `${error.status}${error.statusText ? ` ${error.statusText}` : ""}`
            : "—"}
        </dd>

        {error.responseSnippet && (
          <>
            <dt className="text-muted-foreground">Response</dt>
            <dd>
              <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-all rounded bg-muted px-2 py-1.5 text-[11px] leading-snug">
                {error.responseSnippet}
              </pre>
            </dd>
          </>
        )}
      </dl>

      <div
        className="space-y-2 border-t px-5 py-4"
        style={{ borderColor: `color-mix(in oklab, ${color} 25%, transparent)` }}
      >
        <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          Next fix
        </div>
        <p className="text-sm leading-relaxed">{error.nextFix}</p>
        {needsKey && (
          <Button size="sm" variant="outline" className="gap-2" onClick={onOpenSettings}>
            <Settings className="h-3.5 w-3.5" /> Open settings
          </Button>
        )}
      </div>
    </div>
  );
}
