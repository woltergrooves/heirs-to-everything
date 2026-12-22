// What you can do with someone of your own blood. The `land` is the id of a person here.
// n name, d explanation, cost, on(s, id) when it is possible, h hints, do(s, id, r) returns two lines.
import { they } from '../words.js'
import { fx } from '../../rules/effects.js'
const near = (s, k) => s.people[k]?.kin && s.people[k].alive && k !== s.ruler
export default {
  company: { n: 'Spend a week together', d: 'No clerks, no captains.', cost: { supplies: 3 }, on: near, h: 'supplies- family+', do: (s, k, r) => { const p = s.people[k], t = they(p), small = s.year - p.born < 12; fx(s, { supplies: -3, op: { [k]: 9 + r.int(0, 5) } })
    return small ? r.pick([[`You build a mill in the stream. ${t.He} asks why water never gets tired.`, 'You say that you will ask Odet.'], [`${t.He} beats you at nine men's morris.`, `You had not planned that, and ${t.he} knows it.`], [`You teach ${t.him} to whistle on a blade of grass.`, 'The household suffers for days.']]) : r.pick([[`You ride out without a goal, and talk about ${t.his} horse for a very long time.`, 'On the last evening you talk about other things.'], [`${t.He} tells you something ${t.he} has carried around for years.`, 'It was smaller than you feared.'], ['It rains all week. You play cards.', `${t.He} cheats, and you let ${t.him}.`]]) } }
}
