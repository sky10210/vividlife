/**
 * Deterministic streams. Each named stream is independent, so adding a
 * checkpoint shuffle cannot change the life-event sequence.
 * Same seed + same stream name => same numbers, in every browser.
 */

export function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngFor(seed: string, stream: string): () => number {
  return mulberry32(fnv1a(`${seed}::${stream}`));
}

export function shuffle<T>(items: readonly T[], rand: () => number): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const swap = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = swap;
  }
  return copy;
}

/** Short classroom code, for example VL-7K2Q-91MD. Not a secret. */
export function certificateCode(payload: string): string {
  const hash = fnv1a(payload);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let value = hash;
  let body = "";
  for (let i = 0; i < 8; i += 1) {
    body += alphabet[value % alphabet.length];
    value = Math.floor(value / alphabet.length) + ((hash >>> (i % 16)) & 0xff);
  }
  return `VL-${body.slice(0, 4)}-${body.slice(4, 8)}`;
}
