// Dealing with your rival.
// n name, d explanation, cost, on(s, land) where it is possible, h hints, do(s, land, r) returns two lines.
import { skill } from '../words.js'
import { fx } from '../../rules/effects.js'
export default {
  spy: { n: 'Listen at doors', d: 'Find out what your rival plans. He may notice.', cost: { gold: 6 }, on: (s, l) => l === 'rival' && !s.rival.hidden, h: 'gold- rival- risk', do: (s, l, r) => { fx(s, { gold: -6 }); if (r.chance(.32 - skill(s, 'guile') * .035)) { fx(s, { authority: -4, rival: 4, op: { rival: -8 } }); return ['Your man is sent back in a cart.', 'He is alive, and very embarrassed.'] } if (s.traitor && !s.flags.spyfound) { s.flags.spyfound = 1; fx(s, { rival: -4 }); return ['You find letters in a hand you know.', 'It is Odet\'s hand. He will be at the next council.'] } fx(s, { rival: -10 }); return ['You learn which captains he has bought.', 'By Sunday they have other postings.'] } },
  raid: { n: 'Burn his granaries', d: 'Soldiers, by night, without banners.', cost: { soldiers: 6 }, on: (s, l) => l === 'rival' && !s.rival.hidden && !s.war, h: 'soldiers- rival- risk', do: (s, l, r) => { const ok = r.chance(.62); fx(s, ok ? { soldiers: -3, rival: -11, op: { rival: -12 }, mem: ['rival', 'You burned his winter grain.', -12] } : { soldiers: -8, rival: 3, authority: -4, op: { rival: -8 } }); return ok ? ['The sky is orange over there.', 'No one saw your badge. He knows anyway.'] : ['They were waiting.', 'Half of your men come home.'] } }
}
