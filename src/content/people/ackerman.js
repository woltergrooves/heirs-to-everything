export default {
  id: 'ackerman', order: 5, name: 'Frans Ackerman', born: 1340, op: -40, sk: { rule: 5, war: 8, words: 7, guile: 8 }, fact: 'ackerman',
  model: 'ackerman', portrait: 'ackerman',
  look: { eye: 'blue', hair: '#6a5a48', brow: 'eyebrow010', gown: '#4a4a40', gownSheen: '#8a8a78', wool: '#6a3a22', weave: 0 },
  role: 'Captain of Ghent', shown: s => s.met.includes('ackerman') || !!s.ghent.revolt,
  frail: 62, death: 'Frans Ackerman is dead.'
}
