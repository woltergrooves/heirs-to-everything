import { rng } from './rng.js'
export const TRAITS = { proud: { n: 'Proud', d: 'authority grows by itself' }, patient: { n: 'Patient', d: 'people calm down sooner' }, reckless: { n: 'Reckless', d: 'fights better than he should' }, shrewd: { n: 'Shrewd', d: 'finds a little extra gold' }, pious: { n: 'Pious', d: 'granted rights calm people more' }, generous: { n: 'Generous', d: 'the family forgives sooner' }, suspicious: { n: 'Suspicious', d: 'the rival grows more slowly' }, charming: { n: 'Charming', d: 'gifts impress more' } }
export const HEIRLOOMS = {
  sword: { n: 'The Poitiers sword', d: 'Your armies fight harder.' }, ledger: { n: 'Margaret\'s ledger', d: 'More gold every turn.' }, letter: { n: 'A sealed letter', d: 'Your rival thinks twice. He gains strength more slowly.' },
  ring: { n: 'The ring of Bruges', d: 'Flanders calms down faster.' }, relic: { n: 'A splinter of Saint Andrew\'s cross', d: 'Authority recovers by itself.' }, falcon: { n: 'The white falcon', d: 'Brabant warms to you every turn.' },
  keys: { n: 'The keys of Ghent', d: 'Unrest in your lands never explodes without warning, and rises more slowly.' }, treaty: { n: 'The Calais treaty', d: 'England stays friendlier, and wool keeps flowing.' }, hours: { n: 'A painted book of hours', d: 'Your family forgives sooner.' }
}
export const MOTTOS = {
  plain: { n: 'No motto', d: 'Begin as history left you.', need: 0 }, purse: { n: 'Full Purse', d: 'Start with more gold.', need: 1 }, oath: { n: 'Keep the Oath', d: 'Start with more authority. Every loss of it hurts a little more.', need: 2 }, iron: { n: 'Iron First', d: 'Start with more soldiers and a hungrier treasury.', need: 3 }, blood: { n: 'Blood Remembers', d: 'Your family loves you more, and so does your rival\'s hate.', need: 5 }
}
export const OMENS = {
  none: { n: 'An ordinary spring', d: 'Nothing stirs yet.' }, wool: { n: 'Dear wool', d: 'English wool is scarce. Flanders earns less until you mend things with England.' }, plague: { n: 'Sickness in the ports', d: 'Plague will come early in this story.' }, harvest: { n: 'Hungry years', d: 'Supplies are short from the start.' }, paris: { n: 'A friendly court', d: 'Paris listens to you, for now.' }, feud: { n: 'Old blood', d: 'Your rival begins stronger.' }
}
const RIVALS = [['Renaud', 'Montcorbeau'], ['Guichard', 'Valserre'], ['Thierry', 'Hautebruyère'], ['Aymon', 'Roquenoire'], ['Gautier', 'Sombreval'], ['Evrard', 'Malefosse']]
export function newRun({ seed = Date.now() % 4294967296, legacy = {}, motto = 'plain' } = {}) {
  const r = rng(seed), foe = legacy.foe, T = Object.keys(TRAITS), trait = () => r.pick(T)
  const omen = r.pick(['none', 'wool', 'plague', 'harvest', 'paris', 'feud'])
  const [fn, house] = r.pick(RIVALS.filter(x => !foe || x[0] !== foe.first)), rival = foe ? { first: fn, house: foe.house, old: foe.first, returns: (foe.returns || 0) + 1, wrong: foe.wrong } : { first: fn, house, returns: 0 }
  const s = {
    v: 1, seed, rng: 0, turn: 0, year: 1384, season: 0, pace: 'season', phase: 'council', motto, omen,
    ruler: 'philip', reign: 1, reignFrom: 1384, reignTurns: 0,
    res: { gold: 34, supplies: 40, soldiers: 32, authority: 46 },
    lands: { burgundy: { own: 1, unrest: 12, level: 1 }, comte: { own: 1, unrest: 18, level: 0 }, nevers: { own: 1, unrest: 14, level: 0 }, artois: { own: 1, unrest: 24, level: 0 }, flanders: { own: 1, unrest: 58, level: 1 }, brabant: { own: 0, unrest: 0, level: 0 } },
    ghent: { revolt: 1, strength: r.int(56, 68), siege: 0 }, claim: 14, limburg: 0,
    rel: { france: 34, england: -34, brabant: 12, bavaria: 4, guelders: -14 },
    war: null, battle: null,
    people: {
      philip: { name: 'Philip', born: 1342, sex: 'm', alive: 1, op: 100, kin: 1, trait: trait() }, margaret: { name: 'Margaret of Male', born: 1350, sex: 'f', alive: 1, op: r.int(38, 58), kin: 1, trait: trait() },
      john: { name: 'John', born: 1371, sex: 'm', alive: 1, op: r.int(35, 60), kin: 1, trait: trait(), child: 1 }, girl: { name: 'Margaret the Younger', born: 1374, sex: 'f', alive: 1, op: r.int(45, 65), kin: 1, trait: trait(), child: 1 },
      ackerman: { name: 'Frans Ackerman', born: 1340, alive: 1, op: -40, trait: trait() }, joanna: { name: 'Joanna of Brabant', born: 1322, sex: 'f', alive: 1, op: 20, trait: trait() }, steward: { name: 'Odet', born: 1326, alive: 1, op: 40, trait: trait() },
      rival: { name: `${rival.first} of ${rival.house}`, born: 1351, alive: 1, op: rival.returns ? -45 : -12, trait: trait() }
    },
    rival: { ...rival, power: 16 + rival.returns * 5, hidden: 1, plot: 0 }, traitor: r.chance(.45), bribable: r.chance(.4),
    memories: [], heirlooms: [], seen: [], flags: {}, met: [], facts: ['philip', 'margaret', 'inheritance'], chron: [], council: [], actions: 3, visit: 1, news: [], ill: 0, over: null
  }
  if (rival.returns) s.memories.push({ who: 'rival', x: `His house has not forgotten ${rival.old}, or what you did to him.`, w: -45, y: 1384 })
  if (omen === 'harvest') s.res.supplies -= 18; if (omen === 'paris') s.rel.france += 18; if (omen === 'feud') s.rival.power += 10
  if (motto === 'purse') s.res.gold += 14; if (motto === 'oath') s.res.authority += 12; if (motto === 'iron') { s.res.soldiers += 14; s.res.gold -= 8 } if (motto === 'blood') { for (const k of ['margaret', 'john', 'girl']) s.people[k].op += 15; s.people.rival.op -= 20 }
  s.rng = r.state; return s
}
