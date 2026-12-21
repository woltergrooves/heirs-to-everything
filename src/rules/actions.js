// Spending an action on the map. The actions themselves are in content/actions.
import { rng } from './rng.js'
import { ACTIONS } from '../content/index.js'
import { snap, diff } from './effects.js'
import { named } from './council.js'
export { ACTIONS }
export const costOk = (s, a) => Object.entries(ACTIONS[a].cost || {}).every(([k, v]) => s.res[k] >= v)
export const doneOnce = (s, a, land) => !!s.done?.[a + land]
export function act(s, a, land) {
  const A = ACTIONS[a]; if (doneOnce(s, a, land) || s.phase !== 'act' || s.actions < 1 || !A || !A.on(s, land) || !costOk(s, a) || s.battle) return null
  const r = rng(s.rng), b = snap(s); s.actions--; const [x, y] = A.do(s, land, r).map(t => named(s, t)); s.done[a + land] = (s.done[a + land] || 0) + 1; s.rng = r.state; return { x, y, delta: diff(b, snap(s)) }
}
