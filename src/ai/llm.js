// On-device language model: MiniLM-L6 sentence embeddings (~23 MB, int8) via transformers.js on WebAssembly.
// It understands reworded questions and maps them to a known question, so every answer stays grounded
// in the R-Process data or FAQ – the model never writes facts of its own.
const LIB = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1";
const MODEL = "Xenova/all-MiniLM-L6-v2";
let embed = null;
let loading = null;
let bankVecs = null;
let bankRef = null;

export const llmReady = () => !!embed;

export function loadLLM(onProgress) {
  if (embed) return Promise.resolve(embed);
  if (loading) return loading;
  loading = (async () => {
    const { pipeline, env } = await import(/* @vite-ignore */ LIB);
    env.allowLocalModels = false;
    const files = {};
    embed = await pipeline("feature-extraction", MODEL, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (p) => {
        if (p.status === "progress" && p.total) files[p.file] = [p.loaded, p.total];
        const v = Object.values(files);
        const total = v.reduce((a, x) => a + x[1], 0);
        onProgress?.(total ? Math.round((v.reduce((a, x) => a + x[0], 0) / total) * 100) : 0);
      },
    });
    return embed;
  })().catch((e) => { loading = null; throw e; });
  return loading;
}

const vecs = async (texts) => (await embed(texts, { pooling: "mean", normalize: true })).tolist();
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

// bank: [{ text, canonical }] – returns the closest entry and its cosine similarity
export async function semanticMatch(question, bank) {
  if (!embed) throw new Error("Model not loaded");
  if (bankRef !== bank) { bankVecs = await vecs(bank.map((b) => b.text)); bankRef = bank; }
  const [q] = await vecs([question]);
  let best = { score: -1 };
  bankVecs.forEach((v, i) => { const s = dot(q, v); if (s > best.score) best = { score: s, item: bank[i] }; });
  return best;
}
