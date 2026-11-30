// Free-tier LLM fallback chain. Every provider here speaks the OpenAI
// chat-completions format, so one call function covers all of them.
// Providers without a key in the environment are skipped.

const PROVIDERS = [
  {
    name: "gemini",
    keyEnv: "GEMINI_API_KEY",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    model: () => process.env.GEMINI_MODEL || "gemini-2.5-flash",
  },
  {
    name: "groq",
    keyEnv: "GROQ_API_KEY",
    url: "https://api.groq.com/openai/v1/chat/completions",
    model: () => process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
  },
  {
    name: "mimo",
    keyEnv: "MIMO_API_KEY",
    url: "https://token-plan-sgp.xiaomimimo.com/v1/chat/completions",
    model: () => process.env.MIMO_MODEL || "mimo-v2.5-pro",
  },
];

export function configuredProviders() {
  return PROVIDERS.filter((p) => process.env[p.keyEnv]).map((p) => p.name);
}

async function callProvider(p, messages, { timeoutMs = 25000 } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(p.url, {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env[p.keyEnv]}`,
      },
      body: JSON.stringify({
        model: p.model(),
        messages,
        temperature: 0.2,
        max_tokens: 2500,
      }),
    });
    if (!res.ok) throw new Error(`${p.name} HTTP ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (!text) throw new Error(`${p.name} returned no content`);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

/** Tries each configured provider in order; returns { provider, text }. */
export async function completeWithFallback(messages) {
  const errors = [];
  for (const p of PROVIDERS) {
    if (!process.env[p.keyEnv]) continue;
    try {
      const text = await callProvider(p, messages);
      return { provider: p.name, text };
    } catch (err) {
      errors.push(err.message);
    }
  }
  const e = new Error(
    errors.length ? `All AI providers failed: ${errors.join("; ")}` : "No AI provider is configured"
  );
  e.status = errors.length ? 502 : 503;
  throw e;
}

/** Pulls the first JSON object/array out of a model reply (tolerates ```json fences). */
export function parseJsonReply(text) {
  const cleaned = text.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.search(/[[{]/);
  if (start === -1) throw new Error("No JSON in model reply");
  const open = cleaned[start];
  const close = open === "{" ? "}" : "]";
  const end = cleaned.lastIndexOf(close);
  return JSON.parse(cleaned.slice(start, end + 1));
}
