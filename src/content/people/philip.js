// The first ruler. `look` dresses the close-up model; `model` is the file in public/assets/mdl.
export default {
  id: 'philip', order: 1, name: 'Philip', born: 1342, sex: 'm', kin: 1, op: 100, wed: 'margaret', sk: { rule: 7, war: 6, words: 7, guile: 6 }, fact: 'philip', body: { hair: 0, eye: 0, nose: .8, wear: 0 },
  model: 'philip', portrait: 'philip',
  look: { eye: 'brown', hair: '#6b4a30', brow: 'eyebrow010', strands: 'bob02', gown: '#0f0f12', gownSheen: '#5a5a70', mantle: '#4a0d14', mantleSheen: '#b84a50', wool: '#1a1a20' },
  title: 'Duke of Burgundy' // people with kin: 1 need no role; the game works out what they are to whoever rules
}
