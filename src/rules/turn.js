// A turn: what time does to everyone, who comes to the council, and what happens between turns.
import { rng } from './rng.js'
import { SCENES, sceneById, WHO } from '../content/index.js'
import { fx, learn, die, age, held, cap, trait, skill, chronicle } from './effects.js'
import { succeed, check } from './house.js'
import { endWar } from './war.js'
import { live } from './family.js'
import { promises, vassals, loyal } from './will.js'
import { named } from './council.js'
// a crisis plays by the season; a revolt nobody ends slowly turns into the way things are
export const crisis = s => !!((s.ghent.revolt && (s.ghent.since || 0) < 9) || (s.war && (s.war.age || 0) < 6) || s.ill)
// what a scene looks like today: its words and choices, with the people who play the roles
export const seenKey = (e, a) => a?.one ? `${e.id}:${a.one}` : e.id
export const say = (x, s, a) => typeof x === 'function' ? x(s, a) : x
export const present = (s, e, a) => ({ ...(a ? { as: a } : {}), text: named(s, e.t(s, a)), choices: e.c.map(c => ({ l: named(s, say(c.l, s, a)), h: say(c.h, s, a), ok: !c.if || !!c.if(s, a) })) })
export function startTurn(s) { const r = rng(s.rng); begin(s, r); s.rng = r.state; return s }
export function begin(s, r) {
  s.turn++; s.reignTurns++; s.actions = 3; s.visit = 1; s.phase = 'council'; s.done = {}; if (s.ghent.revolt) s.ghent.since = (s.ghent.since || 0) + 1; if (s.war) s.war.age = (s.war.age || 0) + 1
  const fast = crisis(s); s.pace = fast ? 'season' : 'year'
  if (s.turn > 1) { if (fast) { s.season++; if (s.season > 3) { s.season = 0; s.year++ } } else { s.year++; s.season = 1 } }
  if (s.turn > 1) natural(s, r)
  if (s.over || s.phase === 'succession') return
  // a scene can have roles: cast(s, r) picks who fits them today, for example { kid: 'anthony' }, or nobody
  const items = [], cast = {}, used = id => { items.push(id) }, roles = e => { if (!e.cast) return 1; if (!(e.id in cast)) { const a = cast[e.id] = e.cast(s, r); if (a && e.once && s.seen.includes(seenKey(e, a))) cast[e.id] = null } return cast[e.id] }, whoIn = e => typeof e.who === 'function' ? e.who(s, cast[e.id]) : e.who
  const ok = e => { if ((e.once && s.seen.includes(e.id)) || (e.cool && s.last?.[e.id] && s.turn - s.last[e.id] < e.cool)) return false; if (e.cast && ((e.must && !e.must(s)) || (e.when && !e.when(s)) || !roles(e))) return false; const w = whoIn(e); return (w === 'steward' || s.people[w]?.alive || w === 'rival') && w !== s.ruler }
  for (const e of SCENES) if (e.must && items.length < 2 && ok(e) && e.must(s)) used(e.id)
  const want = s.turn === 1 ? 2 : r.chance(.45) ? 2 : 1; let guard = 0
  while (items.length < want && guard++ < 9) { const pool = SCENES.filter(e => !e.must && !items.includes(e.id) && ok(e) && (!e.when || e.when(s))); if (!pool.length) break; used(r.weighted(pool, e => (e.w || 5) * (e.once ? 1.6 : 1)).id) }
  s.last ||= {}; s.council = items.map(id => { const e = sceneById[id]; if (e.fact) learn(s, e.fact); const c = { id, who: whoIn(e), mood: e.mood || 'calm', label: e.label, fact: e.fact, ...present(s, e, cast[id]), pick: null, out: null }; s.last[id] = s.turn; return c })
  if (!s.council.length) s.phase = 'act'
}
export function endTurn(s) {
  if (s.phase !== 'act' || s.battle) return s; const r = rng(s.rng), yr = s.pace === 'year', k = yr ? 1.7 : 1; s.news = []
  let g = 0; for (const l of held(s)) { const L = s.lands[l]; g += (1.53 + L.level * .95) * (1 - L.unrest / 140) * (l === 'flanders' ? 1.7 : 1) * (l === 'flanders' && s.ghent.revolt ? .55 : 1) * (l === 'flanders' && s.omen === 'wool' && s.rel.england < 0 ? .75 : 1) } for (const l in s.lands) if (s.lands[l].own && s.lands[l].by && loyal(s, l)) g += (.8 + s.lands[l].level * .45) * (l === 'flanders' || l === 'brabant' ? 1.5 : 1); g += skill(s, 'rule') * .3; if (s.heirlooms.includes('ledger')) g += 4; if (s.motto === 'iron') g *= .9; if (trait(s, 'shrewd')) g += 2; if (s.rel.france > 30) g += 2.5
  const upkeep = s.res.soldiers * .10; fx(s, { gold: Math.round((g - upkeep) * k), supplies: Math.round((5 - s.res.soldiers * .07 - (s.war ? 3 : 0)) * k), soldiers: s.res.supplies < 4 ? -7 : 0 })
  if (s.res.supplies < 4) s.news.push('The army is hungry. Men are going home.')
  if (s.res.gold <= 0) { fx(s, { authority: -6, soldiers: -6 }); s.news.push('There is no money. The captains have noticed.') }
  const calm = s.res.authority > 70 ? 0 : s.res.authority < 30 ? 6.9 : 3.5 + (s.year - 1384) * .035
  for (const l of held(s)) { let d = calm + (l === 'flanders' && s.ghent.revolt ? 2 : 0) - (l === 'flanders' && s.heirlooms.includes('ring') ? 6 : 0) + (s.lands[l].unrest > 40 ? -1 : 0) - (trait(s, 'patient') ? 1 : 0) - skill(s, 'rule') * .12 - (trait(s, 'stern') && s.lands[l].unrest > 50 ? 2 : 0) - (trait(s, 'mourning') || trait(s, 'humbled') ? .8 : 0) + (trait(s, 'bitter') || trait(s, 'vengeful') ? .5 : 0); fx(s, { unrest: { [l]: d * k } }) }
  for (const l of held(s)) { const L = s.lands[l]; if (L.unrest >= 86) { if (!L.warn) { L.warn = 1; s.news.push(`${cap(l)} is close to open revolt.`) } else { fx(s, { gold: -8, soldiers: -10, authority: -12, unrest: { [l]: -26 } }); L.level = Math.max(0, L.level - 1); L.warn = 0; L.burn = s.turn; s.news.push(`${cap(l)} rose against you. It was put down, badly.`); chronicle(s, `${cap(l)} rose against you.`); if (l === 'flanders' && !s.ghent.revolt && r.chance(.6)) { s.ghent = { revolt: 1, strength: 44, siege: 0, again: 1 }; s.seen = s.seen.filter(x => !x.startsWith('tournai')); s.news.push('Ghent has shut its gates again.') } } } else L.warn = 0 }
  if (s.ghent.revolt) fx(s, { ghent: s.done['siegeghent'] || s.done['parleyghent'] ? 0 : 5 })
  // every land that listens to a relative first is one that listens to you second
  fx(s, { authority: (s.res.authority > 75 ? -5 : s.res.authority > 55 ? -3.6 : s.res.authority > 44 ? -1.5 : s.res.authority < 25 ? 2 : 0) + (s.heirlooms.includes('relic') ? 3 : 0) + (trait(s, 'proud') ? 1 : 0) + (trait(s, 'bitter') ? 1 : 0) - Object.values(s.lands).filter(L => L.own && L.by).length * .9 - (trait(s, 'mourning') ? .6 : 0) + skill(s, 'words') * .22 }); if (trait(s, 'worldly')) fx(s, { rel: { france: 1 } })
  if (!s.rival.hidden || s.rival.returns) fx(s, { rival: (s.heirlooms.includes('letter') ? 1.8 : 3.1 + s.reign * .6 + (s.year - 1384) * .05) * k * (s.people.rival.op < -30 ? 1.25 : s.people.rival.op > 10 ? .55 : 1) - (s.res.authority > 70 ? 2 : 0) - (trait(s, 'suspicious') ? 1.5 : 0) + (trait(s, 'bitter') ? .8 : 0) - skill(s, 'guile') * .22 + (s.rel.france < -35 ? 1.5 : 0) }); else fx(s, { rival: 1.5 * k })
  if (s.traitor && !s.rival.hidden) fx(s, { rival: 2 })
  if (s.heirlooms.includes('falcon')) fx(s, { claim: 3 }); if (s.war) { s.war.idle = s.done['marchwar'] ? 0 : (s.war.idle || 0) + 1; if (s.war.idle >= 2) { s.war.score--; s.war.idle = 0; s.war.str += 6; fx(s, { authority: -5, unrest: { all: 4 } }); s.news.push(`You did not fight, so ${s.war.name} did.`); if (s.war.score <= -2) { endWar(s, 'lost'); s.news.push('The war is lost.') } } }
  vassals(s, r, yr ? 1 : .25)
  s.rng = r.state; if (check(s)) return s
  startTurn(s); return s
}
function natural(s, r) {
  const yr = s.pace === 'year'; live(s, r, yr ? 1 : .25)
  // Joanna, and with her the question of Brabant
  const J = s.people.joanna; if (J.alive && age(s, 'joanna') >= 78 && r.chance((age(s, 'joanna') - 76) * .06)) { die(s, 'joanna'); s.joannaDied = s.year; const heir = promises(s).brabant; if (s.claim + s.rel.brabant / 12 >= (heir ? 70 : 78)) { s.lands.brabant.own = 1; if (heir) { s.lands.brabant.by = heir; delete s.will.lands.brabant; fx(s, { op: { [heir]: 10 } }) } s.lands.brabant.unrest = s.flags.brabantoath ? 14 : 30; s.lands.brabant.level = 1; s.brabantWon = s.year; fx(s, { authority: 12 }); s.news.push(heir ? `Joanna of Brabant is dead. The Estates have sworn to ${s.people[heir].name}, as you promised them.` : 'Joanna of Brabant is dead. She has left her duchy to your house.'); chronicle(s, 'Joanna died, and Brabant came to your house.'); learn(s, 'brabant') } else { s.news.push('Joanna of Brabant is dead. She left her duchy to someone else.'); chronicle(s, 'Joanna died, and Brabant went to another house.'); s.claim = 0 } }
  // the old people around you, as described in content/people
  for (const w of WHO) { const k = w.id, p = s.people[k]; if (!w.frail || !p?.alive) continue; const a = age(s, k)
    if (a > w.frail && r.chance((a - w.frail) * .045 * (yr ? 1 : .3))) {
      if (w.replacedBy) { const old = p.name, l = w.replacedBy; p.name = l[Math.min(l.length - 1, l.indexOf(old) + 1)]; p.born = s.year - 34; s.news.push(`${old} died at his desk. ${p.name} has his chair now.`) }
      else { die(s, k); s.news.push(w.death); if (w.chron) chronicle(s, w.chron); if (w.grief) fx(s, w.grief) } } }
  // the ruler: a sickness is always announced a turn before it can kill
  const a = age(s, s.ruler); if (s.ill === 1) { s.ill = 2 } if (s.ill === 2) { if (r.chance(.78)) return succeed(s, r, 'died'); s.ill = 0; s.news.push('Against all advice, you are getting better.'); fx(s, { life: { [s.ruler]: 'humbled' } }) }
  else if (!s.ill) { const p = Math.max(0, (a - 54) * .017 + (a > 60 ? .10 : 0) + (a > 63 ? .3 : 0)) * (yr ? 1 : .3) * (trait(s, 'sickly') ? 1.5 : trait(s, 'hardy') ? .6 : 1); if (r.chance(p)) { s.ill = 1; s.seen = s.seen.filter(x => x !== 'sick'); s.news.push('You wake with a weight on your chest.') } }
}
