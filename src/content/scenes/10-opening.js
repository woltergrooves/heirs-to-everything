// The opening.
import { X, I } from '../words.js'
export default [
  { id: 'inherit', who: 'margaret', mood: 'sad', label: X, fact: 'inheritance', once: 1, must: s => s.turn === 1,
    t: () => 'My father is dead, and Flanders is mine. So it is yours to hold beside me. But Ghent has shut its gates, and English silver pays its captains. They were my father\'s subjects before they were your enemies. What will you do with my city?',
    c: [
      { l: 'Starve it until it opens.', h: 'supplies- family- risk', do: (s, r, f) => { f({ supplies: -8, ghent: -9, unrest: { flanders: 7 }, op: { margaret: -12, ackerman: -15 }, mem: ['margaret', 'You chose to starve her city.', -12], flag: 'starve' }); return 'She does not argue. She only says that hungry children have long memories, and that some of them will be your subjects.' } },
      { l: 'Send word that I will listen.', h: 'authority- calm+ family+', do: (s, r, f) => { f({ authority: -4, unrest: { flanders: -8 }, op: { margaret: 10, ackerman: 18 }, mem: ['ackerman', 'You offered to listen before you struck.', 18], flag: 'listen' }); return 'For the first time in weeks she smiles. "Then listen well," she says. "They are proud, and they are right about more than you think."' } },
      { l: 'It is your city. You decide.', h: 'authority- family+', do: (s, r, f) => { f({ authority: -7, op: { margaret: 20 }, ghent: -3, mem: ['margaret', 'You trusted her with Flanders.', 20], flag: 'hers' }); return 'She looks at you for a long moment. "My father never once said that to me," she says. She begins dictating letters before you have left the room.' } }] },
  { id: 'steward1', who: 'steward', label: I, fact: 'steward', once: 1, must: s => s.turn === 1,
    t: s => `Odet, my lord, your steward. I shall be brief, since brevity is free. We have gold for a season and bread for two. ${{ none: '', wool: 'English wool is dear, and the looms of Flanders stand idle. ', plague: 'The ports speak of sickness. ', harvest: 'The barns were half empty before winter. ', paris: 'Paris smiles on you, which never lasts. ', feud: `And ${s.people.rival.name} is buying friends. ` }[s.omen]}Where shall I look for more?`,
    c: [
      { l: 'Squeeze Burgundy. It can bear it.', h: 'gold+ calm-', do: (s, r, f) => { f({ gold: 14, unrest: { burgundy: 9, comte: 4 } }); return 'He writes a figure and underlines it twice. "It can bear it once," he says.' } },
      { l: 'Borrow from the Lombards.', h: 'gold+ risk', do: (s, r, f) => { f({ gold: 20, flag: 'debt', set: { debt: s.turn + 7 } }); return 'The bankers are charming, and their handwriting is beautiful. They will be back.' } },
      { l: 'We shall live within our means.', h: 'authority+', do: (s, r, f) => { f({ authority: 5, op: { steward: 10 } }); return 'Odet closes the book as if it might bruise. "An unusual answer, my lord. I shall remember it."' } }] }
]
