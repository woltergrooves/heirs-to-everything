// Short words for scenes and actions, so that content files read almost like notes.
export const D = 'documented', X = 'disputed', I = 'invented'
export const age = (s, k) => s.year - s.people[k].born      // age(s, 'john')
export const me = s => s.people[s.ruler]                    // whoever rules now
export const P = s => s.ruler === 'philip', J = s => s.ruler === 'john'
export const has = (s, k) => s.people[k]?.alive             // is this person alive?
export const kid = s => has(s, 'john') && !J(s)
export const trait = (s, k) => Object.values(s.people[s.ruler].traits || {}).includes(k)
export const skill = (s, k) => (s.people[s.ruler].sk?.[k] ?? 5) - 5  // how far above or below average the ruler is
export const mine = (s, l) => s.lands[l]?.own && !s.lands[l].by      // a land you rule yourself, not through a relative
export const they = p => p.sex === 'f' ? { he: 'she', him: 'her', his: 'her', He: 'She', His: 'Her', boy: 'girl', son: 'daughter', brother: 'sister', man: 'woman' } : { he: 'he', him: 'him', his: 'his', He: 'He', His: 'His', boy: 'boy', son: 'son', brother: 'brother', man: 'man' }
