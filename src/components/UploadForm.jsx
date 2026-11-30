import { useState } from "react";
import { Upload, FileCheck2, ArrowRight, Loader2, AlertCircle, X } from "lucide-react";
import { validateFile } from "../lib/fileRules";
import { SAMPLE } from "../lib/sample";

const MIN_JD = 80;

export default function UploadForm({ onSubmit, loading, loadingStep, error, draft, onResumeDraft, onDiscardDraft }) {
  const [mode, setMode] = useState("upload"); // "upload" | "scratch"
  const [file, setFile] = useState(null);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [fileError, setFileError] = useState(null);

  const pick = (f) => {
    if (!f) return;
    const err = validateFile(f);
    setFileError(err);
    setFile(err ? null : f);
  };

  const jdShort = jobDescription.trim().length < MIN_JD;
  const scratch = mode === "scratch";
  const ready = (scratch || file) && jobTitle.trim() && !jdShort && !loading;
  const shownError = fileError || error;

  return (
    <div className="rounded-lg border border-ink-200 bg-sheet shadow-card">
      <form
        className="divide-y divide-ink-100"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onSubmit({ file: scratch ? null : file, scratch, jobTitle: jobTitle.trim(), jobDescription });
        }}
      >
        <div className="flex gap-1 p-1.5" role="radiogroup" aria-label="How do you want to start?">
          {[["upload", "Upload my CV"], ["scratch", "Start from scratch"]].map(([id, text]) => (
            <button key={id} type="button" role="radio" aria-checked={mode === id} disabled={loading}
              onClick={() => setMode(id)}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${mode === id ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"}`}>
              {text}
            </button>
          ))}
        </div>

        {draft && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-marker-soft/60 px-4 py-3 text-sm sm:px-5">
            <span className="text-ink-700">You have an unfinished CV for <b className="font-semibold text-ink-900">{draft.jobTitle}</b>.</span>
            <span className="flex gap-3">
              <button type="button" className="link" onClick={onResumeDraft}>Continue it</button>
              <button type="button" className="text-ink-500 hover:text-ink-900" onClick={onDiscardDraft}>Discard</button>
            </span>
          </div>
        )}

        {scratch ? (
          <div className="p-4 sm:p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink-900"><span className="font-mono text-[11px] text-ok">✓</span> No CV needed</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-600">
              Tell us the job first. Next you'll fill in a short form, and your match score updates as you type, so you write
              your CV with the job in front of you. Your draft is saved in this browser only.
            </p>
          </div>
        ) : (
        <Field n={1} label="Your CV" done={!!file}>
          <label
            className={`flex items-center gap-3 rounded-md border border-dashed px-3.5 py-3 transition-colors ${
              loading ? "cursor-default opacity-70" : "cursor-pointer hover:border-ink-900"
            } ${dragOver ? "border-ink-900 bg-marker-soft" : file ? "border-ok/40 bg-ok-soft/60" : "border-ink-300 bg-ink-50"}`}
            onDragOver={(e) => { e.preventDefault(); if (!loading) setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => { e.preventDefault(); setDragOver(false); if (!loading) pick(e.dataTransfer.files?.[0]); }}
          >
            {file ? <FileCheck2 size={18} className="flex-shrink-0 text-ok" /> : <Upload size={18} className="flex-shrink-0 text-ink-500" />}
            <span className="min-w-0 flex-1">
              {file ? (
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-ink-900">{file.name}</span>
                  <button type="button" aria-label="Remove file" className="flex-shrink-0 text-ink-400 hover:text-ink-900"
                    onClick={(e) => { e.preventDefault(); setFile(null); }}>
                    <X size={14} />
                  </button>
                </span>
              ) : (
                <span className="block text-sm text-ink-700">Drop your CV here, or <span className="link">choose a file</span></span>
              )}
              <span className="readout mt-0.5 block normal-case tracking-normal">PDF or DOCX, up to 10MB</span>
            </span>
            <input type="file" accept=".pdf,.docx" className="sr-only" disabled={loading}
              onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        </Field>
        )}

        <Field n={scratch ? 1 : 2} label="Job title" done={!!jobTitle.trim()} htmlFor="jobTitle">
          <input id="jobTitle" type="text" placeholder="e.g. Senior Product Designer" value={jobTitle} disabled={loading}
            onChange={(e) => setJobTitle(e.target.value)} className="input" />
        </Field>

        <Field n={scratch ? 2 : 3} label="Job post" done={!jdShort} htmlFor="jobDescription"
          aside={<span className="font-mono text-[11px] tabular-nums text-ink-400">{jdShort ? `${MIN_JD - jobDescription.trim().length} more characters` : `${jobDescription.length} characters`}</span>}>
          <textarea id="jobDescription" rows={5} disabled={loading} value={jobDescription}
            placeholder="Paste the whole post, including the requirements"
            onChange={(e) => setJobDescription(e.target.value)} className="input resize-y" />
        </Field>

        <div className="space-y-3 p-4 sm:p-5">
          {loading && loadingStep && (
            <p className="flex items-center gap-2 text-sm text-ink-700" role="status">
              <Loader2 size={14} className="animate-spin" /> {loadingStep}
            </p>
          )}
          {shownError && (
            <p className="flex items-start gap-2 rounded-md bg-miss-soft px-3 py-2.5 text-sm text-miss" role="alert">
              <AlertCircle size={15} className="mt-0.5 flex-shrink-0" /> {shownError}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <button type="submit" disabled={!ready} className="btn-primary px-5 py-3">
              {loading ? <><Loader2 size={15} className="animate-spin" /> Checking…</> : <>{scratch ? "Start my CV" : "Check my CV"} <ArrowRight size={15} /></>}
            </button>
            <button type="button" disabled={loading} className="text-sm text-ink-600 underline decoration-ink-300 underline-offset-4 hover:text-ink-900 hover:decoration-ink-900 disabled:opacity-50"
              onClick={() => onSubmit({ text: SAMPLE.cvText, jobTitle: SAMPLE.jobTitle, jobDescription: SAMPLE.jobDescription })}>
              or try it with a sample CV
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Field({ n, label, done, htmlFor, aside, children }) {
  const Tag = htmlFor ? "label" : "p";
  return (
    <div className="p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <Tag htmlFor={htmlFor} className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <span className={`font-mono text-[11px] tabular-nums ${done ? "text-ok" : "text-ink-400"}`}>{done ? "✓" : `${n}.`}</span>
          {label}
        </Tag>
        {aside}
      </div>
      {children}
    </div>
  );
}
