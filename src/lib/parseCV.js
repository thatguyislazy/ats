// Rule-based CV parser: raw text → structured sections.
// It won't be perfect on unusual layouts, so the UI lets the user fix the result.

let seq = 0;
// Unique across reloads too, so ids in a saved draft never collide with new ones
export const uid = (p = "id") => `${p}${++seq}${Math.random().toString(36).slice(2, 6)}`;

const HEADINGS = {
  summary: ["summary", "professional summary", "profile", "professional profile", "about me", "about",
    "objective", "career objective", "personal statement", "career summary", "executive summary", "overview"],
  experience: ["experience", "work experience", "professional experience", "employment history", "employment",
    "work history", "career history", "relevant experience", "experience summary", "internships", "internship",
    "work", "professional background"],
  education: ["education", "academic background", "education and training", "education & training",
    "academic qualifications", "qualifications", "academics", "educational background"],
  skills: ["skills", "technical skills", "core competencies", "key skills", "competencies", "skills and tools",
    "skills & tools", "technologies", "tools", "tech stack", "skills and abilities", "areas of expertise",
    "expertise", "core skills", "skill set", "skillset", "technical proficiencies", "skills & interests"],
  projects: ["projects", "personal projects", "key projects", "selected projects", "academic projects"],
  certifications: ["certifications", "certificates", "licenses", "licenses and certifications",
    "licenses & certifications", "certifications and training", "courses", "training", "professional development"],
  awards: ["awards", "honors", "honours", "achievements", "awards and achievements", "awards & honors",
    "accomplishments", "key achievements"],
  volunteer: ["volunteer", "volunteering", "volunteer experience", "community involvement", "leadership",
    "leadership experience", "extracurricular activities", "activities"],
  languages: ["languages", "language skills"],
  publications: ["publications", "research"],
  interests: ["interests", "hobbies", "hobbies and interests"],
  references: ["references", "referees"],
};

const EXTRA_TITLES = {
  projects: "Projects", certifications: "Certifications", awards: "Awards", volunteer: "Leadership & Activities",
  languages: "Languages", publications: "Publications", interests: "Interests",
};

const HEADING_LOOKUP = new Map(
  Object.entries(HEADINGS).flatMap(([key, list]) => list.map((h) => [h, key]))
);

const BULLET_RE = /^\s*(?:[•●▪◦‣∙·○■□➢➤►✓✔\-–*]|\d{1,2}[.)])\s+/;
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE = `(?:${MONTH}\\s*,?\\s*\\d{4}|\\d{1,2}[/.]\\d{4}|\\d{4})`;
const RANGE_RE = new RegExp(
  `(${DATE})\\s*(?:–|—|-|to|until|~)\\s*(${DATE}|present|current|now|today|ongoing|date)`, "i"
);
const SINGLE_DATE_RE = new RegExp(`(?:${MONTH}\\s*,?\\s*\\d{4}|(?:19|20)\\d{2})`, "i");
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/;
const URL_RE = /(?:https?:\/\/|www\.)\S+|(?:linkedin\.com|github\.com|behance\.net|dribbble\.com)\/\S+/i;
const DEGREE_RE = /\b(bachelor|master|b\.?sc|m\.?sc|b\.?s\.?|m\.?s\.?|b\.?a\.?|m\.?a\.?|mba|ph\.?d|doctor|diploma|associate|certificate|high school|senior high|secondary|bs[a-z]{0,3}|ab|degree|major|minor|gpa)\b/i;
const SCHOOL_RE = /\b(university|college|institute|school|academy|polytechnic|universidad|politecnico|ateneo)\b/i;

const clean = (s) => s.replace(/\s+/g, " ").trim();
const stripBullet = (s) => clean(s.replace(BULLET_RE, ""));

function headingKey(line) {
  const t = line.trim();
  if (t.length > 45 || BULLET_RE.test(t)) return null;
  const norm = t.toLowerCase().replace(/[:|_*#]+/g, "").replace(/\s+/g, " ").trim();
  if (HEADING_LOOKUP.has(norm)) return HEADING_LOOKUP.get(norm);
  const letters = t.replace(/[^A-Za-z]/g, "");
  const words = norm.split(" ");
  // Unknown ALL-CAPS short line → treat as a custom section heading
  if (letters.length >= 4 && letters === letters.toUpperCase() && words.length <= 4 && !/\d/.test(t) &&
      !EMAIL_RE.test(t)) {
    for (const [h, key] of HEADING_LOOKUP) if (norm.startsWith(h + " ") || norm.endsWith(" " + h)) return key;
    return `custom:${titleCase(norm)}`;
  }
  return null;
}

function titleCase(s) {
  return s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
}

const isContactLine = (l) => EMAIL_RE.test(l) || URL_RE.test(l) || (PHONE_RE.test(l) && l.replace(/[^\d]/g, "").length >= 8 && l.length < 60);

function splitContact(line) {
  return line
    .split(/\s*[|•·●▪]\s*|\s{2,}|\s+[-–]\s+/)
    .map(clean)
    .filter(Boolean);
}

/** Finds a date range (or a single date) in a line; returns { dates, rest }. */
export function pullDates(line) {
  const m = line.match(RANGE_RE);
  if (m) {
    const dates = `${titleCase(m[1])} – ${titleCase(m[2])}`.replace(/\s+/g, " ");
    return { dates, rest: clean(line.replace(m[0], " ").replace(/[|,–—-]\s*$|^\s*[|,–—-]/g, "")) };
  }
  const s = line.match(SINGLE_DATE_RE);
  if (s && line.length < 70) {
    return { dates: titleCase(s[0]), rest: clean(line.replace(s[0], " ").replace(/[|,–—-]\s*$|^\s*[|,–—-]/g, "")) };
  }
  return { dates: "", rest: line };
}

function splitTitleCompany(text) {
  const t = clean(text.replace(/^[|,–—-]+|[|,–—-]+$/g, ""));
  const at = t.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  if (at) return [at[1], at[2]];
  const parts = t.split(/\s*(?:\||–|—|\s-\s|,\s)\s*/).map(clean).filter(Boolean);
  return parts.length > 1 ? [parts[0], parts.slice(1).join(", ")] : [t, ""];
}

function parseExperience(lines) {
  const entries = [];
  let cur = null;
  const newEntry = () => {
    cur = { id: uid("exp"), title: "", company: "", location: "", dates: "", bullets: [] };
    entries.push(cur);
    return cur;
  };
  const addHeaderText = (text) => {
    if (!text) return;
    if (!cur.title) {
      const [a, b] = splitTitleCompany(text);
      cur.title = a;
      if (b && !cur.company) cur.company = b;
    } else if (!cur.company) cur.company = text;
    else if (!cur.location) cur.location = text;
    else cur.company += `, ${text}`;
  };

  for (const raw of lines) {
    const line = clean(raw);
    if (BULLET_RE.test(raw)) {
      if (!cur) newEntry();
      cur.bullets.push({ id: uid("b"), text: stripBullet(raw) });
      continue;
    }
    const { dates, rest } = pullDates(line);
    const looksLikeSentence = line.length > 70 || /[.;]$/.test(line);

    if (dates && !looksLikeSentence) {
      if (!cur || cur.bullets.length || cur.dates) newEntry();
      cur.dates = dates;
      addHeaderText(rest);
      continue;
    }
    if (cur && cur.bullets.length) {
      const last = cur.bullets[cur.bullets.length - 1];
      if (/^[a-z(&]/.test(line) || (!/[.!?]$/.test(last.text) && line.length > 40 && !looksLikeSentence)) {
        last.text = clean(`${last.text} ${line}`);
      } else if (looksLikeSentence) {
        cur.bullets.push({ id: uid("b"), text: line });
      } else {
        newEntry();
        addHeaderText(line);
      }
      continue;
    }
    if (!cur) newEntry();
    if (looksLikeSentence && cur.title) cur.bullets.push({ id: uid("b"), text: line });
    else addHeaderText(line);
  }
  // Harvard layout puts the company first: swap when the "title" is clearly an organisation
  const ORG = /\b(inc|corp|corporation|ltd|llc|plc|gmbh|co|company|group|studio|agency|bank|university|college|hospital|labs?|technologies|solutions|services|holdings|foundation)\b\.?/i;
  const ROLE = /\b(engineer|developer|manager|designer|analyst|assistant|intern|lead|director|specialist|consultant|officer|coordinator|associate|representative|administrator|architect|scientist|teacher|nurse|accountant|executive|head|supervisor|technician|writer|editor|agent|clerk)\b/i;
  for (const e of entries) {
    if (e.company && ((ORG.test(e.title) && !ORG.test(e.company)) || (ROLE.test(e.company) && !ROLE.test(e.title)))) {
      [e.title, e.company] = [e.company, e.title];
    }
  }
  return entries.filter((e) => e.title || e.bullets.length);
}

function parseEducation(lines) {
  const entries = [];
  let cur = null;
  const newEntry = () => {
    cur = { id: uid("edu"), degree: "", school: "", location: "", dates: "", details: [] };
    entries.push(cur);
  };
  for (const raw of lines) {
    const line = clean(raw);
    const { dates, rest } = pullDates(line);
    const isSchool = SCHOOL_RE.test(rest);
    const isDegree = DEGREE_RE.test(rest) && !/^gpa\b/i.test(rest);
    const isBullet = BULLET_RE.test(raw);

    const startsNew = !cur || (isSchool && cur.school) || (isDegree && cur.degree && !isSchool && cur.details.length);
    if (!isBullet && (isSchool || isDegree) && startsNew) newEntry();
    if (!cur) newEntry();
    if (dates && !cur.dates) cur.dates = dates;
    const text = dates ? rest : line;
    if (!text) continue;

    if (isBullet || (/gpa|honou?rs|relevant|thesis|cum laude|dean/i.test(text) && cur.degree)) {
      cur.details.push(stripBullet(text));
    } else if (isSchool && !cur.school) {
      const [a, b] = splitTitleCompany(text);
      if (DEGREE_RE.test(a) && !SCHOOL_RE.test(a)) { cur.degree ||= a; cur.school = b; }
      else { cur.school = a; if (b) (DEGREE_RE.test(b) ? (cur.degree ||= b) : (cur.location ||= b)); }
    } else if (!cur.degree) cur.degree = text;
    else if (!cur.school) cur.school = text;
    else if (!cur.location && text.length < 40) cur.location = text;
    else cur.details.push(text);
  }
  return entries.filter((e) => e.degree || e.school);
}

function parseSkills(lines) {
  const out = [];
  for (const raw of lines) {
    const line = stripBullet(raw).replace(/^[^:]{2,30}:\s*/, ""); // drop "Languages:" style labels
    for (const part of line.split(/\s*[,;|•·●▪/]\s*|\s{2,}/)) {
      const s = clean(part.replace(/\.$/, ""));
      if (s && s.length <= 50 && !out.some((x) => x.toLowerCase() === s.toLowerCase())) out.push(s);
    }
  }
  return out;
}

function parseList(lines) {
  const items = [];
  for (const raw of lines) {
    const line = clean(raw);
    if (BULLET_RE.test(raw) || !items.length || /^[A-Z0-9]/.test(line)) items.push(stripBullet(raw));
    else items[items.length - 1] = clean(`${items[items.length - 1]} ${line}`);
  }
  return items.filter(Boolean);
}

export function emptyCV() {
  return { name: "", headline: "", contact: [], summary: "", experience: [], education: [], skills: [], extras: [] };
}

/** Parses raw CV text into a structured object. */
export function parseCV(text) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\t/g, " ")).filter((l) => l.trim());
  const cv = emptyCV();

  // 1) Split into blocks by heading
  const blocks = [{ key: "header", lines: [] }];
  for (const line of lines) {
    let key = blocks.length === 1 && blocks[0].lines.length === 0 ? null : headingKey(line);
    // An unknown ALL-CAPS line near the top is a headline ("FRONTEND DEVELOPER"), not a section
    if (key?.startsWith("custom:") && blocks.length === 1 && !blocks[0].lines.some(isContactLine)) key = null;
    if (key) blocks.push({ key, lines: [] });
    else blocks[blocks.length - 1].lines.push(line);
  }

  // 2) Header: name, headline, contact details
  const header = blocks[0].lines;
  const headerLimit = blocks.length > 1 ? header.length : Math.min(header.length, 6);
  const headerOverflow = header.slice(headerLimit);
  for (const raw of header.slice(0, headerLimit)) {
    const line = clean(raw);
    if (!cv.name && !isContactLine(line) && line.split(" ").length <= 5 && !/\d/.test(line)) {
      cv.name = line;
    } else if (isContactLine(line)) {
      cv.contact.push(...splitContact(line));
    } else if (!cv.headline && line.length <= 70 && line.split(" ").length <= 9) {
      if (/^[\w\s.'-]+,\s*[\w\s.'-]+$/.test(line) && line.length < 40) cv.contact.push(line);
      else cv.headline = line;
    } else if (line.length < 40 && /,/.test(line)) {
      cv.contact.push(line);
    } else {
      cv.summary = clean(`${cv.summary} ${line}`);
    }
  }
  if (headerOverflow.length) cv.extras.push({ id: uid("x"), heading: "Other", items: parseList(headerOverflow) });

  // 3) Sections
  for (const block of blocks.slice(1)) {
    if (!block.lines.length) continue;
    const { key } = block;
    if (key === "summary") cv.summary = clean(`${cv.summary} ${block.lines.map(stripBullet).join(" ")}`);
    else if (key === "experience") cv.experience.push(...parseExperience(block.lines));
    else if (key === "education") cv.education.push(...parseEducation(block.lines));
    else if (key === "skills") {
      for (const s of parseSkills(block.lines)) if (!cv.skills.includes(s)) cv.skills.push(s);
    } else if (key === "references") continue;
    else {
      const heading = key.startsWith("custom:") ? key.slice(7) : EXTRA_TITLES[key];
      const existing = cv.extras.find((x) => x.heading === heading);
      const items = parseList(block.lines);
      if (existing) existing.items.push(...items);
      else cv.extras.push({ id: uid("x"), heading, items });
    }
  }

  cv.contact = [...new Set(cv.contact.map(clean))].filter((c) => c && c !== cv.name);
  return cv;
}

/** Flattens a structured CV back to text (used for scoring and fact checks). */
export function cvToText(cv) {
  return [
    cv.name, cv.headline, ...cv.contact, cv.summary,
    ...cv.experience.flatMap((e) => [e.title, e.company, e.location, e.dates, ...e.bullets.map((b) => b.text)]),
    ...cv.education.flatMap((e) => [e.degree, e.school, e.location, e.dates, ...e.details]),
    cv.skills.join(", "),
    ...cv.extras.flatMap((x) => [x.heading, ...x.items]),
  ].filter(Boolean).join("\n");
}
