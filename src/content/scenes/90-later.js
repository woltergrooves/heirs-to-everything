// The later years.
import { I, age, P, has } from '../words.js'
export default [
  { id: 'claimants', who: 'steward', mood: 'stern', label: I, once: 1, w: 40, when: s => s.lands.brabant.own && s.year >= (s.brabantWon || 9999) + 1 && !s.war,
    t: () => 'Brabant is yours, my lord, and that has reminded several cousins that they exist. They have pooled their grievances and hired an army. They have even agreed on a banner, which took them longest.',
    c: [
      { l: 'Let them come.', h: 'risk authority+', do: (s, r, f) => { f({ authority: 4, war: { foe: 'guelders', name: 'the claimants to Brabant', str: r.int(40, 54), land: 'brabant' } }); return 'They come in good order, singing. You can hear that they have not agreed on the tune.' } },
      { l: 'Give the towns of Brabant a charter first.', h: 'authority- calm+', do: (s, r, f) => { f({ authority: -11, unrest: { brabant: -24 }, war: { foe: 'guelders', name: 'the claimants to Brabant', str: r.int(24, 34), land: 'brabant' } }); return 'Leuven and Brussels read every line, and then they shut their gates on the cousins. It is the most expensive paper you have ever signed.' } },
      { l: 'Buy the cousins, one at a time.', h: 'gold-', if: s => s.res.gold >= 32, do: (s, r, f) => { f({ gold: -32, chron: 'You bought off the claimants to Brabant.' }); return 'The first is cheap. The last one has worked out that he is the last one.' } }] },
  { id: 'secondchance', who: 'steward', label: I, once: 1, w: 40, when: s => !s.lands.brabant.own && s.joannaDied && s.year >= s.joannaDied + 2 && s.year <= 1415 && !s.war,
    t: () => 'The new duke of Brabant has quarrelled with Leuven, with Brussels and with his own cook. Joanna\'s old councillors have written to us. They do not say that they made a mistake. They say the weather was better under Joanna.',
    c: [
      { l: 'Then we shall bring better weather.', h: 'soldiers- brabant+ risk', if: s => s.res.soldiers >= 14, do: (s, r, f) => { f({ war: { foe: 'guelders', name: 'the new duke of Brabant', str: r.int(42, 56), land: 'brabant', prize: 1 } }); return 'You cross the border on a clear morning. Somebody has left the gate of the first town open, and a table with bread on it.' } },
      { l: 'Not by the sword.', h: 'calm+ authority-', do: (s, r, f) => { f({ authority: -2, unrest: { all: -6 } }); return 'The councillors do not write again. Every autumn, for some years, a barrel of beer arrives from Leuven without a note.' } }] },
  { id: 'brothers', who: 'steward', label: I, once: 1, w: 7, when: s => s.year >= 1398 && s.res.gold > 12,
    t: () => 'Three young brothers from Nijmegen are painting a Bible for you, my lord. I looked in. One does skies, one does faces, and one does nothing but the hairs on the donkeys. At this rate they will finish when I am dead.',
    c: [
      { l: 'Let them take all the time they need.', h: 'gold- authority+', do: (s, r, f) => { f({ gold: -9, authority: 10 }); return 'You are shown one page. The sky has a colour in it that you had seen a hundred times and never noticed.' } },
      { l: 'Fewer donkeys.', h: 'gold+', do: (s, r, f) => { f({ gold: 3, authority: -1 }); return 'They finish early. The donkeys look at you out of the page in a way that you find hard to bear.' } }] },
  { id: 'pretender', who: 'steward', label: I, once: 1, w: 7, when: s => s.reign > 1,
    t: s => `There is a man in Besançon who says he is your ${s.ruler === 'philip' ? 'brother' : 'half-brother'}, my lord. He has the nose. He also has a very affecting story about a mill. People are bringing him eggs.`,
    c: [
      { l: 'Bring him here. I want to see the nose.', h: 'risk', do: (s, r, f) => { const ok = r.chance(.6); f(ok ? { authority: 7, unrest: { comte: -10 } } : { authority: -8, rival: 6 }); return ok ? 'He is a very good liar and quite a good falconer. You keep him for the falcons.' : 'He weeps, he kneels, and he calls you brother in front of everyone. Your own aunt says, rather loudly, that it is a remarkable nose.' } },
      { l: 'Ignore him. Eggs do not make a duke.', h: 'calm-', do: (s, r, f) => { f({ unrest: { comte: 9, burgundy: 4 } }); return 'By winter he has moved on to chickens.' } }] },
  { id: 'wolves', who: 'steward', label: I, once: 1, w: 6, when: s => s.turn > 6,
    t: () => 'Wolves, my lord. In the streets of Autun, in daylight. The bishop has forbidden them to enter the churches, and so far they have obeyed him, which has done wonders for his reputation.',
    c: [
      { l: 'A bounty on every pelt.', h: 'gold- calm+', do: (s, r, f) => { f({ gold: -6, unrest: { burgundy: -10 } }); return 'By spring there are no wolves, and a suspicious shortage of large dogs.' } },
      { l: 'I will hunt them myself.', h: 'authority+ risk', do: (s, r, f) => { const ok = r.chance(.75) || age(s, s.ruler) < 50; f(ok ? { authority: 9, unrest: { burgundy: -5 } } : { authority: 3, supplies: -4 }); return ok ? 'You come back muddy to the hips, with one old grey wolf who looked at you as if he knew your rank.' : 'You fall off in front of the wolf. It is hard to say which of you is more embarrassed.' } }] },
  { id: 'bells', who: 'steward', label: I, once: 1, w: 6, when: s => s.turn > 4 && !s.ghent.revolt,
    t: () => 'Two towns in Artois are at law over a bell. Each says the other stole it in 1320. They have spent more on lawyers than on the church. The bell itself is cracked, and I am told that it sounds like a dropped pan.',
    c: [
      { l: 'Have it melted, and cast two small ones.', h: 'authority+ calm+', do: (s, r, f) => { f({ gold: -3, authority: 5, unrest: { artois: -14 } }); return 'Both towns are furious, together, for the first time in sixty years. By Christmas they are holding a joint fair to complain about you.' } },
      { l: 'I will take the bell.', h: 'calm- authority-', do: (s, r, f) => { f({ authority: -2, unrest: { artois: 6 }, supplies: 2 }); return 'It hangs in your courtyard. It does sound like a dropped pan.' } }] },
  { id: 'nightvisit', who: 'margaret', mood: 'sad', label: I, once: 1, w: 7, when: s => P(s) && s.year >= 1394 && has(s, 'margaret'),
    t: s => `I could not sleep either. I was counting. We have been married ${s.year - 1369} years, and I think we have been in the same room for six of them. I do not say it as a complaint. I only wondered whether you had counted too.`,
    c: [
      { l: 'Stay at home this season. Let them wait.', h: 'authority- family+', do: (s, r, f) => { f({ authority: -6, op: { margaret: 32 }, unrest: { flanders: -8 }, mem: ['margaret', 'You stayed home, once, for no reason at all.', 32] }); s.actions = Math.max(1, s.actions - 1); return 'Nothing happens that anyone would write down. You play chess, badly, by a window. She lets you win once, and tells you so.' } },
      { l: 'Six years is more than most.', h: 'family-', do: (s, r, f) => { f({ op: { margaret: -8 } }); return '"That is true," she says, and she goes on looking at the candle.' } }] },
  { id: 'letterengland', who: 'steward', label: I, w: 5, cool: 13, when: s => s.turn > 4 && s.rel.england > -30 && !P(s) || s.turn > 6 && s.rel.england > 0,
    t: () => 'A letter from London, my lord, with three seals and very little in it. They would like a truce for merchants. They would like Paris not to hear of it.',
    c: [
      { l: 'Sign it.', h: 'gold+ england+ france- risk', do: (s, r, f) => { const c = r.chance(.35); f({ gold: 12, rel: { england: 18, france: c ? -22 : 0 }, unrest: { flanders: -7 }, authority: c ? -3 : 0 }); return c ? 'The wool comes in. So does a letter from Paris that begins "We are surprised".' : 'The wool comes in. No one says a word, and no one asks why the looms are so loud.' } },
      { l: 'Send it on to Paris, unopened.', h: 'france+ england-', do: (s, r, f) => { f({ rel: { france: 18, england: -16 }, authority: 2 }); return 'Paris is touched. Paris also asks how you knew there was nothing in it.' } }] }
]
