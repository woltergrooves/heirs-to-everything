// Blood: who is what to whom, who comes next, births, growing up and weddings.
import { rng } from './rng.js'
import { PEOPLE } from '../content/index.js'
import { TRAITS, SKILLS } from '../content/lists.js'
import { TEACHERS } from '../content/teachers.js'
import { CHILDREN, NAMES, MATCHES, HOUSES } from '../content/names.js'
import { fx, clamp, age, chronicle, trait, skill } from './effects.js'
const K = Object.keys(SKILLS), ofKind = k => Object.keys(TRAITS).filter(t => TRAITS[t].k === k), ten = n => clamp(n, 0, 10)
const hash = t => [...String(t)].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
export const ADULT = 16, PARENT = 18

// ---- who is what to whom
export const family = s => Object.keys(s.people).filter(k => s.people[k].kin)
export const blood = s => family(s).filter(k => !s.people[k].in)                       // can inherit
const alive = (s, k) => !!s.people[k]?.alive, parents = (s, k) => [s.people[k]?.dad, s.people[k]?.mum].filter(Boolean)
// who has which children, worked out once and again when someone is added
const index = new WeakMap()
const kidsOf = s => { const all = Object.keys(s.people); let x = index.get(s.people); if (x?.n !== all.length) { x = { n: all.length, of: {} }; for (const c of all) for (const p of parents(s, c)) (x.of[p] ||= []).push(c); for (const l of Object.values(x.of)) l.sort((a, b) => s.people[a].born - s.people[b].born); index.set(s.people, x) } return x.of }
export const children = (s, k) => [...(kidsOf(s)[k] || [])]
export const siblings = (s, k) => [...new Set(parents(s, k).flatMap(p => children(s, p)))].filter(c => c !== k)
export function relation(s, me, k) {
  const p = s.people[k]; if (!p?.kin || me === k) return ''; const f = p.sex === 'f', w = (a, b) => f ? a : b, up = parents(s, me)
  if (s.people[me].wed === k || p.wed === me) return w('wife', 'husband')
  if (parents(s, k).includes(me)) return w('daughter', 'son'); if (up.includes(k)) return w('mother', 'father')
  if (siblings(s, me).includes(k)) return `${p.born < s.people[me].born ? 'elder' : 'younger'} ${w('sister', 'brother')}`
  if (parents(s, k).some(x => parents(s, x).includes(me))) return w('granddaughter', 'grandson'); if (up.some(x => parents(s, x).includes(k))) return w('grandmother', 'grandfather')
  if (up.some(x => siblings(s, x).includes(k))) return w('aunt', 'uncle'); if (siblings(s, me).some(x => children(s, x).includes(k))) return w('niece', 'nephew')
  if (up.some(x => siblings(s, x).some(y => children(s, y).includes(k)))) return 'cousin'
  if (p.in && p.wed && s.people[p.wed]) { const r = relation(s, me, p.wed); if (r) return `${r}'s ${w('wife', 'husband')}` }
  return 'relative'
}
// the short word for a sentence: "my brother", "your uncle"
export const word = (s, me, k) => relation(s, me, k).replace(/^(elder|younger) /, '') || 'friend'

// ---- who comes next: sons with their own children first, then daughters, then your parents' other children
const order = (s, a, b) => (s.people[b].sex === 'm') - (s.people[a].sex === 'm') || s.people[a].born - s.people[b].born
function line(s, k, out, seen) { if (seen.has(k)) return; seen.add(k); for (const c of children(s, k).filter(c => !s.people[c].in).sort((a, b) => order(s, a, b))) { if (alive(s, c) && c !== s.ruler && !out.includes(c)) out.push(c); line(s, c, out, seen) } }
export function heirs(s) { const out = [], seen = new Set(); line(s, s.ruler, out, seen); let up = [s.ruler]; for (let i = 0; i < 3; i++) { up = up.flatMap(k => parents(s, k)).filter(k => s.people[k] && !s.people[k].in); for (const k of up) line(s, k, out, seen) } return out }

// ---- being born
function body(s, k, dad, mum, r) { const D = s.people[dad], M = s.people[mum], pick = (x, n) => { const l = [D?.body?.[x], M?.body?.[x]].filter(v => v !== undefined); return l.length && r.chance(.8) ? r.pick(l) : n } ; return { hair: pick('hair', r.int(0, 2)), eye: pick('eye', r.int(0, 2)), nose: Math.min(1, pick('nose', 0) * (.6 + r.next() * .7) + (r.chance(.2) ? .3 : 0)), wear: r.int(0, 1) } }
// brothers and sisters look alike, but not the same
function look(s, k, dad, mum, r) { const same = children(s, dad).map(c => s.people[c].body).filter(Boolean), of = b => same.filter(x => x.hair === b.hair && x.wear === b.wear).length; let b = body(s, k, dad, mum, r); for (let i = 0; i < 5 && of(b); i++) { const n = body(s, k, dad, mum, r); if (i > 2) n.hair = r.int(0, 2); if (of(n) < of(b)) b = n } return b }
export function birth(s, { id, name, sex, dad, mum }) {
  if (s.people[id]) return s.people[id]
  const r = rng(s.seed ^ hash(id + s.turn)), w = PEOPLE[id], M = mum || s.people[dad]?.wed, old = [dad, M].flatMap(k => [k, ...parents(s, k)]).filter(k => s.people[k]?.traits?.born)
  const from = old.length && r.chance(.6) ? r.pick(old) : null, half = k => { const l = [dad, M].map(x => s.people[x]?.sk?.[k]).filter(v => v !== undefined); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 5 }
  const p = s.people[id] = { name, sex, born: s.year, alive: 1, op: 40, kin: 1, child: 1, dad, mum: M, traits: { born: from ? s.people[from].traits.born : r.pick(ofKind('born')) }, gift: Object.fromEntries(K.map(k => [k, ten(w?.gift ? (w.gift[k] + half(k)) / 2 + r.int(-2, 2) : half(k) * .8 + 1 + r.int(-3, 3))])), sk: {}, body: w?.body || look(s, id, dad, M, r) }
  if (from) p.from = from; grow(p, 0); return p
}
// what a child can do already: part gift, part lessons
function grow(p, a) { const n = p.les?.n || 0; for (const k of K) { const t = n ? p.les[k] / n : 5; p.sk[k] = ten((p.gift[k] * .5 + t * .5) * (.15 + .85 * Math.min(1, a / ADULT))) } }
export function nameFor(s, dad, mum, sex, r) {
  const real = (CHILDREN[dad]?.[sex] || CHILDREN[mum]?.[sex] || []), used = new Set(family(s).filter(k => alive(s, k)).map(k => s.people[k].name.split(' ')[0]))
  for (const [id, n] of real) if (id ? !s.people[id] : !used.has(n)) return [id, n]
  const free = NAMES[sex].filter(n => !used.has(n)); return ['', r.pick(free.length ? free : NAMES[sex])]
}
const nextId = s => { s.count = (s.count || 0) + 1; return 'k' + s.count }

// ---- growing up
export const teacherName = (s, k, t = s.people[k].by) => { const n = TEACHERS[t]?.n; return typeof n === 'function' ? n(s, k) : n || '' }
export const teachers = (s, k) => Object.keys(TEACHERS).filter(t => TEACHERS[t].on(s, k) && TEACHERS[t].who?.(s, k) !== k)
export function raise(s, k, t) {
  const p = s.people[k], T = TEACHERS[t]; if (!p?.child || !T || p.by === t) return false; p.by = t; const n = T.now || {}
  fx(s, { ...n, op: { ...(n.op ? { [k]: n.op } : {}), ...(n.who || {}) } }); return true
}
// the player's own choice, from the page of that child: costs an action
export function entrust(s, k, t) { const p = s.people[k]; if (s.phase !== 'act' || s.actions < 1 || !p?.alive || p.by === t || !teachers(s, k).includes(t) || !raise(s, k, t)) return false; s.actions--; const id = 'raise:' + k; if (!s.seen.includes(id)) s.seen.push(id); return true }
export function lessons(s, part) {
  for (const k of blood(s)) { const p = s.people[k], a = age(s, k); if (!p.alive || !p.child) continue
    if (a >= 5) { let T = TEACHERS[p.by]; if (!T || (T.who && !T.sk && (!alive(s, T.who(s, k)) || T.who(s, k) === k))) { p.by = 'mother'; T = TEACHERS.mother } const w = T.who?.(s, k), sk = s.people[w]?.sk || T.sk || {}; p.les ||= { n: 0 }; for (const x of K) p.les[x] = (p.les[x] || 0) + (sk[x] ?? 5) * part; p.les.n += part }
    grow(p, a) }
}
export function comeOfAge(s, k, r) {
  const p = s.people[k], t = p.by || 'mother', T = TEACHERS[t], best = T.trait; p.child = 0; p.les ||= { n: 0 }; grow(p, ADULT)
  for (const x of K) p.sk[x] = ten(p.sk[x] + r.int(-1, 1)); p.traits.raised = best; p.raisedBy = t; p.teacher = teacherName(s, k, t); delete p.les; delete p.by
}
export const best = p => K.reduce((a, b) => p.sk[b] > p.sk[a] ? b : a), worst = p => K.reduce((a, b) => p.sk[b] < p.sk[a] ? b : a)
export const inWords = p => { const b = best(p), w = worst(p), l = []; if (p.sk[b] >= 6) l.push(SKILLS[b].good); if (p.sk[w] <= 3) l.push(SKILLS[w].bad); return l.join(', but ') || 'good at nothing in particular, and bad at nothing either' }

// ---- weddings. For now people marry by themselves; choosing the match yourself is the next step of the design.
export function marry(s, k, w, r) {
  const p = s.people[k]; if (!p || p.wed) return null; let id = w
  if (id && !s.people[id]) { const W = PEOPLE[id]; s.people[id] = { name: W.name, sex: W.sex, born: W.born, alive: 1, op: 30, kin: 1, in: 1, sk: { ...W.sk }, traits: { born: (r || rng(s.seed ^ hash(id))).pick(ofKind('born')) }, body: W.body } }
  if (!id) { id = nextId(s); const sex = p.sex === 'f' ? 'm' : 'f', h = r.pick(HOUSES), used = family(s).map(x => s.people[x].name.split(' ')[0]), l = NAMES[sex].filter(n => !used.includes(n)); s.people[id] = { name: `${r.pick(l.length ? l : NAMES[sex])} of ${h}`, sex, born: Math.min(s.year - PARENT, p.born + r.int(-2, 4)), alive: 1, op: 25, kin: 1, in: 1, sk: Object.fromEntries(K.map(x => [x, r.int(2, 8)])), traits: { born: r.pick(ofKind('born')) }, body: { hair: r.int(0, 2), eye: r.int(0, 2), nose: 0, wear: r.int(0, 1) } } }
  s.people[id].wed = k; p.wed = id; return id
}

// ---- one turn in the life of the family. part: a whole year is 1, a season .25
export function live(s, r, part) {
  lessons(s, part); const me = s.ruler, near = new Set([me, ...children(s, me), ...children(s, me).flatMap(k => children(s, k)), ...siblings(s, me)])
  for (const k of blood(s)) { const p = s.people[k]; if (p.alive && p.child && age(s, k) >= ADULT) { comeOfAge(s, k, r); if (k === me) s.news.push('You are sixteen. From today the council waits until you have spoken.'); else if (near.has(k)) s.news.push(`${p.name} is sixteen, and was brought up by ${p.teacher === s.people[me].name ? 'you' : p.teacher}: ${inWords(p)}.`) } }
  // weddings
  for (const k of blood(s)) { const p = s.people[k]; if (!p.alive || p.wed || p.child || s.people[p.dad]?.in) continue; const [w, y] = MATCHES[k] || [], real = w && !(s.people[w]) && s.year <= y + 3, a = age(s, k)
    if (real ? s.year >= y && a >= ADULT : a > PARENT && r.chance(.3 * part)) { const id = marry(s, k, real ? w : null, r); if (near.has(k)) s.news.push(`${k === me ? 'You' : p.name} married ${s.people[id].name}.`) } }
  // births: both parents eighteen or older, the mother not over forty-three, and never more people than you can know
  if (blood(s).filter(k => alive(s, k)).length < 16) for (const k of blood(s)) { const p = s.people[k], q = s.people[p.wed]; if (!p.alive || !q?.alive || s.people[p.dad]?.in) continue
    if (p.sex === 'f' && k !== me && heirs(s)[0] !== k) continue // the children of married daughters grow up in other houses
    const [m, f] = p.sex === 'f' ? [k, p.wed] : [p.wed, k], a = age(s, m); if (a < PARENT || age(s, f) < PARENT || a > 43 || (k === 'philip' && !s.people.anthony && s.year < 1388)) continue
    const n = children(s, k).filter(c => alive(s, c)).length, c = (a < 31 ? .34 : a < 39 ? .24 : .1) * (n > 5 ? .2 : n > 3 ? .55 : n ? 1 : 1.25) * (near.has(k) ? 1 : .5); if (!r.chance(c * part)) continue
    const sex = r.chance(.5) ? 'm' : 'f', [real, name] = nameFor(s, f, m, sex, r), id = real || nextId(s); birth(s, { id, name, sex, dad: f, mum: m }); const what = sex === 'm' ? 'son' : 'daughter'
    if (k === me) { s.news.push(`You have a ${what}: ${name}.`); chronicle(s, `Your ${what} ${name} was born.`) } else if (near.has(k)) { s.news.push(`${p.name} has a ${what}: ${name}.`); if (sex === 'm') chronicle(s, `${p.name} had a son, ${name}.`) } }
  // deaths among the young and the grown; the old are in turn.js
  for (const k of blood(s)) { const p = s.people[k]; if (!p.alive || k === me) continue; const a = age(s, k), t = Object.values(p.traits), c = (a < 3 ? .035 : a < ADULT ? .009 : a < 50 ? .005 : .012 + Math.max(0, a - 58) * .012) * (t.includes('sickly') ? 2.4 : t.includes('hardy') ? .4 : 1)
    if (r.chance(c * part)) { fx(s, { kill: k }); const mine = parents(s, k).includes(me); if (near.has(k)) { s.news.push(`${p.name} ${a < ADULT ? 'died of a fever' : 'has died'}.`); chronicle(s, `${p.name} died${a < ADULT ? ' young' : ''}.`) } if (mine && p.op > 0 && r.chance(.6)) fx(s, { life: { [me]: 'mourning' } }) } }
  for (const k of family(s)) { const p = s.people[k]; if (p.in && p.alive && k !== 'margaret' && age(s, k) > 58 && r.chance((age(s, k) - 58) * .012 * part)) fx(s, { kill: k }) }
  // moods in the family: an heirloom and a kind ruler help, being left out does not
  const out = new Set(leftOut(s)), lords = new Set(Object.values(s.lands).filter(l => l.own).map(l => l.by)); for (const k of family(s)) { const p = s.people[k]; if (!p.alive || k === me) continue
    // whoever rules a land of his own slowly becomes that land's man, unless you keep the friendship alive
    if (lords.has(k)) { p.op = Math.max(-60, Math.round(p.op - part * Math.max(.5, 2.6 - skill(s, 'words') * .3 - (trait(s, 'generous') ? .7 : 0) + (trait(s, 'stern') ? .5 : 0)))); continue }
    if (out.has(k)) p.op = Math.max(-45, Math.round(p.op - 1.6 * part - (trait(s, 'stern') ? .6 : 0))); else if (p.op < 20) p.op = Math.round(p.op + (s.heirlooms.includes('hours') ? 6 : 2) + (trait(s, 'generous') ? 2 : 0) - (trait(s, 'stern') ? 1 : 0)) }
}
// grown children and brothers without a land, a promise or a wedding abroad: they feel it
export function leftOut(s) {
  const has = new Set([...Object.values(s.lands).map(l => l.by), ...Object.values(s.will?.lands || {}), s.will?.heir || heirs(s)[0]])
  return [...children(s, s.ruler), ...siblings(s, s.ruler)].filter(k => { const p = s.people[k]; return p.alive && !p.in && age(s, k) >= ADULT + 2 && !has.has(k) && !(p.sex === 'f' && p.wed) })
}
