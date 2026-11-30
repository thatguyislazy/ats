// POST /api/tailor — the "AI polish" step of the agent loop.
// Receives only bullet text, the job title and target keywords (never the
// candidate's contact details) and returns rewritten bullets as JSON.
// The browser then fact-checks every rewrite before showing it.
import { completeWithFallback, configuredProviders, parseJsonReply } from "./_lib/llm.js";
import { clientIp, takeToken } from "./_lib/ratelimit.js";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

const MAX_BULLETS = 12;
const MAX_BULLET_CHARS = 400;

export function GET() {
  return json({ available: configuredProviders().length > 0 });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const jobTitle = String(body?.jobTitle || "").slice(0, 120);
  const keywords = (Array.isArray(body?.keywords) ? body.keywords : [])
    .map((k) => String(k).slice(0, 60))
    .slice(0, 25);
  const bullets = (Array.isArray(body?.bullets) ? body.bullets : [])
    .slice(0, MAX_BULLETS)
    .map((b) => ({
      id: String(b?.id ?? ""),
      text: String(b?.text ?? "").slice(0, MAX_BULLET_CHARS),
      // feedback from the previous attempt's fact check (agent retry)
      rejected: b?.rejected ? String(b.rejected).slice(0, 300) : undefined,
    }))
    .filter((b) => b.id && b.text.trim());

  if (!bullets.length) return json({ error: "No bullets to rewrite" }, 400);
  if (!configuredProviders().length) return json({ error: "AI polish is not configured" }, 503);

  const quota = await takeToken(clientIp(request));
  if (!quota.allowed) {
    return json({ error: `Daily AI polish limit reached (${quota.limit}/day). The free optimizer still works.` }, 429);
  }

  const system = `You improve CV bullet points for a specific job while staying 100% truthful.
Rules:
- Use ONLY facts present in the original bullet. Never add numbers, percentages, money, dates, company names, tools, certifications or results that are not in it.
- Start with a strong past-tense action verb. Keep each bullet under 30 words.
- Where the original bullet genuinely describes it, use the exact wording of the target keywords so an ATS can match them. If a keyword does not fit the facts, leave it out.
- If a bullet is already strong, return it with minimal changes.
- If a bullet has a "rejected" note, your previous rewrite broke the rules for that reason: fix it.
Reply with JSON only: {"rewrites":[{"id":"...","text":"..."}]}`;

  const user = JSON.stringify({ jobTitle, targetKeywords: keywords, bullets });

  try {
    const { provider, text } = await completeWithFallback([
      { role: "system", content: system },
      { role: "user", content: user },
    ]);
    const parsed = parseJsonReply(text);
    const ids = new Set(bullets.map((b) => b.id));
    const rewrites = (parsed?.rewrites || [])
      .filter((r) => ids.has(String(r?.id)) && typeof r?.text === "string")
      .map((r) => ({ id: String(r.id), text: r.text.trim().slice(0, MAX_BULLET_CHARS) }));
    return json({ provider, rewrites, remaining: quota.remaining });
  } catch (err) {
    console.error("[tailor]", err.message); // provider details stay in the server logs
    return json({ error: "AI polish is unavailable right now. Everything else still works. Try again later." }, err.status || 502);
  }
}
