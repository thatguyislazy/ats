// "AI polish" agent loop, run from the browser:
//   pick weak bullets → AI rewrite (server, free-tier fallback chain)
//   → fact check + re-score in plain code → retry rejects once with feedback
//   → hand surviving suggestions to the user to accept or reject.
import { findSkills } from "./skills.js";
import { cvToText } from "./parseCV.js";
import { isWeakBullet } from "./optimize.js";

export async function aiAvailable() {
  try {
    const r = await fetch("/api/tailor");
    if (!r.ok) return false;
    return (await r.json()).available === true;
  } catch {
    return false;
  }
}

const scrub = (t) => t.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]").replace(/\+?\d[\d\s().-]{8,}\d/g, "[phone]");
const numbersIn = (t) => (t.match(/\d+(?:[.,]\d+)?/g) || []).map((n) => n.replace(",", "."));

/** Rejects any rewrite that adds facts the CV doesn't contain. Returns a reason or null. */
export function factCheck(before, after, cvText, confirmedSkills = []) {
  if (!after || after.trim().toLowerCase() === before.trim().toLowerCase()) return "unchanged";
  const src = `${cvText}\n${confirmedSkills.join(", ")}`;
  const srcLower = src.toLowerCase();

  const newNumbers = numbersIn(after).filter((n) => !numbersIn(before).includes(n));
  if (newNumbers.length) return `added the number(s) ${newNumbers.join(", ")}, which are not in the original bullet`;

  const srcSkills = findSkills(src);
  const newSkills = [...findSkills(after).keys()].filter((s) => !srcSkills.has(s));
  if (newSkills.length) return `added ${newSkills.join(", ")}, which the CV doesn't mention`;

  const names = after.split(/\s+/).slice(1).map((w) => w.replace(/[^\w&.+#-]/g, "")).filter((w) => /^[A-Z][\w&.+#-]{1,}$/.test(w));
  const newNames = names.filter((w) => !srcLower.includes(w.toLowerCase().replace(/(?<=\w{2})e?s$/, "")));
  if (newNames.length) return `added name(s) ${newNames.join(", ")}, which are not in the CV`;

  if (after.split(/\s+/).length > before.split(/\s+/).length * 1.8 + 12) return "made the bullet much longer";

  const lostSkills = [...findSkills(before).keys()].filter((s) => !findSkills(after).has(s));
  if (lostSkills.length) return `dropped ${lostSkills.join(", ")}, which the original bullet had`;
  return null;
}

/** Bullets most worth rewriting: weak openings first, then the top roles' bullets. */
function pickCandidates(cv, limit = 10) {
  const out = [];
  cv.experience.forEach((e, roleIdx) => {
    e.bullets.forEach((b, i) => {
      if (b.hidden) return;
      const weak = isWeakBullet(b.text) ? 2 : 0;
      out.push({ b, priority: weak + (roleIdx < 2 ? 1 : 0) - i * 0.1 });
    });
  });
  return out.sort((a, b) => b.priority - a.priority).slice(0, limit).map((x) => x.b);
}

async function requestRewrites(payload) {
  const res = await fetch("/api/tailor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `AI polish failed (${res.status})`);
  return data;
}

/**
 * @returns {Promise<{ suggestions: Array<{id, before, after}>, rejected: number, provider: string, remaining?: number }>}
 */
export async function polishBullets(cv, job, jobTitle, missingKeywords, confirmedSkills = [], onStep) {
  const cvText = cvToText(cv);
  const candidates = pickCandidates(cv);
  if (!candidates.length) return { suggestions: [], rejected: 0, provider: null };

  const keywords = [
    ...missingKeywords.filter((k) => k.kind !== "title").map((k) => k.wording || k.term),
    ...confirmedSkills,
  ].slice(0, 20);

  const byId = new Map(candidates.map((b) => [b.id, b]));
  const accepted = new Map();
  let pending = candidates.map((b) => ({ id: b.id, text: scrub(b.text) }));
  let provider = null;
  let remaining;
  let rejected = 0;

  for (let attempt = 0; attempt < 2 && pending.length; attempt++) {
    onStep?.(attempt === 0 ? "Rewriting weak bullet points…" : "Fixing rewrites that failed the fact check…");
    const data = await requestRewrites({ jobTitle, keywords, bullets: pending });
    provider = data.provider;
    remaining = data.remaining;

    onStep?.("Fact-checking every rewrite…");
    const retry = [];
    for (const r of data.rewrites || []) {
      const original = byId.get(r.id);
      if (!original) continue;
      const reason = factCheck(original.text, r.text, cvText, confirmedSkills);
      if (!reason) accepted.set(r.id, { id: r.id, before: original.text, after: r.text });
      else if (reason !== "unchanged") retry.push({ id: r.id, text: scrub(original.text), rejected: reason });
    }
    rejected = retry.length;
    pending = retry;
  }

  return { suggestions: [...accepted.values()], rejected, provider, remaining };
}
