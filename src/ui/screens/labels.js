// Names of towns that follow the map.
import { TOWNS } from '../../content/towns.js'
import { LANDS, COURTS } from '../../content/lands.js'
import { labels, el, mood } from '../dom.js'
const SEAT = Object.fromEntries(Object.entries(LANDS).map(([k, l]) => [l.seat, k])), ACT = new Set(['ghent', ...Object.keys(SEAT), ...Object.values(COURTS).map(c => c.town)])
export default {
  labelsOn(v) { labels.classList.toggle('hid', !v) },
  buildLabels() { this.lab = {}; for (const [k, t] of Object.entries(TOWNS)) { const act = ACT.has(k), b = document.createElement(act ? 'button' : 'div'); if (act) b.dataset.t = k; else { b.style.position = 'absolute'; b.className = 'dim' } b.innerHTML = `<span>${t.name}</span>`; labels.append(b); this.lab[k] = { b, act, tier: t.tier } } this.order = Object.entries(this.lab).sort((a, b) => b[1].act - a[1].act || b[1].tier - a[1].tier) },
  labelState() { const s = this.s; for (const [k, o] of Object.entries(this.lab)) { if (!o.act) continue; const l = SEAT[k], own = l && s?.lands[l].own && !s.lands[l].by, kin = l && s?.lands[l].own && s.lands[l].by, hot = k === 'ghent' && s?.ghent.revolt; o.b.className = hot ? 'hot' : own || kin || k === 'ghent' ? 'mine' : ''; const u = own ? s.lands[l].unrest : 0, n = TOWNS[k].name; o.b.innerHTML = `<span>${n}${own ? `<s><i class="${u > 55 ? 'w' : ''}" style="width:${u}%"></i></s>` : ''}</span>`; o.b.setAttribute('aria-label', `${n}${own ? `, people are ${mood(u)}` : ''}`) } },
  placeLabels() { const show = (this.screen === 'map' || this.screen === 'title') && this.atMap() && !el.querySelector('.page'); if (labels.style.visibility !== (show ? 'visible' : 'hidden')) labels.style.visibility = show ? 'visible' : 'hidden'; if (!show) return
    const W = innerWidth, H = innerHeight, used = []
    for (const [k, o] of this.order) { const p = this.map.project(k), x = (p.x * .5 + .5) * W, y = (-p.y * .5 + .5) * H; let on = p.z < 1 && x > 10 && x < W - 10 && y > 60 && y < H - 60 && (o.act ? p.d < 64 : p.d < 19) && !(this.screen === 'title' && !o.act); o.w ||= o.b.offsetWidth || 70; if (on) { const r = [x - o.w / 2, y - 16, x + o.w / 2, y + 16]; if (used.some(u => u[0] < r[2] && u[2] > r[0] && u[1] < r[3] && u[3] > r[1])) on = false; else used.push(r) } o.b.style.display = on ? '' : 'none'; if (on) o.b.style.transform = `translate(${(x - o.w / 2).toFixed(1)}px,${(y - 30).toFixed(1)}px)` } }
}
