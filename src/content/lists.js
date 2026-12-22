// Short lists: characters, skills, heirlooms, mottos, omens and the houses your rival can come from.
// k: where a trait comes from. born: at birth, often from a parent. raised: from whoever brought you up. life: from what happened to you.
export const TRAITS = {
  proud: { k: 'born', n: 'Proud', d: 'authority grows by itself' },
  patient: { k: 'born', n: 'Patient', d: 'people calm down sooner' },
  reckless: { k: 'born', n: 'Reckless', d: 'fights better than anyone expects' },
  shrewd: { k: 'born', n: 'Shrewd', d: 'finds a little extra gold' },
  charming: { k: 'born', n: 'Charming', d: 'gifts impress more' },
  hardy: { k: 'born', n: 'Hardy', d: 'seldom ill' },
  sickly: { k: 'born', n: 'Sickly', d: 'ill more often, and sooner' },
  pious: { k: 'raised', n: 'Pious', d: 'granted rights calm people more' },
  generous: { k: 'raised', n: 'Generous', d: 'the family forgives sooner' },
  suspicious: { k: 'raised', n: 'Suspicious', d: 'the rival grows more slowly' },
  learned: { k: 'raised', n: 'Learned', d: 'holding court brings more authority' },
  stern: { k: 'raised', n: 'Stern', d: 'angry lands cool faster, the family more slowly' },
  dutiful: { k: 'raised', n: 'Dutiful', d: 'people swear loyalty sooner after a death' },
  worldly: { k: 'raised', n: 'Worldly', d: 'France warms to you every turn' },
  unflinching: { k: 'life', n: 'Unflinching', d: 'has seen worse, and fights that way' },
  tested: { k: 'life', n: 'Tested', d: 'knows what a battle is' },
  bitter: { k: 'life', n: 'Bitter', d: 'was passed over. Rules hard, and makes enemies' },
  mourning: { k: 'life', n: 'Mourning', d: 'lost a child. People are gentler with you, and orders come later' },
  humbled: { k: 'life', n: 'Humbled', d: 'came back from a sickbed, and listens better' },
  vengeful: { k: 'life', n: 'Vengeful', d: 'took over from a murdered parent. Fights harder, rests less' }
}
// 0 to 10. d: what it does for a ruler
export const SKILLS = {
  rule: { n: 'Rule', d: 'gold, and quiet lands', good: 'orderly', bad: 'hopeless with accounts' },
  war: { n: 'War', d: 'battles', good: 'at home on a horse', bad: 'no soldier' },
  words: { n: 'Words', d: 'authority, gifts and towns', good: 'good with words', bad: 'short of words' },
  guile: { n: 'Guile', d: 'your rival, and spies', good: 'hard to fool', bad: 'easily fooled' }
}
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
export const RIVALS = [['Renaud', 'Montcorbeau'], ['Guichard', 'Valserre'], ['Thierry', 'Hautebruyère'], ['Aymon', 'Roquenoire'], ['Gautier', 'Sombreval'], ['Evrard', 'Malefosse']]
