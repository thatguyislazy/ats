import { Loader2 } from "lucide-react";

export default function AIPolish({ available, running, step, result, error, decisions, onRun, onDecide }) {
  const pending = result?.suggestions.filter((s) => !decisions[s.id]) ?? [];

  return (
    <div>
      <p className="text-sm leading-relaxed text-ink-600">
        Rewrites your weakest bullet points with stronger verbs and the job's keywords. Only those bullet points are sent,
        never your name or contact details. A rewrite that adds a number, tool or name that isn't in your CV is thrown out,
        and you approve each one that's left.
      </p>

      {!result && (
        <button type="button" onClick={onRun} disabled={running || available === null} className="btn-primary mt-4">
          {running ? <><Loader2 size={15} className="animate-spin" /> {step || "Working…"}</> : "Polish my bullet points"}
        </button>
      )}
      {error && <p className="mt-3 rounded-md bg-miss-soft px-3 py-2 text-sm text-miss" role="alert">{error}</p>}

      {result && (
        <div className="mt-4">
          <p className="font-mono text-[12px] text-ink-500">
            {result.suggestions.length} passed the fact check
            {result.rejected > 0 && ` · ${result.rejected} rejected`}
            {result.remaining != null && ` · ${result.remaining} left today`}
          </p>
          {result.suggestions.length === 0 && <p className="mt-3 text-sm text-ink-700">Nothing to change. Your bullet points already read well.</p>}
          <ul className="mt-3 divide-y divide-ink-200 border-y border-ink-200">
            {pending.map((s) => (
              <li key={s.id} className="py-3">
                <p className="text-[13px] text-ink-400 line-through decoration-ink-300">{s.before}</p>
                <p className="mt-1 text-sm text-ink-900">{s.after}</p>
                <div className="mt-2 flex gap-2">
                  <button type="button" className="btn-secondary px-2.5 py-1 text-[13px]" onClick={() => onDecide(s, "accepted")}>Use this</button>
                  <button type="button" className="btn-ghost px-2.5 py-1 text-[13px]" onClick={() => onDecide(s, "rejected")}>Keep mine</button>
                </div>
              </li>
            ))}
          </ul>
          {result.suggestions.length > 0 && pending.length === 0 && <p className="mt-3 text-sm text-ink-700">All suggestions reviewed.</p>}
        </div>
      )}
    </div>
  );
}
