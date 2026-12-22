// Takes the player from one place to another without ever showing nothing.
// A picture of where you are going comes first; the real place takes over once it has been drawn behind it.
// If something fails or takes too long, the picture gets buttons, so there is always a way on.
import { onProgress } from './assets.js'
import { note } from './report.js'
const wait = ms => new Promise(r => setTimeout(r, ms))
const SHOW_BAR = 450, OFFER_HELP = 14000

export class Director {
  // builders: { name: async () => place }, card: the element that covers the view
  constructor({ card, builders, still }) { Object.assign(this, { card, builders, still, stage: null, made: new Map(), queue: [], busy: false, turn: 0 }); this.ready = new Promise(r => { this.start = s => { this.stage = s; r(s) } }) }

  // ---- getting a place ready, in the background or on demand; asking twice gives the same work
  async get(name) {
    const stage = await this.ready
    if (!this.made.has(name)) { const p = this.builders[name]().then(pl => { if (this.made.get(name) !== p) { pl.dispose?.(); throw Error(name + ' is no longer needed') } return stage.add(name, pl) }); this.made.set(name, p); p.catch(() => this.made.delete(name)) }
    return this.made.get(name)
  }
  async prepare(name, arg, tell) { const p = await this.get(name); await p.prepare?.(arg); const k = p.warmKey?.(arg) ?? 'one'; p.warmed ||= new Map()
    if (!p.warmed.has(k)) { const job = Promise.resolve(p.warmWith ? p.warmWith(arg, () => this.stage.warm(p, tell)) : this.stage.warm(p, tell)); p.warmed.set(k, job); job.catch(() => p.warmed.delete(k)) } await p.warmed.get(k); return p }
  // work for quiet moments: one thing at a time, and never while the player is waiting for something else
  ahead(list) { this.queue = list; if (!this.working) this.work() }
  async work() { this.working = true; await this.ready; while (this.queue.length) { while (this.busy || document.hidden) await wait(200); const [n, a] = this.queue.shift() || []; if (!n) break; try { await this.prepare(n, a) } catch (e) { note('ahead ' + n, e); await wait(4000) } await wait(60) } this.working = false }
  forget(name) { this.made.delete(name); this.stage?.drop(name) }

  // ---- going there. `cover` runs when the old view is hidden, `out` is the way back or around: { label, go }
  // resolves to true when we arrived, false when the player took the way out
  async go(name, arg, { title = '', line = '', still = name, cover, out } = {}) {
    const me = ++this.turn, t0 = performance.now(); this.busy = true; this.picture(still); this.say(title, line, false); this.card.classList.remove('off', 'backdrop')
    let k = 0; const bar = this.card.querySelector('i'), set = v => { k = Math.max(k, v); bar.style.transform = `scaleX(${k.toFixed(3)})` }; bar.style.transform = 'scaleX(0)'
    const stop = onProgress(v => set(v * .55)); const late = setTimeout(() => this.turn === me && this.say(title, line, true), SHOW_BAR)
    try {
      await wait(230); cover?.(); if (this.stage) this.stage.covered = true // nobody sees the old place now, so all power goes to the new one
      for (;;) {
        const ask = out && setTimeout(() => this.turn === me && this.offer('This is taking longer than it should.', out), OFFER_HELP), choice = new Promise(r => { this.choose = r })
        try {
          const job = (async () => { await this.prepare(name, arg, v => set(.55 + v * .4)); if (this.turn !== me) return; await this.stage.show(name, arg); this.stage.covered = false; set(.97); if (!await this.stage.drawn(3)) throw Error('nothing was drawn'); return 'there' })()
          const r = await Promise.race([job, choice]); if (r === 'there') break
          job.catch(() => {}); if (r === 'again') { this.say(title, line, true); continue } return this.leave(me, out)
        } catch (e) {
          note('go ' + name, e); if (this.stage?.dead) return false; clearTimeout(ask); this.offer('This part did not load. Check your connection.', out); const r = await choice
          if (r === 'again') { this.say(title, line, true); continue } return this.leave(me, out)
        } finally { clearTimeout(ask) }
      }
      set(1); if (performance.now() - t0 > SHOW_BAR) await wait(120); this.card.classList.add('off'); return true
    } finally { clearTimeout(late); stop(); if (this.turn === me) this.busy = false; if (this.stage && !this.busy) this.stage.covered = false }
  }
  async leave(me, out) { this.turn++; this.busy = false; if (this.stage) this.stage.covered = false; if (out?.backdrop) { this.say('', '', false); this.card.classList.add('backdrop') } else this.card.classList.add('off'); out?.go?.(); return false }
  reveal() { this.card.classList.remove('backdrop'); this.card.classList.add('off') }

  // ---- the card itself
  picture(name) { const u = this.still(name); if (this.shown !== u) { this.shown = u; this.card.style.backgroundImage = u ? `url(${u})` : '' } }
  say(title, line, bar) { const c = this.card; c.querySelector('h2').textContent = title; c.querySelector('p').textContent = line; c.classList.toggle('bar', !!bar); c.querySelector('.help').innerHTML = '' }
  offer(text, out) { const c = this.card, h = c.querySelector('.help'); c.classList.add('bar'); c.querySelector('p').textContent = text; h.innerHTML = ''; for (const [v, l] of [['again', 'Try again'], ...(out ? [['out', out.label]] : [])]) { const b = document.createElement('button'); b.className = 'big' + (v === 'again' ? ' go' : ''); b.textContent = l; b.onclick = () => { h.innerHTML = ''; this.choose(v) }; h.append(b) } }
}
