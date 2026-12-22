// Invented. His name and house are drawn at the start of a run, see rules/setup.js.
export default {
  id: 'rival', order: 8, born: 1351, sex: 'm', sk: { rule: 5, war: 7, words: 7, guile: 9 }, name: s => `${s.rival.first} of ${s.rival.house}`, op: s => s.rival.returns ? -45 : -12,
  model: 'noble', portrait: 'noble',
  look: { eye: 'grey', hair: '#3a2a20', brow: 'eyebrow010', strands: 'bob02', gown: '#2a3f6a', gownSheen: '#7a98d0', wool: '#1f2a44', mantle: '#3a2a14', mantleSheen: '#a08050', weave: .3 },
  role: s => s.rival.returns ? 'Hereditary enemy' : 'Your rival', shown: s => !s.rival.hidden
}
