// Which face goes with whom. Real people keep the face of their own file in content/people; everyone else, and every child,
// gets one of the family faces for their age, with the hair, eyes and nose they were born with.
import { PEOPLE } from './index.js'
export const HAIR = ['#3a2a20', '#5a4030', '#8a6238'], EYES = ['brown', 'grey', 'blue']
// what each family face wears; the first is the usual colour, the others keep brothers and sisters apart
const GOWNS = [['#1f3a2a', '#5a9a70'], ['#5c1018', '#b84a50'], ['#1d3050', '#5a80b8'], ['#4a3a14', '#a88a48']]
const MANTLES = [['#23262e', '#7a86a0'], ['#3a1a2c', '#a8587c'], ['#1c2a20', '#6a9a78'], ['#3a2a14', '#a08050']]
const WEAR = { boy: { brow: 'eyebrow006', strands: 'short02' }, lass: { brow: 'eyebrow006', strands: 'long01' }, youth: { brow: 'eyebrow010', strands: 'short02' }, maiden: { brow: 'eyebrow006', strands: 'long01' }, lady: { brow: 'eyebrow006', veil: '#efe7d8' }, noble: { brow: 'eyebrow010', strands: 'bob02', wool: '#1f2a44' }, philip: { brow: 'eyebrow010', strands: 'bob02', wool: '#1a1a20' }, joanna: { brow: 'eyebrow006', weave: .12 } }
const dress = (model, n = 0) => { const g = GOWNS[n % 4], m = MANTLES[(n + 1) % 4]; return { ...WEAR[model], gown: g[0], gownSheen: g[1], mantle: m[0], mantleSheen: m[1], weave: .3 } }
// the six ready-made portraits of a family face: three colours of hair, two sets of clothes (made by tools/portraits.mjs)
export const plain = (model, v = 0, kin = (v % 2) * .8, eye = 0) => ({ key: `${model}-${v}-${kin}`, model, look: { ...dress(model, v % 3 + (v > 2 ? 1 : 0)), hair: HAIR[v % 3], eye: EYES[eye], kin } })
export const stage = (age, sex) => age < 15 ? sex === 'f' ? 'lass' : 'boy' : age < 27 ? sex === 'f' ? 'maiden' : 'youth' : age < 52 ? sex === 'f' ? 'lady' : 'noble' : sex === 'f' ? 'joanna' : 'philip'
// { key, model, look, pic } for the close-up and the small portrait. pic is a file in public/assets/ui, or 'cradle' for the very young
export function faceOf(s, id) {
  const w = PEOPLE[id], p = s?.people[id], own = w?.model && (!p || s.year - p.born >= (w.from || 0)); if (own) return { key: id, model: w.model, look: w.look, pic: w.portrait || null }
  const a = s.year - p.born, b = p.body || { hair: 1, eye: 0, nose: 0, wear: 0 }, model = stage(p.alive ? a : (p.died || s.year) - p.born, p.sex)
  return { key: `${id}-${model}`, model, look: { ...dress(model, b.hair + b.wear), hair: a >= 55 ? '#a09a90' : HAIR[b.hair], eye: EYES[b.eye], kin: b.nose }, pic: a < 3 && p.alive ? 'cradle' : ['noble', 'philip', 'joanna'].includes(model) ? model : `${model}${b.hair + b.wear * 3}` }
}
