import { describe, it, expect, beforeEach } from 'vitest'
import * as E from '../src/rules/index.js'
import { HEIRLOOMS } from '../src/content/lists.js'
const newRun = E.newRun
import { readFileSync } from 'node:fs'
import { play, finishRun } from './play.js'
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
  it('has nine heirlooms to pass on', () => expect(Object.keys(HEIRLOOMS)).toHaveLength(9))
})
describe('saving', () => {
  beforeEach(() => { globalThis.localStorage = undefined })
  it('plays on without storage, and survives a broken save', async () => {
    const m = await import('../src/rules/saves.js?a'); expect(m.canSave).toBe(false); expect(m.loadRun()).toBeNull(); expect(m.loadLegacy().runs).toBe(0); expect(m.saveRun({})).toBe(false)
    const d = { 'heirs.run.v1': '{broken', 'heirs.legacy.v1': '{"v":1}' }; globalThis.localStorage = { getItem: k => d[k] ?? null, setItem: (k, v) => { d[k] = v }, removeItem: k => { delete d[k] } }
    const n = await import('../src/rules/saves.js?b'); expect(n.loadRun()).toBeNull(); expect(n.loadLegacy().past).toEqual([]); const { s } = play(77, 'sense'); const l = n.settle(n.loadLegacy(), s); expect(l.runs).toBe(1); expect(n.settle(l, s)).toBe(l); expect(n.importCode(n.exportCode(l)).renown).toBe(l.renown); expect(n.importCode('nonsense')).toBeNull()
  })
})
describe('found by the critic', () => {
  it('lets Ghent surrender when its captain is dead', () => { const s = newRun({ seed: 12 }); E.startTurn(s); s.people.ackerman.alive = 0; s.ghent.strength = 5; s.phase = 'act'; s.actions = 0; E.endTurn(s); expect(s.council.map(c => c.id)).toContain('tournai2') })
  it('never lets the dead speak or rule', () => { for (let i = 1; i < 120; i++) { const { s } = play(i * 53, 'random'); if (s.over.why === 'end') expect(s.people[s.ruler].alive).toBe(1) } })
  it('resumes from the outcome of a fatal scene', () => { const s = newRun({ seed: 8 }); E.startTurn(s); s.doom = 1; s.pendingEnd = 1; const t = copy(s); E.afterScene(t); expect(['succession', 'over']).toContain(t.phase) })
  it('rewards only one market talk a turn', () => { const s = newRun({ seed: 21 }); E.startTurn(s); E.talk(s, 'bruges', 'merchant'); const b = copy(s.res); E.talk(s, 'bruges', 'friar'); E.talk(s, 'bruges', 'weaver'); expect(copy(s.res)).toEqual(b) })
})
describe('updates', () => {
  it('keeps runs that were saved by the first version playable to the end', async () => {
    const { upgrade } = await import('../src/rules/saves.js'), old = JSON.parse(readFileSync(new URL('./runs-v1.json', import.meta.url)))
    expect(old.length).toBeGreaterThan(5); for (const o of old) { const s = upgrade(copy(o)); expect(s.v).toBe(E.SAVE); expect(s.res).toEqual(o.res); expect(s.year).toBe(o.year); finishRun(s); expect(s.over).toBeTruthy() }
  })
  it('repairs a run when content was added, removed or rewritten', async () => {
    const { upgrade } = await import('../src/rules/saves.js'), s = newRun({ seed: 6 }); E.startTurn(s); const o = copy(s)
    delete o.people.joanna; delete o.lands.artois; delete o.rel.guelders; o.heirlooms = ['sword', 'gone']; o.council[0].id = 'removed-scene'; o.council[1].choices.pop()
    const n = upgrade(o); expect(n.people.joanna.name).toMatch(/Joanna/); expect(n.lands.artois.own).toBe(1); expect(n.heirlooms).toEqual(['sword']); expect(n.council.map(c => c.id)).toEqual([s.council[1].id]); expect(n.council[0].choices).toHaveLength(3); finishRun(n); expect(n.over).toBeTruthy()
    expect(upgrade(null)).toBeNull(); expect(upgrade({ v: 1 })).toBeNull()
  })
})
