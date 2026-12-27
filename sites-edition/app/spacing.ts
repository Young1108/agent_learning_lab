export const intervals = [1, 3, 7, 14, 30, 60];
export type Card = {
  due: number;
  level: number;
  misses: number;
  attempts: number;
};
export const day = 86400000;
export function grade(prev: Card | undefined, ok: boolean, now: number): Card {
  const attempts = (prev?.attempts ?? 0) + 1,
    misses = (prev?.misses ?? 0) + Number(!ok);
  if (!ok) return { level: -1, due: now + 600000, misses, attempts };
  if (prev && prev.level >= 0 && now < prev.due) return { ...prev, attempts };
  const level = Math.min((prev?.level ?? -1) + 1, intervals.length - 1);
  return { level, due: now + day * intervals[level], misses, attempts };
}
