// what can be wrong with one scene, in words someone can act on
import * as E from '../src/rules/index.js'
import { rng } from '../src/rules/rng.js'
const HINTS = ['gold', 'supplies', 'soldiers', 'authority', 'calm', 'france', 'england', 'brabant', 'family', 'rival', 'friend']
const MOODS = ['calm', 'warm', 'stern', 'sad', 'surprised', 'sly', 'angry']
const CHANGES = ['gold', 'supplies', 'soldiers', 'authority', 'unrest', 'rel', 'op', 'claim', 'ghent', 'rival', 'mem', 'mem2', 'flag', 'set', 'set2', 'level', 'limburg', 'chron', 'facts', 'ghentEnd', 'war', 'born', 'wed', 'raise', 'sk', 'life', 'promise', 'land', 'kill', 'lose', 'doom', 'illEnd']
// a family in which every role can be filled: children of all ages, a sulking brother, one with a land of his own
export function bigFamily(seed, year = 1400) {
  const s = E.newRun({ seed }), r = rng(seed); E.startTurn(s); s.council = []; s.turn = 20; s.ghent.revolt = 0; s.rival.hidden = 0; s.year = 1384; E.fx(s, { wed: [['john', 'bavaria']] }); const add = (id, y, dad, sex = 'm') => { s.year = y; E.birth(s, { id, name: id[0].toUpperCase() + id.slice(1), sex, dad }) }
  add('anthony', year - 24, 'philip'); add('philipn', year - 17, 'philip'); add('louis', year - 12, 'philip'); add('agnes', year - 9, 'philip', 'f'); add('charles', year - 7, 'philip'); add('grandson', year - 7, 'john'); s.year = year
  for (const k of E.blood(s)) if (s.people[k].child && E.age(s, k) >= 16) E.comeOfAge(s, k, r); E.lessons(s, 1); for (const k of ['louis', 'charles', 'agnes']) s.people[k].by = r.pick(['court', 'monks', 'joanna', 'ackerman', 'rival', 'steward']); return s
}
function wrongInRoles(e) {
  const out = [], say = x => out.push(`scene "${e.id}": ${x}`); let tried = 0
  for (let seed = 1; seed < 40; seed++) { const s = bigFamily(seed); if (seed % 3 === 0) s.lands.nevers.by = 'anthony'; if (seed % 3 === 1) E.seal(s, { heir: 'john', lands: { nevers: 'philipn' } }); if (seed % 4 === 0) s.claimant = 'anthony'; if (seed % 2) { s.ruler = 'john'; s.people.philip.alive = 0; if (seed % 4 === 1) s.people.margaret.alive = 0 }
    if ((e.when && !e.when(s)) || (e.must && !e.must(s))) continue; const as = e.cast(s, rng(seed)); if (!as) continue; tried++; const who = typeof e.who === 'function' ? e.who(s, as) : e.who
    if (!s.people[who]?.alive) say(`who gives "${who}", who is not there`); for (const [k, v] of Object.entries(as)) if (v === undefined) say(`role "${k}" is empty`)
    e.c.forEach((c, i) => { const t = JSON.parse(JSON.stringify(s)), go = x => typeof x === 'function' ? x(t, as) : x, bad = (n, x) => { if (typeof x !== 'string' || !x.trim() || /undefined|NaN|\[object|null/.test(x)) say(`choice ${i + 1}, ${n}: "${String(x).slice(0, 90)}"`) }
      bad('text', go(e.t)); bad('label', go(c.l)); for (const h of (go(c.h) || '').split(' ').filter(Boolean)) if (h !== 'risk' && !(HINTS.includes(h.slice(0, -1)) && /[+-]$/.test(h))) say(`hint "${h}" does not exist`)
      if (!c.if || c.if(t, as)) bad('outcome', c.do(t, rng(seed), x => { for (const k in x) if (!CHANGES.includes(k)) say(`choice ${i + 1}: change "${k}" does not exist`); if (x.op) for (const w in x.op) if (w !== 'undefined' && !t.people[w]) say(`choice ${i + 1}: person "${w}" does not exist`); E.fx(t, x) }, as)) }) }
  if (!tried) say('nobody ever fits its roles'); return out
}
export function wrongInScene(e, { PEOPLE, FACTS, LABELS }) {
  const at = `scene "${e.id}": `, out = [], say = x => out.push(at + x)
  if (!e.id) return ['a scene without an id']
  if (typeof e.who !== 'function' && !PEOPLE[e.who]) say(`who "${e.who}" is not in content/people`); if (!LABELS[e.label]) say('label must be D, X or I'); if (e.mood && !MOODS.includes(e.mood)) say(`mood "${e.mood}" does not exist, use ${MOODS.join(', ')}`)
  if (e.fact && !FACTS[e.fact]) say(`fact "${e.fact}" does not exist`); if (e.label !== 'invented' && !e.fact) say('a documented or disputed event needs a fact')
  if (!e.once && !e.cool && !e.must) say('needs once: 1 (never again) or cool: 12 (turns before it may return)')
  if (!e.c?.length || e.c.length > 4) return out.concat(at + 'needs one to four choices in c'); if (e.c.every(c => c.if)) say('one choice must always be possible (without if)')
  // try it in a normal run: every text must be text, every change must be one the rules know
  const s = E.newRun({ seed: 42 }); E.startTurn(s); s.council = []; E.fx(s, { wed: [['john', 'bavaria']] }); for (const [k, d] of [['anthony', 'philip'], ['philipn', 'philip'], ['grandson', 'john']]) E.birth(s, { id: k, name: k, sex: 'm', dad: d })
  const text = (n, t) => { if (typeof t !== 'string' || !t.trim()) say(`${n} gives no text`); else if (/undefined|NaN|\[object/.test(t)) say(`${n} contains "${t.match(/.{0,20}(undefined|NaN|\[object).{0,10}/)[0]}"`) }
  if (e.cast) return [...new Set([...out, ...wrongInRoles(e, { PEOPLE })])]
  try { text('t', e.t(s)); if (e.when) e.when(s); if (e.must) e.must(s) } catch (x) { say('t, when or must fails: ' + x.message) }
  e.c.forEach((c, i) => { const n = `choice ${i + 1}`; text(n + ' label', typeof c.l === 'function' ? c.l(s) : c.l)
    for (const h of (c.h || '').split(' ').filter(Boolean)) if (h !== 'risk' && !(HINTS.includes(h.slice(0, -1)) && /[+-]$/.test(h))) say(`${n}: hint "${h}" does not exist, use ${HINTS.join(', ')} with + or -, or risk`)
    for (let seed = 1; seed < 7; seed++) try { const t = JSON.parse(JSON.stringify(s)); text(n, c.do(t, rng(seed), x => { for (const k in x) if (!CHANGES.includes(k)) say(`${n}: change "${k}" does not exist, use ${CHANGES.join(', ')}`); if (x.unrest) for (const l in x.unrest) if (l !== 'all' && !t.lands[l]) say(`${n}: land "${l}" does not exist`); if (x.op) for (const w in x.op) if (!PEOPLE[w]) say(`${n}: person "${w}" does not exist`); E.fx(t, x) })) } catch (x) { say(`${n} fails: ${x.message}`); break } })
  return [...new Set(out)]
}
