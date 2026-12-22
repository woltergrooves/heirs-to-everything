// Holds the run and passes every tap to the right method. The screens are in ui/screens: each file adds its methods here.
import * as L from '../rules/saves.js'
import { audio } from './audio.js'
import { el, labels, esc, X } from './dom.js'
import { note } from '../engine/report.js'
import { faceOf } from '../content/faces.js'
import { comeBack } from '../engine/device.js'

// until the 3D map is there, remember what it should show
const waiting = () => { const todo = []; return new Proxy({ todo }, { get: (t, k) => k === 'todo' ? todo : (...a) => { todo.push([k, a]) } }) }

export class Game {
  constructor(director) { this.director = director; this.map = waiting(); this.legacy = L.loadLegacy(); this.s = null; this.sel = null; this.screen = 'title'
    el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || this.busy || performance.now() < (this.lock || 0)) return; audio.start(); audio.tap(); const [a, ...r] = b.dataset.a.split(':'); this.call(a, ...r) })
    labels.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !this.busy) { audio.start(); audio.tap(); this.call('pickTown', b.dataset.t) } })
    addEventListener('keydown', e => { if (this.busy) return; if (e.key === 'Escape') { if (this.screen === 'place' && !this.talking) this.call('leavePlace'); else el.querySelector('.x')?.click() } if (/^[1-4]$/.test(e.key)) el.querySelectorAll('.ch button')[e.key - 1]?.click(); if (this.screen === 'place' && (e.key === 'e' || e.key === 'Enter') && document.activeElement === document.body) el.querySelector('.near')?.click() })
    this.buildLabels(); const loop = () => { requestAnimationFrame(loop); this.frame() }; loop() }
  get busy() { return this.director.busy } get stage() { return this.director.stage }
  // a mistake in one screen must not leave the player with nothing: write it down and go back to the map
  async call(a, ...r) { try { await this[a]?.(...r) } catch (e) { note('screen ' + a, e); if (this.stage?.dead) return; try { if (this.s) await this.toMap(() => this.say(['Something went wrong there. Your run is safe.'])); else this.title() } catch (e2) { note('screen again', e2); this.title() } } }
  mapReady(map) { const todo = this.map.todo || []; this.map = map; for (const [k, a] of todo) map[k](...a) }
  atMap() { return !!this.stage?.now && this.stage.now === this.map }
  start({ straight, message } = {}) { this.map.season('summer'); this.map.snapSeason(); this.map.focus('ghent', 24, true); this.title(); if (straight && this.saved) this.call('resume').then(() => message && this.say([message], 7000)); else if (message) this.say([message], 7000); this.director.ahead([['chamber', (id => ({ id, face: faceOf(this.saved, id) }))(this.saved?.council.find(c => c.pick === null)?.who || 'margaret')]]) }
  save() { if (this.s && !this.s.over) L.saveRun(this.s) }
  update() { this.save(); comeBack() }
  isNewer() { this.newer = true; if (this.busy) return; if (this.screen === 'title' && !el.querySelector('.page')) this.title(); else if (this.screen === 'map' && !el.querySelector('.page,.sheet')) this.hud() }
  clear() { el.innerHTML = '' }
  close() { this.sel = null; if (this.s && this.screen !== 'title') this.play(); else this.title() }
  hold() { this.lock = performance.now() + 380 }
  say(list, ms = 4200) { if (!list?.length) return; document.querySelector('.news')?.remove(); const d = document.createElement('div'); d.className = 'news'; d.setAttribute('role', 'status'); d.innerHTML = list.slice(0, 5).map(x => `<p>${esc(x)}</p>`).join(''); el.append(d); setTimeout(() => d.remove(), ms + list.length * 1500) }
  tip(t) { document.querySelector('.tip')?.remove(); const d = document.createElement('div'); d.className = 'tip'; d.textContent = t; el.append(d); setTimeout(() => d.remove(), 6500) }
  page(html) { el.querySelector('.page')?.remove(); const d = document.createElement('section'); d.className = 'page'; d.innerHTML = `<div class="in">${X}${html}</div>`; el.append(d); d.querySelector('.x').focus({ preventScroll: true }) }
  sheet(html) { el.querySelector('.sheet')?.remove(); const d = document.createElement('section'); d.className = 'sheet'; d.innerHTML = X + html; el.append(d) }
  frame() { if (el.dataset.in !== this.screen) el.dataset.in = this.screen; if (this.screen === 'place') { if (this.place && !this.talking) this.look() } else this.placeLabels() }
}
const screens = import.meta.glob('./screens/*.js', { eager: true, import: 'default' })
for (const [file, methods] of Object.entries(screens)) for (const k of Object.keys(methods)) { if (k in Game.prototype) throw Error(`${file}: the name "${k}" is already used by another screen`); Object.defineProperty(Game.prototype, k, { value: methods[k], writable: true, configurable: true }) }
