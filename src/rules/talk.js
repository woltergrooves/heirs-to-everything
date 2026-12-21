// Talking to people in a place you can walk around in. Their words are in content/places/<place>/place.js.
import { rng } from './rng.js'
import { PLACES } from '../content/index.js'
import { fx, snap, diff } from './effects.js'
// you can listen to everyone, but only follow up one thing a turn
export function talk(s, place, who) {
  const p = PLACES[place]?.people?.[who], key = 'talk' + who; s.done ||= {}; if (!p || s.done[key]) return null; s.done[key] = 1
  const r = rng(s.rng), b = snap(s), x = p.says(s, r); if (!x) return null
  const used = !s.visit, change = used ? {} : x[1]; s.visit = 0; fx(s, change); if (change.flag === 'hint') s.flags.spyfound = 1; s.rng = r.state
  if (!s.met.includes('market')) s.met.push('market'); return { x: x[0], used, delta: diff(b, snap(s)) }
}
