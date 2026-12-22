// Walking around in a place. Works for every folder in content/places.
import * as E from '../../rules/index.js'
import { saveLegacy } from '../../rules/saves.js'
import { PLACES, FACTS, SOURCES, LABELS } from '../../content/index.js'
import { Q } from '../../engine/device.js'
import { icon, delta } from '../icons.js'
import { audio } from '../audio.js'
import { el, esc, btn } from '../dom.js'
export default {
  async visit(id) { const s = this.s, P = PLACES[id]; if (!P?.open(s)) return; this.lastPlace = id; for (const k in PLACES) if (k !== id) this.director.forget(k) // one place in memory is enough
    if (!await this.director.go(id, P.state(s), { title: P.name, line: P.sub, cover: () => { this.screen = 'place'; this.labelsOn(false); this.clear() }, out: { label: 'Back to the map', go: () => this.toMap() } })) return
    this.place = P; this.here = this.stage.places[id]; audio.place(P.sound || id); for (const f of P.facts || []) E.learn(s, f); this.walkOn(); if (P.bell) audio.bell(P.bell, .2)
    this.tip(this.legacy.tips.walk ? P.hello?.(s) || P.sub : 'Drag to look. Tap the ground to walk.'); this.legacy.tips.walk = 1; saveLegacy(this.legacy) },
  walkOn() { const P = this.place; this.talking = 0; el.innerHTML = `<div class="hud"><div class="date">${esc(P.name)}<small>${esc(P.sub)}</small></div><div style="flex:1"></div><button class="sq" data-a="leavePlace" aria-label="Back to the map">${icon('close')}</button></div><button class="near hid" data-a="meet"></button>`; this.nearNow = null },
  meet() { const n = this.nearNow, s = this.s, P = this.place; if (!n) return; this.talking = 1; this.here.me.goal = null
    if (n.type === 'person') { this.here.faceTo(n.id); const r = E.talk(s, P.id, n.id); this.save(); audio.page(); this.sheet(`<h2>${esc(typeof P.people[n.id].name === 'function' ? P.people[n.id].name(s) : P.people[n.id].name)}</h2><p class="said" style="margin:8px 0 12px">${esc(r ? r.x : 'We have talked, sir, and I have work to do. Come back next time.')}</p>${r ? delta(r.delta) : ''}${r?.used ? '<p style="color:var(--soft);margin-bottom:12px">You have already followed up one thing you heard here this turn.</p>' : ''}<div class="row">${btn('walkOn', 'Walk on', 'big go')}</div>`) }
    else { const id = P.things[n.id].fact || n.id, f = FACTS[id]; E.learn(s, id); this.legacy.facts = [...new Set([...this.legacy.facts, id])]; saveLegacy(this.legacy); this.save(); audio.page(); this.sheet(`<h2>${esc(f.t)}</h2><p class="sub"><span class="chip ${f.label}">${LABELS[f.label]}</span></p><p class="said" style="margin-bottom:10px">${esc(f.x)}</p><p class="src">${f.src.map(x => `<a href="${SOURCES[x][1]}" target="_blank" rel="noopener">${esc(SOURCES[x][0])}</a>`).join('<br>')}</p><div class="row" style="margin-top:12px">${btn('walkOn', 'Walk on', 'big go')}</div>`) } el.querySelector('.sheet .x').dataset.a = 'walkOn' },
  async leavePlace() { const id = this.place.id; this.place = null; await this.toMap(); if (Q.people < 2) this.director.forget(id) },
  // the button that appears when you stand next to someone or something
  look() { const n = this.here.near(), id = n && n.type + n.id; if (id === (this.nearNow && this.nearNow.type + this.nearNow.id)) return; this.nearNow = n; const b = el.querySelector('.near'); if (!b) return; b.classList.toggle('hid', !n); if (n) b.textContent = this.place[n.type === 'person' ? 'people' : 'things'][n.id].button }
}
