// Harvard CV template: one layout model shared by the PDF, the Word file and
// the on-screen preview, so all three always match.
//
// Spec: A4 · Arial · all text black · centered name · headline in CAPS ·
// contact line + links line · section headings in caps with a bottom rule ·
// right-aligned dates · grouped skills.
// Section order: Professional Summary, (Technical) Skills, Professional
// Experience, Projects, Education, Certifications, then anything else.
import { getSkill } from "./skills.js";

const URL_LIKE = /(https?:\/\/|www\.|\.(com|dev|app|io|net|org|me|ph|co|ai)(\/|$)|linkedin|github|behance|dribbble|portfolio)/i;
const TECH_GROUPS = new Set(["Programming", "Web & Mobile", "Data & AI", "Cloud & DevOps", "Databases", "Software practice"]);

const isUrl = (s) => URL_LIKE.test(s) && !/@/.test(s);
const cleanUrl = (s) => s.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

const BUCKET = {
  "Programming": "Languages & Frameworks", "Web & Mobile": "Languages & Frameworks",
  "Data & AI": "Data & AI",
  "Cloud & DevOps": "Cloud, DevOps & Databases", "Databases": "Cloud, DevOps & Databases",
  "Software practice": "Tools & Methods", "Design": "Design",
  "Marketing": "Marketing & Sales", "Sales & Customer": "Marketing & Sales",
  "Finance & Accounting": "Finance", "Business & Management": "Business & Operations",
  "Operations & Supply Chain": "Business & Operations", "People & HR": "Business & Operations",
  "Healthcare & Education": "Industry Skills", "Soft skills": "Soft Skills",
};

/** Groups skills into a few labelled lines ("Languages & Frameworks: JavaScript, React"). */
export function groupSkills(skills) {
  const groups = new Map(); // keeps first-appearance order, so the most relevant group comes first
  for (const s of skills) {
    const label = BUCKET[getSkill(s)?.category] || "Additional";
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(s);
  }
  let list = [...groups.entries()].map(([label, items]) => ({ label, items }));
  // fold single-skill groups into "Additional" so lines aren't fragmented
  if (list.length > 3) {
    const fold = (g) => g.label === "Additional" || (g.items.length < 2 && g.label !== "Soft Skills");
    const extra = list.filter(fold).flatMap((g) => g.items);
    list = list.filter((g) => !fold(g));
    if (extra.length) list.push({ label: "Additional", items: extra });
  }
  if (list.length === 1) return [{ label: "", items: list[0].items }];
  return list;
}

const PLACEMENT = [
  [/^projects?|portfolio/i, "afterExperience"],
  [/certif|licen|courses?|training/i, "afterEducation"],
];

/**
 * @returns {{ name, headline, contactLine, linksLine, sections: Array<
 *   {title, type:"paragraph", text} |
 *   {title, type:"skills", groups:[{label, items}]} |
 *   {title, type:"entries", entries:[{left, leftRight, sub, subRight, bullets}]} |
 *   {title, type:"list", items}> }}
 */
export function buildTemplate(cv) {
  const contact = cv.contact.filter((c) => c.trim());
  const links = contact.filter(isUrl).map(cleanUrl);
  const details = contact.filter((c) => !isUrl(c));

  const sections = [];
  if (cv.summary.trim()) sections.push({ title: "Professional Summary", type: "paragraph", text: cv.summary.trim() });

  if (cv.skills.length) {
    const tech = cv.skills.filter((s) => TECH_GROUPS.has(getSkill(s)?.category)).length;
    sections.push({
      title: tech >= cv.skills.length / 2 ? "Technical Skills" : "Skills",
      type: "skills",
      groups: groupSkills(cv.skills),
    });
  }

  const exp = cv.experience.filter((e) => e.title || e.company);
  if (exp.length) {
    sections.push({
      title: "Professional Experience",
      type: "entries",
      entries: exp.map((e) => ({
        left: e.company || e.title,
        leftRight: e.location,
        sub: e.company ? e.title : "",
        subRight: e.dates,
        bullets: e.bullets.filter((b) => !b.hidden && b.text.trim()).map((b) => b.text.trim()),
      })),
    });
  }

  const extras = cv.extras
    .map((x) => ({ ...x, items: x.items.filter((s) => s.trim()) }))
    .filter((x) => x.items.length);
  const placeOf = (x) => PLACEMENT.find(([re]) => re.test(x.heading || ""))?.[1] || "end";
  const listSection = (x) => ({ title: x.heading || "Additional", type: "list", items: x.items });

  sections.push(...extras.filter((x) => placeOf(x) === "afterExperience").map(listSection));

  const edu = cv.education.filter((e) => e.degree || e.school);
  if (edu.length) {
    sections.push({
      title: "Education",
      type: "entries",
      entries: edu.map((e) => ({
        left: e.school || e.degree,
        leftRight: e.location,
        sub: e.school ? e.degree : "",
        subRight: e.dates,
        bullets: e.details.filter((d) => d.trim()),
      })),
    });
  }

  sections.push(...extras.filter((x) => placeOf(x) === "afterEducation").map(listSection));
  sections.push(...extras.filter((x) => placeOf(x) === "end").map(listSection));

  return {
    name: cv.name.trim() || "Your Name",
    headline: cv.headline.trim().toUpperCase(),
    contactLine: details.join("  |  "),
    linksLine: links.join("  |  "),
    sections,
  };
}
