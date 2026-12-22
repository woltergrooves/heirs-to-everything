// The court in Dijon: when you can go, who you can talk to and what you can look at. The 3D scene is in scene.js.
// says(s, r) returns [what they say, what it changes]. A thing's key is also its fact in content/facts/40-dijon.js.
import { has, P } from '../../words.js'
const young = (s, k) => has(s, k) && s.people[k].child
export default {
  id: 'dijon', order: 2, town: 'dijon', name: 'Dijon', sub: 'The duke\'s own court', sound: 'dijon', bell: 233,
  open: s => s.lands.burgundy.own, facts: ['dijoncourt'],
  // the baths are being built until 1386; a turn of a whole year shows its summer
  state: s => ({ season: s.pace === 'year' ? 2 : s.season, rain: s.season % 2 ? .7 : .35, baths: s.year > 1386 ? 1 : 0 }),
  hello: s => s.lands.burgundy.unrest > 55 ? 'The guards at the gate have been doubled. Nobody explains why.' : s.war ? 'Too many horses in the court, and too few people laughing.' : s.year < 1387 ? 'Hammering everywhere. The duchess is building.' : 'Someone has swept the court for you. Someone else has already walked through it.',
  people: {
    carver: { name: s => (s.year < 1389 ? 'Jean de Marville' : s.year < 1406 ? 'Claus Sluter' : 'Claus de Werve') + ', image carver', button: 'Talk to the carver',
      says: s => s.year > 1410 ? ['He has his tomb now, my lord. People come for the mourners. They stand there for an hour, and then they go home and are kinder to their fathers.', { authority: 2, facts: ['tomb'] }]
        : !P(s) ? ['He is nearly ready to lie down, my lord. People come for the mourners now. They stand here for an hour, and then they go home and are kinder to their fathers.', { authority: 2, facts: ['tomb'] }]
        : s.year < 1389 ? ['Small arches first, my lord. One day there will be a man weeping for you in every one of them. I did not want to start with the men. It seemed to be hurrying you.', { authority: 2, facts: ['tomb'] }]
        : ['My old master left me your arches. I have begun on the men inside them. They came out sadder than I meant, so I shall leave them as they are.', { authority: 2, facts: ['tomb'] }] },
    clerk: { name: 'A clerk of the accounts', button: 'Talk to the clerk',
      says: (s, r) => s.traitor && r.chance(.5) ? ['I add up what your steward signs for, my lord. He signs for thirteen candles and we burn twelve. I do not know who sits up writing by the thirteenth. I only know that it is not me.', { flag: 'hint' }]
        : s.res.gold < 15 ? ['There is an echo in the treasury, my lord. But I have found a toll that nobody has collected since the old duke died. The bridge is still there. I went to look.', { gold: 5 }]
        : ['It all balances. I have counted it three times, because I did not believe it either.', { gold: 3, authority: 1 }] },
    nurse: { name: 'The children\'s nurse', button: 'Talk to the nurse',
      says: s => young(s, 'john') || young(s, 'girl') ? ['There has been a war on the second floor, my lord. One side had a wooden sword and the other had a book. The book won. They are asking when you are coming up.', { op: { john: 6, girl: 6, margaret: 3 } }]
        : Object.values(s.people).some(p => p.kin && p.alive && p.child) ? ['The little one asked me what a duke does all day. I said that he comes upstairs before supper. I should be so glad if that were true.', { op: { anthony: 6, john: 6, margaret: 3 } }]
        : ['It is quiet up there now. You can hear the vanes turn on the roof. I still set out the small cups in the morning, and then I put them back.', { op: { margaret: 5 }, authority: 1 }] },
    groom: { name: 'A groom', button: 'Talk to the groom',
      says: s => s.war || s.res.soldiers > 45 ? ['Forty horses came in last night, my lord, and half of them limp. Give me honey, clean straw and three weeks without heroes.', { soldiers: 3 }]
        : has(s, 'margaret') ? ['They say the duchess is getting a sea pig for the pond. A pig, from the sea. They asked me who would feed it. I said that I do horses, my lord, and that I would like that written down.', { supplies: 3, facts: ['porpoise'] }]
        : ['Hay is dear, oats are dearer, and the mule is in foal, which I am told cannot happen. I have decided to call it a good sign.', { supplies: 4 }] }
  },
  things: {
    tourneuve: { button: 'Look at the New Tower' }, dukehall: { button: 'Look at the great hall' }, saintechapelle: { button: 'Look at the chapel' }, jacquemart: { button: 'Look up at the clock' }, redgalleries: { button: 'Look at the red galleries' },
    chancery: { button: 'Look at the chancellery' }, dukekitchen: { button: 'Look at the kitchen' }, duchessbaths: { button: 'Look at the baths' }, bathsgarden: { button: 'Look at the garden' }
  }
}
