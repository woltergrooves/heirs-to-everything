// The rules. Pure functions on a plain state object; nothing here knows about the screen.
export { newRun, SAVE } from './setup.js'
export { age, held, cap, fx, learn, chronicle } from './effects.js'
export { LAST_YEAR, heirs, takeHeirloom, won, finish } from './house.js'
export { startTurn, endTurn, crisis } from './turn.js'
export { choose, afterScene } from './council.js'
export { ACTIONS, act, costOk, doneOnce } from './actions.js'
export { BATTLE, battleStep, battleDone } from './war.js'
export { talk } from './talk.js'
