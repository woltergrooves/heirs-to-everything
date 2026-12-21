// An open war.
// n name, d explanation, cost, on(s, land) where it is possible, h hints, do(s, land, r) returns two lines.
import { fx } from '../../rules/effects.js'
import { endWar } from '../../rules/war.js'
export default {
  march: { n: 'Give battle', d: 'Lead your men out and decide it.', cost: { soldiers: 10 }, on: (s, l) => l === 'war' && s.war, h: 'soldiers- risk', do: s => { s.battle = { step: 0, edge: 0, log: [] }; return ['The banners go up.', ''] } },
  terms: { n: 'Offer terms', d: 'End it without another battle.', cost: { gold: 10 }, on: (s, l) => l === 'war' && s.war, h: 'gold- authority-', do: (s, l, r) => { fx(s, { gold: -10 }); if (r.chance(.45 + s.war.score * .22 - s.war.str / 260)) { endWar(s, s.war.score > 0 ? 'good' : 'even'); return ['They accept.', 'Everyone goes home, which is the best thing about it.'] } fx(s, { authority: -4 }); return ['They keep the gold.', 'They send back the messenger\'s hat.'] } }
}
