import {
  AlignmentType, BorderStyle, Document, LevelFormat, Packer, Paragraph, TabStopType, TextRun,
} from "docx";
import { buildTemplate } from "./template.js";

// Harvard template as a Word file (many job portals prefer .docx).
// A4, Arial, all text black, same layout as the PDF.

const FONT = "Arial";
const PAGE_W = 11906; // A4 width in twips
const MARGIN = 964; // ~17 mm
const RIGHT_TAB = PAGE_W - MARGIN * 2;
const SZ = { body: 20, small: 19, heading: 21, name: 34 }; // half-points
const BLACK = "000000";

const run = (text, opts = {}) => new TextRun({ text, font: FONT, size: SZ.body, color: BLACK, ...opts });

function centered(text, opts = {}, after = 40) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after }, children: [run(text, opts)] });
}

function heading(title) {
  return new Paragraph({
    spacing: { before: 200, after: 80 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: BLACK, space: 1 } },
    keepNext: true,
    children: [run(title.toUpperCase(), { bold: true, size: SZ.heading })],
  });
}

function row(left, right, leftOpts, before = 0) {
  const children = [run(left || "", leftOpts)];
  if (right) children.push(run(`\t${right}`));
  return new Paragraph({
    spacing: { before, after: 0 },
    keepNext: true,
    tabStops: [{ type: TabStopType.RIGHT, position: RIGHT_TAB }],
    children,
  });
}

const bullet = (text) =>
  new Paragraph({ numbering: { reference: "bullets", level: 0 }, spacing: { after: 20 }, children: [run(text)] });

export async function generateHarvardDocx(cv) {
  const t = buildTemplate(cv);
  const body = [
    centered(t.name, { bold: true, size: SZ.name }, 60),
    ...(t.headline ? [centered(t.headline, { bold: true, size: SZ.heading }, 40)] : []),
    ...(t.contactLine ? [centered(t.contactLine, { size: SZ.small }, 20)] : []),
    ...(t.linksLine ? [centered(t.linksLine, { size: SZ.small }, 20)] : []),
  ];

  for (const s of t.sections) {
    body.push(heading(s.title));
    if (s.type === "paragraph") body.push(new Paragraph({ spacing: { after: 40 }, children: [run(s.text)] }));
    if (s.type === "skills") {
      for (const g of s.groups) {
        body.push(new Paragraph({
          spacing: { after: 30 },
          children: g.label ? [run(`${g.label}: `, { bold: true }), run(g.items.join(", "))] : [run(g.items.join(", "))],
        }));
      }
    }
    if (s.type === "entries") {
      s.entries.forEach((e, i) => {
        body.push(row(e.left, e.leftRight, { bold: true }, i ? 120 : 0));
        if (e.sub || e.subRight) body.push(row(e.sub, e.subRight, { italics: true }));
        e.bullets.forEach((b) => body.push(bullet(b)));
      });
    }
    if (s.type === "list") s.items.forEach((b) => body.push(bullet(b)));
  }

  const doc = new Document({
    creator: "ATS CV Optimizer",
    title: `${t.name} – CV`,
    styles: { default: { document: { run: { font: FONT, size: SZ.body, color: BLACK } } } },
    numbering: {
      config: [{
        reference: "bullets",
        levels: [{
          level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 360, hanging: 240 } }, run: { font: FONT, color: BLACK } },
        }],
      }],
    },
    sections: [{
      properties: { page: { size: { width: PAGE_W, height: 16838 }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } } },
      children: body,
    }],
  });
  return Packer.toBlob(doc);
}
