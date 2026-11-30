import { SKILL_GROUPS } from "./skillsData.js";

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

/** Short ALL-CAPS acronyms (AI, PR, QA…) are matched case-sensitively. */
function buildRegex(term) {
  const caseSensitive = term.length <= 3 && term === term.toUpperCase() && /[A-Z]/.test(term);
  // custom boundaries so "C++", "C#", ".NET", "Node.js" work, and "js" inside "Node.js" doesn't match
  const body = escape(term).replace(/\\ /g, "[\\s-]+").replace(/ /g, "[\\s-]+");
  return new RegExp(`(?<![A-Za-z0-9+#]|[A-Za-z0-9]\\.)${body}(?![A-Za-z0-9+#]|\\.[A-Za-z0-9])`, caseSensitive ? "g" : "gi");
}

export const SKILLS = Object.entries(SKILL_GROUPS).flatMap(([category, entries]) =>
  entries.map((entry) => {
    const ambiguous = entry.startsWith("!");
    const [canonical, ...aliases] = entry.replace(/^!/, "").split("|");
    const terms = ambiguous ? aliases : [canonical, ...aliases];
    return { canonical, category, aliases, patterns: terms.map(buildRegex) };
  })
);

const BY_NAME = new Map(SKILLS.map((s) => [s.canonical.toLowerCase(), s]));

export function getSkill(name) {
  return BY_NAME.get(String(name).toLowerCase());
}

/**
 * Finds dictionary skills in a text.
 * @returns {Map<string, {skill, count, index, surface}>} keyed by canonical name
 */
export function findSkills(text) {
  const found = new Map();
  if (!text) return found;
  for (const skill of SKILLS) {
    let count = 0;
    let index = Infinity;
    let surface = null;
    for (const re of skill.patterns) {
      re.lastIndex = 0;
      for (const m of text.matchAll(re)) {
        count++;
        if (m.index < index) {
          index = m.index;
          surface = m[0];
        }
      }
    }
    if (count) found.set(skill.canonical, { skill, count, index, surface });
  }
  // Drop a match fully contained in a longer one ("React" inside "React Native")
  for (const [name, a] of found) {
    for (const [other, b] of found) {
      if (name !== other && b.surface && a.surface && b.surface.length > a.surface.length &&
          b.surface.toLowerCase().includes(a.surface.toLowerCase()) && a.count <= b.count) {
        found.delete(name);
        break;
      }
    }
  }
  return found;
}

const squash = (s) => s.toLowerCase().replace(/[\s.-]/g, "").replace(/e?s$/, "");

// Only swap names/abbreviations (JS → JavaScript, Postgres → PostgreSQL, React.js → React).
// Ordinary phrases ("unit tests" vs "unit testing") and plurals/case are left alone so grammar stays intact.
// A more specific name that already contains the job's wording ("ASP.NET" vs ".NET") is kept too.
const keepAsIs = (m, wording) =>
  squash(m) === squash(wording) || /\s/.test(m.trim()) || m.toLowerCase().includes(wording.toLowerCase());

/** Replaces aliases in `text` with the job description's wording of the same skill. */
export function normalizeToJobWording(text, jobWording) {
  let out = text;
  for (const [canonical, wording] of jobWording) {
    const skill = getSkill(canonical);
    if (!skill) continue;
    // Longest alternative first, so "Vue.js" isn't rewritten as "Vue" + ".js".
    // Case-sensitive acronyms (JS, AI…) keep their own pass so "js"/"ai" in normal words never match.
    for (const flags of ["gi", "g"]) {
      const sources = skill.patterns.filter((p) => p.flags === flags).map((p) => p.source).sort((a, b) => b.length - a.length);
      if (!sources.length) continue;
      out = out.replace(new RegExp(sources.join("|"), flags), (m) => (keepAsIs(m, wording) ? m : wording));
    }
  }
  return out;
}
