// Meaning-based matching that runs entirely in the browser (Transformers.js).
// The ~25 MB model downloads once from Hugging Face and is cached by the browser.
// Nothing from the CV is sent anywhere. If loading fails, the app simply keeps
// using keyword matching.
//
// Transformers.js is loaded from a CDN at runtime rather than installed from npm:
// the npm package pulls in onnxruntime-node, whose install step downloads large
// CUDA binaries on Linux and breaks the Vercel build. The browser never needs it.

const TRANSFORMERS_URL = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";
const MODEL = "Xenova/all-MiniLM-L6-v2";
let extractorPromise = null;

function loadExtractor(onProgress) {
  if (!extractorPromise) {
    extractorPromise = import(/* @vite-ignore */ TRANSFORMERS_URL)
      .then(({ pipeline, env }) => {
        env.allowLocalModels = false;
        return pipeline("feature-extraction", MODEL, {
          dtype: "q8",
          progress_callback: (p) => {
            if (p.status === "progress" && p.total) onProgress?.(Math.round((p.loaded / p.total) * 100));
          },
        });
      })
      .catch((err) => {
        extractorPromise = null;
        throw err;
      });
  }
  return extractorPromise;
}

async function embed(extractor, texts) {
  const out = [];
  for (let i = 0; i < texts.length; i += 16) {
    const t = await extractor(texts.slice(i, i + 16), { pooling: "mean", normalize: true });
    out.push(...t.tolist());
  }
  return out;
}

const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const scale = (sim) => Math.max(0, Math.min(1, (sim - 0.2) / 0.45));

function requirementSentences(jd) {
  return jd
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[\s•●▪\-*–\d.)]+/, "").trim())
    .filter((s) => s.split(/\s+/).length >= 4)
    .slice(0, 60);
}

/**
 * @returns {Promise<{ bulletSim: Map<string, number>, related: Set<string> }>}
 *   bulletSim: how close each bullet is in meaning to the job's requirements (0..1)
 *   related:   missing keywords whose meaning is already covered by a bullet
 */
export async function semanticSignals(cv, jd, missingKeywords, onProgress) {
  const extractor = await loadExtractor(onProgress);
  const bullets = cv.experience.flatMap((e) => e.bullets);
  const reqs = requirementSentences(jd);
  if (!bullets.length || !reqs.length) return { bulletSim: new Map(), related: new Set() };

  const kwTerms = missingKeywords.filter((k) => k.kind !== "title").map((k) => k.term).slice(0, 25);
  const vectors = await embed(extractor, [...bullets.map((b) => b.text), ...reqs, ...kwTerms]);
  const bVec = vectors.slice(0, bullets.length);
  const rVec = vectors.slice(bullets.length, bullets.length + reqs.length);
  const kVec = vectors.slice(bullets.length + reqs.length);

  const bulletSim = new Map();
  bullets.forEach((b, i) => bulletSim.set(b.id, scale(Math.max(...rVec.map((r) => dot(bVec[i], r))))));

  const related = new Set();
  kwTerms.forEach((term, i) => {
    if (Math.max(...bVec.map((v) => dot(v, kVec[i]))) >= 0.5) related.add(term);
  });
  return { bulletSim, related };
}
