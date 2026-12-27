import { bank, units } from "./curriculum";
import type { Card } from "./spacing";
import { intervals } from "./spacing";
export { grade, type Card } from "./spacing";
export function restoreCards(
  input: Record<string, Card> | undefined,
  answers: number[][],
  now: number,
) {
  const result: Record<string, Card> = {};
  answers.forEach((row, k) =>
    row.forEach((v, j) => {
      if (!v) return;
      const id = units[k].id + "/" + j,
        card = input?.[id];
      result[id] =
        card &&
        Number.isFinite(card.due) &&
        Number.isInteger(card.level) &&
        card.level >= -1 &&
        card.level < intervals.length &&
        Number.isInteger(card.misses) &&
        Number.isInteger(card.attempts)
          ? card
          : { due: now, level: -1, attempts: 1, misses: v < 0 ? 1 : 0 };
    }),
  );
  return result;
}
// 字符二元组的 TF-IDF 向量适用于没有分词器的中文短问题。
function terms(s: string) {
  const tokens = s.toLowerCase().match(/[a-z]+|[\u4e00-\u9fff]{2,}/g) ?? [];
  return tokens.flatMap((w) =>
    /^[a-z]/.test(w)
      ? [w]
      : Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2)),
  );
}
const docs = bank.flatMap((qs, k) =>
  qs.map(([question, answer, , , explain], j) => ({
    k,
    j,
    words: terms(
      [question, answer, explain, units[k].name, units[k].en].join(" "),
    ),
  })),
);
const df = new Map<string, number>();
for (const doc of docs)
  for (const w of new Set(doc.words)) df.set(w, (df.get(w) ?? 0) + 1);
function vector(words: string[]) {
  const vec = new Map<string, number>();
  for (const w of words)
    if (df.has(w))
      vec.set(w, (vec.get(w) || 0) + Math.log(1 + docs.length / df.get(w)!));
  const len = Math.hypot(...vec.values()) || 1;
  for (const [w, v] of vec) vec.set(w, v / len);
  return vec;
}
const corpus = docs.map((d) => ({ ...d, v: vector(d.words) }));
export function nearest(text: string, k: number, j: number) {
  const v = vector(terms(text));
  const ranked = corpus
    .map((d) => ({
      ...d,
      score:
        [...v].reduce((s, [w, n]) => s + n * (d.v.get(w) ?? 0), 0) +
        (d.k === k ? 0.025 : 0),
    }))
    .sort((a, b) => b.score - a.score);
  return ranked[0].score > 0.08 ? ranked[0] : { k, j, score: 0 };
}
