// Wars and battles: ground, leader, when to stop.
import { rng } from './rng.js'
import { fx, age, trait, skill, chronicle } from './effects.js'
import { heirs, succeed } from './house.js'
import { LANDS } from '../content/lands.js'
export const BATTLE = [
  { q: 'Where will you meet them?', o: [['On the ridge, and let them climb', 6, 'steady'], ['At the river crossing, at dawn', 11, 'bold'], ['In the woods, after dark', 16, 'wild']] },
  { q: 'Who leads the charge?', o: [['You do', 10, 'self'], ['Your heir', 7, 'heir'], ['An old captain nobody sings about', 5, 'captain']] },
  { q: 'Their line is bending. What now?', o: [['Everything forward', 12, 'press'], ['Hold what we have', 3, 'hold'], ['Offer them their lives', 0, 'mercy']] }
]
export function battleStep(s, n) {
  const B = s.battle, w = s.war; if (!B || !w) return null; const o = BATTLE[B.step].o[n]; if (!o) return null; const r = rng(s.rng), k = o[2]; let line = ''
  const swing = { steady: 5, bold: 13, wild: 24, self: 9, heir: 12, captain: 4, press: 16, hold: 4, mercy: 3 }[k]
  if (k === 'heir') { const h = heirs(s)[0]; if (h && !s.people[h].child) B.edge += (s.people[h].sk.war - 5) * 1.4 } if (k === 'self' && age(s, s.ruler) >= 16) B.edge += skill(s, 'war') * 1.4
  B.edge += o[1] / 2 + r.int(-swing, swing) + (B.step === 0 ? (s.res.soldiers - w.str) * .45 + (s.heirlooms.includes('sword') ? 7 : 0) + (trait(s, 'reckless') ? 4 : 0) + (trait(s, 'unflinching') || trait(s, 'vengeful') ? 4 : 0) + (trait(s, 'tested') ? 3 : 0) + (s.res.supplies < 10 ? -8 : 0) : 0)
  if (B.step === 0) line = B.edge > 5 ? 'They come on badly, tired and out of line.' : B.edge > -6 ? 'Neither side gives a yard. The noise is unbelievable.' : 'They hit you before you are ready.'
  if (B.step === 1) { const h = heirs(s)[0], small = age(s, s.ruler) < 16; if (k === 'heir' && (!h || s.people[h].child)) { line = 'There is no heir old enough to send, so an old captain goes instead.' } else if (k === 'self' && small) line = 'Your captains put you on a pony behind the baggage, and ride without you.'; else line = B.edge > 6 ? 'The line in front of you breaks like wet bread.' : B.edge > -6 ? 'Your banner goes down, and then it comes up again in someone else\'s hands.' : 'You lose sight of your banner. So does everyone else.'
    if (k === 'heir' && h && !s.people[h].child) { fx(s, { op: { [h]: 12 } }); if (B.edge < -12 && r.chance(.35)) { B.lost = h; line = `They carry ${s.people[h].name} back on a door.` } else fx(s, { sk: { [h]: { war: 1 } }, life: s.people[h].traits.life ? {} : { [h]: 'tested' } }) } if (k === 'self' && !small && B.edge < -16 && r.chance(.3)) { B.fell = 1; line = 'Something hits you, very hard, under the arm. You are surprised by how quiet it becomes.' } }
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
export function endWar(s, how) {
  const w = s.war; if (!w) return; s.war = null
  if (how === 'won') { fx(s, { authority: 9, gold: 10, rel: { [w.foe]: -10 } }); if (w.prize) { s.lands.brabant.own = 1; s.lands.brabant.unrest = 44; s.lands.brabant.level = Math.max(1, s.lands.brabant.level); s.brabantWon = s.year; chronicle(s, 'You took Brabant by the sword.') } else if (w.foe === 'guelders' && s.people.joanna.alive) fx(s, { claim: 20, op: { joanna: 16 }, chron: 'Guelders gave up its claim. Joanna of Brabant will not forget who helped her.' }); else if (w.foe === 'guelders') chronicle(s, 'The claimants to Brabant went home.'); if (w.foe === 'rival') { s.lands.comte.own = 1; fx(s, { rival: -44, op: { rival: -25 }, mem: ['rival', 'You beat him in the open field.', -25], chron: `${s.people.rival.name} was broken in the open field.` }) } if (w.foe === 'liege') fx(s, { unrest: { flanders: -6 }, chron: 'Liège opened its gates.' }); if (w.foe === 'kin') fx(s, { op: { [w.kin]: -10 }, mem: [w.kin, 'You settled the inheritance in the field.', -30], life: { [w.kin]: 'bitter' }, chron: `${s.people[w.kin].name} was beaten, and came home on foot.` }) }
  else if (how === 'lost') { fx(s, { authority: -14, gold: -10, unrest: { all: 8 } }); if (w.foe === 'kin') { if (s.lands[w.land]?.own && s.people[w.kin].alive) { fx(s, { land: [w.kin, w.land], chron: `${s.people[w.kin].name} took ${LANDS[w.land].name} from you by force.` }); s.people[w.kin].op = -10 } } else if (w.foe === 'rival' && s.lands.comte.own) fx(s, { lose: 'comte', rival: 12, chron: `You lost the Free County to ${s.people.rival.name}.` }); else if (w.land === 'brabant' && s.lands.brabant.own) fx(s, { lose: 'brabant', chron: 'You lost Brabant.' }); else if (w.foe === 'guelders') fx(s, { claim: -12, rel: { brabant: -14 } }); else fx(s, { unrest: { flanders: 16 } }) }
  else { fx(s, how === 'good' ? { authority: 4, ...(w.foe === 'guelders' ? { claim: 10 } : {}), ...(w.foe === 'rival' ? { rival: -20 } : {}) } : { authority: -3, ...(w.foe === 'rival' ? { rival: -10 } : {}) }); chronicle(s, `You made peace with ${w.name}.`) }
}
