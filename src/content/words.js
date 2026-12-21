// Short words for scenes and actions, so that content files read almost like notes.
export const D = 'documented', X = 'disputed', I = 'invented'
export const age = (s, k) => s.year - s.people[k].born      // age(s, 'john')
export const me = s => s.people[s.ruler]                    // whoever rules now
export const P = s => s.ruler === 'philip', J = s => s.ruler === 'john'
export const has = (s, k) => s.people[k]?.alive             // is this person alive?
export const kid = s => has(s, 'john') && !J(s)
export const trait = (s, k) => s.people[s.ruler].trait === k
