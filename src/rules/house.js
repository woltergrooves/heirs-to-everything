// Heirs, succession and the end of a dynasty.
import { rng } from './rng.js'
import { HEIRLOOMS } from '../content/lists.js'
import { fx, die, held, chronicle } from './effects.js'
import { begin } from './turn.js'
export const LAST_YEAR = 1420
export function heirs(s) {
  const out = []; const add = k => { const p = s.people[k]; if (p?.alive && k !== s.ruler && !out.includes(k)) out.push(k) }
  if (s.ruler === 'john') { add('grandson'); add('anthony'); add('girl') } else { add('john'); add('anthony'); add('grandson'); add('girl') } return out
}
export function succeed(s, r, how) {
  const old = s.ruler, name = s.people[old].name; die(s, old); const list = heirs(s)
  s.doom = 0; s.ill = 0
  if (!list.length) return finish(s, 'extinct')
  const next = list[0], p = s.people[next], smooth = s.flags.sworn ? 0 : 1
  chronicle(s, how === 'killed' ? `${name} was killed, and ${p.name} took up the rule.` : `${name} died, and ${p.name} followed.`)
  s.ruler = next; s.reign++; s.reignFrom = s.year; s.reignTurns = 0; p.child = 0; const was = p.op; p.op = 100
  fx(s, { authority: -10 - smooth * 8 + Math.round(was / 20), rival: 6 + smooth * 4, unrest: { all: 5 + smooth * 5 } }); s.flags.sworn = 0
  if (list[1] && s.people[list[1]].op < 10) { fx(s, { rival: 8 }); chronicle(s, `${s.people[list[1]].name} did not come to swear.`) }
  const pool = Object.keys(HEIRLOOMS).filter(k => !s.heirlooms.includes(k)), pick = []; while (pick.length < 3 && pool.length) pick.push(pool.splice(r.int(0, pool.length - 1), 1)[0])
  s.phase = 'succession'; s.gift = { from: name, to: next, how, pick }
}
export function takeHeirloom(s, k) { if (s.phase !== 'succession' || !s.gift.pick.includes(k)) return; s.heirlooms.push(k); if (k === 'falcon') fx(s, { claim: 8 }); if (k === 'treaty') fx(s, { rel: { england: 24 } }); s.gift = null; const r = rng(s.rng); begin(s, r); s.rng = r.state }
export function check(s) { if (s.res.authority <= 0) return finish(s, 'deposed'); if (!held(s).length || (!s.lands.burgundy.own && !s.lands.flanders.own)) return finish(s, 'landless'); if (s.year >= LAST_YEAR || s.year === LAST_YEAR - 1 && s.pace === 'year' && s.turn > 1) return finish(s, 'end'); return null }
export const won = s => !!(s.lands.burgundy.own && s.lands.flanders.own && s.lands.brabant.own && !s.ghent.revolt)
export function finish(s, why) {
  if (why === 'end') s.year = LAST_YEAR
  const w = why === 'end' && won(s); const p = { years: s.year - 1384, lands: held(s).length * 4, heirs: heirs(s).length * 3, authority: Math.round(s.res.authority / 8), brabant: s.lands.brabant.own ? 15 : 0, win: w ? 25 : 0 }
  s.over = { why, win: w, year: s.year, points: p, total: Object.values(p).reduce((a, b) => a + b, 0) }; s.phase = 'over'
  const foe = s.rival.power > 45 || why === 'deposed' || why === 'landless'; s.over.foe = foe && !s.rival.hidden ? { first: s.people.rival.name.split(' of ')[0], house: s.rival.house, returns: s.rival.returns, wrong: s.memories.filter(m => m.who === 'rival' && m.w < 0).slice(-1)[0] ? 'told us what your family did to him' : 'spoke of you often' } : null
  chronicle(s, why === 'end' ? (w ? 'Burgundy, Flanders and Brabant are in one hand.' : 'The house still stands.') : why === 'extinct' ? 'There was no one left to inherit.' : why === 'deposed' ? 'No one obeyed any more.' : 'The last land was lost.'); return s.over
}
