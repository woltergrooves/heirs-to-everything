// The rules. Pure functions on a plain state object; nothing here knows about the screen.
import { rng } from './rng.js'
import { EVENTS, byId } from './events.js'
import { HEIRLOOMS } from './setup.js'
export const LAST_YEAR = 1420
const trait = (s, k) => s.people[s.ruler].trait === k
const clamp = (n, a = 0, b = 100) => Math.max(a, Math.min(b, Math.round(n)))
export const age = (s, k) => s.year - s.people[k].born
export const held = s => Object.keys(s.lands).filter(k => s.lands[k].own)
// a crisis plays by the season; a revolt nobody ends slowly turns into the way things are
export const crisis = s => !!((s.ghent.revolt && (s.ghent.since || 0) < 9) || (s.war && (s.war.age || 0) < 6) || s.ill)
export const chronicle = (s, x, own = 1) => s.chron.push({ y: s.year, x, own })

export function fx(s, e) {
  for (const k of ['gold', 'supplies', 'soldiers', 'authority']) if (e[k]) { let d = e[k]; if (k === 'authority' && d < 0 && s.motto === 'oath') d *= 1.15; s.res[k] = clamp(s.res[k] + d, 0, 200) }
  if (e.unrest) for (const [k, v] of Object.entries(e.unrest)) for (const l of k === 'all' ? held(s) : [k]) if (s.lands[l]?.own) s.lands[l].unrest = clamp(s.lands[l].unrest + (v > 0 && s.heirlooms.includes('keys') ? v * .7 : v))
  if (e.rel) for (const [k, v] of Object.entries(e.rel)) s.rel[k] = clamp((s.rel[k] || 0) + v, -100, 100)
  if (e.op) for (const [k, v] of Object.entries(e.op)) if (s.people[k]) s.people[k].op = clamp(s.people[k].op + v, -100, 100)
  if (e.claim) s.claim = clamp(s.claim + e.claim); if (e.ghent && s.ghent.revolt) s.ghent.strength = clamp(s.ghent.strength + e.ghent); if (e.rival) s.rival.power = clamp(s.rival.power + e.rival)
  for (const m of [e.mem, e.mem2]) if (m) s.memories.push({ who: m[0], x: m[1], w: m[2], y: s.year })
  if (e.flag) s.flags[e.flag] = 1; if (e.set) Object.assign(s, e.set); if (e.set2) Object.assign(s.rival, e.set2); if (e.level) s.lands[e.level].level++
  if (e.limburg) s.limburg = 1; if (e.chron) chronicle(s, e.chron); if (e.facts) for (const f of e.facts) learn(s, f)
  if (e.ghentEnd) { s.ghent.revolt = 0; s.ghent.siege = 0; s.ghent.ended = s.year } if (e.war) s.war = { score: 0, rounds: 0, ...e.war }
  if (e.born && !s.people[e.born[0]]) s.people[e.born[0]] = { name: e.born[1], sex: e.born[2], born: s.year, alive: 1, op: 40, kin: 1, trait: 'patient', child: 1 }
  if (e.kill) die(s, e.kill); if (e.lose) { s.lands[e.lose].own = 0; s.lands[e.lose].unrest = 20 } if (e.doom) s.doom = 1; if (e.illEnd) s.ill = 0
}
export const learn = (s, f) => { if (f && !s.facts.includes(f)) s.facts.push(f) }
function die(s, k) { const p = s.people[k]; if (p?.alive) { p.alive = 0; p.died = s.year } }

// ------------------------------------------------------------------ succession
export function heirs(s) {
  const out = []; const add = k => { const p = s.people[k]; if (p?.alive && k !== s.ruler && !out.includes(k)) out.push(k) }
  if (s.ruler === 'john') { add('grandson'); add('anthony'); add('girl') } else { add('john'); add('anthony'); add('grandson'); add('girl') } return out
}
function succeed(s, r, how) {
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

// ------------------------------------------------------------------ a turn
export function startTurn(s) { const r = rng(s.rng); begin(s, r); s.rng = r.state; return s }
function begin(s, r) {
  s.turn++; s.reignTurns++; s.actions = 3; s.visit = 1; s.phase = 'council'; s.done = {}; if (s.ghent.revolt) s.ghent.since = (s.ghent.since || 0) + 1; if (s.war) s.war.age = (s.war.age || 0) + 1
  const fast = crisis(s); s.pace = fast ? 'season' : 'year'
  if (s.turn > 1) { if (fast) { s.season++; if (s.season > 3) { s.season = 0; s.year++ } } else { s.year++; s.season = 1 } }
  for (const [k, p] of Object.entries(s.people)) if (p.child && age(s, k) >= 16) p.child = 0
  const john = s.people.john; if (s.johnWed && !s.people.grandson && s.people.john.alive && (john.alive || s.year < (john.died || 0) + 1) && s.year >= Math.max(1390, s.johnWed + 6) && r.chance(s.year >= 1396 ? .5 : .16)) { s.people.grandson = { name: 'Philip the Younger', sex: 'm', born: s.year, alive: 1, op: 45, kin: 1, trait: 'patient', child: 1 }; const mine = s.ruler === 'john'; s.news.push(mine ? 'You have a son. You have called him Philip.' : 'John has a son. They have called him Philip.'); chronicle(s, `A ${mine ? 'son' : s.ruler === 'philip' ? 'grandson' : 'nephew'} was born, and named Philip.`) }
  if (s.turn > 1) natural(s, r)
  if (s.over || s.phase === 'succession') return
  const items = [], used = id => { items.push(id) }
  const ok = e => !(e.once && s.seen.includes(e.id)) && !(e.cool && s.last?.[e.id] && s.turn - s.last[e.id] < e.cool) && (e.who === 'steward' || s.people[e.who]?.alive || e.who === 'rival') && !(e.who === 'john' && s.ruler === 'john')
  for (const e of EVENTS) if (e.must && ok(e) && items.length < 2 && e.must(s)) used(e.id)
  const want = s.turn === 1 ? 2 : r.chance(.45) ? 2 : 1; let guard = 0
  while (items.length < want && guard++ < 9) { const pool = EVENTS.filter(e => !e.must && !items.includes(e.id) && ok(e) && (!e.when || e.when(s))); if (!pool.length) break; used(r.weighted(pool, e => (e.w || 5) * (e.once ? 1.6 : 1)).id) }
  s.last ||= {}; s.council = items.map(id => { const e = byId[id]; s.last[id] = s.turn; if (e.fact) learn(s, e.fact); return { id, who: e.who, mood: e.mood || 'calm', label: e.label, fact: e.fact, text: named(s, e.t(s)), choices: e.c.map(c => ({ l: typeof c.l === 'function' ? c.l(s) : c.l, h: c.h, ok: !c.if || c.if(s) })), pick: null, out: null } })
  if (!s.council.length) s.phase = 'act'
}
// the steward can be replaced; the scenes keep up
const named = (s, t) => { t = t.replace(/\bOdet\b/g, s.people.steward.name); return s.ruler === 'girl' ? t.replace(/\bmy lord\b/g, 'my lady').replace(/\bMy lord\b/g, 'My lady') : t }
export function choose(s, i, n) {
  const c = s.council[i]; if (!c || c.pick !== null || s.phase !== 'council') return null
  const e = byId[c.id], ch = e.c[n]; if (!ch || (ch.if && !ch.if(s))) return null
  const r = rng(s.rng); const before = snap(s); c.out = named(s, ch.do(s, r, x => fx(s, x))); c.pick = n; if (e.once || e.must) s.seen.push(e.id); if (e.who && !s.met.includes(e.who)) s.met.push(e.who); s.rng = r.state; c.delta = diff(before, snap(s))
  for (const o of s.council) if (o.pick === null) o.choices.forEach((x, k) => { const q = byId[o.id].c[k]; x.ok = !q.if || q.if(s) })
  // what the first scene settled can make the second one pointless
  s.council = s.council.filter(o => o.pick !== null || s.turn === 1 || ((o.who === 'steward' || s.people[o.who]?.alive) && o.who !== s.ruler && (byId[o.id].must || byId[o.id].when || (() => true))(s)))
  if (s.doom) { const q = rng(s.rng); s.council = s.council.filter(o => o.pick !== null); s.pendingEnd = 1; s.rng = q.state }
  else if (s.council.every(x => x.pick !== null)) s.phase = 'act'
  return c
}
// a death during the council is played out once the player has read the scene
export function afterScene(s) { if (s.pendingEnd) { s.pendingEnd = 0; const r = rng(s.rng); succeed(s, r, 'killed'); s.rng = r.state } }
const snap = s => ({ ...s.res, claim: s.claim, ghent: s.ghent.strength, rival: s.rival.power, france: s.rel.france, england: s.rel.england, unrest: held(s).reduce((n, k) => n + s.lands[k].unrest, 0) / Math.max(1, held(s).length) })
const diff = (a, b) => Object.fromEntries(Object.keys(a).map(k => [k, Math.round(b[k] - a[k])]).filter(x => x[1]))

// ------------------------------------------------------------------ actions on the map
export const ACTIONS = {
  build: { n: 'Build', d: 'Walls, a hall, a harbour. The land earns more and the town grows.', cost: { gold: 16 }, on: (s, l) => s.lands[l]?.own && s.lands[l].level < 5, h: 'gold- authority+', do: (s, l) => { s.lands[l].level++; fx(s, { gold: -16, authority: 3, unrest: { [l]: -5 } }); return ['The scaffolding goes up.', 'You will see it on the map.'] } },
  tax: { n: 'Tax', d: 'Money now, anger later.', on: (s, l) => s.lands[l]?.own && l !== 'none', h: 'gold+ calm-', do: (s, l) => { const g = Math.max(4, 8 + s.lands[l].level * 3 - Math.floor(s.lands[l].unrest / 18)); fx(s, { gold: g, unrest: { [l]: 11 } }); return [`${g} gold comes in.`, s.lands[l].unrest > 60 ? 'So do stones, through the bailiff\'s window.' : 'There is grumbling at the well.'] } },
  charter: { n: 'Grant rights', d: 'Give a town something in writing. People calm down.', cost: { gold: 5 }, on: (s, l) => s.lands[l]?.own && s.lands[l].unrest > 6, h: 'gold- authority- calm+', do: (s, l) => { fx(s, { gold: -5, authority: -3, unrest: { [l]: trait(s, 'pious') ? -23 : -18 } }); return ['They read it aloud in the square, twice.', 'Someone rings a bell.'] } },
  muster: { n: 'Raise men', d: 'Soldiers cost gold and bread.', cost: { gold: 7, supplies: 6 }, on: (s, l) => s.lands[l]?.own, h: 'gold- supplies- soldiers+', do: (s, l) => { const n = 12 + s.lands[l].level * 2; fx(s, { gold: -7, supplies: -6, soldiers: n, unrest: { [l]: 3 } }); return [`${n} companies answer the drum.`, 'Their mothers watch from the doors.'] } },
  court: { n: 'Hold court', d: 'A week of open doors, judgements and very long dinners.', cost: { gold: 8, supplies: 4 }, on: (s, l) => l === 'burgundy' && s.lands.burgundy.own, h: 'gold- supplies- authority+', do: s => { fx(s, { gold: -8, supplies: -4, authority: 8, op: { margaret: 2 } }); return ['You settle a quarrel about a goose.', 'It has lasted eleven years. They weep.'] } },
  store: { n: 'Fill the barns', d: 'Buy bread for a siege or a bad winter.', cost: { gold: 6 }, on: (s, l) => s.lands[l]?.own, h: 'gold- supplies+', do: s => { fx(s, { gold: -6, supplies: 14 }); return ['The barns smell of rye.', 'Odet sleeps better.'] } },
  siege: { n: 'Press the siege', d: 'Cut the roads and rivers around Ghent.', cost: { soldiers: 8, supplies: 6 }, on: (s, l) => l === 'ghent' && s.ghent.revolt, h: 'soldiers- supplies- calm-', do: (s, l, r) => { const p = 6 + Math.round(s.res.soldiers / 14) + (s.heirlooms.includes('sword') ? 3 : 0) + r.int(-2, 3); fx(s, { soldiers: -4, supplies: -6, ghent: -p, unrest: { flanders: 3 } }); s.ghent.siege++; return ['The ring tightens.', s.ghent.strength < 30 ? 'There is no smoke from the bakeries any more.' : 'They sing on the walls at night, to annoy you.'] } },
  parley: { n: 'Send a messenger', d: 'Offer terms to the city. Slower, cheaper, kinder.', cost: { gold: 4 }, on: (s, l) => l === 'ghent' && s.ghent.revolt, h: 'gold- authority- calm+', do: (s, l, r) => { const k = 4 + (s.flags.charters ? 4 : 0) + (s.flags.listen ? 2 : 0) + r.int(0, 4) - (s.flags.broke ? 5 : 0); fx(s, { gold: -4, authority: -2, ghent: -k, unrest: { flanders: -3 } }); return ['Your man comes back with all his fingers.', 'That is a kind of progress.'] } },
  gift: { n: 'Send gifts', d: 'Wine, cloth and flattery.', cost: { gold: 8 }, on: (s, l) => ['france', 'england', 'holland', 'guelders', 'brabant'].includes(l) && !(l === 'brabant' && (s.lands.brabant.own || !s.people.joanna.alive)) && !(s.war && s.war.foe === l), h: 'gold- friend+', do: (s, l, r) => { const k = l === 'holland' ? 'bavaria' : l; fx(s, { gold: -8, rel: { [k]: 10 + r.int(0, 6) + (trait(s, 'charming') ? 6 : 0) }, ...(l === 'brabant' ? { claim: s.claim < 40 ? 3 : s.claim < 60 ? 2 : 1, op: { joanna: 6 } } : {}) }); return ['The gifts are admired.', l === 'england' ? 'They ask what you want.' : 'Someone important is wearing your cloth.'] } },
  spy: { n: 'Listen at doors', d: 'Find out what your rival plans. He may notice.', cost: { gold: 6 }, on: (s, l) => l === 'rival' && !s.rival.hidden, h: 'gold- rival- risk', do: (s, l, r) => { fx(s, { gold: -6 }); if (r.chance(.32)) { fx(s, { authority: -4, rival: 4, op: { rival: -8 } }); return ['Your man is sent back in a cart.', 'He is alive, and very embarrassed.'] } if (s.traitor && !s.flags.spyfound) { s.flags.spyfound = 1; fx(s, { rival: -4 }); return ['You find letters in a hand you know.', 'It is Odet\'s hand. He will be at the next council.'] } fx(s, { rival: -10 }); return ['You learn which captains he has bought.', 'By Sunday they have other postings.'] } },
  raid: { n: 'Burn his granaries', d: 'Soldiers, by night, without banners.', cost: { soldiers: 6 }, on: (s, l) => l === 'rival' && !s.rival.hidden && !s.war, h: 'soldiers- rival- risk', do: (s, l, r) => { const ok = r.chance(.62); fx(s, ok ? { soldiers: -3, rival: -11, op: { rival: -12 }, mem: ['rival', 'You burned his winter grain.', -12] } : { soldiers: -8, rival: 3, authority: -4, op: { rival: -8 } }); return ok ? ['The sky is orange over there.', 'No one saw your badge. He knows anyway.'] : ['They were waiting.', 'Half of your men come home.'] } },
  march: { n: 'Give battle', d: 'Lead your men out and decide it.', cost: { soldiers: 10 }, on: (s, l) => l === 'war' && s.war, h: 'soldiers- risk', do: s => { s.battle = { step: 0, edge: 0, log: [] }; return ['The banners go up.', ''] } },
  terms: { n: 'Offer terms', d: 'End it without another battle.', cost: { gold: 10 }, on: (s, l) => l === 'war' && s.war, h: 'gold- authority-', do: (s, l, r) => { fx(s, { gold: -10 }); if (r.chance(.45 + s.war.score * .22 - s.war.str / 260)) { endWar(s, s.war.score > 0 ? 'good' : 'even'); return ['They accept.', 'Everyone goes home, which is the best thing about it.'] } fx(s, { authority: -4 }); return ['They keep the gold.', 'They send back the messenger\'s hat.'] } }
}
export const costOk = (s, a) => Object.entries(ACTIONS[a].cost || {}).every(([k, v]) => s.res[k] >= v)
export const doneOnce = (s, a, land) => !!s.done?.[a + land]
export function act(s, a, land) {
  const A = ACTIONS[a]; if (doneOnce(s, a, land) || s.phase !== 'act' || s.actions < 1 || !A || !A.on(s, land) || !costOk(s, a) || s.battle) return null
  const r = rng(s.rng), b = snap(s); s.actions--; const [x, y] = A.do(s, land, r).map(t => named(s, t)); s.done[a + land] = (s.done[a + land] || 0) + 1; s.rng = r.state; return { x, y, delta: diff(b, snap(s)) }
}
// ------------------------------------------------------------------ battle: ground, leader, when to stop
export const BATTLE = [
  { q: 'Where will you meet them?', o: [['On the ridge, and let them climb', 6, 'steady'], ['At the river crossing, at dawn', 11, 'bold'], ['In the woods, after dark', 16, 'wild']] },
  { q: 'Who leads the charge?', o: [['You do', 10, 'self'], ['Your heir', 7, 'heir'], ['An old captain nobody sings about', 5, 'captain']] },
  { q: 'Their line is bending. What now?', o: [['Everything forward', 12, 'press'], ['Hold what we have', 3, 'hold'], ['Offer them their lives', 0, 'mercy']] }
]
export function battleStep(s, n) {
  const B = s.battle, w = s.war; if (!B || !w) return null; const o = BATTLE[B.step].o[n]; if (!o) return null; const r = rng(s.rng), k = o[2]; let line = ''
  const swing = { steady: 5, bold: 13, wild: 24, self: 9, heir: 12, captain: 4, press: 16, hold: 4, mercy: 3 }[k]
  B.edge += o[1] / 2 + r.int(-swing, swing) + (B.step === 0 ? (s.res.soldiers - w.str) * .45 + (s.heirlooms.includes('sword') ? 7 : 0) + (trait(s, 'reckless') ? 4 : 0) + (s.res.supplies < 10 ? -8 : 0) : 0)
  if (B.step === 0) line = B.edge > 5 ? 'They come on badly, tired and out of line.' : B.edge > -6 ? 'Neither side gives a yard. The noise is unbelievable.' : 'They hit you before you are ready.'
  if (B.step === 1) { const h = heirs(s)[0], small = age(s, s.ruler) < 16; if (k === 'heir' && (!h || s.people[h].child)) { line = 'There is no heir old enough to send, so an old captain goes instead.' } else if (k === 'self' && small) line = 'Your captains put you on a pony behind the baggage, and ride without you.'; else line = B.edge > 6 ? 'The line in front of you breaks like wet bread.' : B.edge > -6 ? 'Your banner goes down, and then it comes up again in someone else\'s hands.' : 'You lose sight of your banner. So does everyone else.'
    if (k === 'heir' && h && !s.people[h].child) { fx(s, { op: { [h]: 12 } }); if (B.edge < -12 && r.chance(.35)) { B.lost = h; line = `They carry ${s.people[h].name} back on a door.` } } if (k === 'self' && !small && B.edge < -16 && r.chance(.3)) { B.fell = 1; line = 'Something hits you, very hard, under the arm. You are surprised by how quiet it becomes.' } }
  B.log.push({ q: BATTLE[B.step].q, a: o[0], x: line }); B.step++
  if (B.step === 3 || B.fell) {
    const win = B.edge > 0, big = Math.abs(B.edge) > 16, merc = k === 'mercy'; const loss = win ? (big ? 5 : 9) : (big ? 20 : 13); fx(s, { soldiers: -loss, supplies: -6, authority: win ? (big ? 9 : 5) + (merc ? 3 : 0) : -7 }); w.score += win ? (big ? 2 : 1) : -1; w.str = Math.max(8, w.str - (win ? (big ? 20 : 12) : 4)); w.rounds++
    B.end = { win, big, x: win ? (merc ? 'They lay down their arms. You ride past them with your visor up, so they can see your face.' : big ? 'By noon there is nobody left to fight.' : 'They draw off in the evening. The field is yours, such as it is.') : B.fell ? '' : big ? 'You run. Nobody will ever call it that where you can hear.' : 'You draw off in the evening and count, and stop counting.' }; chronicle(s, win ? `You beat ${w.name}${big ? ' completely' : ''}.` : `You were beaten by ${w.name}.`)
  }
  s.rng = r.state; return B
}
export function battleDone(s) {
  const B = s.battle; if (!B?.end) return; s.battle = null; const w = s.war, r = rng(s.rng)
  if (B.lost) { fx(s, { kill: B.lost, op: { margaret: -20 } }); chronicle(s, `${s.people[B.lost].name} fell in battle.`) }
  if (w.score >= 2) endWar(s, 'won'); else if (w.score <= -2) endWar(s, 'lost')
  if (B.fell) succeed(s, r, 'killed'); s.rng = r.state
}
function endWar(s, how) {
  const w = s.war; if (!w) return; s.war = null
  if (how === 'won') { fx(s, { authority: 9, gold: 10, rel: { [w.foe]: -10 } }); if (w.prize) { s.lands.brabant.own = 1; s.lands.brabant.unrest = 44; s.lands.brabant.level = Math.max(1, s.lands.brabant.level); s.brabantWon = s.year; chronicle(s, 'You took Brabant by the sword.') } else if (w.foe === 'guelders' && s.people.joanna.alive) fx(s, { claim: 20, op: { joanna: 16 }, chron: 'Guelders gave up its claim. Joanna of Brabant will not forget who helped her.' }); else if (w.foe === 'guelders') chronicle(s, 'The claimants to Brabant went home.'); if (w.foe === 'rival') { s.lands.comte.own = 1; fx(s, { rival: -44, op: { rival: -25 }, mem: ['rival', 'You beat him in the open field.', -25], chron: `${s.people.rival.name} was broken in the open field.` }) } if (w.foe === 'liege') fx(s, { unrest: { flanders: -6 }, chron: 'Liège opened its gates.' }) }
  else if (how === 'lost') { fx(s, { authority: -14, gold: -10, unrest: { all: 8 } }); if (w.foe === 'rival' && s.lands.comte.own) fx(s, { lose: 'comte', rival: 12, chron: `You lost the Free County to ${s.people.rival.name}.` }); else if (w.land === 'brabant' && s.lands.brabant.own) fx(s, { lose: 'brabant', chron: 'You lost Brabant.' }); else if (w.foe === 'guelders') fx(s, { claim: -12, rel: { brabant: -14 } }); else fx(s, { unrest: { flanders: 16 } }) }
  else { fx(s, how === 'good' ? { authority: 4, ...(w.foe === 'guelders' ? { claim: 10 } : {}), ...(w.foe === 'rival' ? { rival: -20 } : {}) } : { authority: -3, ...(w.foe === 'rival' ? { rival: -10 } : {}) }); chronicle(s, `You made peace with ${w.name}.`) }
}
// ------------------------------------------------------------------ the market: one visit a turn
export function marketTalk(s, who) {
  // you can listen to everyone, but only follow up one thing a turn
  s.done ||= {}; if (s.done['talk' + who]) return null; s.done['talk' + who] = 1; const r = rng(s.rng), F = s.lands.flanders, b = snap(s); let x
  if (who === 'merchant') { const e = s.rel.england; x = e < -10 ? ['Wool? From England? I could get you a unicorn sooner, sir. Make friends across the water and I shall make you rich.', { rel: { england: 3 } }] : F.unrest > 55 ? ['I am moving my cash box to Antwerp. Nothing personal. It is just that my windows are made of glass.', { gold: 2 }] : ['Business is so good that I have begun complaining about small things. Here, for the harbour chapel. No, for you, then.', { gold: 5 }] }
  if (who === 'weaver') x = s.ghent.revolt ? ['My brother is in Ghent, behind the wall. He is not a rebel, he is a dyer. If you see a man with blue hands, please do not shoot at him.', { ghent: -4, unrest: { flanders: -2 } }] : F.unrest > 45 ? ['They have put up a new tax and taken down a good foreman. If I were count, I should come and stand here more often. Oh.', { unrest: { flanders: -6 } }] : ['My daughter is learning the broad loom. It takes two people who do not hate each other. That is the whole secret of cloth.', { unrest: { flanders: -4 }, authority: 1 }]
  if (who === 'fishwife') { if (!s.rival.hidden && s.rival.power > 20) x = [`A man was buying drinks for soldiers at the Crane last night. Good boots, ${s.people.rival.name.split(' ').pop()} badge under the cloak. He tipped too much. Honest people never do.`, { rival: -5 }]; else if (s.traitor && r.chance(.6)) x = ['Your steward sends a boy to the south gate every Thursday, with a letter, and the boy comes back with new shoes. I only sell herring, but I can count shoes.', { flag: 'hint' }]; else x = ['Fresh this morning! Well, yesterday morning. For you, sir, this morning.', { supplies: 3 }] }
  if (who === 'friar') x = s.lands.artois.unrest > 40 ? ['They are hungry in Arras. I have written to the bishop, who has written to me. Perhaps we should have written to a baker.', { unrest: { artois: -8 } }] : s.people.margaret.alive && s.people.margaret.op < 30 ? ['The countess comes to the chapel when you are away. She lights one candle, and she argues with it. Go home a little early today.', { op: { margaret: 9 } }] : ['You walk about without a guard. Either you trust them, or you have not been paying attention. God is fond of both.', { authority: 2 }]
  if (!x) return null; const used = !s.visit; if (used) x[1] = {}; s.visit = 0; fx(s, x[1]); if (x[1].flag === 'hint') s.flags.spyfound = 1; s.rng = r.state; if (!s.met.includes('market')) s.met.push('market'); return { x: x[0], used, delta: diff(b, snap(s)) }
}
// ------------------------------------------------------------------ between turns
export function endTurn(s) {
  if (s.phase !== 'act' || s.battle) return s; const r = rng(s.rng), yr = s.pace === 'year', k = yr ? 1.7 : 1; s.news = []
  let g = 0; for (const l of held(s)) { const L = s.lands[l]; g += (1.53 + L.level * .95) * (1 - L.unrest / 140) * (l === 'flanders' ? 1.7 : 1) * (l === 'flanders' && s.ghent.revolt ? .55 : 1) * (l === 'flanders' && s.omen === 'wool' && s.rel.england < 0 ? .75 : 1) } if (s.heirlooms.includes('ledger')) g += 4; if (s.motto === 'iron') g *= .9; if (trait(s, 'shrewd')) g += 2; if (s.rel.france > 30) g += 2.5
  const upkeep = s.res.soldiers * .10; fx(s, { gold: Math.round((g - upkeep) * k), supplies: Math.round((5 - s.res.soldiers * .07 - (s.war ? 3 : 0)) * k), soldiers: s.res.supplies < 4 ? -7 : 0 })
  if (s.res.supplies < 4) s.news.push('The army is hungry. Men are going home.')
  if (s.res.gold <= 0) { fx(s, { authority: -6, soldiers: -6 }); s.news.push('There is no money. The captains have noticed.') }
  const calm = s.res.authority > 70 ? 0 : s.res.authority < 30 ? 6.9 : 3.5 + (s.year - 1384) * .035
  for (const l of held(s)) { let d = calm + (l === 'flanders' && s.ghent.revolt ? 2 : 0) - (l === 'flanders' && s.heirlooms.includes('ring') ? 6 : 0) + (s.lands[l].unrest > 40 ? -1 : 0) - (trait(s, 'patient') ? 1 : 0); fx(s, { unrest: { [l]: d * k } }) }
  for (const l of held(s)) { const L = s.lands[l]; if (L.unrest >= 86) { if (!L.warn) { L.warn = 1; s.news.push(`${cap(l)} is close to open revolt.`) } else { fx(s, { gold: -8, soldiers: -10, authority: -12, unrest: { [l]: -26 } }); L.level = Math.max(0, L.level - 1); L.warn = 0; L.burn = s.turn; s.news.push(`${cap(l)} rose against you. It was put down, badly.`); chronicle(s, `${cap(l)} rose against you.`); if (l === 'flanders' && !s.ghent.revolt && r.chance(.6)) { s.ghent = { revolt: 1, strength: 44, siege: 0, again: 1 }; s.seen = s.seen.filter(x => !x.startsWith('tournai')); s.news.push('Ghent has shut its gates again.') } } } else L.warn = 0 }
  if (s.ghent.revolt) fx(s, { ghent: s.done['siegeghent'] || s.done['parleyghent'] ? 0 : 5 })
  fx(s, { authority: (s.res.authority > 75 ? -5 : s.res.authority > 55 ? -3.6 : s.res.authority > 44 ? -1.5 : s.res.authority < 25 ? 2 : 0) + (s.heirlooms.includes('relic') ? 3 : 0) + (trait(s, 'proud') ? 1 : 0) })
  if (!s.rival.hidden || s.rival.returns) fx(s, { rival: (s.heirlooms.includes('letter') ? 1.8 : 3.1 + s.reign * .6 + (s.year - 1384) * .05) * k * (s.people.rival.op < -30 ? 1.25 : s.people.rival.op > 10 ? .55 : 1) - (s.res.authority > 70 ? 2 : 0) - (trait(s, 'suspicious') ? 1.5 : 0) + (s.rel.france < -35 ? 1.5 : 0) }); else fx(s, { rival: 1.5 * k })
  if (s.traitor && !s.rival.hidden) fx(s, { rival: 2 })
  if (s.heirlooms.includes('falcon')) fx(s, { claim: 3 }); if (s.war) { s.war.idle = s.done['marchwar'] ? 0 : (s.war.idle || 0) + 1; if (s.war.idle >= 2) { s.war.score--; s.war.idle = 0; s.war.str += 6; fx(s, { authority: -5, unrest: { all: 4 } }); s.news.push(`You did not fight, so ${s.war.name} did.`); if (s.war.score <= -2) { endWar(s, 'lost'); s.news.push('The war is lost.') } } }
  for (const p of Object.values(s.people)) if (p.kin && p.op < 20) p.op += (s.heirlooms.includes('hours') ? 6 : 2) + (trait(s, 'generous') ? 2 : 0)
  s.rng = r.state; if (check(s)) return s
  startTurn(s); return s
}
const NAMES = { burgundy: 'Burgundy', comte: 'The Free County', nevers: 'Nevers', artois: 'Artois', flanders: 'Flanders', brabant: 'Brabant' }
export const cap = l => NAMES[l] || l
function natural(s, r) {
  const yr = s.pace === 'year'
  // Joanna, and with her the question of Brabant
  const J = s.people.joanna; if (J.alive && age(s, 'joanna') >= 78 && r.chance((age(s, 'joanna') - 76) * .06)) { die(s, 'joanna'); s.joannaDied = s.year; if (s.claim + s.rel.brabant / 12 >= 78) { s.lands.brabant.own = 1; s.lands.brabant.unrest = s.flags.brabantoath ? 14 : 30; s.lands.brabant.level = 1; s.brabantWon = s.year; fx(s, { authority: 12 }); s.news.push('Joanna of Brabant is dead. She has left her duchy to your house.'); chronicle(s, 'Joanna died, and Brabant came to your house.'); learn(s, 'brabant') } else { s.news.push('Joanna of Brabant is dead. She left her duchy to someone else.'); chronicle(s, 'Joanna died, and Brabant went to another house.'); s.claim = 0 } }
  for (const k of ['margaret', 'ackerman', 'steward']) { const p = s.people[k]; if (!p.alive) continue; const a = age(s, k), base = k === 'steward' ? 74 : k === 'ackerman' ? 62 : 54; if (a > base && r.chance((a - base) * .045 * (yr ? 1 : .3))) { if (k === 'steward') { const old = p.name; p.name = old === 'Odet' ? 'Perrin' : 'Colin'; p.born = s.year - 34; s.news.push(`${old} died at his desk. ${p.name} has his chair now.`) } else { die(s, k); s.news.push(k === 'margaret' ? 'Margaret of Male is dead.' : 'Frans Ackerman is dead.'); if (k === 'margaret') { chronicle(s, 'Margaret of Male died.'); fx(s, { unrest: { flanders: 8 } }) } } } }
  const kids = ['john', 'anthony', 'girl', 'grandson'].filter(k => s.people[k]?.alive && k !== s.ruler && s.people[k].child); if (kids.length && r.chance(yr ? .022 : .006)) { const k = r.pick(kids); die(s, k); s.news.push(`${s.people[k].name} died of a fever.`); chronicle(s, `${s.people[k].name} died young.`) }
  // the ruler: a sickness is always announced a turn before it can kill
  const a = age(s, s.ruler); if (s.ill === 1) { s.ill = 2 } if (s.ill === 2) { if (r.chance(.78)) return succeed(s, r, 'died'); s.ill = 0; s.news.push('Against all advice, you are getting better.') }
  else if (!s.ill) { const p = Math.max(0, (a - 54) * .017 + (a > 60 ? .10 : 0) + (a > 63 ? .3 : 0)) * (yr ? 1 : .3); if (r.chance(p)) { s.ill = 1; s.seen = s.seen.filter(x => x !== 'sick'); s.news.push('You wake with a weight on your chest.') } }
}
function check(s) { if (s.res.authority <= 0) return finish(s, 'deposed'); if (!held(s).length || (!s.lands.burgundy.own && !s.lands.flanders.own)) return finish(s, 'landless'); if (s.year >= LAST_YEAR || s.year === LAST_YEAR - 1 && s.pace === 'year' && s.turn > 1) return finish(s, 'end'); return null }
export const won = s => !!(s.lands.burgundy.own && s.lands.flanders.own && s.lands.brabant.own && !s.ghent.revolt)
export function finish(s, why) {
  if (why === 'end') s.year = LAST_YEAR
  const w = why === 'end' && won(s); const p = { years: s.year - 1384, lands: held(s).length * 4, heirs: heirs(s).length * 3, authority: Math.round(s.res.authority / 8), brabant: s.lands.brabant.own ? 15 : 0, win: w ? 25 : 0 }
  s.over = { why, win: w, year: s.year, points: p, total: Object.values(p).reduce((a, b) => a + b, 0) }; s.phase = 'over'
  const foe = s.rival.power > 45 || why === 'deposed' || why === 'landless'; s.over.foe = foe && !s.rival.hidden ? { first: s.people.rival.name.split(' of ')[0], house: s.rival.house, returns: s.rival.returns, wrong: s.memories.filter(m => m.who === 'rival' && m.w < 0).slice(-1)[0] ? 'told us what your family did to him' : 'spoke of you often' } : null
  chronicle(s, why === 'end' ? (w ? 'Burgundy, Flanders and Brabant are in one hand.' : 'The house still stands.') : why === 'extinct' ? 'There was no one left to inherit.' : why === 'deposed' ? 'No one obeyed any more.' : 'The last land was lost.'); return s.over
}
