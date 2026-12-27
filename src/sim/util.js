// Small helpers, and the seeded dice every rule uses.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const cap = (s) => String(s || "").replace(/^./, (c) => c.toUpperCase());

export const and = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]);

export const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const rnd = (S) => {
  S.r = (S.r + 0x6d2b79f5) | 0;
  let t = Math.imul(S.r ^ (S.r >>> 15), 1 | S.r);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const pick = (S, a) => a[(rnd(S) * a.length) | 0];

export const at3 = (f) => [f(0), f(1), f(2)];
