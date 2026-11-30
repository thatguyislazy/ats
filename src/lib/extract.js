import * as pdfjsLib from "pdfjs-dist";
import mammoth from "mammoth";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

import { fileExtension } from "./fileRules.js";

/** Plain text with one CV line per text line. */
export async function extractTextFromFile(file) {
  const ext = fileExtension(file);
  if (ext === "pdf") return extractFromPDF(file);
  if (ext === "docx") return extractFromDOCX(file);
  throw new Error(`Unsupported file type: .${ext}`);
}

async function extractFromPDF(file) {
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const { items } = await page.getTextContent();

    // Group text runs into visual lines by their baseline (y), then order by x.
    const rows = [];
    for (const it of items) {
      if (!it.str) continue;
      const x = it.transform[4];
      const y = it.transform[5];
      const h = Math.abs(it.transform[3]) || 10;
      let row = rows.find((r) => Math.abs(r.y - y) < h * 0.5);
      if (!row) rows.push((row = { y, parts: [] }));
      row.parts.push({ x, str: it.str, w: it.width || 0 });
    }
    rows.sort((a, b) => b.y - a.y);

    const lines = rows.map((r) => {
      r.parts.sort((a, b) => a.x - b.x);
      let out = "";
      let lastEnd = null;
      for (const p of r.parts) {
        const gap = lastEnd === null ? 0 : p.x - lastEnd;
        if (out && gap > 1 && !out.endsWith(" ") && !p.str.startsWith(" ")) out += " ";
        out += p.str;
        lastEnd = p.x + p.w;
      }
      return out.replace(/\s+/g, " ").trim();
    });
    pages.push(lines.filter(Boolean).join("\n"));
  }
  return pages.join("\n");
}

async function extractFromDOCX(file) {
  const { value } = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return value
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}
