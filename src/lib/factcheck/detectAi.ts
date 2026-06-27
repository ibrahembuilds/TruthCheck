export interface AiDetectionResult {
  origin: "AI-generated" | "Likely AI" | "Likely Original" | "Original" | "Unclear";
  confidence: number; // 0-100
  reasoning: string;
  signals: string[];
  aiScore: number; // 0-100 raw probability the image is AI-generated
  topGenerator?: { name: string; score: number };
  generators?: { name: string; score: number }[];
}

export class HiveDetectionError extends Error {
  endpoint: string;
  method: string;
  status: number | null;
  statusText: string;
  responseSnippet: string;
  nextFix: string;
  stage: "network" | "http" | "parse" | "empty" | "config";
  constructor(init: {
    message: string;
    endpoint: string;
    method?: string;
    status?: number | null;
    statusText?: string;
    responseSnippet?: string;
    nextFix: string;
    stage: HiveDetectionError["stage"];
  }) {
    super(init.message);
    this.name = "HiveDetectionError";
    this.endpoint = init.endpoint;
    this.method = init.method ?? "POST";
    this.status = init.status ?? null;
    this.statusText = init.statusText ?? "";
    this.responseSnippet = init.responseSnippet ?? "";
    this.nextFix = init.nextFix;
    this.stage = init.stage;
  }
}

const HIVE_ENDPOINT =
  "https://api.thehive.ai/api/v3/hive/ai-generated-and-deepfake-content-detection";
const HIVE_PROXY = "/api/hive-detect";

function fixFor(status: number, snippet: string): string {
  const s = snippet.toLowerCase();
  if (status === 401 || status === 403) {
    return "Your Hive key was rejected. Open Settings → Hive API key and paste a fresh project key that has the AI-Generated Image Detection model enabled.";
  }
  if (status === 404) {
    return "The model endpoint wasn't found on your project. In Hive, add the 'AI-Generated Image Detection' model to the project this key belongs to, then retry.";
  }
  if (status === 413) {
    return "Image is too large for Hive. Re-export it under ~5 MB or downscale to ~2048px on the long edge and try again.";
  }
  if (status === 415 || s.includes("unsupported") || s.includes("mime")) {
    return "Hive rejected the file type. Convert the image to JPG or PNG and re-upload.";
  }
  if (status === 429) {
    return "You hit Hive's rate limit. Wait a minute, then retry — or upgrade your Hive plan if this happens often.";
  }
  if (status >= 500) {
    return "Hive is having a server issue. Wait ~30 seconds and click 'AI or Original?' again.";
  }
  if (status === 400) {
    return "Hive rejected the request body. Make sure the file is a real image (JPG/PNG/WebP) and try again.";
  }
  return "Check your Hive dashboard for the request log, then retry. If it persists, regenerate the project key.";
}

const GENERATOR_LABELS: Record<string, string> = {
  midjourney: "Midjourney",
  stable_diffusion: "Stable Diffusion",
  stable_diffusion_xl: "Stable Diffusion XL",
  stable_diffusion_3: "Stable Diffusion 3",
  sdxl: "Stable Diffusion XL",
  dall_e: "DALL·E",
  dalle: "DALL·E",
  dall_e_3: "DALL·E 3",
  flux: "Flux",
  flux_1: "Flux.1",
  imagen: "Imagen",
  firefly: "Adobe Firefly",
  sora: "Sora",
  gan: "GAN",
  this_person_does_not_exist: "StyleGAN (TPDNE)",
  bigGAN: "BigGAN",
  glide: "GLIDE",
  pixart: "PixArt",
  kandinsky: "Kandinsky",
  nano_banana: "Nano Banana",
  gemini_image: "Gemini Image",
  none: "None",
  not_ai_generated: "Not AI",
};

function prettyGenerator(name: string) {
  return GENERATOR_LABELS[name] ?? name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function detectAiImage(
  hiveKey: string,
  file: File
): Promise<AiDetectionResult> {
  if (!hiveKey) {
    throw new HiveDetectionError({
      message: "No Hive API key configured.",
      endpoint: HIVE_ENDPOINT,
      nextFix:
        "Open Settings → Hive API key and paste your project key from thehive.ai.",
      stage: "config",
    });
  }

  // Hive v3 playground accepts JSON with media_base64 (≤20MB).
  const dataUrl: string = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Failed to read image file"));
    r.readAsDataURL(file);
  });
  const payload = JSON.stringify({
    media_metadata: true,
    input: [{ media_base64: dataUrl }],
  });

  let res: Response;
  try {
    res = await fetch(HIVE_PROXY, {
      method: "POST",
      headers: {
        "X-Hive-Key": hiveKey,
        "Content-Type": "application/json",
      },
      body: payload,
    });
  } catch (e: any) {
    throw new HiveDetectionError({
      message: `Couldn't reach Hive: ${e?.message ?? "network error"}`,
      endpoint: HIVE_PROXY,
      stage: "network",
      nextFix:
        "The server proxy at /api/hive-detect couldn't be reached. Check your internet connection and retry. If you're running a custom dev server, make sure the TanStack server route is mounted.",
    });
  }

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new HiveDetectionError({
      message: `Hive responded ${res.status} ${res.statusText || ""}`.trim(),
      endpoint: HIVE_ENDPOINT,
      status: res.status,
      statusText: res.statusText,
      responseSnippet: txt.slice(0, 400),
      stage: "http",
      nextFix: fixFor(res.status, txt),
    });
  }

  let json: any;
  try {
    json = await res.json();
  } catch {
    throw new HiveDetectionError({
      message: "Hive returned a non-JSON response.",
      endpoint: HIVE_ENDPOINT,
      status: res.status,
      statusText: res.statusText,
      stage: "parse",
      nextFix:
        "Retry the detection. If it keeps failing, check the Hive status page and your project's model configuration.",
    });
  }
  // v3 playground returns { output: [{ classes: [{ class, value }] }] }.
  // Also support older shapes for safety.
  const rawClasses: { class: string; value?: number; score?: number }[] =
    json?.output?.[0]?.classes ??
    json?.data?.classes ??
    json?.status?.[0]?.response?.output?.[0]?.classes ??
    [];
  const classes = rawClasses.map((c) => ({
    class: c.class,
    score: typeof c.value === "number" ? c.value : (c.score ?? 0),
  }));

  if (!classes.length) {
    throw new HiveDetectionError({
      message: "Hive returned no classifications.",
      endpoint: HIVE_ENDPOINT,
      status: res.status,
      statusText: res.statusText,
      responseSnippet: JSON.stringify(json).slice(0, 400),
      stage: "empty",
      nextFix:
        "In Hive, open the project this key belongs to and enable the 'AI-Generated Image Detection' model, then retry.",
    });
  }

  // Hive's AI-detection model usually returns either {ai_generated, not_ai_generated}
  // OR a list of per-generator scores. Handle both.
  const aiClass = classes.find((c) => c.class === "ai_generated");
  const notAiClass = classes.find((c) => c.class === "not_ai_generated" || c.class === "none");

  const generators = classes
    .filter(
      (c) =>
        c.class !== "ai_generated" &&
        c.class !== "not_ai_generated" &&
        c.class !== "none"
    )
    .map((c) => ({ name: prettyGenerator(c.class), score: Math.round(c.score * 100) }))
    .sort((a, b) => b.score - a.score);

  let aiProb = 0;
  if (aiClass) {
    aiProb = aiClass.score;
  } else if (notAiClass) {
    aiProb = 1 - notAiClass.score;
  } else if (generators.length) {
    // Fall back: 1 - p(none/not_ai) ~ sum of generator probs (clamped)
    aiProb = Math.min(
      1,
      generators.reduce((s, g) => s + g.score / 100, 0)
    );
  }

  const aiScore = Math.round(aiProb * 100);

  let origin: AiDetectionResult["origin"];
  if (aiScore >= 90) origin = "AI-generated";
  else if (aiScore >= 60) origin = "Likely AI";
  else if (aiScore <= 10) origin = "Original";
  else if (aiScore <= 40) origin = "Likely Original";
  else origin = "Unclear";

  const top = generators[0];
  const signals: string[] = [];
  if (top && top.score >= 15) signals.push(`Style matches ${top.name} (${top.score}%)`);
  if (aiScore >= 50) signals.push("Diffusion-style fingerprints detected");
  else if (aiScore <= 30) signals.push("Consistent with a real photo / screenshot");

  const reasoning =
    aiScore >= 60
      ? `Hive's classifier rates this image ${aiScore}% likely to be AI-generated${
          top ? `, most closely matching ${top.name}` : ""
        }.`
      : aiScore <= 40
        ? `Hive's classifier rates this image ${100 - aiScore}% likely to be an authentic photo or screenshot (only ${aiScore}% AI signal).`
        : `Hive's classifier is uncertain — ${aiScore}% AI signal vs ${100 - aiScore}% real signal. Treat the result with caution.`;

  return {
    origin,
    confidence: Math.max(aiScore, 100 - aiScore),
    aiScore,
    reasoning,
    signals,
    topGenerator: top,
    generators: generators.slice(0, 5),
  };
}