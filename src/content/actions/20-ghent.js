// Ending the revolt of Ghent.
// n name, d explanation, cost, on(s, land) where it is possible, h hints, do(s, land, r) returns two lines.
import { fx } from '../../rules/effects.js'
export default {
  siege: { n: 'Press the siege', d: 'Cut the roads and rivers around Ghent.', cost: { soldiers: 8, supplies: 6 }, on: (s, l) => l === 'ghent' && s.ghent.revolt, h: 'soldiers- supplies- calm-', do: (s, l, r) => { const p = 6 + Math.round(s.res.soldiers / 14) + (s.heirlooms.includes('sword') ? 3 : 0) + r.int(-2, 3); fx(s, { soldiers: -4, supplies: -6, ghent: -p, unrest: { flanders: 3 } }); s.ghent.siege++; return ['The ring tightens.', s.ghent.strength < 30 ? 'There is no smoke from the bakeries any more.' : 'They sing on the walls at night, to annoy you.'] } },
  parley: { n: 'Send a messenger', d: 'Offer terms to the city. Slower, cheaper, kinder.', cost: { gold: 4 }, on: (s, l) => l === 'ghent' && s.ghent.revolt, h: 'gold- authority- calm+', do: (s, l, r) => { const k = 4 + (s.flags.charters ? 4 : 0) + (s.flags.listen ? 2 : 0) + r.int(0, 4) - (s.flags.broke ? 5 : 0); fx(s, { gold: -4, authority: -2, ghent: -k, unrest: { flanders: -3 } }); return ['Your man comes back with all his fingers.', 'That is a kind of progress.'] } }
}
