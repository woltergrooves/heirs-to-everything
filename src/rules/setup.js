// A new run: everything the dice decide before the first turn.
import { rng } from './rng.js'
import { WHO } from '../content/index.js'
import { TRAITS, OMENS, RIVALS } from '../content/lists.js'
import { start } from '../content/lands.js'
export const SAVE = 2 // raise this when the shape of a run changes, and add a step in saves.js
const val = (x, s) => typeof x === 'function' ? x(s) : x
export function cast(w, s, r, T = Object.keys(TRAITS)) {
  const p = { name: val(w.name, s), born: w.born }; if (w.sex) p.sex = w.sex; p.alive = 1
  p.op = Array.isArray(w.op) ? r.int(...w.op) : val(w.op, s); if (w.kin) p.kin = 1; p.trait = r.pick(T); if (w.child) p.child = 1; return p
}
export function newRun({ seed = Date.now() % 4294967296, legacy = {}, motto = 'plain' } = {}) {
  const r = rng(seed), foe = legacy.foe, T = Object.keys(TRAITS)
  const omen = r.pick(Object.keys(OMENS))
  const [fn, house] = r.pick(RIVALS.filter(x => !foe || x[0] !== foe.first)), rival = foe ? { first: fn, house: foe.house, old: foe.first, returns: (foe.returns || 0) + 1, wrong: foe.wrong } : { first: fn, house, returns: 0 }
  const s = {
    v: SAVE, seed, rng: 0, turn: 0, year: 1384, season: 0, pace: 'season', phase: 'council', motto, omen,
    ruler: 'philip', reign: 1, reignFrom: 1384, reignTurns: 0,
    res: { gold: 34, supplies: 40, soldiers: 32, authority: 46 },
    lands: start(),
    ghent: { revolt: 1, strength: r.int(56, 68), siege: 0 }, claim: 14, limburg: 0,
    rel: { france: 34, england: -34, brabant: 12, bavaria: 4, guelders: -14 },
    war: null, battle: null,
    people: {},
    rival: { ...rival, power: 16 + rival.returns * 5, hidden: 1, plot: 0 }, traitor: 0, bribable: 0,
    memories: [], heirlooms: [], seen: [], flags: {}, met: [], facts: ['philip', 'margaret', 'inheritance'], chron: [], council: [], actions: 3, visit: 1, news: [], ill: 0, over: null
  }
  for (const w of WHO) if (!w.later) s.people[w.id] = cast(w, s, r, T)
  s.traitor = r.chance(.45); s.bribable = r.chance(.4)
  if (rival.returns) s.memories.push({ who: 'rival', x: `His house has not forgotten ${rival.old}, or what you did to him.`, w: -45, y: 1384 })
  if (omen === 'harvest') s.res.supplies -= 18; if (omen === 'paris') s.rel.france += 18; if (omen === 'feud') s.rival.power += 10
  if (motto === 'purse') s.res.gold += 14; if (motto === 'oath') s.res.authority += 12; if (motto === 'iron') { s.res.soldiers += 14; s.res.gold -= 8 } if (motto === 'blood') { for (const k of ['margaret', 'john', 'girl']) s.people[k].op += 15; s.people.rival.op -= 20 }
  s.rng = r.state; return s
}
