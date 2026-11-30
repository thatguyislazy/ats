// Per-visitor daily limit so one person can't burn the shared free AI quota.
// Uses Upstash Redis (free tier) when configured; otherwise falls back to an
// in-memory counter, which only holds per warm server instance (best effort).

const memory = new Map();

function dayKey(ip) {
  return `ats:tailor:${new Date().toISOString().slice(0, 10)}:${ip}`;
}

export function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for");
  return (fwd ? fwd.split(",")[0] : request.headers.get("x-real-ip") || "local").trim();
}

/** Returns { allowed, remaining, limit }. */
export async function takeToken(ip) {
  const limit = Number(process.env.DAILY_AI_LIMIT || 5);
  const key = dayKey(ip);
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  let count;
  if (url && token) {
    const res = await fetch(`${url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, "90000"],
      ]),
    });
    const data = await res.json();
    count = Number(data?.[0]?.result ?? 0);
  } else {
    count = (memory.get(key) || 0) + 1;
    memory.set(key, count);
    if (memory.size > 5000) memory.clear();
  }

  return { allowed: count <= limit, remaining: Math.max(0, limit - count), limit };
}
