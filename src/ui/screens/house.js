// Death, inheritance and the end of a dynasty.
import * as E from '../../rules/index.js'
import * as L from '../../rules/saves.js'
import { TRAITS, HEIRLOOMS } from '../../content/lists.js'
import ENDS from '../../content/endings.js'
import { icon } from '../icons.js'
import { audio } from '../audio.js'
import { el, esc, btn } from '../dom.js'
export default {
  async succession() { const s = this.s, g = s.gift, p = s.people[g.to]; if (this.succ === s.reign) return; this.succ = s.reign; audio.bell(98, .4); setTimeout(() => audio.bell(98, .3), 2600)
    const kidR = E.age(s, g.to) < 16; await this.meetFace(kidR ? 'steward' : g.to, 'sad'); if (this.s !== s) return; audio.place('chamber')
    el.innerHTML = `<section class="talk"><h2>${esc(g.from)} is dead</h2><p class="who">You are now ${esc(p.name)}, ${E.age(s, g.to)}. ${TRAITS[p.trait].n}: ${TRAITS[p.trait].d}.</p><p class="said">${kidR ? `${esc(s.people.steward.name)} kneels, so that his face is level with yours. Until you are grown, the council will speak in your name.` : g.how === 'killed' ? 'They bring you his ring before they bring you him.' : 'The room is full of people who are waiting to see what you do with your face.'} Choose one thing to keep. Everything else goes into the ground, or to your cousins.</p><div class="ch">${g.pick.map(k => btn('keep:' + k, `${HEIRLOOMS[k].n}<span style="display:block;font-weight:500;font-size:16px;color:var(--soft)">${HEIRLOOMS[k].d}</span>`, '')).join('')}</div></section>` },
  keep(k) { this.succ = null; E.takeHeirloom(this.s, k); audio.seal(); this.save(); return this.toMap(() => this.say(this.s.news)) },
  ending() { const s = this.s, o = s.over; if (!s.settled) { this.legacy = L.settle(this.legacy, s); L.saveLegacy(this.legacy); L.clearRun() } this.saved = null; this.screen = 'over'; this.labelsOn(true); this.sync(); this.map.focus('bruges', 40); audio.place('map'); audio.bell(o.win ? 196 : 82, .4); const [h, t] = o.win ? ENDS.win : ENDS[o.why], P = o.points, lv = L.level(this.legacy)
    el.innerHTML = ''; this.page(`<h2>${h}</h2><p class="lead">${t}</p>${Object.entries({ years: 'Years survived', lands: 'Lands held', heirs: 'Heirs living', authority: 'Authority', brabant: 'Brabant won', win: 'Victory' }).filter(([k]) => P[k]).map(([k, n]) => `<div class="set" style="min-height:44px;padding:6px 0"><span>${n}</span><b>${P[k]}</b></div>`).join('')}<div class="set"><b>Renown</b><b style="font:600 32px/1 var(--black);color:var(--leaf)">${o.total}</b></div>${o.foe ? `<div class="flag hot" style="margin:14px 0">${icon('rival')}<span>The house of ${esc(o.foe.house)} outlived you. You will meet it again.</span></div>` : ''}<div class="menu" style="margin:18px 0">${btn('fresh', 'Begin again', 'big go')}${btn('house', 'Your house')}${btn('title', 'Title')}</div>${this.storyRows()}`); el.querySelector('.page .x').remove(); this.screen = 'title' }
}
