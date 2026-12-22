// What you can do in a land of your own.
// n name, d explanation, cost, on(s, land) where it is possible, h hints, do(s, land, r) returns two lines.
import { trait, mine } from '../words.js'
import { fx } from '../../rules/effects.js'
export default {
  build: { n: 'Build', d: 'Walls, a hall, a harbour. The land earns more and the town grows.', cost: { gold: 16 }, on: (s, l) => mine(s, l) && s.lands[l].level < 5, h: 'gold- authority+', do: (s, l) => { s.lands[l].level++; fx(s, { gold: -16, authority: 3, unrest: { [l]: -5 } }); return ['The scaffolding goes up.', 'You will see it on the map.'] } },
  tax: { n: 'Tax', d: 'Money now, anger later.', on: (s, l) => mine(s, l) && l !== 'none', h: 'gold+ calm-', do: (s, l) => { const g = Math.max(4, 8 + s.lands[l].level * 3 - Math.floor(s.lands[l].unrest / 18)); fx(s, { gold: g, unrest: { [l]: 11 } }); return [`${g} gold comes in.`, s.lands[l].unrest > 60 ? 'So do stones, through the bailiff\'s window.' : 'There is grumbling at the well.'] } },
  charter: { n: 'Grant rights', d: 'Give a town something in writing. People calm down.', cost: { gold: 5 }, on: (s, l) => mine(s, l) && s.lands[l].unrest > 6, h: 'gold- authority- calm+', do: (s, l) => { fx(s, { gold: -5, authority: -3, unrest: { [l]: trait(s, 'pious') ? -23 : -18 } }); return ['They read it aloud in the square, twice.', 'Someone rings a bell.'] } },
  muster: { n: 'Raise men', d: 'Soldiers cost gold and bread.', cost: { gold: 7, supplies: 6 }, on: (s, l) => mine(s, l), h: 'gold- supplies- soldiers+', do: (s, l) => { const n = 12 + s.lands[l].level * 2; fx(s, { gold: -7, supplies: -6, soldiers: n, unrest: { [l]: 3 } }); return [`${n} companies answer the drum.`, 'Their mothers watch from the doors.'] } },
  court: { n: 'Hold court', d: 'A week of open doors, judgements and very long dinners.', cost: { gold: 8, supplies: 4 }, on: (s, l) => l === 'burgundy' && mine(s, l), h: 'gold- supplies- authority+', do: s => { fx(s, { gold: -8, supplies: -4, authority: 8 + (trait(s, 'learned') ? 3 : 0), op: { margaret: 2 } }); return ['You settle a quarrel about a goose.', 'It has lasted eleven years. They weep.'] } },
  store: { n: 'Fill the barns', d: 'Buy bread for a siege or a bad winter.', cost: { gold: 6 }, on: (s, l) => mine(s, l), h: 'gold- supplies+', do: s => { fx(s, { gold: -6, supplies: 14 }); return ['The barns smell of rye.', 'Odet sleeps better.'] } }
}
