import { jsPDF } from "jspdf";
import type { VerdictResult } from "./types";

const MARGIN = 48;
const PAGE_W = 612; // Letter pt
const PAGE_H = 792;
const CONTENT_W = PAGE_W - MARGIN * 2;

function verdictHex(v: VerdictResult["verdict"]): [number, number, number] {
  switch (v) {
    case "True":
      return [22, 130, 79];
    case "False":
      return [192, 41, 41];
    case "Misleading":
      return [200, 120, 20];
    case "Partly True":
      return [180, 140, 30];
    default:
      return [110, 110, 120];
  }
}

export function exportVerdictPdf(result: VerdictResult) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  let y = MARGIN;

  const ensure = (h: number) => {
    if (y + h > PAGE_H - MARGIN) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const writeBlock = (
    text: string,
    opts: { size?: number; bold?: boolean; color?: [number, number, number]; gap?: number } = {},
  ) => {
    const { size = 11, bold = false, color = [30, 30, 35], gap = 6 } = opts;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, CONTENT_W) as string[];
    const lineH = size * 1.35;
    for (const line of lines) {
      ensure(lineH);
      doc.text(line, MARGIN, y);
      y += lineH;
    }
    y += gap;
  };

  const rule = () => {
    ensure(12);
    doc.setDrawColor(220);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 12;
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text("TRUTHCHECK · FACT-CHECK REPORT", MARGIN, y);
  y += 18;

  // Verdict + confidence
  const [r, g, b] = verdictHex(result.verdict);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(r, g, b);
  doc.text(result.verdict.toUpperCase(), MARGIN, y);
  doc.setFontSize(14);
  doc.setTextColor(80);
  doc.text(`${Math.round(result.confidence)}% confidence`, PAGE_W - MARGIN, y, { align: "right" });
  y += 12;

  // Confidence bar
  const barW = CONTENT_W;
  doc.setFillColor(235, 235, 235);
  doc.rect(MARGIN, y, barW, 6, "F");
  doc.setFillColor(r, g, b);
  doc.rect(MARGIN, y, (barW * result.confidence) / 100, 6, "F");
  y += 22;

  writeBlock("CLAIM EVALUATED", { size: 9, bold: true, color: [120, 120, 130], gap: 4 });
  writeBlock(String(result.claim), { size: 12, bold: true, gap: 14 });

  writeBlock("SUMMARY", { size: 9, bold: true, color: [120, 120, 130], gap: 4 });
  writeBlock(result.summary, { size: 11, gap: 14 });

  writeBlock("REASONING", { size: 9, bold: true, color: [120, 120, 130], gap: 4 });
  writeBlock(result.reasoning, { size: 10.5, gap: 14 });

  if (result.supporting.length) {
    rule();
    writeBlock("SUPPORTING EVIDENCE", { size: 10, bold: true, color: [22, 130, 79], gap: 6 });
    result.supporting.forEach((s) => {
      const tag = s.sourceIndex ? `[${s.sourceIndex}] ` : "• ";
      writeBlock(`${tag}"${s.quote}"`, { size: 10, gap: 2 });
      writeBlock(s.url, { size: 9, color: [120, 120, 130], gap: 8 });
    });
  }

  if (result.contradicting.length) {
    rule();
    writeBlock("CONTRADICTING EVIDENCE", { size: 10, bold: true, color: [192, 41, 41], gap: 6 });
    result.contradicting.forEach((s) => {
      const tag = s.sourceIndex ? `[${s.sourceIndex}] ` : "• ";
      writeBlock(`${tag}"${s.quote}"`, { size: 10, gap: 2 });
      writeBlock(s.url, { size: 9, color: [120, 120, 130], gap: 8 });
    });
  }

  if (result.sources.length) {
    rule();
    writeBlock("SOURCES", { size: 10, bold: true, color: [60, 60, 70], gap: 6 });
    result.sources.forEach((s, i) => {
      const meta = [s.domain, s.date].filter(Boolean).join(" · ");
      writeBlock(`[${i + 1}] ${s.title || s.url}`, { size: 10.5, bold: true, gap: 2 });
      if (meta) writeBlock(meta, { size: 9, color: [120, 120, 130], gap: 2 });
      writeBlock(`Stance: ${s.stance ?? "neutral"} · Relevance: ${Math.round(s.relevance ?? 0)}%`, {
        size: 9,
        color: [120, 120, 130],
        gap: 4,
      });
      if (s.excerpt) writeBlock(`"${s.excerpt}"`, { size: 9.5, gap: 4 });
      writeBlock(s.url, { size: 9, color: [80, 100, 180], gap: 12 });
    });
  }

  // Footer with timestamp on every page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`TruthCheck · Generated ${new Date().toLocaleString()}`, MARGIN, PAGE_H - 24);
    doc.text(`Page ${i} / ${pages}`, PAGE_W - MARGIN, PAGE_H - 24, { align: "right" });
  }

  const slug =
    (result.claim || "verdict")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "verdict";
  doc.save(`truthcheck-${slug}.pdf`);
}
