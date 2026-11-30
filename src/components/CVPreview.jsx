import { buildTemplate } from "../lib/template";

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** One regex for every matched keyword, longest first, on word-ish boundaries. */
function keywordRegex(terms) {
  const list = [...new Set(terms.filter((t) => t && t.length > 1))].sort((a, b) => b.length - a.length);
  if (!list.length) return null;
  return new RegExp(`(?<![A-Za-z0-9])(${list.map(escape).join("|")})(?![A-Za-z0-9])`, "gi");
}

function Hl({ text, re }) {
  if (!re || !text) return text;
  const parts = text.split(re);
  return parts.map((p, i) => (i % 2 ? <mark key={i} className="mark bg-transparent">{p}</mark> : p));
}

// On-screen mirror of the Harvard template (same model as the PDF and Word file).
export default function CVPreview({ cv, highlight = [] }) {
  const t = buildTemplate(cv);
  const re = keywordRegex(highlight);
  return (
    <div className="bg-sheet px-6 py-8 shadow-sheet sm:px-12 sm:py-12">
      <article className="mx-auto max-w-[640px] font-cv text-[12.5px] leading-snug text-black">
        <header className="mb-2 text-center">
          <h1 className="text-[22px] font-bold">{t.name}</h1>
          {t.headline && <p className="mt-1 font-bold tracking-wide">{t.headline}</p>}
          {t.contactLine && <p className="mt-1 text-[12px]">{t.contactLine}</p>}
          {t.linksLine && <p className="text-[12px]">{t.linksLine}</p>}
        </header>

        {t.sections.map((s) => (
          <section key={s.title} className="mt-3">
            <h2 className="mb-1.5 border-b border-black pb-0.5 text-[13px] font-bold uppercase">{s.title}</h2>
            {s.type === "paragraph" && <p><Hl text={s.text} re={re} /></p>}
            {s.type === "skills" && s.groups.map((g) => (
              <p key={g.label || "all"} className="mb-0.5">{g.label && <b>{g.label}: </b>}<Hl text={g.items.join(", ")} re={re} /></p>
            ))}
            {s.type === "entries" && s.entries.map((e, i) => (
              <div key={i} className={i ? "mt-2" : ""}>
                <Row left={<b>{e.left}</b>} right={e.leftRight} />
                {(e.sub || e.subRight) && <Row left={<i>{e.sub}</i>} right={e.subRight} />}
                {e.bullets.length > 0 && <ul className="ml-5 mt-0.5 list-disc">{e.bullets.map((b, j) => <li key={j}><Hl text={b} re={re} /></li>)}</ul>}
              </div>
            ))}
            {s.type === "list" && <ul className="ml-5 list-disc">{s.items.map((b, j) => <li key={j}><Hl text={b} re={re} /></li>)}</ul>}
          </section>
        ))}
      </article>
    </div>
  );
}

function Row({ left, right }) {
  return (
    <div className="flex justify-between gap-4">
      <span>{left}</span>
      {right && <span className="flex-shrink-0 text-right">{right}</span>}
    </div>
  );
}
