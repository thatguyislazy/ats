import { jsPDF } from "jspdf";
import { buildTemplate } from "./template.js";

// Harvard template as a PDF: A4, Helvetica (jsPDF's built-in Arial equivalent),
// all text black, real selectable text, one column. See template.js for the spec.

const PAGE = { w: 210, h: 297, margin: 17 };
const SIZE = { body: 10, small: 9.5, heading: 10.5, headline: 10.5, name: 17 };
const LINE = 4.4;

export function cvFileName(cv, ext = "pdf") {
  const base = (cv.name || "CV").replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_|_$/g, "");
  return `${base || "CV"}_CV.${ext}`;
}

export function generateHarvardPDF(cv) {
  const t = buildTemplate(cv);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.setProperties({ title: `${t.name} – CV`, subject: "Curriculum Vitae", creator: "ATS CV Optimizer" });
  doc.setTextColor(0, 0, 0);
  doc.setDrawColor(0, 0, 0);

  const left = PAGE.margin;
  const right = PAGE.w - PAGE.margin;
  const width = right - left;
  const center = PAGE.w / 2;
  let y = PAGE.margin + 2;

  const font = (style = "normal", size = SIZE.body) => { doc.setFont("helvetica", style); doc.setFontSize(size); };
  const ensure = (h) => { if (y + h > PAGE.h - PAGE.margin) { doc.addPage(); y = PAGE.margin; } };
  const wrap = (text, w) => doc.splitTextToSize(text, w);

  const centered = (text, style, size, gap = LINE) => {
    if (!text) return;
    font(style, size);
    for (const ln of wrap(text, width)) { doc.text(ln, center, y, { align: "center" }); y += gap; }
  };

  const paragraph = (text) => {
    font("normal");
    for (const ln of wrap(text, width)) { ensure(LINE); doc.text(ln, left, y); y += LINE; }
  };

  /** Left text (wraps) with right-aligned text on the first line. */
  const row = (l, r, styleL) => {
    if (!l && !r) return;
    font("normal");
    const rW = r ? doc.getTextWidth(r) + 4 : 0;
    font(styleL);
    const lines = l ? wrap(l, width - rW) : [""];
    ensure(LINE * lines.length);
    lines.forEach((ln, i) => doc.text(ln, left, y + i * LINE));
    if (r) { font("normal"); doc.text(r, right, y, { align: "right" }); }
    y += LINE * lines.length;
  };

  const bullet = (text) => {
    font("normal");
    const lines = wrap(text, width - 5);
    ensure(LINE * Math.min(2, lines.length));
    doc.text("•", left + 1.2, y);
    for (const ln of lines) { ensure(LINE); doc.text(ln, left + 5, y); y += LINE; }
  };

  const heading = (title) => {
    ensure(LINE * 3.2);
    y += 3;
    font("bold", SIZE.heading);
    doc.text(title.toUpperCase(), left, y);
    y += 1.5;
    doc.setLineWidth(0.3);
    doc.line(left, y, right, y);
    y += LINE + 0.4;
  };

  // Header
  font("bold", SIZE.name);
  doc.text(t.name, center, y + 2, { align: "center" });
  y += 8;
  centered(t.headline, "bold", SIZE.headline, 5);
  centered(t.contactLine, "normal", SIZE.small);
  centered(t.linksLine, "normal", SIZE.small);

  for (const s of t.sections) {
    heading(s.title);
    if (s.type === "paragraph") paragraph(s.text);
    if (s.type === "skills") {
      for (const g of s.groups) {
        const items = g.items.join(", ");
        if (!g.label) { paragraph(items); continue; }
        font("bold");
        const label = `${g.label}: `;
        const lw = doc.getTextWidth(label);
        font("normal");
        const lines = wrap(items, width - lw);
        ensure(LINE * lines.length);
        font("bold"); doc.text(label, left, y);
        font("normal");
        lines.forEach((ln, i) => doc.text(ln, left + lw, y + i * LINE));
        y += LINE * lines.length + 0.6;
      }
    }
    if (s.type === "entries") {
      s.entries.forEach((e, i) => {
        if (i) y += 2;
        row(e.left, e.leftRight, "bold");
        if (e.sub || e.subRight) row(e.sub, e.subRight, "italic");
        e.bullets.forEach(bullet);
      });
    }
    if (s.type === "list") s.items.forEach(bullet);
  }

  return doc.output("blob");
}
