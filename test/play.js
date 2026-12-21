import * as E from '../src/rules/index.js'
import { rng } from '../src/rules/rng.js'
// two players: one clicks at random, one plays with some sense
export function play(seed, mind = 'random', opts = {}) {
  const s = E.newRun({ seed, ...opts }); E.startTurn(s); return finishRun(s, seed, mind)
}
export function finishRun(s, seed = 7, mind = 'random') {
  const q = rng(seed ^ 991); let guard = 0; const reigns = [], hist = []
  while (!s.over && guard++ < 900) {
    if (s.phase === 'council') { const i = s.council.findIndex(c => c.pick === null); const c = s.council[i], o = c.choices.map((x, n) => [x, n]).filter(x => x[0].ok); let n = q.pick(o)[1]
      if (mind === 'sense') { const v = h => h.split(' ').reduce((t, k) => { const g = k.slice(0, -1), d = k.endsWith('+') ? 1 : -1, w = { gold: s.res.gold < 15 ? 2.2 : .8, supplies: s.res.supplies < 12 ? 2 : .7, soldiers: .7, authority: s.res.authority < 35 ? 2 : 1, calm: 1.3, brabant: 2, family: .8, france: .4, england: .4, risk: 0 }[g] ?? 0; return t + (g === 'rival' ? -d * 1.2 : d * w) - (k === 'risk' ? .7 : 0) }, 0); n = o.map(x => [v(x[0].h) + q.next() * .5, x[1]]).sort((a, b) => b[0] - a[0])[0][1] }
      const r = E.choose(s, i, n); if (!r) throw Error('choice refused ' + c.id); if (typeof r.out !== 'string' || !r.out) throw Error('no text ' + c.id + n); if (/undefined|NaN|\[object/.test(r.out + c.text)) throw Error('bad text ' + c.id + ': ' + c.text + r.out); E.afterScene(s) }
    else if (s.phase === 'succession') { reigns.push(s.turn); E.takeHeirloom(s, q.pick(s.gift.pick)) }
    else if (s.battle) { while (s.battle && !s.battle.end) E.battleStep(s, q.int(0, 2)); E.battleDone(s) }
    else if (s.phase === 'act') {
      if (s.actions && q.chance(.95)) { let opts = []; for (const [a, A] of Object.entries(E.ACTIONS)) for (const l of [...Object.keys(s.lands), 'ghent', 'france', 'england', 'holland', 'guelders', 'rival', 'war']) if (A.on(s, l) && E.costOk(s, a) && !E.doneOnce(s, a, l)) opts.push([a, l])
        if (mind === 'sense') { const pr = ([a, l]) => { const u = s.lands[l]?.unrest || 0; if (a === 'march') return s.res.soldiers > s.war.str + 2 ? 30 : 2; if (a === 'terms') return 6; if (a === 'siege') return s.res.soldiers > 20 ? 14 : 0; if (a === 'parley') return 11; if (a === 'charter') return u > 45 ? 20 + u / 5 : 0; if (a === 'muster') return s.res.soldiers < (s.war ? s.war.str + 10 : 28) ? 13 : 0; if (a === 'court') return s.res.authority < 48 ? 17 : 0; if (a === 'store') return s.res.supplies < 18 ? 14 : 0; if (a === 'gift') return l === 'brabant' && s.claim < 76 && s.people.joanna.alive ? 12 : 1; if (a === 'spy') return s.rival.power > 26 ? 15 : 2; if (a === 'tax') return s.res.gold < 14 && u < 40 ? 12 : 0; if (a === 'build') return s.res.gold > 26 ? 10 : 0; return 0 }; opts = opts.map(o => [pr(o) + q.next(), o]).sort((a, b) => b[0] - a[0]).slice(0, 1).map(x => x[1]) }
        if (!opts.length) { E.endTurn(s); continue } const [a, l] = q.pick(opts); if (!E.act(s, a, l)) throw Error('act refused ' + a + l); if (q.chance(.2)) E.talk(s, 'bruges', q.pick(['merchant', 'weaver', 'fishwife', 'friar'])) }
      else { hist.push(s.res.authority); E.endTurn(s) }
    } else throw Error('stuck in ' + s.phase)
    for (const [k, v] of Object.entries(s.res)) if (!Number.isFinite(v) || v < 0) throw Error(k + ' is ' + v)
  }
  if (!s.over) throw Error('never ended, seed ' + seed + ' year ' + s.year); return { s, reigns, turns: s.turn }
}
