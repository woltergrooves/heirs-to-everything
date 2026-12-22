// What outlives a session: the run you are in and the house you build up over all runs.
// Storage may be missing (private mode, sandbox): the game then plays on without it.
import { SAVE, newRun, cast } from './setup.js'
import { rng } from './rng.js'
import { comeOfAge, marry } from './family.js'
import { present } from './turn.js'
import { WHO, sceneById } from '../content/index.js'
import { TRAITS, HEIRLOOMS, MOTTOS, OMENS } from '../content/lists.js'
import { start } from '../content/lands.js'
const RUN = 'heirs.run.v1', LEG = 'heirs.legacy.v1'
const box = (() => { try { const t = '__t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return localStorage } catch { return null } })()
export const canSave = !!box
const read = k => { try { return JSON.parse(box?.getItem(k)) } catch { return null } }
const write = (k, v) => { try { box?.setItem(k, JSON.stringify(v)); return !!box } catch { return false } }

// ---- an update must never cost anyone a run ----
// STEPS[n] turns a run of version n into version n + 1. Only for things that `mend` cannot work out by itself.
const STEPS = { 1: s => s,
  // version 3: the family. Everyone gets parents, skills and up to three traits; the one trait they had stays.
  2: s => {
    const r = rng((s.seed || 1) ^ 1384), K = ['rule', 'war', 'words', 'guile'], tie = { anthony: ['philip', 'margaret'], grandson: ['john', 'bavaria'] }
    for (const [k, p] of Object.entries(s.people)) {
      const w = WHO.find(w => w.id === k); if (!w) continue; const t = p.trait; delete p.trait; p.traits = {}
      if (tie[k]) [p.dad, p.mum] = tie[k]; else for (const x of ['in', 'dad', 'mum', 'wed', 'title']) if (w[x]) p[x] = w[x]
      if (w.body) p.body = w.body; const g = w.gift || w.sk || {}, grown = s.year - p.born >= 16; p.sk = {}; for (const x of K) p.sk[x] = Math.round((g[x] ?? 5) * (grown ? 1 : .5))
      if (grown) delete p.child; else { p.child = 1; p.gift = { ...g }; p.by = 'mother' }
      if (TRAITS[t]) p.traits[TRAITS[t].k] = t; p.traits.born ||= r.pick(Object.keys(TRAITS).filter(x => TRAITS[x].k === 'born'))
    }
    for (const id of ['catherine', 'bonne']) if (!s.people[id]) { const p = s.people[id] = cast(WHO.find(w => w.id === id), s, r); if (s.year - p.born >= 16) comeOfAge(s, id, r) }
    if (s.people.john && (s.flags.cambrai || s.flags.halfcambrai || s.people.grandson)) marry(s, 'john', 'bavaria', r); if (s.people.girl && s.flags.cambrai) marry(s, 'girl', 'ostrevant', r)
    s.will = { heir: null, lands: {}, sealed: 0 }; s.count = 0; return s
  } }
export function upgrade(s) {
  if (!s || typeof s !== 'object' || !s.res || !s.lands || !s.people?.[s.ruler]) return null
  for (let v = s.v || 1; v < SAVE; v++) { s = STEPS[v]?.(s) || s; s.v = v + 1 }
  return mend(s)
}
// fills in what newer content added, and drops what no longer exists
export function mend(s) {
  const fresh = newRun({ seed: s.seed || 1 }), r = rng((s.seed || 1) ^ 77)
  for (const k in fresh) if (s[k] === undefined && k !== 'people') s[k] = fresh[k]
  for (const k in fresh.res) s.res[k] ??= fresh.res[k]
  for (const k in fresh.rel) s.rel[k] ??= fresh.rel[k]
  const lands = start(); for (const k in lands) s.lands[k] ??= lands[k]; for (const k in s.lands) if (!lands[k]) delete s.lands[k]
  for (const w of WHO) if (!w.later && !s.people[w.id]) s.people[w.id] = cast(w, s, r)
  s.heirlooms = s.heirlooms.filter(k => HEIRLOOMS[k]); if (!MOTTOS[s.motto]) s.motto = 'plain'; if (!OMENS[s.omen]) s.omen = 'none'
  if (s.gift) { s.gift.pick = s.gift.pick.filter(k => HEIRLOOMS[k]); if (!s.gift.pick.length) s.gift.pick = Object.keys(HEIRLOOMS).filter(k => !s.heirlooms.includes(k)).slice(0, 3) }
  // people already at the council: a scene that was removed goes home, a scene that was rewritten shows its new choices
  s.council = (s.council || []).filter(c => sceneById[c.id] && s.people[c.who]).map(c => {
    const e = sceneById[c.id]; if (e.cast && !c.as) return null; if (c.pick === null && (c.choices.length !== e.c.length)) c.choices = present(s, e, c.as).choices
    if (c.pick === null && !c.choices.some(x => x.ok)) c.choices.forEach((x, i) => { x.ok = !e.c[i].if || !!e.c[i].if(s, c.as) }); return c }).filter(Boolean)
  if (s.phase === 'council' && s.council.every(c => c.pick !== null) && !s.pendingEnd) s.phase = 'act'
  return s
}

export const emptyLegacy = () => ({ v: 1, runs: 0, wins: 0, renown: 0, best: 0, foe: null, past: [], facts: [], tips: {} })
export const loadLegacy = () => { const l = read(LEG); return l && l.v === 1 && Array.isArray(l.past) ? { ...emptyLegacy(), ...l } : emptyLegacy() }
export const saveLegacy = l => write(LEG, l)
export const loadRun = () => { const s = read(RUN); if (!s || s.over) return null; try { return upgrade(s) } catch (e) { console.error('A saved run could not be read', e); write(RUN + '.broken', s); return null } }
export const saveRun = s => write(RUN, s)
export const clearRun = () => { try { box?.removeItem(RUN) } catch {} }
export const level = l => Math.floor(Math.sqrt(l.renown / 22))
export function settle(l, s) {
  if (!s.over || s.settled) return l; s.settled = 1
  const n = { ...l, runs: l.runs + 1, wins: l.wins + (s.over.win ? 1 : 0), renown: l.renown + s.over.total, best: Math.max(l.best, s.over.total), foe: s.over.foe ? { ...s.over.foe } : l.foe && s.rival.power < 15 ? null : l.foe, facts: [...new Set([...l.facts, ...s.facts])], past: [{ from: 1384, to: s.over.year, why: s.over.why, win: s.over.win, total: s.over.total, last: s.people[s.ruler].name }, ...l.past].slice(0, 12) }
  return n
}
export const exportCode = l => btoa(unescape(encodeURIComponent(JSON.stringify(l))))
export function importCode(t) { try { const l = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); return l && l.v === 1 && typeof l.renown === 'number' && Array.isArray(l.past) ? { ...emptyLegacy(), ...l } : null } catch { return null } }
