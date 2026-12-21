// Small seeded generator whose whole state is one number, so a saved run never rerolls.
export function rng(state) {
  let s = state >>> 0
  const next = () => { s = s + 0x6d2b79f5 >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  return { next, int: (a, b) => a + Math.floor(next() * (b - a + 1)), chance: p => next() < p, pick: a => a[Math.floor(next() * a.length)], weighted(list, w) { const t = list.reduce((n, x) => n + w(x), 0); let k = next() * t; for (const x of list) { k -= w(x); if (k <= 0) return x } return list[list.length - 1] }, get state() { return s } }
}
