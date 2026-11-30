import { Plus, Trash2, ChevronUp, ChevronDown, Eye, EyeOff, PencilLine } from "lucide-react";
import { uid } from "../lib/parseCV";

const lines = (v) => v.split("\n");

/** Lets the user correct anything the parser read wrong. Edits the source CV. */
export default function CVEditor({ cv, onChange, hiddenIds, onToggleBullet, fromScratch = false }) {
  const edit = (fn) => {
    const next = structuredClone(cv);
    fn(next);
    onChange(next);
  };
  const move = (arr, i, d) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  };

  return (
    <div className="card">
      <h3 className="label-text flex items-center gap-1.5"><PencilLine size={14} /> {fromScratch ? "Build your CV" : "Your CV details"}</h3>
      <p className="mb-4 text-sm text-ink-500">
        {fromScratch
          ? "Fill in what's true for you. The score on the left updates as you type, and the missing keywords show what this job looks for. Start each bullet point with an action verb and add a number where you have one."
          : "We read these from your file. Fix anything that landed in the wrong place. The preview and score update as you type."}
      </p>

      <Group title="Name & contact" open>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Full name" value={cv.name} placeholder="e.g. Maria Santos" onChange={(v) => edit((c) => { c.name = v; })} />
          <Field label="Headline" value={cv.headline} placeholder="e.g. Frontend Developer" onChange={(v) => edit((c) => { c.headline = v; })} />
        </div>
        <Area label="Contact details (one per line)" rows={3} placeholder={"you@email.com\n+63 900 000 0000\nCity, Country\nlinkedin.com/in/yourname"} value={cv.contact.join("\n")} onChange={(v) => edit((c) => { c.contact = lines(v); })} />
      </Group>

      <Group title="Summary" open={fromScratch}>
        <Area label="Summary" rows={4} placeholder="2–3 sentences: your role, years of experience and your strongest skills. Leave empty and we'll write one from your details." value={cv.summary} onChange={(v) => edit((c) => { c.summary = v; })} />
      </Group>

      <Group title={`Experience (${cv.experience.length})`} open>
        {cv.experience.map((e, i) => (
          <div key={e.id} className="mb-4 rounded-2xl border border-ink-100 p-3">
            <EntryBar label={e.title || "Untitled role"}
              onUp={() => edit((c) => move(c.experience, i, -1))} onDown={() => edit((c) => move(c.experience, i, 1))}
              onRemove={() => edit((c) => { c.experience.splice(i, 1); })} />
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Job title" value={e.title} placeholder="e.g. Customer Service Representative" onChange={(v) => edit((c) => { c.experience[i].title = v; })} />
              <Field label="Company" value={e.company} placeholder="e.g. Acme Corp" onChange={(v) => edit((c) => { c.experience[i].company = v; })} />
              <Field label="Location" value={e.location} placeholder="e.g. Manila" onChange={(v) => edit((c) => { c.experience[i].location = v; })} />
              <Field label="Dates" value={e.dates} placeholder="Jan 2021 – Present" onChange={(v) => edit((c) => { c.experience[i].dates = v; })} />
            </div>
            <p className="mb-1 mt-3 text-xs font-semibold text-ink-600">Bullet points</p>
            <div className="space-y-1.5">
              {e.bullets.map((b, j) => {
                const hidden = hiddenIds.has(b.id);
                return (
                  <div key={b.id} className="flex items-start gap-1.5">
                    <textarea rows={2} aria-label={`Bullet ${j + 1}`} placeholder={j === 0 ? "e.g. Resolved 40+ customer tickets a day with a 95% satisfaction score" : "What did you do, and what was the result?"} className={`input-sm resize-y ${hidden ? "opacity-50" : ""}`} value={b.text}
                      onChange={(ev) => edit((c) => { c.experience[i].bullets[j].text = ev.target.value; })} />
                    <IconBtn title={hidden ? "Show in CV" : "Hide from CV"} onClick={() => onToggleBullet(b.id, hidden)}>
                      {hidden ? <EyeOff size={14} /> : <Eye size={14} />}
                    </IconBtn>
                    <IconBtn title="Delete bullet" onClick={() => edit((c) => { c.experience[i].bullets.splice(j, 1); })}><Trash2 size={14} /></IconBtn>
                  </div>
                );
              })}
            </div>
            <button type="button" className="btn-secondary mt-2 px-3 py-1 text-xs"
              onClick={() => edit((c) => { c.experience[i].bullets.push({ id: uid("b"), text: "" }); })}><Plus size={12} /> Bullet</button>
          </div>
        ))}
        {cv.experience.length === 0 && <p className="mb-3 text-sm text-ink-500">No work experience yet? Add internships, part-time jobs or volunteer work, or skip this and add a Projects section below.</p>}
        <button type="button" className="btn-secondary text-xs"
          onClick={() => edit((c) => { c.experience.push({ id: uid("exp"), title: "", company: "", location: "", dates: "", bullets: [{ id: uid("b"), text: "" }] }); })}>
          <Plus size={12} /> Add role
        </button>
      </Group>

      <Group title={`Education (${cv.education.length})`} open={fromScratch}>
        {cv.education.map((e, i) => (
          <div key={e.id} className="mb-4 rounded-2xl border border-ink-100 p-3">
            <EntryBar label={e.school || e.degree || "Untitled"}
              onUp={() => edit((c) => move(c.education, i, -1))} onDown={() => edit((c) => move(c.education, i, 1))}
              onRemove={() => edit((c) => { c.education.splice(i, 1); })} />
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="Degree" value={e.degree} placeholder="e.g. BS Information Technology" onChange={(v) => edit((c) => { c.education[i].degree = v; })} />
              <Field label="School" value={e.school} placeholder="e.g. Batangas State University" onChange={(v) => edit((c) => { c.education[i].school = v; })} />
              <Field label="Location" value={e.location} onChange={(v) => edit((c) => { c.education[i].location = v; })} />
              <Field label="Dates" value={e.dates} placeholder="2019 – 2023" onChange={(v) => edit((c) => { c.education[i].dates = v; })} />
            </div>
            <Area label="Details (one per line)" rows={2} value={e.details.join("\n")} onChange={(v) => edit((c) => { c.education[i].details = lines(v); })} />
          </div>
        ))}
        <button type="button" className="btn-secondary text-xs"
          onClick={() => edit((c) => { c.education.push({ id: uid("edu"), degree: "", school: "", location: "", dates: "", details: [] }); })}>
          <Plus size={12} /> Add education
        </button>
      </Group>

      <Group title={`Skills (${cv.skills.filter((s) => s.trim()).length})`} open={fromScratch}>
        <Area label="Skills (comma separated)" rows={3} placeholder="e.g. Excel, Customer service, Communication, Data entry" value={cv.skills.join(", ")}
          onChange={(v) => edit((c) => { c.skills = v.split(",").map((s) => s.replace(/^\s+/, "")); })} />
      </Group>

      <Group title={`Other sections (${cv.extras.length})`}>
        {cv.extras.map((x, i) => (
          <div key={x.id} className="mb-4 rounded-2xl border border-ink-100 p-3">
            <EntryBar label={x.heading || "Section"}
              onUp={() => edit((c) => move(c.extras, i, -1))} onDown={() => edit((c) => move(c.extras, i, 1))}
              onRemove={() => edit((c) => { c.extras.splice(i, 1); })} />
            <Field label="Heading" value={x.heading} onChange={(v) => edit((c) => { c.extras[i].heading = v; })} />
            <Area label="Items (one per line)" rows={3} value={x.items.join("\n")} onChange={(v) => edit((c) => { c.extras[i].items = lines(v); })} />
          </div>
        ))}
        <button type="button" className="btn-secondary text-xs"
          onClick={() => edit((c) => { c.extras.push({ id: uid("x"), heading: "Projects", items: [] }); })}>
          <Plus size={12} /> Add section
        </button>
      </Group>
    </div>
  );
}

function Group({ title, open = false, children }) {
  return (
    <details open={open} className="group border-t border-ink-100 py-3">
      <summary className="cursor-pointer list-none text-sm font-semibold text-ink-900 marker:hidden">
        <span className="mr-1 inline-block transition-transform group-open:rotate-90">›</span> {title}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-ink-400">{label}</span>
      <input className="input-sm" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Area({ label, value, onChange, rows = 3, placeholder }) {
  return (
    <label className="mt-2 block">
      <span className="mb-1 block text-xs text-ink-400">{label}</span>
      <textarea className="input-sm resize-y" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function EntryBar({ label, onUp, onDown, onRemove }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="truncate text-xs font-semibold text-ink-600">{label}</span>
      <span className="flex gap-1">
        <IconBtn title="Move up" onClick={onUp}><ChevronUp size={14} /></IconBtn>
        <IconBtn title="Move down" onClick={onDown}><ChevronDown size={14} /></IconBtn>
        <IconBtn title="Remove" onClick={onRemove}><Trash2 size={14} /></IconBtn>
      </span>
    </div>
  );
}

function IconBtn({ title, onClick, children }) {
  return (
    <button type="button" title={title} aria-label={title} onClick={onClick}
      className="rounded-lg p-1.5 text-ink-400 hover:bg-paper hover:text-ink-900">
      {children}
    </button>
  );
}
