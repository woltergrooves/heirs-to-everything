// What outlives a dynasty. Storage may be missing (private mode, sandbox): the game then plays on without it.
const RUN = 'heirs.run.v1', LEG = 'heirs.legacy.v1'
const box = (() => { try { const t = '__t'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return localStorage } catch { return null } })()
export const canSave = !!box
const read = k => { try { return JSON.parse(box?.getItem(k)) } catch { return null } }
const write = (k, v) => { try { box?.setItem(k, JSON.stringify(v)); return !!box } catch { return false } }
export const emptyLegacy = () => ({ v: 1, runs: 0, wins: 0, renown: 0, best: 0, foe: null, past: [], facts: [], tips: {} })
export const loadLegacy = () => { const l = read(LEG); return l && l.v === 1 && Array.isArray(l.past) ? { ...emptyLegacy(), ...l } : emptyLegacy() }
export const saveLegacy = l => write(LEG, l)
export const loadRun = () => { const s = read(RUN); return s && s.v === 1 && s.res && s.lands && !s.over ? s : null }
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
