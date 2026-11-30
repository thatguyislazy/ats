import { useState } from "react";
import AIPolish from "./AIPolish";

/** Tabbed panel: tailoring (skills + options) · writing tips · AI polish. */
export default function ImprovePanel({ missingSkills, confirmed, onToggleSkill, options, onOption, changes, tips, ai }) {
  const tabs = [
    ["tailor", "Tailor", missingSkills.length - confirmed.length],
    ["tips", "Writing tips", tips.length],
    ...(ai.available !== false ? [["ai", "AI polish", null]] : []),
  ];
  const [tab, setTab] = useState("tailor");

  return (
    <section aria-label="Improve your CV">
      <div role="tablist" className="flex gap-5 border-b border-ink-200">
        {tabs.map(([id, label, count]) => (
          <button key={id} role="tab" type="button" aria-selected={tab === id} aria-controls={`panel-${id}`} id={`tab-${id}`}
            className="tab" onClick={() => setTab(id)}>
            {label}
            {count > 0 && <span className="ml-1.5 font-mono text-[11px] tabular-nums text-ink-400">{count}</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pt-5">
        {tab === "tailor" && (
          <div className="space-y-7">
            {missingSkills.length > 0 && (
              <fieldset>
                <legend className="text-sm font-semibold text-ink-900">Which of these do you have?</legend>
                <p className="mt-1 text-sm text-ink-500">The job asks for them and your CV doesn't show them. Tick only the true ones.</p>
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
                  {missingSkills.map((k) => {
                    const name = k.wording || k.term;
                    const id = `skill-${k.term.replace(/\W+/g, "-")}`;
                    return (
                      <label key={k.term} htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
                        <input id={id} type="checkbox" className="h-4 w-4 accent-ink-900" checked={confirmed.includes(name)} onChange={() => onToggleSkill(name)} />
                        <span className={confirmed.includes(name) ? "mark" : ""}>{name}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <fieldset className="space-y-3">
              <legend className="mb-3 text-sm font-semibold text-ink-900">Options</legend>
              <Toggle id="opt-headline" checked={options.useTitleHeadline} onChange={(v) => onOption("useTitleHeadline", v)}
                label="Use the job title as my headline" hint="Only if it honestly describes you" />
              <Toggle id="opt-summary" checked={options.generateSummary} onChange={(v) => onOption("generateSummary", v)}
                label="Write my summary from my CV" hint="Uses your titles, years and matched skills" />
              <label htmlFor="opt-bullets" className="flex items-center justify-between gap-3 text-sm text-ink-700">
                Bullet points per role
                <select id="opt-bullets" className="input-sm w-20" value={options.maxBullets} onChange={(e) => onOption("maxBullets", Number(e.target.value))}>
                  {[3, 4, 5, 6, 8, 99].map((n) => <option key={n} value={n}>{n === 99 ? "All" : n}</option>)}
                </select>
              </label>
            </fieldset>

            {changes.length > 0 && (
              <div className="border-t border-ink-200 pt-4">
                <h3 className="readout mb-2">Changes made</h3>
                <ul className="space-y-1.5">
                  {changes.map((c) => <li key={c} className="text-sm leading-snug text-ink-700">{c}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}

        {tab === "tips" && (
          tips.length === 0 ? (
            <p className="text-sm text-ink-500">Your bullet points look strong.</p>
          ) : (
            <>
              <p className="mb-4 text-sm text-ink-500">Fix these in <b className="font-semibold text-ink-900">Edit details</b>. Only you know the real numbers.</p>
              <ul className="divide-y divide-ink-200 border-y border-ink-200">
                {tips.map((t, i) => (
                  <li key={`${t.id}-${i}`} className="py-3 text-sm">
                    <p className="text-ink-900">{t.text.length > 110 ? `${t.text.slice(0, 110)}…` : t.text}</p>
                    <p className="mt-1 text-[13px] text-ink-500">{t.tip}</p>
                  </li>
                ))}
              </ul>
            </>
          )
        )}

        {tab === "ai" && <AIPolish {...ai} />}
      </div>
    </section>
  );
}

function Toggle({ id, checked, onChange, label, hint }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start gap-2.5">
      <input id={id} type="checkbox" className="mt-0.5 h-4 w-4 accent-ink-900" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-sm text-ink-700">{label}{hint && <span className="block text-[13px] text-ink-500">{hint}</span>}</span>
    </label>
  );
}
