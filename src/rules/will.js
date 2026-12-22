// The will: who comes after you, who gets a land of his own, and what everyone does on the day you die.
import { TEACHERS } from '../content/teachers.js'
import { LANDS } from '../content/lands.js'
import { fx, age, held, cap, chronicle } from './effects.js'
import { heirs, blood, children, siblings, word, ADULT } from './family.js'
export const emptyWill = () => ({ heir: null, lands: {}, sealed: 0 })
const can = (s, k) => k !== s.ruler && s.people[k]?.alive && blood(s).includes(k)
// the one who would follow you today
export const heirOf = s => can(s, s.will?.heir) ? s.will.heir : heirs(s)[0]
export const promises = s => Object.fromEntries(Object.entries(s.will?.lands || {}).filter(([l, k]) => can(s, k) && k !== heirOf(s)))
// lands you can promise: your own, and Brabant as long as it may still come to you
export const givable = s => Object.keys(s.lands).filter(l => l !== 'burgundy' && ((s.lands[l].own && !s.lands[l].by) || (l === 'brabant' && !s.lands[l].own && s.people.joanna.alive)))

// what a land thinks of a new lord. '' is fine; anything else is the reason why not. main: who gets Burgundy
export function accepts(s, l, k, main) {
  const p = s.people[k], T = p.raisedBy || p.by, law = LANDS[l].law
  if (law === 'son' && p.sex === 'f' && blood(s).some(x => can(s, x) && s.people[x].sex === 'm' && heirs(s).indexOf(x) > -1 && age(s, x) >= ADULT)) return 'Burgundy wants a son, as long as there is one.'
  if (law === 'towns' && !(p.sk.words >= 5 || ['ackerman', 'mother'].includes(T) || s.lands[l].unrest < 32)) return 'The towns do not know this heir, and hear nothing they like.'
  if (law === 'own' && k === main && !['joanna'].includes(T) && !s.flags.brabantoath) return 'Brabant wants a duke of its own, not a share of Burgundy\'s.'
  return ''
}
// Seals a new will. Everyone hears about it. Returns what changed, in words, or null when the will makes no sense.
export function seal(s, { heir, lands }) {
  const ok = givable(s), L = Object.entries(lands).filter(([, k]) => k && k !== heir)
  if (!can(s, heir) || L.some(([l, k]) => !ok.includes(l) || !can(s, k))) return null
  const was = heirOf(s), old = promises(s), now = Object.fromEntries(L), said = [], n = k => s.people[k].name, op = (k, v) => fx(s, { op: { [k]: v } }), mem = (k, x, w) => s.memories.push({ who: k, x, w, y: s.year })
  if (heir !== was) { const bad = was && s.people[was].alive; if (bad) { op(was, -45); mem(was, `You passed over ${s.people[was].sex === 'f' ? 'her' : 'him'} for ${n(heir)}.`, -45); if (age(s, was) >= ADULT) fx(s, { life: { [was]: 'bitter' } }) } op(heir, 18); mem(heir, 'You chose this heir above the others.', 18); fx(s, { authority: -5 }); said.push(`${n(heir)} will follow you.${bad ? ` ${n(was)} has been told.` : ''}`); chronicle(s, `You named ${n(heir)} as your heir.`) }
  const given = {}; for (const [l, k] of Object.entries(now)) if (old[l] !== k) { const first = !Object.values(old).includes(k) && !given[k]; given[k] = 1; op(k, first ? 16 : 6); mem(k, `You promised ${s.people[k].sex === 'f' ? 'her' : 'him'} ${cap(l)}.`, 16); op(heir, -5); mem(heir, `You promised ${cap(l)} to ${n(k)}.`, -5); said.push(`${cap(l)} is promised to ${n(k)}.`)
    if (l === 'brabant' && !s.flags.brabantown) { fx(s, { claim: 6, op: { joanna: 8 }, flag: 'brabantown' }); said.push('Joanna\'s councillors read that line twice, and approve.') } }
  for (const [l, k] of Object.entries(old)) if (now[l] !== k && k !== heir) { op(k, -26); mem(k, `You promised ${s.people[k].sex === 'f' ? 'her' : 'him'} ${cap(l)}, and took it back.`, -26); if (!now[l]) op(heir, 4); said.push(`${n(k)} loses ${cap(l)}, and hears it from a clerk.`) }
  s.will = { heir: heir === heirs(s)[0] && !L.length ? null : heir, lands: now, sealed: s.year }; return said
}

// ---- lands ruled by a relative
export const loyal = (s, l) => { const k = s.lands[l].by; return !k || (s.people[k]?.alive && s.people[k].op >= 0) }
// at the end of every turn: a relative who has turned against you takes his land with him, but it shows a turn ahead
export function vassals(s, r, part) {
  for (const [l, L] of Object.entries(s.lands)) { const p = s.people[L.by]; if (!L.own || !p) continue
    if (p.op > -25) { L.cold = 0; continue }
    if (!L.cold) { L.cold = 1; s.news.push(`${p.name} no longer answers your letters from ${cap(l)}.`) }
    else if (r.chance(.45 * part)) { L.own = 0; L.cold = 0; L.unrest = 20; fx(s, { authority: -9 }); s.news.push(`${p.name} has shut the gates of ${cap(l)} to you. It is no longer a land of your house.`); chronicle(s, `${p.name} took ${cap(l)} out of your hands.`) } }
}

// ---- the day itself. Returns who took which side: [{ who, how: 'first' | 'swore' | 'away' | 'against' | 'land', x }]
export function divide(s, old, next, r) {
  const main = next, will = s.will || emptyWill(), n = k => s.people[k].name, sides = [], said = new Set(), side = (who, how, x) => { if (!said.has(who) || how === 'against') { said.add(who); const i = sides.findIndex(a => a.who === who); if (i >= 0) sides.splice(i, 1); sides.push({ who, how, x }) } }, keep = {}
  for (const l in s.lands) if (s.lands[l].by === next) delete s.lands[l].by
  for (const [l, k] of Object.entries(will.lands)) { if (!s.people[k]?.alive || k === next) continue; const L = s.lands[l]
    if (l === 'brabant' && !L.own) { if (s.people.joanna.alive) keep[l] = k; continue } if (!L.own || L.by) continue
    const no = accepts(s, l, k, main); if (no) { fx(s, { unrest: { [l]: 14 }, op: { [k]: -12 } }); side(k, 'away', `${cap(l)} sent ${n(k)} home. ${no}`) } else { L.by = k; L.cold = 0; fx(s, { op: { [k]: 10 } }); side(k, 'land', `${n(k)} rules ${cap(l)} now, in your name.`) } }
  const kin = [...new Set([...children(s, old), ...siblings(s, next)])].filter(k => k !== next && s.people[k].alive && !s.people[k].in && age(s, k) >= ADULT)
  for (const l of held(s)) { const no = accepts(s, l, next, main); if (!no) continue
    const other = l === 'brabant' && kin.filter(k => !Object.values(s.lands).some(x => x.by === k)).sort((a, b) => s.people[b].op - s.people[a].op)[0]
    if (other && r.chance(.6)) { s.lands[l].by = other; s.people[other].op = Math.max(s.people[other].op, 20); side(other, 'land', `The Estates of Brabant would not have you. They chose ${n(other)}.`) } else { fx(s, { unrest: { [l]: l === 'brabant' ? 24 : 15 }, authority: l === 'burgundy' ? -8 : -2 }); side('', 'away', no) } }
  for (const k of kin) if (s.people[k].op > 0) s.people[k].op = Math.round(s.people[k].op * .75) // they were fond of the old ruler; you are only the brother
  s.will = { ...emptyWill(), lands: keep }; const landless = k => !Object.values(s.lands).some(L => L.by === k) && !Object.values(keep).includes(k) && !(s.people[k].sex === 'f' && s.people[k].wed); s.claimant = null
  for (const k of kin) { const p = s.people[k], w = word(s, next, k)
    if (landless(k) && (p.op < 6 || p.traits.life === 'bitter') && !s.claimant) { s.claimant = k; side(k, 'against', `${n(k)} did not come. Your ${w} is hiring lances, and says that something was forgotten.`) }
    else if (p.op >= 30) side(k, 'first', sides.some(x => x.how === 'first') ? `${n(k)} knelt before anyone had asked.` : `${n(k)} was the first to kneel.`); else if (p.op >= 10) side(k, 'swore', `${n(k)} swore, like the others.`); else { side(k, 'away', `Your ${w} ${n(k)} did not come to swear.`); fx(s, { rival: 5 }) } }
  // whoever brought you up is remembered, for better or worse
  const T = TEACHERS[s.people[next].raisedBy || s.people[next].by]; if (T?.rule) fx(s, T.rule)
  return sides
}
export const firstFree = s => ['nevers', 'artois', 'comte', 'flanders'].find(l => s.lands[l].own && !s.lands[l].by)
