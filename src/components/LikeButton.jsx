import { useState } from "react";

function readLiked() {
  try { return localStorage.getItem("ats_liked") === "true"; } catch { return false; }
}

export default function LikeButton({ likes, setLikes }) {
  const [liked, setLiked] = useState(readLiked);
  const [busy, setBusy] = useState(false);

  const like = async () => {
    if (liked || busy) return;
    setBusy(true);
    setLiked(true);
    setLikes((n) => (n ?? 0) + 1);
    try { localStorage.setItem("ats_liked", "true"); } catch { /* private mode */ }
    try {
      const r = await fetch("/api/like", { method: "POST" });
      const d = await r.json();
      if (r.ok && Number.isFinite(d.likes)) setLikes(d.likes);
    } catch {
      /* keep the optimistic count */
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-ink-200 pt-5 text-sm text-ink-600">
      {liked ? (
        <span>Thanks. Glad it helped.</span>
      ) : (
        <>
          <span>Did this help?</span>
          <button type="button" onClick={like} disabled={busy} className="btn-secondary px-3 py-1.5">Yes, it helped</button>
        </>
      )}
      {likes > 0 && <span className="font-mono text-[12px] tabular-nums text-ink-400">{likes.toLocaleString()} people said so</span>}
    </div>
  );
}
