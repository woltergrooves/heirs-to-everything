// Collects everything in this folder by itself. A new file in scenes/, people/, facts/, actions/ or places/ is in the game
// as soon as it exists; nothing has to be registered anywhere. Files are read in order of their names.
import SOURCES from './facts/sources.js'
import HISTORY from './history.js'
const list = g => Object.keys(g).sort().map(k => g[k])
export const SCENES = list(import.meta.glob('./scenes/*.js', { eager: true, import: 'default' })).flat()
export const sceneById = Object.fromEntries(SCENES.map(e => [e.id, e]))
export const WHO = list(import.meta.glob('./people/*.js', { eager: true, import: 'default' })).sort((a, b) => a.order - b.order)
export const PEOPLE = Object.fromEntries(WHO.map(p => [p.id, p]))
export const ACTIONS = Object.assign({}, ...list(import.meta.glob('./actions/*.js', { eager: true, import: 'default' })))
export const FACTS = Object.assign({}, ...list(import.meta.glob(['./facts/*.js', '!./facts/sources.js'], { eager: true, import: 'default' })))
export const PLACES = Object.fromEntries(list(import.meta.glob('./places/*/place.js', { eager: true, import: 'default' })).sort((a, b) => a.order - b.order).map(p => [p.id, p]))
const builders = import.meta.glob('./places/*/scene.js')
// the 3D side of a place, downloaded on first use
export const buildPlace = async (id, ctx) => (await builders[`./places/${id}/scene.js`]()).default(ctx)
export { SOURCES, HISTORY }
export const LABELS = { documented: 'Documented', disputed: 'Disputed', invented: 'Invented' }
