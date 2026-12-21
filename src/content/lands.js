// The lands you can hold, and the courts you deal with. `seat` is a town in towns.js.
// own, unrest and level are the situation in February 1384.
export const LANDS = {
  burgundy: { name: 'Burgundy', seat: 'dijon', own: 1, unrest: 12, level: 1 },
  comte: { name: 'The Free County', seat: 'dole', own: 1, unrest: 18, level: 0 },
  nevers: { name: 'Nevers', seat: 'nevers', own: 1, unrest: 14, level: 0 },
  artois: { name: 'Artois', seat: 'arras', own: 1, unrest: 24, level: 0 },
  flanders: { name: 'Flanders', seat: 'bruges', own: 1, unrest: 58, level: 1, also: ['ypres', 'lille', 'antwerp'] },
  brabant: { name: 'Brabant', seat: 'brussels', own: 0, unrest: 0, level: 0, also: ['leuven'] }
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
  guelders: { foe: 'nijmegen', you: 'leuven', field: 'leuven' },
  rival: { foe: 'dole', you: 'dijon', field: 'dole' },
  liege: { foe: 'liege', you: 'brussels', field: 'liege' }
}
export const start = () => Object.fromEntries(Object.entries(LANDS).map(([k, l]) => [k, { own: l.own, unrest: l.unrest, level: l.level }]))
