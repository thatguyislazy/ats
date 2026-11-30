import { useEffect, useState } from "react";

/** Like count, read through the server so the JSONBin key stays private. */
export function useLikes() {
  const [likes, setLikes] = useState(null);
  useEffect(() => {
    fetch("/api/like").then((r) => r.json()).then((d) => setLikes(Number(d.likes) || 0)).catch(() => setLikes(0));
  }, []);
  return [likes, setLikes];
}
