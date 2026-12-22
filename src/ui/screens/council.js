// The council: face to face with one person at a time.
import * as E from '../../rules/index.js'
import { LABELS } from '../../content/index.js'
import { hints, delta } from '../icons.js'
import { audio } from '../audio.js'
import { el, esc, btn, role } from '../dom.js'
import { faceOf } from '../../content/faces.js'
export default {
  // brings someone into the room. If the picture will not come, the conversation goes on without it.
  meetFace(id, mood) { const p = this.s.people[id]; return this.director.go('chamber', { id, mood, face: faceOf(this.s, id) }, { title: p.name, line: role(this.s, id), cover: () => { this.screen = 'talk'; this.labelsOn(false); this.clear() }, out: { label: 'Go on without the picture', backdrop: true } }) },
  async council() { const s = this.s, i = s.council.findIndex(c => c.pick === null); if (i < 0) return this.toMap(); const c = s.council[i]; this.ci = i; const seen = await this.meetFace(c.who, c.mood); if (this.s !== s) return; audio.place('chamber'); this.scene(c); if (seen) this.speak(c.text); this.plan() },
  speak(t) { this.director.stage?.places.chamber?.who?.speak(Math.min(7, t.length / 34)) },
  scene(c) { const s = this.s, p = s.people[c.who]; el.innerHTML = `<section class="talk"><h2>${esc(p.name)}</h2><div class="who"><span>${role(s, c.who)}</span>${c.fact && c.label !== 'invented' ? `<span class="chip ${c.label}" title="The event, not the words">${LABELS[c.label]} event</span>` : ''}</div><p class="said">${esc(c.text)}</p><div class="ch">${c.choices.map((x, n) => btn('answer:' + n, `${esc(x.l)}${hints(x.h)}`, '', x.ok ? '' : 'disabled')).join('')}</div></section>` },
  answer(n) { const s = this.s, c = E.choose(s, this.ci, +n); if (!c) return; this.hold(); audio.seal(); this.save(); const good = Object.entries(c.delta || {}).reduce((t, [k, v]) => t + (['ghent', 'rival', 'unrest'].includes(k) ? -v : v), 0), w = this.director.stage?.places.chamber?.who; w?.mood(c.who === 'rival' || c.who === 'ackerman' ? (s.people[c.who].op < -30 ? 'angry' : 'sly') : s.people[c.who].op > 45 ? 'warm' : good < -14 ? 'sad' : 'calm')
    const more = s.council.some(x => x.pick === null) && !s.pendingEnd; el.innerHTML = `<section class="talk"><h2>${esc(s.people[c.who].name)}</h2><p class="who">${esc(c.choices[c.pick].l)}</p><p class="said out">${esc(c.out)}</p>${delta(c.delta)}<div class="ch">${c.fact ? btn('page_:' + c.fact, 'What do we really know about this?', '') : ''}${btn('next', more ? 'Next' : 'Continue', 'go')}</div></section>` },
  page_(f) { this.book(f); this.fromScene = 1; el.querySelector('.page .x').dataset.a = 'shut' },
  shut() { el.querySelector('.page')?.remove() },
  next() { const s = this.s; E.afterScene(s); this.save(); if (!s.over && s.phase === 'council') return this.council(); if (s.phase === 'succession') return this.succession(); return this.toMap() }
}
