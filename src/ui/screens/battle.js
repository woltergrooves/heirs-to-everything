// A battle, told in three decisions.
import * as E from '../../rules/index.js'
import { FRONTS } from '../../content/lands.js'
import { hints } from '../icons.js'
import { audio } from '../audio.js'
import { el, esc, btn } from '../dom.js'
export default {
  strike(n) { this.hold(); E.battleStep(this.s, +n); audio.drum(); this.save(); this.battle(1) },
  battleEnd() { E.battleDone(this.s); this.save(); this.labelsOn(true); this.play() },
  battle(line) { const s = this.s, B = s.battle; this.screen = 'battle'; this.sync(); if (!line) this.map.focus(FRONTS[s.war?.foe]?.field || 'dijon', 5.5); this.labelsOn(false); const st = E.BATTLE[B.step]
    el.innerHTML = `<section class="talk"><h2>${B.end ? (B.end.win ? 'The field is yours' : B.fell ? 'You fall' : 'The field is lost') : `Battle with ${esc(s.war.name)}`}</h2>${B.log.map(x => `<p class="who">${esc(x.a)}</p><p class="said out">${esc(x.x)}</p>`).slice(-1).join('')}${B.end ? `<p class="said">${esc(B.end.x)}</p><div class="ch">${btn('battleEnd', 'Continue', 'go')}</div>` : `<p class="said">${st.q}</p><div class="ch">${st.o.map((o, n) => btn('strike:' + n, `${o[0]}${hints({ steady: 'soldiers+', bold: 'risk', wild: 'authority+ risk', self: 'authority+ risk', heir: 'family+ risk', captain: '', press: 'soldiers- risk', hold: 'soldiers+', mercy: 'authority+' }[o[2]])}`, '')).join('')}</div>`}</section>` }
}
