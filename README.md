# ATS CV Optimizer

Free web app that scores a CV against a job description, tailors it to the job **without inventing anything**, and exports a clean, ATS-readable Harvard-format PDF.

## How it works

| Layer | Where it runs | Cost | What it does |
|---|---|---|---|
| 1. Rules + skills dictionary | Browser | Free | Reads the PDF/DOCX, splits it into sections, extracts weighted job keywords, scores the match, switches skill names to the job's wording, reorders skills and bullets, writes a fact-based summary, and gives writing tips |
| 2. Smart match | Browser (Transformers.js, `all-MiniLM-L6-v2`, ~25 MB, cached) | Free | Matches by meaning ("led a team of 6" ≈ "people management") to rank bullets and spot keywords that are covered in other words |
| 3. AI polish (optional) | Vercel function → Gemini → Groq → Mimo (first one that works) | Free tiers | Rewrites weak bullets. Every rewrite is fact-checked in the browser (no new numbers, skills or names), retried once with feedback, and the user approves each change |

The CV file never leaves the browser. AI polish sends only the selected bullet text, the job title and the keywords. It never sends names or contact details.

## Project layout

```
api/                 Vercel serverless functions (API keys live here only)
  tailor.js          AI polish endpoint with daily per-visitor limit
  like.js            like counter (JSONBin)
  _lib/llm.js        free-tier provider fallback chain
  _lib/ratelimit.js  daily limit (Upstash Redis if configured, else in-memory)
src/lib/             the engine (framework-free, testable in Node)
  extract.js         PDF/DOCX → text with line structure
  parseCV.js         text → structured CV
  skillsData.js      skills dictionary (canonical name + aliases)
  keywords.js        job keyword extraction + scoring
  optimize.js        truthful tailoring + tips
  semantic.js        in-browser meaning matching
  agent.js           AI polish loop + fact checker
  pdf.js             Harvard PDF renderer (jsPDF, real text)
src/components/      UI
```

## Run locally

```bash
npm install
cp .env.example .env   # add keys (all optional)
npm run dev            # also serves /api/* locally
```

## Deploy (Vercel)

1. Import the GitHub repo in Vercel (framework preset: Vite).
2. Add the variables from `.env.example` under **Settings → Environment Variables**. Don't use the `VITE_` prefix: these must stay server-side.
3. Deploy. Without any AI key the app still works fully. Only the AI polish card is hidden.

## Growing the skills dictionary

`src/lib/skillsData.js` holds about 350 curated skills. For broader coverage, convert ESCO (free, EU) or O*NET (free, CC BY 4.0) skill lists into the same `"Canonical|alias|alias"` format.
