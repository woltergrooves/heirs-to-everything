// Family.
import { D, I, age, P, has, kid } from '../words.js'
export default [
  { id: 'sick', who: 'steward', mood: 'sad', label: I, must: s => s.ill === 1,
    t: s => `The physicians have stopped arguing, my lord, and that is never good. It is your chest. They say a season, perhaps less. ${s.res.authority < 35 ? 'There are men in the corridor who have started talking quietly. ' : ''}What would you have me put in order while there is time?`,
    c: [
      { l: 'The succession. Call them all to swear.', h: 'gold- authority+ family+', do: (s, r, f) => { f({ gold: -Math.min(8, s.res.gold), flag: 'sworn', authority: 4, op: { john: 6 } }); return 'They come and kneel one after another, a whole grey afternoon of hands between your hands. You remember every name.' } },
      { l: 'My soul. Give to the poor.', h: 'gold- calm+', do: (s, r, f) => { f({ gold: -Math.min(12, s.res.gold), unrest: { all: -10 }, flag: 'alms' }); return 'They queue around the palace in the rain. An old woman takes your hand and tells you that you are not so bad.' } },
      { l: 'Nothing. I am not dying this year.', h: 'risk', do: (s, r, f) => { if (r.chance(.3)) { f({ illEnd: 1, authority: 6 }); return 'In spring you are out riding, furious and thin. The physicians call it a miracle, and send their bill.' } f({}); return 'You say it again in the evening, and once more to the priest.' } }] },
  { id: 'anthony', who: 'margaret', mood: 'warm', label: D, fact: 'anthony', once: 1, w: 40, when: s => P(s) && s.year >= 1384 && s.turn >= 3 && s.year <= 1387 && has(s, 'margaret'),
    t: () => 'A boy. Look at him, he is outraged. I should like to call him Anthony. Two sons, my love. That is a dynasty, or a quarrel. We shall have to see which one we raise.',
    c: [
      { l: 'Raise him to follow his brother.', h: 'family+', do: (s, r, f) => { f({ born: ['anthony', 'Anthony', 'm'], op: { john: 8, margaret: 6 }, supplies: -2 }); return 'John is brought in to see him. He holds the baby very carefully, as if it were a loaded crossbow.' } },
      { l: 'Raise him to rule something of his own.', h: 'brabant+ family-', do: (s, r, f) => { f({ born: ['anthony', 'Anthony', 'm'], promise: ['anthony', 'brabant'], claim: 6, op: { john: -8, margaret: 8 }, flag: 'anthonyrules' }); return '"Brabant," says Margaret, before you do. You are both very tired, and very pleased with each other.' } }] },
  { id: 'margquarrel', who: 'margaret', mood: 'stern', label: I, w: 5, cool: 7, when: s => has(s, 'margaret') && !P(s) === false && s.lands.flanders.unrest > 48 && s.turn > 4,
    t: () => 'Your bailiffs have been in my towns again. I had it from a baker\'s wife in Ypres, who had it from her own broken door. When you tax Flanders you tax my name. I would like you to remember whose it is.',
    c: [
      { l: 'You are right. I will recall them.', h: 'gold- calm+ family+', do: (s, r, f) => { f({ gold: -8, unrest: { flanders: -14 }, op: { margaret: 14 } }); return 'She thanks you, and stays for supper. It has been some weeks since she did that.' } },
      { l: 'Your name does not pay soldiers.', h: 'gold+ family-', do: (s, r, f) => { f({ gold: 7, op: { margaret: -20 }, unrest: { flanders: 5 }, mem: ['margaret', 'You told her that her name pays for nothing.', -20] }); return '"No," she says. "It only gave you somewhere to spend it."' } }] },
  { id: 'johnhot', who: 'john', mood: 'angry', label: I, w: 6, cool: 15, when: s => P(s) && kid(s) && age(s, 'john') >= 18 && !(s.flags.crusade && !s.seen.includes('ransom')),
    t: s => s.last?.johnhot && s.turn - s.last.johnhot > 0 ? `He has done it again, Father. ${s.people.rival.name}. This time there is a song, with four verses, and I am in all of them. The stable boys know it. I should like to meet him somewhere flat, with a lance.` : `They laughed at me, Father. At table, in front of the English envoy. ${s.people.rival.name} said I have your nose and my mother's courage. I want him to answer for it with a lance.`,
    c: [
      { l: 'Then answer him. In the lists, by the rules.', h: 'family+ rival- risk', do: (s, r, f) => { const ok = r.chance(.6); f(ok ? { op: { john: 14, rival: -14 }, authority: 6, rival: -6, chron: 'John unhorsed your rival before the whole court.' } : { op: { john: 4, rival: -4 }, authority: -6, rival: 5 }); return ok ? 'He puts him on his back in the second pass. The noise is wonderful. John looks for your face in the crowd before he looks for anyone else\'s.' : 'He is unhorsed twice. He gets up twice. That is the part they talk about afterwards, though not to him.' } },
      { l: 'A duke\'s son does not hear such things.', h: 'authority+ family-', do: (s, r, f) => { f({ authority: 4, op: { john: -14 }, mem: ['john', 'You told him to swallow an insult.', -14] }); return '"I heard it," he says. "So did you."' } }] },
  { id: 'girlwants', who: 'margaret', label: I, once: 1, w: 6, when: s => P(s) && has(s, 'girl') && has(s, 'margaret') && age(s, 'girl') >= 15 && !s.flags.cambrai,
    t: () => 'Our daughter has read every account book in the palace, and she has found Odet out twice. She asks to sit in the council. I said I would ask you, since you like to be asked.',
    c: [
      { l: 'Give her a chair.', h: 'gold+ family+ authority-', do: (s, r, f) => { f({ gold: 8, authority: -3, op: { girl: 30, margaret: 12, steward: -8 }, sk: { girl: { rule: 1 } }, mem: ['girl', 'You gave her a chair at the council.', 30], flag: 'girlcouncil' }); s.traitor = false; return 'She brings her own ink. Within the month Odet has discovered an error of forty pounds, in your favour, and he is sweating.' } },
      { l: 'Find her a husband instead.', h: 'authority+ family-', do: (s, r, f) => { f({ authority: 5, op: { girl: -26, margaret: -10 }, mem: ['girl', 'She asked for a chair and got a wedding.', -26], rel: { bavaria: 12 } }); return 'She takes it calmly, and she takes the account books with her.' } }] }
]
