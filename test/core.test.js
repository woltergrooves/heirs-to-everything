import { describe, it, expect, beforeEach } from 'vitest'
import { newRun, HEIRLOOMS } from '../src/core/setup.js'
import * as E from '../src/core/engine.js'
import { EVENTS } from '../src/core/events.js'
import { FACTS, SOURCES, HISTORY } from '../src/core/facts.js'
import { play } from './play.js'
const copy = s => JSON.parse(JSON.stringify(s))
describe('a run', () => {
  it('always ends, whatever the player clicks', () => { for (let i = 1; i < 250; i++) for (const m of ['random', 'sense']) { const { s } = play(i * 104729, m); expect(['end', 'deposed', 'extinct', 'landless']).toContain(s.over.why); expect(s.year).toBeLessThanOrEqual(E.LAST_YEAR) } })
  it('can be won with care and is not won by accident', () => { let a = 0, b = 0; for (let i = 1; i <= 200; i++) { a += play(i * 31, 'sense').s.over.win; b += play(i * 31, 'random').s.over.win } expect(a / 200).toBeGreaterThan(.3); expect(a / 200).toBeLessThan(.75); expect(b / 200).toBeLessThan(.06) })
  it('gives the same outcome after a reload in the middle of a choice', () => { for (let i = 1; i < 60; i++) { const s = newRun({ seed: i }); E.startTurn(s); const t = copy(s); const x = E.choose(s, 0, 1), y = E.choose(t, 0, 1); expect(y.out).toBe(x.out); expect(copy(t)).toEqual(copy(s)) } })
  it('starts in February 1384 with Ghent in revolt and Brabant in other hands', () => { const s = newRun({ seed: 5 }); expect([s.year, s.season, s.ghent.revolt, s.lands.brabant.own, s.ruler]).toEqual([1384, 0, 1, 0, 'philip']) })
  it('announces a ruler\'s sickness a turn before it can kill', () => { let deaths = 0; for (let i = 1; i < 160; i++) { const s = newRun({ seed: i * 17 }); E.startTurn(s); let g = 0, prev = 0; while (!s.over && g++ < 300) { if (s.phase === 'council') { const k = s.council.findIndex(c => c.pick === null), n = s.council[k].choices.findIndex(c => c.ok); E.choose(s, k, n); E.afterScene(s) } else if (s.phase === 'succession') { if (s.gift.how === 'died') { deaths++; expect(prev).toBe(1) } E.takeHeirloom(s, s.gift.pick[0]) } else { while (s.battle) { while (!s.battle.end) E.battleStep(s, 0); E.battleDone(s) } if (s.phase === 'act') { s.res.authority = Math.max(40, s.res.authority); prev = s.ill; E.endTurn(s) } } } } expect(deaths).toBeGreaterThan(40) })
  it('ends when nobody is left to inherit', () => { const s = newRun({ seed: 3 }); E.startTurn(s); for (const k of ['john', 'girl']) s.people[k].alive = 0; s.doom = 1; s.pendingEnd = 1; E.afterScene(s); expect(s.over.why).toBe('extinct') })
  it('refuses actions that cannot be paid, repeated or aimed wrongly', () => { const s = newRun({ seed: 9 }); s.phase = 'act'; s.done = {}; s.res.gold = 0; expect(E.act(s, 'build', 'burgundy')).toBeNull(); s.res.gold = 50; expect(E.act(s, 'build', 'france')).toBeNull(); expect(E.act(s, 'tax', 'artois')).toBeTruthy(); expect(E.act(s, 'tax', 'artois')).toBeNull(); expect(s.actions).toBe(2) })
  it('brings the old enemy back in the next run', () => { const s = newRun({ seed: 4, legacy: { foe: { first: 'Renaud', house: 'Montcorbeau', returns: 0, wrong: 'x' } } }); expect(s.rival.returns).toBe(1); expect(s.people.rival.name).toMatch(/of Montcorbeau$/); expect(s.people.rival.name).not.toMatch(/^Renaud/); expect(s.memories[0].x).toMatch(/Renaud/) })
})
describe('the words', () => {
  it('gives every documented or disputed fact a source, and every scene a way out', () => { for (const [k, f] of Object.entries(FACTS)) { if (f.label !== 'invented') expect(f.src.length, k).toBeGreaterThan(0); for (const x of f.src) expect(SOURCES[x], k).toBeTruthy() } for (const e of EVENTS) { expect(e.c.some(c => !c.if), e.id).toBe(true); if (e.fact) expect(FACTS[e.fact], e.id).toBeTruthy(); if (e.label !== 'invented') expect(e.fact, e.id).toBeTruthy() } for (const h of HISTORY) expect(FACTS[h[2]]).toBeTruthy() })
  it('has nine heirlooms to pass on', () => expect(Object.keys(HEIRLOOMS)).toHaveLength(9))
})
describe('saving', () => {
  beforeEach(() => { globalThis.localStorage = undefined })
  it('plays on without storage, and survives a broken save', async () => {
    const m = await import('../src/core/legacy.js?a'); expect(m.canSave).toBe(false); expect(m.loadRun()).toBeNull(); expect(m.loadLegacy().runs).toBe(0); expect(m.saveRun({})).toBe(false)
    const d = { 'heirs.run.v1': '{broken', 'heirs.legacy.v1': '{"v":1}' }; globalThis.localStorage = { getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v }, removeItem: k => { delete d[k] } }
    const n = await import('../src/core/legacy.js?b'); expect(n.loadRun()).toBeNull(); expect(n.loadLegacy().past).toEqual([]); const { s } = play(77, 'sense'); const l = n.settle(n.loadLegacy(), s); expect(l.runs).toBe(1); expect(n.settle(l, s)).toBe(l); expect(n.importCode(n.exportCode(l)).renown).toBe(l.renown); expect(n.importCode('nonsense')).toBeNull()
  })
})
describe('found by the critic', () => {
  it('lets Ghent surrender when its captain is dead', () => { const s = newRun({ seed: 12 }); E.startTurn(s); s.people.ackerman.alive = 0; s.ghent.strength = 5; s.phase = 'act'; s.actions = 0; E.endTurn(s); expect(s.council.map(c => c.id)).toContain('tournai2') })
  it('never lets the dead speak or rule', () => { for (let i = 1; i < 120; i++) { const { s } = play(i * 53, 'random'); if (s.over.why === 'end') expect(s.people[s.ruler].alive).toBe(1) } })
  it('resumes from the outcome of a fatal scene', () => { const s = newRun({ seed: 8 }); E.startTurn(s); s.doom = 1; s.pendingEnd = 1; const t = copy(s); E.afterScene(t); expect(['succession', 'over']).toContain(t.phase) })
  it('rewards only one market talk a turn', () => { const s = newRun({ seed: 21 }); E.startTurn(s); E.marketTalk(s, 'merchant'); const b = copy(s.res); E.marketTalk(s, 'friar'); E.marketTalk(s, 'weaver'); expect(copy(s.res)).toEqual(b) })
})
