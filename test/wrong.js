// what can be wrong with one scene, in words someone can act on
import * as E from '../src/rules/index.js'
import { rng } from '../src/rules/rng.js'
const HINTS = ['gold', 'supplies', 'soldiers', 'authority', 'calm', 'france', 'england', 'brabant', 'family', 'rival', 'friend']
const MOODS = ['calm', 'warm', 'stern', 'sad', 'surprised', 'sly', 'angry']
const CHANGES = ['gold', 'supplies', 'soldiers', 'authority', 'unrest', 'rel', 'op', 'claim', 'ghent', 'rival', 'mem', 'mem2', 'flag', 'set', 'set2', 'level', 'limburg', 'chron', 'facts', 'ghentEnd', 'war', 'born', 'kill', 'lose', 'doom', 'illEnd']
export function wrongInScene(e, { PEOPLE, FACTS, LABELS }) {
  const at = `scene "${e.id}": `, out = [], say = x => out.push(at + x)
  if (!e.id) return ['a scene without an id']
  if (!PEOPLE[e.who]) say(`who "${e.who}" is not in content/people`); if (!LABELS[e.label]) say('label must be D, X or I'); if (e.mood && !MOODS.includes(e.mood)) say(`mood "${e.mood}" does not exist, use ${MOODS.join(', ')}`)
  if (e.fact && !FACTS[e.fact]) say(`fact "${e.fact}" does not exist`); if (e.label !== 'invented' && !e.fact) say('a documented or disputed event needs a fact')
  if (!e.once && !e.cool && !e.must) say('needs once: 1 (never again) or cool: 12 (turns before it may return)')
  if (!e.c?.length || e.c.length > 4) return out.concat(at + 'needs one to four choices in c'); if (e.c.every(c => c.if)) say('one choice must always be possible (without if)')
  // try it in a normal run: every text must be text, every change must be one the rules know
  const s = E.newRun({ seed: 42 }); E.startTurn(s); s.council = []; for (const [k, p] of Object.entries({ anthony: 'm', grandson: 'm' })) s.people[k] ??= { name: k, sex: p, born: 1385, alive: 1, op: 40, kin: 1, trait: 'patient' }
  const text = (n, t) => { if (typeof t !== 'string' || !t.trim()) say(`${n} gives no text`); else if (/undefined|NaN|\[object/.test(t)) say(`${n} contains "${t.match(/.{0,20}(undefined|NaN|\[object).{0,10}/)[0]}"`) }
  try { text('t', e.t(s)); if (e.when) e.when(s); if (e.must) e.must(s) } catch (x) { say('t, when or must fails: ' + x.message) }
  e.c.forEach((c, i) => { const n = `choice ${i + 1}`; text(n + ' label', typeof c.l === 'function' ? c.l(s) : c.l)
    for (const h of (c.h || '').split(' ').filter(Boolean)) if (h !== 'risk' && !(HINTS.includes(h.slice(0, -1)) && /[+-]$/.test(h))) say(`${n}: hint "${h}" does not exist, use ${HINTS.join(', ')} with + or -, or risk`)
    for (let seed = 1; seed < 7; seed++) try { const t = JSON.parse(JSON.stringify(s)); text(n, c.do(t, rng(seed), x => { for (const k in x) if (!CHANGES.includes(k)) say(`${n}: change "${k}" does not exist, use ${CHANGES.join(', ')}`); if (x.unrest) for (const l in x.unrest) if (l !== 'all' && !t.lands[l]) say(`${n}: land "${l}" does not exist`); if (x.op) for (const w in x.op) if (!PEOPLE[w]) say(`${n}: person "${w}" does not exist`); E.fx(t, x) })) } catch (x) { say(`${n} fails: ${x.message}`); break } })
  return [...new Set(out)]
}
