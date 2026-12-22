// Dealing with other courts.
// n name, d explanation, cost, on(s, land) where it is possible, h hints, do(s, land, r) returns two lines.
import { trait, skill } from '../words.js'
import { fx } from '../../rules/effects.js'
export default {
  gift: { n: 'Send gifts', d: 'Wine, cloth and flattery.', cost: { gold: 8 }, on: (s, l) => ['france', 'england', 'holland', 'guelders', 'brabant'].includes(l) && !(l === 'brabant' && (s.lands.brabant.own || !s.people.joanna.alive)) && !(s.war && s.war.foe === l), h: 'gold- friend+', do: (s, l, r) => { const k = l === 'holland' ? 'bavaria' : l; fx(s, { gold: -8, rel: { [k]: 10 + r.int(0, 6) + (trait(s, 'charming') ? 6 : 0) + Math.round(skill(s, 'words') * .7) }, ...(l === 'brabant' ? { claim: s.claim < 40 ? 3 : s.claim < 60 ? 2 : 1, op: { joanna: 6 } } : {}) }); return ['The gifts are admired.', l === 'england' ? 'They ask what you want.' : 'Someone important is wearing your cloth.'] } }
}
