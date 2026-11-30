import { findSkills, getSkill, normalizeToJobWording } from "./skills.js";
import { yearsOfExperience } from "./keywords.js";

const WEAK_OPENERS = [
  [/^(was )?responsible for\b/i, "Led / Managed / Owned"],
  [/^(helped|assisted)( with| in)?\b/i, "Supported / Contributed to / Partnered on"],
  [/^worked on\b/i, "Built / Delivered / Developed"],
  [/^(involved in|participated in)\b/i, "Contributed to / Drove"],
  [/^(in charge of|tasked with)\b/i, "Directed / Oversaw"],
  [/^(did|made|handled)\b/i, "Executed / Created / Resolved"],
  [/^duties included\b/i, "start with what you achieved instead"],
];
const STRONG_VERB = /^(led|built|created|designed|developed|launched|delivered|managed|reduced|increased|improved|grew|drove|owned|implemented|automated|optimi[sz]ed|streamlined|negotiated|achieved|generated|spearheaded|established|architected|analy[sz]ed|coordinated|mentored|trained|resolved|directed|oversaw|executed|produced|wrote|migrated|scaled|secured|won|cut|saved|boosted|accelerated|introduced|redesigned|organi[sz]ed|planned|supervised|presented|researched|tested|deployed|maintained|supported|partnered|collaborated|facilitated|conducted)\b/i;
const HAS_METRIC = /\d|%|\$|€|£|₱|percent|million|thousand|hundred|double|triple|half/i;

const clone = (cv) => JSON.parse(JSON.stringify(cv));

/** Canonical skill → the job description's own spelling of it. */
function jobWording(job) {
  const m = new Map();
  for (const k of job.keywords) if (k.kind === "skill" && k.wording) m.set(k.term, k.wording);
  return m;
}

function bulletRelevance(text, job, semantic) {
  const lower = text.toLowerCase();
  let s = 0;
  const skills = findSkills(text);
  for (const k of job.keywords) {
    if (k.kind === "skill" ? skills.has(k.term) : k.kind === "phrase" && lower.includes(k.term)) s += k.weight;
  }
  if (semantic != null) s += semantic * 3;
  if (HAS_METRIC.test(text)) s += 0.8;
  if (STRONG_VERB.test(text)) s += 0.2;
  return s;
}

/**
 * Tailors a CV to a job without inventing anything.
 * @param {object} opts
 *   confirmedSkills  skills the user ticked as "I have this"
 *   useTitleHeadline put the target job title under the name
 *   generateSummary  replace/create the summary from a fact-based template
 *   maxBullets       bullets kept visible per role
 *   semantic         optional Map bulletId → similarity (0..1)
 */
export function optimizeCV(original, job, opts = {}) {
  const { confirmedSkills = [], useTitleHeadline = false, generateSummary = false, maxBullets = 6, semantic = null, jobTitle = "" } = opts;
  const cv = clone(original);
  const changes = [];
  const wording = jobWording(job);

  // 1) Use the job's spelling of skills the CV already has (JS → JavaScript)
  let renamed = 0;
  const norm = (t) => {
    const n = normalizeToJobWording(t, wording);
    if (n !== t) renamed++;
    return n;
  };
  cv.summary = norm(cv.summary);
  for (const e of cv.experience) for (const b of e.bullets) b.text = norm(b.text);
  cv.skills = cv.skills.map(norm);
  for (const x of cv.extras) x.items = x.items.map(norm);
  if (renamed) changes.push(`Matched the job's wording for skills in ${renamed} place${renamed > 1 ? "s" : ""}`);

  // 2) Skills: add job skills already proven in the experience, plus ones the user confirmed
  const skillKey = (s) => (getSkill(s)?.canonical || s).toLowerCase();
  const have = new Set(cv.skills.map(skillKey));
  const evidenceText = [cv.summary, ...cv.experience.flatMap((e) => [e.title, ...e.bullets.map((b) => b.text)]), ...cv.extras.flatMap((x) => x.items)].join("\n");
  const evidenced = findSkills(evidenceText);
  const added = [];
  for (const k of job.keywords) {
    if (k.kind !== "skill" || have.has(k.term.toLowerCase())) continue;
    if (evidenced.has(k.term)) { cv.skills.push(k.wording || k.term); have.add(k.term.toLowerCase()); added.push(k.wording || k.term); }
  }
  for (const s of confirmedSkills) {
    if (!have.has(skillKey(s))) { cv.skills.push(s); have.add(skillKey(s)); added.push(s); }
  }
  if (added.length) changes.push(`Added ${added.length} skill${added.length > 1 ? "s" : ""} to Skills: ${added.join(", ")}`);

  // 3) Put the job's skills first
  const weightOf = new Map(job.keywords.filter((k) => k.kind === "skill").map((k) => [k.term.toLowerCase(), k.weight]));
  const before = cv.skills.join("|");
  cv.skills = cv.skills
    .map((s, i) => ({ s, i, w: weightOf.get(skillKey(s)) || 0 }))
    .sort((a, b) => b.w - a.w || a.i - b.i)
    .map((x) => x.s);
  if (cv.skills.join("|") !== before) changes.push("Moved the skills this job asks for to the front");

  // 4) Most relevant bullets first in each role; hide weak extras beyond the cap
  let reordered = 0;
  let hidden = 0;
  for (const e of cv.experience) {
    const scored = e.bullets.map((b, i) => ({ b, i, s: bulletRelevance(b.text, job, semantic?.get(b.id) ?? null) }));
    const sorted = [...scored].sort((a, b) => b.s - a.s || a.i - b.i);
    if (sorted.some((x, idx) => x.i !== idx)) reordered++;
    e.bullets = sorted.map((x, idx) => {
      const isHidden = idx >= maxBullets && x.s < 0.5;
      if (isHidden) hidden++;
      return { ...x.b, hidden: isHidden };
    });
  }
  if (reordered) changes.push(`Put the most relevant bullet points first in ${reordered} role${reordered > 1 ? "s" : ""}`);
  if (hidden) changes.push(`Hid ${hidden} low-relevance bullet${hidden > 1 ? "s" : ""} (you can show them again)`);

  // 5) Headline and summary
  if (useTitleHeadline && jobTitle.trim() && cv.headline !== jobTitle.trim()) {
    cv.headline = jobTitle.trim();
    changes.push("Set your headline to the target job title");
  }
  if (generateSummary || !cv.summary.trim()) {
    const s = templateSummary(cv, job, jobTitle);
    if (s) {
      cv.summary = s;
      changes.push(original.summary.trim() ? "Rewrote the summary from your own CV facts" : "Wrote a summary from your own CV facts");
    }
  }

  return { cv, changes };
}

/** Fact-based summary: only uses titles, years and skills already in the CV. */
export function templateSummary(cv, job, jobTitle) {
  const years = yearsOfExperience(cv);
  const latest = cv.experience[0];
  // Never fall back to the target job title: that would claim a role the person hasn't held
  const role = cv.headline.trim() || latest?.title?.trim();
  if (!role) return "";
  const skillSet = new Set(cv.skills.map((s) => (getSkill(s)?.canonical || s).toLowerCase()));
  const top = job.keywords
    .filter((k) => k.kind === "skill" && skillSet.has(k.term.toLowerCase()))
    .slice(0, 4)
    .map((k) => k.wording || k.term);
  const list = top.length > 1 ? `${top.slice(0, -1).join(", ")} and ${top[top.length - 1]}` : top[0];
  if (years < 1 && !list) return ""; // a bare job title isn't a summary

  let s = years >= 1 ? `${role} with ${years}+ year${years > 1 ? "s" : ""} of experience` : `${role}`;
  if (list) s += `${years >= 1 ? " in" : " skilled in"} ${list}`;
  s += ".";
  if (latest?.title && latest?.company) s += ` Most recently ${latest.title} at ${latest.company}.`;
  if (jobTitle && !role.toLowerCase().includes(jobTitle.toLowerCase())) s += ` Seeking a ${jobTitle} role.`;
  return s;
}

/** Writing tips the user applies themselves (the app never invents facts). */
export function bulletTips(cv) {
  const tips = [];
  for (const e of cv.experience) {
    for (const b of e.bullets) {
      if (b.hidden) continue;
      const t = b.text;
      const weak = WEAK_OPENERS.find(([re]) => re.test(t));
      if (weak) tips.push({ id: b.id, role: e.title, text: t, tip: `Weak opening. Try: ${weak[1]}` });
      else if (!HAS_METRIC.test(t)) tips.push({ id: b.id, role: e.title, text: t, tip: "No number. Add a result if you have one (%, time saved, users, revenue, team size)" });
      else if (t.split(/\s+/).length > 35) tips.push({ id: b.id, role: e.title, text: t, tip: "Long bullet. Aim for under 30 words" });
      if (/\b(I|my|me)\b/.test(t)) tips.push({ id: b.id, role: e.title, text: t, tip: "Drop first-person words (I, my). CVs use implied first person" });
    }
  }
  return tips;
}

/** True when a bullet has a weak opening or doesn't start with a strong action verb. */
export function isWeakBullet(text) {
  return WEAK_OPENERS.some(([re]) => re.test(text)) || !STRONG_VERB.test(text);
}
