import { findSkills, getSkill } from "./skills.js";
import { cvToText } from "./parseCV.js";

const STOP = new Set(("a an and the or of to in on for with as at by from is are be been being will would can could " +
  "should may might must our your their its this that these those we you they he she it i me my us them who whom which " +
  "what when where why how all any both each few more most other some such no nor not only own same so than too very " +
  "just also about into through during before after above below up down out over under again further then once here " +
  "there etc including include includes within across per via plus well new strong excellent good great ability able " +
  "experience experienced years year work working role team teams company job candidate candidates looking join " +
  "required requirements preferred responsibilities responsible qualifications skills skill knowledge understanding " +
  "minimum least ideal ideally must-have nice bonus have has having do does use using used make ensure help support " +
  "provide day days time full part based remote office hybrid opportunity apply applicants salary benefits").split(/\s+/));

const REQUIRED_HINT = /(requirement|qualification|must[- ]have|what you('|’)ll need|you have|what we('|’)re looking for|who you are|essential|minimum|required)/i;
const PREFERRED_HINT = /(nice[- ]to[- ]have|preferred|bonus|a plus|desirable|good to have|advantage)/i;
const RESP_HINT = /(responsibilit|what you('|’)ll do|the role|duties|day[- ]to[- ]day)/i;

const words = (s) => s.toLowerCase().replace(/[^a-z0-9+#.\s-]/g, " ").split(/\s+/).filter(Boolean);

/** Splits a job description into lines tagged with the section they belong to. */
function tagJobLines(jd) {
  let ctx = "general";
  return jd.split(/\r?\n/).map((raw) => {
    const line = raw.trim();
    if (line && line.length < 70) {
      if (PREFERRED_HINT.test(line)) ctx = "preferred";
      else if (REQUIRED_HINT.test(line)) ctx = "required";
      else if (RESP_HINT.test(line)) ctx = "responsibilities";
    }
    // inline hints override ("Python is a plus")
    const inline = PREFERRED_HINT.test(line) ? "preferred" : /\b(required|must)\b/i.test(line) ? "required" : ctx;
    return { line, ctx: inline };
  });
}

const CTX_WEIGHT = { required: 1.5, responsibilities: 1.15, general: 1, preferred: 0.7 };

/**
 * Extracts weighted keywords from the job title + description.
 * @returns {{ keywords: Array<{term, weight, kind, category?, wording, priority}>, yearsRequired, degreeRequired }}
 */
export function extractJobKeywords(jobTitle, jd) {
  const tagged = tagJobLines(jd);
  const map = new Map();
  const add = (key, data, w) => {
    const prev = map.get(key);
    if (prev) { prev.weight += w * 0.35; prev.priority = higher(prev.priority, data.priority); }
    else map.set(key, { ...data, weight: w });
  };

  // 1) Dictionary skills, weighted by where they appear
  for (const { line, ctx } of tagged) {
    for (const [canonical, hit] of findSkills(line)) {
      add(canonical.toLowerCase(), {
        term: canonical, kind: "skill", category: hit.skill.category, wording: hit.surface, priority: ctx,
      }, CTX_WEIGHT[ctx]);
    }
  }
  for (const [canonical, hit] of findSkills(jobTitle)) {
    add(canonical.toLowerCase(), { term: canonical, kind: "skill", category: hit.skill.category, wording: hit.surface, priority: "required" }, 2);
  }

  // 2) Repeated phrases not in the dictionary (2–3 words), e.g. "customer onboarding"
  const counts = new Map();
  const ctxOf = new Map();
  for (const { line, ctx } of tagged) {
    const w = words(line);
    for (let n = 2; n <= 3; n++) {
      for (let i = 0; i + n <= w.length; i++) {
        const gram = w.slice(i, i + n);
        if (STOP.has(gram[0]) || STOP.has(gram[n - 1]) || gram.some((g) => g.length < 2 || /^\d+$/.test(g))) continue;
        const key = gram.join(" ");
        counts.set(key, (counts.get(key) || 0) + 1);
        ctxOf.set(key, higher(ctxOf.get(key), ctx));
      }
    }
  }
  for (const [phrase, c] of counts) {
    if (c < 2 || map.has(phrase) || getSkill(phrase)) continue;
    if ([...map.keys()].some((k) => k.includes(phrase) || phrase.includes(k))) continue;
    add(phrase, { term: phrase, kind: "phrase", wording: phrase, priority: ctxOf.get(phrase) }, 0.6 + 0.15 * Math.min(c, 4));
  }

  // 3) The job title itself
  const title = jobTitle.trim();
  if (title) map.set(`title:${title.toLowerCase()}`, { term: title, kind: "title", wording: title, priority: "required", weight: 2 });

  const keywords = [...map.values()]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 40);

  const years = [...jd.matchAll(/(\d{1,2})\s*\+?\s*(?:-|to)?\s*(?:\d{1,2}\s*)?years?/gi)].map((m) => Number(m[1])).filter((n) => n > 0 && n < 30);
  const degree = /\b(bachelor|degree|bs|ba|bsc|master|mba|phd)\b/i.test(jd);

  return { keywords, yearsRequired: years.length ? Math.min(...years) : null, degreeRequired: degree };
}

const RANK = { preferred: 0, general: 1, responsibilities: 2, required: 3 };
function higher(a, b) {
  if (!a) return b;
  if (!b) return a;
  return RANK[a] >= RANK[b] ? a : b;
}

function containsTerm(text, kw) {
  if (kw.kind === "skill") return findSkills(text).has(kw.term);
  const t = text.toLowerCase();
  if (kw.kind === "title") {
    // title matches if most of its meaningful words appear together in a title/headline
    const parts = words(kw.term).filter((w) => !STOP.has(w));
    return parts.length > 0 && parts.filter((p) => t.includes(p)).length / parts.length >= 0.67;
  }
  return t.includes(kw.term.toLowerCase());
}

/** Total years of experience from the CV's date ranges (overlaps merged). */
export function yearsOfExperience(cv) {
  const now = new Date();
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  // "Jun 2023" → 2023.42, "06/2023" → 2023.42; a bare year counts from mid-year
  const points = (text) =>
    [...text.matchAll(/(?:([a-z]{3})[a-z]*\.?\s*,?\s*|(\d{1,2})[/.])?((?:19|20)\d{2})/gi)].map((m) => {
      const idx = m[1] ? MONTHS.indexOf(m[1].toLowerCase()) : m[2] ? Number(m[2]) - 1 : -1;
      return Number(m[3]) + (idx >= 0 && idx < 12 ? idx / 12 : 0.5);
    });
  const ranges = [];
  for (const e of cv.experience) {
    const ps = points(e.dates || "");
    if (!ps.length) continue;
    const start = ps[0];
    const end = /present|current|now|today|ongoing/i.test(e.dates) ? now.getFullYear() + now.getMonth() / 12 : (ps[1] ?? ps[0] + 0.5);
    if (end >= start) ranges.push([start, end]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  let total = 0;
  let cur = null;
  for (const r of ranges) {
    if (!cur || r[0] > cur[1]) { if (cur) total += cur[1] - cur[0]; cur = [...r]; }
    else cur[1] = Math.max(cur[1], r[1]);
  }
  if (cur) total += cur[1] - cur[0];
  return Math.floor(total + 0.05); // round down: never claim more years than worked
}

/**
 * Scores a structured CV against the job keywords.
 * @param related optional Set of keyword terms judged semantically covered
 */
export function scoreCV(cv, job, related = new Set()) {
  const evidence = [
    cv.summary,
    ...cv.experience.flatMap((e) => [e.title, ...e.bullets.map((b) => b.text)]),
    ...cv.extras.flatMap((x) => x.items),
  ].join("\n");
  const titles = [cv.headline, ...cv.experience.map((e) => e.title)].join("\n");
  const skillsText = cv.skills.join(", ");
  const all = cvToText(cv);

  let got = 0;
  let total = 0;
  const matched = [];
  const missing = [];
  const partial = [];

  for (const kw of job.keywords) {
    total += kw.weight;
    let cover = 0;
    let where = null;
    if (kw.kind === "title") {
      if (containsTerm(titles, kw)) { cover = 1; where = "title"; }
    } else if (containsTerm(evidence, kw)) { cover = 1; where = "experience"; }
    else if (containsTerm(skillsText, kw)) { cover = 0.75; where = "skills"; }
    else if (containsTerm(all, kw)) { cover = 0.6; where = "elsewhere"; }
    else if (related.has(kw.term)) { cover = 0.35; where = "related"; }

    got += kw.weight * cover;
    if (cover >= 0.6) matched.push({ ...kw, where });
    else if (cover > 0) partial.push({ ...kw, where });
    else missing.push(kw);
  }

  // ATS structure checks
  const checks = [
    { label: "Email address", ok: cv.contact.some((c) => /@/.test(c)) },
    { label: "Phone number", ok: cv.contact.some((c) => c.replace(/\D/g, "").length >= 8) },
    { label: "Work experience section", ok: cv.experience.length > 0 },
    { label: "Education section", ok: cv.education.length > 0 },
    { label: "Skills section", ok: cv.skills.length > 0 },
    { label: "Dates on every role", ok: cv.experience.length > 0 && cv.experience.every((e) => e.dates) },
  ];
  const years = yearsOfExperience(cv);
  if (job.yearsRequired) checks.push({ label: `${job.yearsRequired}+ years of experience (CV shows ~${years})`, ok: years >= job.yearsRequired });

  const keywordScore = total ? got / total : 0;
  const structureScore = checks.filter((c) => c.ok).length / checks.length;
  const score = Math.round(100 * (0.85 * keywordScore + 0.15 * structureScore));

  return { score, keywordScore, matched, partial, missing, checks, years };
}
