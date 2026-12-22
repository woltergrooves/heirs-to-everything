// The lands you can hold, and the courts you deal with. `seat` is a town in towns.js.
// own, unrest and level are the situation in February 1384.
// law: how a land judges a new lord (see accepts() in rules/will.js), wants: the same in words. title: for a relative who rules it.
export const LANDS = {
  burgundy: { name: 'Burgundy', seat: 'dijon', own: 1, unrest: 12, level: 1, title: ['Duke', 'Duchess'], law: 'son', wants: 'Wants a son, as long as there is one.' },
  comte: { name: 'The Free County', seat: 'dole', own: 1, unrest: 18, level: 0, title: ['Count', 'Countess'], law: '', wants: 'Takes whoever holds the castles.' },
  nevers: { name: 'Nevers', seat: 'nevers', own: 1, unrest: 14, level: 0, title: ['Count', 'Countess'], law: '', wants: 'Takes whoever you send.' },
  artois: { name: 'Artois', seat: 'arras', own: 1, unrest: 24, level: 0, title: ['Count', 'Countess'], law: '', wants: 'Came to you through a woman, and takes a daughter as readily as a son.' },
  flanders: { name: 'Flanders', seat: 'bruges', own: 1, unrest: 58, level: 1, title: ['Count', 'Countess'], law: 'towns', wants: 'The towns want someone they know, or someone who talks well.', also: ['ypres', 'lille', 'antwerp'] },
  brabant: { name: 'Brabant', seat: 'brussels', own: 0, unrest: 0, level: 0, title: ['Duke', 'Duchess'], law: 'own', wants: 'Wants a duke of its own, not a share of Burgundy\'s.', also: ['leuven'] }
}
// `rel` is the relation that gifts improve
export const COURTS = {
  france: { town: 'paris', name: 'Paris', x: 'The court of France', rel: 'france' },
  england: { town: 'london', name: 'London', x: 'The court of England', rel: 'england' },
  holland: { town: 'dordrecht', name: 'Holland', x: 'Holland, Zeeland and Hainaut, governed by Albert of Bavaria', rel: 'bavaria' },
  guelders: { town: 'nijmegen', name: 'Guelders', x: 'Duke William keeps a small army and a long list of claims', rel: 'guelders' },
  brabant: { town: 'brussels', name: 'Brabant', x: 'The rich duchy next door', rel: 'brabant' }
}
// where an enemy army stands, where yours stands, where the camera looks during a battle
export const FRONTS = {
  kin: { foe: 'nevers', you: 'dijon', field: 'nevers' },
  guelders: { foe: 'nijmegen', you: 'leuven', field: 'leuven' },
  rival: { foe: 'dole', you: 'dijon', field: 'dole' },
  liege: { foe: 'liege', you: 'brussels', field: 'liege' }
}
export const start = () => Object.fromEntries(Object.entries(LANDS).map(([k, l]) => [k, { own: l.own, unrest: l.unrest, level: l.level }]))
