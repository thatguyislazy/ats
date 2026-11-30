import { useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import UploadForm from "./components/UploadForm";
import ScorePanel from "./components/ScorePanel";
import ImprovePanel from "./components/ImprovePanel";
import CVEditor from "./components/CVEditor";
import CVPreview from "./components/CVPreview";
import LikeButton from "./components/LikeButton";
import { Nav, Hero, HowItWorks, FAQ, Footer, Logo } from "./components/Landing";
import { getSkill } from "./lib/skills";
import { useLikes } from "./lib/useLikes";
import { parseCV, emptyCV, uid } from "./lib/parseCV";
import { extractJobKeywords, scoreCV } from "./lib/keywords";
import { optimizeCV, bulletTips } from "./lib/optimize";
import { semanticSignals } from "./lib/semantic";
import { aiAvailable, polishBullets } from "./lib/agent";

const DEFAULT_OPTIONS = { useTitleHeadline: false, generateSummary: false, maxBullets: 6 };
const NO_AI = { running: false, step: "", result: null, error: null, decisions: {} };
const DRAFT_KEY = "ats_draft_v1";

/** A blank CV with one role and one school ready to fill in. */
function starterCV() {
  return {
    ...emptyCV(),
    experience: [{ id: uid("exp"), title: "", company: "", location: "", dates: "", bullets: [{ id: uid("b"), text: "" }] }],
    education: [{ id: uid("edu"), degree: "", school: "", location: "", dates: "", details: [] }],
  };
}

// Drafts live in this browser only; storage can be blocked, so every access is guarded.
function readDraft() {
  try { return JSON.parse(localStorage.getItem(DRAFT_KEY)) || null; } catch { return null; }
}
function writeDraft(d) {
  try { if (d) localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); else localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
}

/** Trims user-typed whitespace before scoring/optimizing. */
function tidy(cv) {
  return {
    ...cv,
    contact: cv.contact.map((s) => s.trim()).filter(Boolean),
    skills: cv.skills.map((s) => s.trim()).filter(Boolean),
    education: cv.education.map((e) => ({ ...e, details: e.details.map((d) => d.trim()).filter(Boolean) })),
    extras: cv.extras.map((x) => ({ ...x, items: x.items.map((s) => s.trim()).filter(Boolean) })),
  };
}

export default function App() {
  const [likes, setLikes] = useLikes();
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState(null);

  // One uploaded CV + one job
  const [session, setSession] = useState(null); // { jobTitle, jobDescription, job, originalCV }
  const [baseCV, setBaseCV] = useState(null); // the user's CV, as corrected in the editor
  const [options, setOptions] = useState(DEFAULT_OPTIONS);
  const [confirmedSkills, setConfirmedSkills] = useState([]);
  const [bulletOverrides, setBulletOverrides] = useState({}); // id → "show" | "hide"
  const [semantic, setSemantic] = useState({ status: "off" });
  const [aiReady, setAiReady] = useState(null);
  const [ai, setAi] = useState(NO_AI);
  const [view, setView] = useState("preview");
  const [showMarks, setShowMarks] = useState(true);
  const [draft, setDraft] = useState(readDraft);

  useEffect(() => { aiAvailable().then(setAiReady); }, []);

  // Browser Back from the results returns to the start page
  useEffect(() => {
    if (location.hash === "#results" && !history.state?.ats) history.replaceState(null, "", location.pathname);
    const onPop = () => { if (!history.state?.ats) clearSession(); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  /** Opens the workspace for a CV and a job. `source` is "upload", "sample" or "scratch". */
  const startSession = ({ cv, jobTitle, jobDescription, source, confirmed = [], opts = null }) => {
    const job = extractJobKeywords(jobTitle, jobDescription);
    setBaseCV(cv);
    setSession({ jobTitle, jobDescription, job, originalCV: cv, source });
    // Scratch: never replace a summary the person is typing; the template still fills an empty one
    setOptions(opts || { ...DEFAULT_OPTIONS, generateSummary: source !== "scratch" && !cv.summary.trim() });
    setConfirmedSkills(confirmed);
    setBulletOverrides({});
    setAi(NO_AI);
    setView(source === "scratch" ? "edit" : "preview");
    if (!history.state?.ats) history.pushState({ ats: "results" }, "", "#results");
    window.scrollTo({ top: 0 });

    if (source === "scratch") { setSemantic({ status: "off" }); return; }
    // Meaning-based matching loads in the background; keyword results show immediately.
    setSemantic({ status: "loading", progress: 0 });
    semanticSignals(cv, jobDescription, scoreCV(cv, job).missing, (p) => setSemantic({ status: "loading", progress: p }))
      .then((sig) => setSemantic({ status: "ready", ...sig }))
      .catch((err) => {
        console.warn("Smart match unavailable:", err);
        setSemantic({ status: "failed" });
      });
  };

  const resumeDraft = () => {
    if (!draft) return;
    startSession({ cv: draft.cv, jobTitle: draft.jobTitle, jobDescription: draft.jobDescription, source: "scratch", confirmed: draft.confirmedSkills || [], opts: draft.options });
  };
  const discardDraft = () => { writeDraft(null); setDraft(null); };

  // Keep a scratch CV saved as the person types
  useEffect(() => {
    if (session?.source !== "scratch" || !baseCV) return;
    const d = { cv: baseCV, jobTitle: session.jobTitle, jobDescription: session.jobDescription, confirmedSkills, options, savedAt: Date.now() };
    writeDraft(d);
    setDraft(d);
  }, [session, baseCV, confirmedSkills, options]);

  /** Accepts an uploaded file, plain text (sample), or a request to start from scratch. */
  const handleSubmit = async ({ file, text: givenText, scratch, jobTitle, jobDescription }) => {
    if (scratch) {
      startSession({ cv: starterCV(), jobTitle, jobDescription, source: "scratch" });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      let text = givenText;
      if (!text) {
        setLoadingStep("Reading your CV…");
        const { extractTextFromFile } = await import("./lib/extract");
        text = await extractTextFromFile(file);
      }
      if (text.replace(/\s/g, "").length < 100) {
        throw new Error("We couldn't find text in this file. If it's a scanned image, export it as a text PDF or DOCX and try again.");
      }
      setLoadingStep("Finding sections and keywords…");
      startSession({ cv: parseCV(text), jobTitle, jobDescription, source: givenText ? "sample" : "upload" });
    } catch (err) {
      console.error(err);
      setError(err.message || "Something went wrong reading that file.");
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  function clearSession() {
    setSession(null);
    setBaseCV(null);
    setError(null);
    setSemantic({ status: "off" });
    window.scrollTo({ top: 0 });
  }
  // "Start over" behaves like Back, so the history stays tidy
  const reset = () => (history.state?.ats ? history.back() : clearSession());

  // ── Optimized CV + scores, recomputed on every edit ──────────────────────
  const derived = useMemo(() => {
    if (!session || !baseCV) return null;
    const { job, jobTitle, originalCV } = session;
    const clean = tidy(baseCV);
    const related = semantic.related || new Set();
    const { cv: opt, changes } = optimizeCV(clean, job, {
      ...options, confirmedSkills, jobTitle, semantic: semantic.bulletSim || null,
    });
    const optimized = {
      ...opt,
      experience: opt.experience.map((e) => ({
        ...e,
        bullets: e.bullets
          .filter((b) => b.text.trim())
          .map((b) => (bulletOverrides[b.id] ? { ...b, hidden: bulletOverrides[b.id] === "hide" } : b)),
      })),
    };
    const hiddenIds = new Set(optimized.experience.flatMap((e) => e.bullets.filter((b) => b.hidden).map((b) => b.id)));
    return {
      optimized,
      changes,
      hiddenIds,
      before: scoreCV(tidy(originalCV), job, related),
      after: scoreCV(optimized, job, related),
      missingSkills: scoreCV(clean, job, related).missing.filter((k) => k.kind === "skill"),
      tips: bulletTips(optimized),
    };
  }, [session, baseCV, options, confirmedSkills, bulletOverrides, semantic]);

  const toggleSkill = (s) => setConfirmedSkills((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  const toggleBullet = (id, hidden) => setBulletOverrides((o) => ({ ...o, [id]: hidden ? "show" : "hide" }));

  const runPolish = async () => {
    setAi((a) => ({ ...a, running: true, error: null, step: "Choosing bullets to improve…" }));
    try {
      const result = await polishBullets(
        derived.optimized, session.job, session.jobTitle, derived.after.missing, confirmedSkills,
        (step) => setAi((a) => ({ ...a, step }))
      );
      setAi((a) => ({ ...a, running: false, result }));
    } catch (err) {
      setAi((a) => ({ ...a, running: false, error: err.message }));
    }
  };

  const decide = (s, decision) => {
    setAi((a) => ({ ...a, decisions: { ...a.decisions, [s.id]: decision } }));
    if (decision === "accepted") {
      setBaseCV((cv) => ({
        ...cv,
        experience: cv.experience.map((e) => ({
          ...e, bullets: e.bullets.map((b) => (b.id === s.id ? { ...b, text: s.after } : b)),
        })),
      }));
    }
  };

  const download = async (format = "pdf") => {
    const { generateHarvardPDF, cvFileName } = await import("./lib/pdf");
    const blob = format === "docx"
      ? await (await import("./lib/docx")).generateHarvardDocx(derived.optimized)
      : generateHarvardPDF(derived.optimized);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = cvFileName(derived.optimized, format);
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  // ── Landing page ──────────────────────────────────────────────────────────
  if (!derived) {
    return (
      <>
        <Nav onHome={reset} />
        <main>
          <Hero likes={likes} form={<UploadForm onSubmit={handleSubmit} loading={loading} loadingStep={loadingStep} error={error} draft={draft} onResumeDraft={resumeDraft} onDiscardDraft={discardDraft} />} />
          <HowItWorks />
          <FAQ />
        </main>
        <Footer />
      </>
    );
  }

  // ── Results workspace ─────────────────────────────────────────────────────
  // Every spelling of each matched keyword, so the preview can highlight it
  const highlight = [...derived.after.matched, ...derived.after.partial].flatMap((k) => {
    if (k.kind === "phrase") return [k.term];
    if (k.kind !== "skill") return [];
    const s = getSkill(k.term);
    return [k.wording, ...(s ? [s.canonical, ...s.aliases] : [k.term])].filter((t) => t && t.length > 1);
  });

  return (
    <div className="min-h-screen bg-paper pb-24 sm:pb-12">
      <header className="sticky z-40 border-b border-ink-200/70 bg-paper/90 backdrop-blur" style={{ top: "env(safe-area-inset-top, 0px)" }}>
        <div className="container-x flex h-14 items-center gap-4">
          <Logo onClick={reset} />
          <p className="hidden min-w-0 truncate border-l border-ink-200 pl-4 text-sm text-ink-500 md:block">
            Tailored for <span className="font-semibold text-ink-900">{session.jobTitle}</span>
          </p>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={reset} className="btn-ghost">New check</button>
            <button type="button" onClick={() => download("docx")} className="btn-secondary hidden sm:inline-flex">Word</button>
            <button type="button" onClick={() => download("pdf")} className="btn-primary hidden px-3.5 py-2 sm:inline-flex"><Download size={14} /> Download PDF</button>
          </div>
        </div>
      </header>

      <main className="container-x grid gap-10 pt-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-12">
        <aside className="min-w-0 space-y-10 lg:sticky lg:top-[72px] lg:max-h-[calc(100vh-88px)] lg:self-start lg:overflow-y-auto lg:pb-6 lg:pr-3 [scrollbar-width:thin]">
          <ScorePanel before={derived.before} after={derived.after} semanticState={semantic} fromScratch={session.source === "scratch"} />
          <ImprovePanel
            missingSkills={derived.missingSkills} confirmed={confirmedSkills} onToggleSkill={toggleSkill}
            options={options} onOption={(k, v) => setOptions((o) => ({ ...o, [k]: v }))}
            changes={derived.changes} tips={derived.tips}
            ai={{ available: aiReady, ...ai, onRun: runPolish, onDecide: decide }}
          />
        </aside>

        <section className="min-w-0">
          <div className="mb-4 flex items-end justify-between gap-3 border-b border-ink-200">
            <div role="tablist" aria-label="CV view" className="flex gap-5">
              <button role="tab" type="button" aria-selected={view === "preview"} className="tab" onClick={() => setView("preview")}>Preview</button>
              <button role="tab" type="button" aria-selected={view === "edit"} className="tab" onClick={() => setView("edit")}>Edit details</button>
            </div>
            {view === "preview" && (
              <label htmlFor="show-marks" className="mb-2 flex cursor-pointer items-center gap-2 text-[13px] text-ink-600">
                <input id="show-marks" type="checkbox" className="h-3.5 w-3.5 accent-ink-900" checked={showMarks} onChange={(e) => setShowMarks(e.target.checked)} />
                Highlight matched keywords
              </label>
            )}
          </div>
          {view === "preview"
            ? <CVPreview cv={derived.optimized} highlight={showMarks ? highlight : []} />
            : <CVEditor cv={baseCV} onChange={setBaseCV} hiddenIds={derived.hiddenIds} onToggleBullet={toggleBullet} fromScratch={session.source === "scratch"} />}
          <p className="readout mt-3 normal-case tracking-normal">Harvard format · A4 · highlights don't appear in the download</p>
          <div className="mt-10"><LikeButton likes={likes} setLikes={setLikes} /></div>
        </section>
      </main>

      {/* Phone download bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200 bg-paper/95 backdrop-blur sm:hidden"
        style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))", paddingTop: 12, paddingLeft: "max(16px, env(safe-area-inset-left, 0px))", paddingRight: "max(16px, env(safe-area-inset-right, 0px))" }}>
        <div className="flex gap-2">
          <button type="button" onClick={() => download("docx")} className="btn-secondary flex-1">Word</button>
          <button type="button" onClick={() => download("pdf")} className="btn-primary flex-[2]"><Download size={15} /> Download PDF</button>
        </div>
      </div>
    </div>
  );
}
