import { Check, X, Loader2 } from "lucide-react";

function band(score) {
  if (score >= 80) return "Strong match";
  if (score >= 60) return "Good match";
  if (score >= 40) return "Needs work";
  return "Weak match";
}

const WHERE = { experience: "in experience", skills: "skills list only", elsewhere: "mentioned once", title: "in a job title", related: "similar wording found" };
const PRIORITY = { required: "Required", preferred: "Nice to have", responsibilities: "Responsibility", general: "Mentioned" };
const label = (k) => (k.kind === "title" ? `“${k.term}” (job title)` : k.wording || k.term);

export default function ScorePanel({ before, after, semanticState, fromScratch = false }) {
  const delta = after.score - before.score;
  const all = [...after.matched, ...after.partial, ...after.missing];
  const reqTotal = all.filter((k) => k.priority === "required").length;
  const reqHit = after.matched.filter((k) => k.priority === "required").length;
  const failing = after.checks.filter((c) => !c.ok);
  const passing = after.checks.filter((c) => c.ok);

  return (
    <section aria-label="ATS match score" className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="readout">ATS match</h2>
          <SemanticBadge state={semanticState} />
        </div>
        <div className="mt-1 flex items-end gap-4">
          <p className="display text-[4rem] leading-none tabular-nums">{after.score}</p>
          <div className="pb-1.5">
            <p className="text-sm font-semibold text-ink-900">{band(after.score)}</p>
            {fromScratch ? (
              <p className="text-[12px] text-ink-500">Updates as you type</p>
            ) : (
              <p className="font-mono text-[12px] tabular-nums text-ink-500">
                was {before.score}{delta > 0 && <span className="text-ok"> · +{delta}</span>}
              </p>
            )}
          </div>
        </div>
        <Meter value={after.score} from={fromScratch ? 0 : before.score} />
        {reqTotal > 0 && <p className="mt-2 text-[13px] text-ink-500">{reqHit} of {reqTotal} required keywords matched</p>}
      </div>

      {/* What needs action comes first */}
      <div>
        <h3 className="readout mb-1.5">Missing <span className="tabular-nums text-ink-400">{after.missing.length}</span></h3>
        {after.missing.length === 0
          ? <p className="text-sm text-ink-600">Nothing missing.</p>
          : <Words items={after.missing} render={(k) => <span className="text-miss">{label(k)}</span>} />}
        {after.missing.some((k) => k.priority === "required") && (
          <p className="mt-1 text-[12px] text-ink-500"><b className="font-semibold text-ink-700">Bold</b> means the job requires it.</p>
        )}
      </div>

      {failing.length > 0 && (
        <div>
          <h3 className="readout mb-1.5">To fix</h3>
          <ul className="space-y-1">
            {failing.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-sm text-ink-700">
                <X size={14} className="mt-0.5 flex-shrink-0 text-miss" aria-hidden="true" /> {c.label}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="divide-y divide-ink-200 border-y border-ink-200">
        <Fold title="Matched" count={after.matched.length + after.partial.length}>
          <Words items={after.matched} render={(k) => <span className="mark">{label(k)}</span>} />
          {after.partial.length > 0 && (
            <>
              <p className="mt-3 text-[12px] text-ink-500">Only in your skills list, or found in similar words:</p>
              <Words items={after.partial} render={(k) => <span className="border-b border-dashed border-ink-400">{label(k)}</span>} />
            </>
          )}
        </Fold>
        <Fold title="Structure checks passed" count={`${passing.length}/${after.checks.length}`}>
          <ul className="space-y-1">
            {passing.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-sm text-ink-700">
                <Check size={14} className="mt-0.5 flex-shrink-0 text-ok" aria-hidden="true" /> {c.label}
              </li>
            ))}
          </ul>
        </Fold>
      </div>
    </section>
  );
}

function Fold({ title, count, children }) {
  return (
    <details className="group py-3 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-ink-700 hover:text-ink-900">
        <span>{title} <span className="ml-1 font-mono text-[12px] tabular-nums text-ink-400">{count}</span></span>
        <span className="text-ink-400 transition-transform group-open:rotate-90" aria-hidden="true">›</span>
      </summary>
      <div className="pt-3">{children}</div>
    </details>
  );
}

function Words({ items, render }) {
  return (
    <p className="text-[14px] leading-[1.9] text-ink-900">
      {items.map((k, i) => (
        <span key={k.term} className={k.priority === "required" ? "font-semibold" : ""}
          title={`${PRIORITY[k.priority] || ""}${k.where ? ` · ${WHERE[k.where]}` : ""}`}>
          {render(k)}
          {i < items.length - 1 && <span className="font-normal text-ink-300">, </span>}
        </span>
      ))}
    </p>
  );
}

function Meter({ value, from }) {
  return (
    <div className="relative mt-4 h-1.5 rounded-full bg-ink-100" role="img" aria-label={`Score ${value} out of 100, was ${from}`}>
      <div className="absolute inset-y-0 left-0 rounded-full bg-ink-300" style={{ width: `${from}%` }} />
      <div className="absolute inset-y-0 left-0 rounded-full bg-ink-900 transition-[width] duration-500" style={{ width: `${value}%` }} />
    </div>
  );
}

function SemanticBadge({ state }) {
  if (!state || state.status === "off") return null;
  if (state.status === "loading") {
    return (
      <span className="readout flex items-center gap-1.5 normal-case tracking-normal" title="Downloading a small model that runs in your browser (one time)">
        <Loader2 size={11} className="animate-spin" /> Meaning match {state.progress ? `${state.progress}%` : "…"}
      </span>
    );
  }
  if (state.status === "ready") return <span className="readout normal-case tracking-normal text-ok" title="Matches by meaning, in your browser">Meaning match on</span>;
  return null;
}
