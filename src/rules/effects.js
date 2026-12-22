// The one place where numbers change. Scenes and actions describe what happens: fx(s, { gold: -5, unrest: { flanders: 3 } }).
import { trait, skill } from '../content/words.js'
import { LANDS } from '../content/lands.js'
import { birth, raise, marry, children } from './family.js'
export { trait, skill }
export const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, Math.round(n)))
export const age = (s, k) => s.year - s.people[k].born
// lands you rule yourself. A land with `by` belongs to the house, but a relative rules it
export const held = s => Object.keys(s.lands).filter(k => s.lands[k].own && !s.lands[k].by)
export const cap = l => LANDS[l]?.name || l
export const chronicle = (s, x, own = 1) => s.chron.push({ y: s.year, x, own })
export const learn = (s, f) => { if (f && !s.facts.includes(f)) s.facts.push(f) }
export function die(s, k) {
  const p = s.people[k]; if (!p?.alive) return; p.alive = 0; p.died = s.year
  // his land goes to his own children, and otherwise comes back to you
  for (const [l, L] of Object.entries(s.lands)) if (L.by === k) { const c = children(s, k).filter(c => s.people[c].alive).sort((a, b) => (s.people[b].sex === 'm') - (s.people[a].sex === 'm'))[0]; L.cold = 0; if (c && c !== s.ruler) { L.by = c; s.people[c].op = Math.min(s.people[c].op, 25); s.news.push(`${s.people[c].name} now rules ${cap(l)}.`) } else { delete L.by; if (L.own && k !== s.ruler) s.news.push(`${cap(l)} came back to you.`) } }
}
export function fx(s, e) {
  for (const k of ['gold', 'supplies', 'soldiers', 'authority']) if (e[k]) { let d = e[k]; if (k === 'authority' && d < 0 && s.motto === 'oath') d *= 1.15; s.res[k] = clamp(s.res[k] + d, 0, 200) }
  if (e.unrest) for (const [k, v] of Object.entries(e.unrest)) for (const l of k === 'all' ? held(s) : [k]) if (s.lands[l]?.own) s.lands[l].unrest = clamp(s.lands[l].unrest + (v > 0 && s.heirlooms.includes('keys') ? v * .7 : v))
  if (e.rel) for (const [k, v] of Object.entries(e.rel)) s.rel[k] = clamp((s.rel[k] || 0) + v, -100, 100)
  if (e.op) for (const [k, v] of Object.entries(e.op)) if (s.people[k]) s.people[k].op = clamp(s.people[k].op + v, -100, 100)
  if (e.claim) s.claim = clamp(s.claim + e.claim); if (e.ghent && s.ghent.revolt) s.ghent.strength = clamp(s.ghent.strength + e.ghent); if (e.rival) s.rival.power = clamp(s.rival.power + e.rival)
  for (const m of [e.mem, e.mem2]) if (m) s.memories.push({ who: m[0], x: m[1], w: m[2], y: s.year })
  if (e.flag) s.flags[e.flag] = 1; if (e.set) Object.assign(s, e.set); if (e.set2) Object.assign(s.rival, e.set2); if (e.level) s.lands[e.level].level++
  if (e.limburg) s.limburg = 1; if (e.chron) chronicle(s, e.chron); if (e.facts) for (const f of e.facts) learn(s, f)
  if (e.ghentEnd) { s.ghent.revolt = 0; s.ghent.siege = 0; s.ghent.ended = s.year } if (e.war) s.war = { score: 0, rounds: 0, ...e.war }
  if (e.born) birth(s, { id: e.born[0], name: e.born[1], sex: e.born[2], dad: e.born[3] || s.ruler })
  if (e.wed) for (const [a, b] of e.wed) marry(s, a, b); if (e.raise) raise(s, ...e.raise)
  if (e.sk) for (const [k, x] of Object.entries(e.sk)) for (const n in x) if (s.people[k]?.sk) s.people[k].sk[n] = clamp(s.people[k].sk[n] + x[n], 0, 10)
  if (e.life) for (const [k, t] of Object.entries(e.life)) if (s.people[k]?.traits) s.people[k].traits.life = t
  if (e.promise) { const [k, l] = e.promise; s.will.lands[l] = k; s.will.sealed = s.year } if (e.land) { const [k, l] = e.land; s.lands[l].by = k; s.lands[l].cold = 0; delete s.will.lands[l] }
  if (e.kill) die(s, e.kill); if (e.lose) { s.lands[e.lose].own = 0; delete s.lands[e.lose].by; s.lands[e.lose].unrest = 20 } if (e.doom) s.doom = 1; if (e.illEnd) s.ill = 0
}
// a picture of the numbers before and after, to show the player what changed
export const snap = s => ({ ...s.res, claim: s.claim, ghent: s.ghent.strength, rival: s.rival.power, france: s.rel.france, england: s.rel.england, unrest: held(s).reduce((n, k) => n + s.lands[k].unrest, 0) / Math.max(1, held(s).length) })
export const diff = (a, b) => Object.fromEntries(Object.keys(a).map(k => [k, Math.round(b[k] - a[k])]).filter(x => x[1]))
