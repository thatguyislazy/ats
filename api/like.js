// GET /api/like  -> { likes }
// POST /api/like -> increments and returns { likes }
// The JSONBin master key stays on the server.

const BIN_URL = () => `https://api.jsonbin.io/v3/b/${process.env.JSONBIN_BIN_ID}`;

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

async function readLikes() {
  const res = await fetch(`${BIN_URL()}/latest`, {
    headers: { "X-Master-Key": process.env.JSONBIN_API_KEY, "X-Bin-Meta": "false" },
  });
  if (!res.ok) throw new Error(`JSONBin ${res.status}`);
  const data = await res.json();
  return Number(data?.likes ?? data?.record?.likes ?? 0);
}

const configured = () => process.env.JSONBIN_BIN_ID && process.env.JSONBIN_API_KEY;

export async function GET() {
  if (!configured()) return json({ likes: 0 });
  try {
    return json({ likes: await readLikes() });
  } catch {
    return json({ likes: 0 });
  }
}

export async function POST() {
  if (!configured()) return json({ error: "Likes not configured" }, 503);
  try {
    const likes = (await readLikes()) + 1;
    const res = await fetch(BIN_URL(), {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-Master-Key": process.env.JSONBIN_API_KEY },
      body: JSON.stringify({ likes }),
    });
    if (!res.ok) throw new Error(`JSONBin ${res.status}`);
    return json({ likes });
  } catch (err) {
    return json({ error: err.message }, 502);
  }
}
