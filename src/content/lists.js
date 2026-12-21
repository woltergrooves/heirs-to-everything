// Short lists: characters, heirlooms, mottos, omens and the houses your rival can come from.
export const TRAITS = {
  proud: { n: 'Proud', d: 'authority grows by itself' },
  patient: { n: 'Patient', d: 'people calm down sooner' },
  reckless: { n: 'Reckless', d: 'fights better than he should' },
  shrewd: { n: 'Shrewd', d: 'finds a little extra gold' },
  pious: { n: 'Pious', d: 'granted rights calm people more' },
  generous: { n: 'Generous', d: 'the family forgives sooner' },
  suspicious: { n: 'Suspicious', d: 'the rival grows more slowly' },
  charming: { n: 'Charming', d: 'gifts impress more' }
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
