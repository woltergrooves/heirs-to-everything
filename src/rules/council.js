// Answering the people who come to the council.
import { rng } from './rng.js'
import { sceneById } from '../content/index.js'
import { fx, snap, diff } from './effects.js'
import { succeed } from './house.js'
import { seenKey } from './turn.js'
// the steward can be replaced; the scenes keep up
export const named = (s, t) => { t = t.replace(/\bOdet\b/g, s.people.steward.name); return s.people[s.ruler].sex === 'f' ? t.replace(/\bmy lord\b/g, 'my lady').replace(/\bMy lord\b/g, 'My lady') : t }
export function choose(s, i, n) {
  const c = s.council[i]; if (!c || c.pick !== null || s.phase !== 'council') return null
  const e = sceneById[c.id], ch = e.c[n]; if (!ch || (ch.if && !ch.if(s, c.as))) return null
  const r = rng(s.rng); const before = snap(s); c.out = named(s, ch.do(s, r, x => fx(s, x), c.as)); c.pick = n; if (e.once || e.must) s.seen.push(seenKey(e, c.as)); if (!s.met.includes(c.who)) s.met.push(c.who); s.rng = r.state; c.delta = diff(before, snap(s))
  for (const o of s.council) if (o.pick === null) o.choices.forEach((x, k) => { const q = sceneById[o.id].c[k]; x.ok = !q.if || !!q.if(s, o.as) })
  // what the first scene settled can make the second one pointless
  s.council = s.council.filter(o => o.pick !== null || s.turn === 1 || ((o.who === 'steward' || s.people[o.who]?.alive) && o.who !== s.ruler && Object.values(o.as || {}).every(k => !s.people[k] || s.people[k].alive) && (sceneById[o.id].must || sceneById[o.id].when || (() => true))(s)))
  if (s.doom) { const q = rng(s.rng); s.council = s.council.filter(o => o.pick !== null); s.pendingEnd = 1; s.rng = q.state }
  else if (s.council.every(x => x.pick !== null)) s.phase = 'act'
  return c
}
// a death during the council is played out once the player has read the scene
export function afterScene(s) { if (s.pendingEnd) { s.pendingEnd = 0; const r = rng(s.rng); succeed(s, r, 'killed'); s.rng = r.state } }
