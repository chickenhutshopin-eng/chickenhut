import "server-only";

/*
 * Simple in-memory rate limiting. On serverless each instance keeps its own
 * counts, so this slows down abuse rather than blocking it perfectly.
 */
const g = globalThis as unknown as { __hutHits?: Map<string, number[]> };
const hits: Map<string, number[]> = (g.__hutHits ??= new Map());

/**
 * true if `key` has made fewer than `max` calls in the last `windowMs`.
 * With record = false it only checks (use `hit` later to count, e.g. on success).
 */
export function allow(key: string, max: number, windowMs: number, record = true) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  if (!record) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

export function hit(key: string) {
  hits.set(key, [...(hits.get(key) ?? []), Date.now()]);
}
