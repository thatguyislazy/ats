import { ArrowUpRight } from "lucide-react";

export function Logo({ onClick }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-2.5" aria-label="Go to start">
      <img src="/icon.png" alt="" className="h-7 w-7 rounded-full" />
      <span className="font-display text-[15px] font-bold tracking-tight text-ink-900" style={{ fontStretch: "110%" }}>
        ats<span className="text-ink-400">.vercel.dev</span>
      </span>
    </button>
  );
}

export function Nav({ onHome }) {
  return (
    <header className="sticky z-40 border-b border-ink-200/70 bg-paper/90 backdrop-blur" style={{ top: "env(safe-area-inset-top, 0px)" }}>
      <nav className="container-x flex h-14 items-center justify-between gap-4" aria-label="Main">
        <Logo onClick={onHome} />
        <div className="flex items-center gap-5 text-sm text-ink-600">
          <a href="#how" className="hidden hover:text-ink-900 sm:inline">How it works</a>
          <a href="#faq" className="hidden hover:text-ink-900 sm:inline">FAQ</a>
          <a href="#scan" className="btn-primary px-3.5 py-2">Check my CV</a>
        </div>
      </nav>
    </header>
  );
}

export function Hero({ likes, form }) {
  return (
    <section className="container-x grid gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:gap-16 lg:pb-20">
      <div className="min-w-0">
        <h1 className="display text-[2.25rem] leading-[1.05] sm:text-[2.9rem]">
          See your CV the way <span className="mark">hiring software</span> reads it.
        </h1>
        <p className="mt-4 max-w-[32rem] text-[16px] leading-relaxed text-ink-600">
          Get a match score for any job, see the keywords you're missing, and download a tailored Harvard CV.
        </p>
        <p className="readout mt-4 normal-case tracking-normal text-ink-500">
          Free · No sign-up · Your file stays in your browser
          {likes > 0 && <> · <span className="tabular-nums">{likes.toLocaleString()}</span> found it helpful</>}
        </p>
        <div id="scan" className="mt-7 scroll-mt-20">{form}</div>
      </div>
      <MarkedSheet />
    </section>
  );
}

const M = ({ children }) => <span className="mark">{children}</span>;

/* Hero visual: a Harvard CV with highlighter on the keywords the job asked for. */
function MarkedSheet() {
  return (
    <figure className="relative hidden min-w-0 sm:block lg:pt-2" aria-label="Example CV with matched keywords highlighted">
      <div className="relative mx-auto max-w-[440px]">
        <div className="rotate-[-1deg] bg-sheet px-8 pb-9 pt-8 font-cv text-[10.5px] leading-[1.45] text-black shadow-sheet">
          <p className="text-center text-[17px] font-bold">Juan Dela Cruz</p>
          <p className="text-center text-[10px] font-bold tracking-wide">FRONTEND DEVELOPER</p>
          <p className="mt-0.5 text-center text-[9px]">juan.delacruz@example.com | +63 912 345 6789 | Manila, Philippines</p>

          <p className="mt-3 border-b border-black pb-0.5 text-[10px] font-bold">PROFESSIONAL SUMMARY</p>
          <p className="mt-1">Frontend developer with 5+ years of experience in <M>React</M>, <M>JavaScript</M> and <M>REST APIs</M>.</p>

          <p className="mt-3 border-b border-black pb-0.5 text-[10px] font-bold">TECHNICAL SKILLS</p>
          <p className="mt-1"><b>Languages & Frameworks:</b> <M>React</M>, <M>TypeScript</M>, <M>JavaScript</M>, HTML, CSS</p>
          <p><b>Tools & Methods:</b> <M>Jest</M>, Git, <M>Figma</M>, Jira</p>

          <p className="mt-3 border-b border-black pb-0.5 text-[10px] font-bold">PROFESSIONAL EXPERIENCE</p>
          <div className="mt-1 flex justify-between"><b>Acme Corp</b><span>Jan 2021 – Present</span></div>
          <i>Frontend Developer</i>
          <ul className="ml-4 list-disc">
            <li>Built dashboards in <M>React</M> and <M>JavaScript</M> for 3 internal teams</li>
            <li>Reduced page load time by 40% using code splitting</li>
            <li>Integrated <M>REST APIs</M> with the backend team</li>
            <li>Wrote <M>unit tests</M> with <M>Jest</M></li>
          </ul>

          <p className="mt-3 border-b border-black pb-0.5 text-[10px] font-bold">EDUCATION</p>
          <div className="mt-1 flex justify-between"><b>University of the Philippines</b><span>2015 – 2019</span></div>
          <i>Bachelor of Science in Computer Science</i>
        </div>

        <div className="absolute -bottom-6 -left-4 rotate-[1.5deg] border border-ink-900 bg-sheet px-3 py-2 font-mono text-[11px] leading-snug text-ink-900 shadow-lift">
          <span className="text-ink-500">MATCH </span>
          <span className="text-[20px] font-medium tabular-nums">79</span>
          <span className="text-ink-500">/100 · was 48</span>
        </div>
      </div>
      <figcaption className="mx-auto mt-12 max-w-[440px] text-[13px] text-ink-500">
        <span className="mark">Highlighted</span> words match the job post. Example CV.
      </figcaption>
    </figure>
  );
}

const STEPS = [
  ["Add your CV and the job", "Upload a PDF or DOCX and paste the job post. Your file is read in your browser and never uploaded."],
  ["Review the match", "See your score and the missing keywords. Tick the skills you really have. Nothing is ever made up."],
  ["Download", "Get a clean Harvard-format CV as PDF or Word that hiring software can read."],
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 border-t border-ink-200 py-14 lg:py-16">
      <div className="container-x">
        <h2 className="display text-2xl sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="border-t border-ink-900 pt-4">
              <span className="font-mono text-[12px] tabular-nums text-ink-500">{i + 1}</span>
              <h3 className="mt-1.5 text-[16px] font-semibold text-ink-900">{title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-600">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const FAQS = [
  ["Is it free?", "Yes. No sign-up, paywall or watermark."],
  ["What is an ATS?", "An applicant tracking system is the software employers use to collect and sort CVs. Many rank CVs by how well they match the job's keywords."],
  ["Will it add skills I don't have?", "No. A skill is added only if your experience already shows it or you tick it yourself."],
  ["Which files can I upload?", "PDF or DOCX up to 10MB. Save an old .doc file as DOCX first. Scanned PDFs have no text to read."],
  ["I don't have a CV yet. Can I still use it?", "Yes. Choose “Start from scratch”, enter the job, then fill in a short form. Your match score and missing keywords update as you type."],
  ["Is my CV stored?", "Not on any server. Everything happens in your browser. If you start from scratch, your draft is saved in this browser only so you can come back to it, and you can discard it anytime. The optional AI polish sends only the bullet points you choose to improve, without your name or contact details."],
];

export function FAQ() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-ink-200 py-14 lg:py-16">
      <div className="container-x grid gap-8 lg:grid-cols-[minmax(0,480px)_1fr] lg:gap-16">
        <h2 className="display text-2xl sm:text-3xl">Questions</h2>
        <div className="border-t border-ink-200">
          {FAQS.map(([q, a]) => (
            <details key={q} className="group border-b border-ink-200 py-4 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink-900">
                {q}
                <span className="font-mono text-lg text-ink-400 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-ink-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-ink-200 py-8">
      <div className="container-x flex flex-wrap items-center justify-between gap-4 text-sm text-ink-500">
        <span>© {new Date().getFullYear()} ats.vercel.dev</span>
        <div className="flex items-center gap-5">
          <a href="#scan" className="hover:text-ink-900">Check my CV</a>
          <a href="https://github.com/thatguyislazy" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-ink-900">
            GitHub <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </footer>
  );
}
