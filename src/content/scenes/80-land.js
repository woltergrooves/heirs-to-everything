// The land.
import { X, I, P, has } from '../words.js'
import { word } from '../../rules/family.js'
export default [
  { id: 'debt', who: 'steward', label: I, once: 1, must: s => s.flags.debt && s.turn >= (s.debt || 99),
    t: () => 'The Lombards are here, my lord. The same beautiful handwriting. They would like their twenty back, and ten more for the pleasure of waiting.',
    c: [
      { l: 'Pay them.', h: 'gold- authority+', if: s => s.res.gold >= 30, do: (s, r, f) => { f({ gold: -30, authority: 5 }); return 'They bow all the way to the door. You could borrow twice as much tomorrow, and they would like you to know it.' } },
      { l: 'Give them the tolls of Lille for a while.', h: 'calm-', do: (s, r, f) => { f({ unrest: { flanders: 12 }, authority: -3 }); return 'They are very thorough about the tolls. Lille writes to you weekly.' } },
      { l: 'What debt?', h: 'authority- risk', do: (s, r, f) => { f({ authority: -13, flag: 'nocredit', op: { steward: -6 } }); return 'They do not shout. They fold the paper, and by summer no banker between Bruges and Lucca knows your name.' } }] },
  { id: 'plague', who: 'steward', mood: 'sad', label: I, w: 5, cool: 14, when: s => s.turn > 3 && (s.omen === 'plague' || s.year > 1390),
    t: () => 'It is the sickness, my lord. It came in at Sluis, and it is in Bruges now. The bells have stopped, because there is no one to ring them. Shall we close the roads?',
    c: [
      { l: 'Close them. Feed those inside.', h: 'supplies- gold- calm+', do: (s, r, f) => { f({ supplies: -12, gold: -6, unrest: { flanders: -6 }, authority: 4 }); return 'It passes, as it does. In one street they have painted your arms on a wall, badly, with great affection.' } },
      { l: 'Keep trade moving.', h: 'gold+ calm- risk', do: (s, r, f) => { f({ gold: 8, unrest: { flanders: 14, artois: 8 }, soldiers: -8 }); if (r.chance(.12) && has(s, 'girl') && s.ruler !== 'girl') { f({ kill: 'girl' }); return 'The ships come in, and so does everything on them. ' + `Your ${word(s, s.ruler, 'girl')} Margaret sickens on a Tuesday.` } return 'The ships come in, and so does everything on them.' } }] },
  { id: 'harvest', who: 'steward', label: I, w: 5, cool: 13, when: s => s.turn > 2,
    t: s => ['It has rained since midsummer, and the grain is standing black in the fields. The barns belong to the abbeys and the abbots belong to God, so I thought I had better ask you.', 'No rain since Easter, my lord. The mills have stopped, and the millers are sitting in the shade looking philosophical. The abbeys have grain, and they have good locks.', 'Hail, my lord, as large as eggs, for a quarter of an hour. That was the harvest. The abbots say it is a sign, and that the sign does not apply to their barns.'][s.turn % 3],
    c: [
      { l: 'Buy grain from the Baltic.', h: 'gold- supplies+', if: s => s.res.gold >= 10, do: (s, r, f) => { f({ gold: -10, supplies: 16, unrest: { all: -3 } }); return 'The ships from the east come in low in the water. Bread stays dear, but it stays bread.' } },
      { l: 'Open the abbeys\' barns.', h: 'supplies+ authority- calm+', do: (s, r, f) => { f({ supplies: 14, authority: -6, unrest: { all: -6 } }); return 'Three abbots write to the pope. Nine villages name a child after you.' } },
      { l: 'Everyone must tighten their belts.', h: 'supplies- calm-', do: (s, r, f) => { f({ supplies: -10, unrest: { all: 8 } }); return 'They do. Then they run out of belt.' } }] },
  { id: 'weavers', who: 'steward', label: I, w: 6, cool: 13, when: s => s.lands.flanders.unrest > 34 && !s.ghent.revolt,
    t: s => `The weavers of Ypres have put down their shuttles. They say wool costs more and cloth pays less, and that ${s.rel.england < 0 ? 'your quarrel with England' : 'your tax on every bale'} is the reason. They are very orderly. That is what worries me.`,
    c: [
      { l: 'Lower the duty on wool.', h: 'gold- calm+', do: (s, r, f) => { f({ gold: -8, unrest: { flanders: -16 } }); return 'By Friday the whole town rattles again. It is an ugly noise, and you have come to like it.' } },
      { l: 'Write to London about wool.', h: 'england+ risk', do: (s, r, f) => { const ok = r.chance(.5 + s.rel.england / 200); f(ok ? { rel: { england: 16 }, unrest: { flanders: -10 }, gold: 5 } : { authority: -4, unrest: { flanders: 4 } }); return ok ? 'London is delighted to be asked. It turns out that they have a great many sheep.' : 'London replies with a list of its own complaints, going back to your grandfather.' } },
      { l: 'Send them back to work.', h: 'soldiers- calm- authority+', do: (s, r, f) => { f({ soldiers: -5, unrest: { flanders: 12 }, authority: 5 }); return 'They go back. The cloth they make that month has a mistake in it, the same mistake, in every single piece.' } }] },
  { id: 'sculptor', who: 'steward', label: X, fact: 'sluter', once: 1, w: 12, when: s => P(s) && s.year >= 1385 && s.year <= 1390 && s.res.gold > 14,
    t: () => 'There is a stone carver from Haarlem outside. He says he can make a prophet look as if he has just remembered something terrible. He wants a wage, a workshop and no advice. It would be for your tomb, my lord, eventually.',
    c: [
      { l: 'Give him everything he asks for.', h: 'gold- authority+', do: (s, r, f) => { f({ gold: -14, authority: 13, level: 'burgundy', flag: 'patron', chron: 'You brought a stone carver from Haarlem to Dijon and left him alone.' }); return 'You visit once, in the dust. A stone face turns towards the light and you step back. You had been about to apologise to it.' } },
      { l: 'I am not dead yet.', h: 'gold+', do: (s, r, f) => { f({ gold: 2 }); return 'He nods, as if you had said something quite ordinary, and leaves. You think about the prophet from time to time.' } }] },
  { id: 'tourney', who: 'rival', mood: 'warm', label: I, w: 4, cool: 16, when: s => !s.rival.hidden && !s.war && s.res.gold > 14 && s.turn > 4,
    t: s => `Hold a tournament, ${s.people[s.ruler].name}. Our young men are bored, and bored young men with swords become my friends. I would honestly rather they fell off horses for a week.`,
    c: [
      { l: 'A week of it. Trumpets and all.', h: 'gold- authority+ rival-', do: (s, r, f) => { f({ gold: -10, authority: 9, rival: -8, soldiers: 6, op: { rival: 8 } }); return 'Forty-one broken lances, one broken collarbone, no wars. Your rival wins the prize for the best fall.' } },
      { l: 'I have better uses for gold.', h: 'authority-', do: (s, r, f) => { f({ authority: -3, rival: 4 }); return '"Then I shall hold one," he says. He does, and it is excellent.' } }] },
  { id: 'coins', who: 'steward', label: I, w: 5, cool: 13, when: s => s.res.gold < 14 && s.turn > 3,
    t: () => 'We are poor, my lord. I have a suggestion, and I ask you not to look at me while I make it. If each new coin held a little less silver, no one would notice for almost a year.',
    c: [
      { l: 'A little less silver, then.', h: 'gold+ calm- authority-', do: (s, r, f) => { f({ gold: 24, authority: -7, unrest: { all: 7 }, flag: 'badcoin' }); return 'It takes them four months. The baker in Bruges starts biting everything you mint.' } },
      { l: 'My name is on those. No.', h: 'authority+', do: (s, r, f) => { f({ authority: 6, op: { steward: 5 } }); return 'He looks relieved. "I had to ask," he says. "That is rather my work."' } }] },
  { id: 'friars', who: 'steward', label: I, w: 4, cool: 16, when: s => s.turn > 5,
    t: s => `There is a barefoot friar preaching in ${s.lands.artois.unrest > s.lands.burgundy.unrest ? 'Arras' : 'Dijon'}, my lord. He says God has counted your spoons. The crowds are large, and he has a very carrying voice.`,
    c: [
      { l: 'Go and hear him, on foot.', h: 'calm+ authority-', do: (s, r, f) => { f({ unrest: { all: -8 }, authority: -2 }); return 'He sees you, stops, and then goes on about the spoons, louder. Afterwards he asks for a blanket for someone else.' } },
      { l: 'Give him a larger church, further away.', h: 'gold- calm+', do: (s, r, f) => { f({ gold: -5, unrest: { all: -3 } }); return 'He goes. The church is very cold, and very full.' } },
      { l: 'Silence him.', h: 'calm- authority+', do: (s, r, f) => { f({ authority: 4, unrest: { all: 9 } }); return 'He is quiet now. Everyone else has started.' } }] },
  { id: 'flood', who: 'steward', mood: 'sad', label: I, w: 4, cool: 16, when: s => s.turn > 5 && !s.war,
    t: () => 'The sea came over the dykes in the night, on the coast beyond Sluis. Villages, my lord, not fields. The people are sitting on the church roofs. The dyke reeves say it was the lord\'s duty to mend them. They mean you.',
    c: [
      { l: 'Every boat and every barrel we have.', h: 'supplies- gold- calm+ authority+', do: (s, r, f) => { f({ supplies: -10, gold: -7, unrest: { flanders: -14 }, authority: 7 }); return 'You go yourself. You are no use at all with a rope, and they never forget that you tried.' } },
      { l: 'Rebuild the dykes in spring.', h: 'gold- calm-', do: (s, r, f) => { f({ gold: -6, unrest: { flanders: 6 } }); return 'In spring there are good new dykes, and fewer people behind them.' } }] }
]
