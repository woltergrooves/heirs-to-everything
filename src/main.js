import { Stage, quality } from './world/stage.js'
import { onProgress } from './world/assets.js'
import { createMap } from './world/map.js'
import { createChamber } from './world/chamber.js'
import { audio } from './ui/audio.js'
import { Game } from './ui/game.js'
const $ = s => document.querySelector(s), bar = $('#bar'), txt = $('#loadtext')
let most = 0; const off = onProgress((d, t) => { most = Math.max(most, Math.min(96, d / Math.max(t, 34) * 100)); bar.style.width = most + '%' })
const lines = ['Unrolling the map', 'Lighting the candles', 'Waking the steward', 'Counting the silver']; let k = 0; const tick = setInterval(() => { txt.textContent = lines[++k % lines.length] }, 2600)
async function boot() {
  const stage = await Stage.create($('#c')), canvas = stage.canvas
  canvas.addEventListener?.('webglcontextlost', e => { e.preventDefault(); location.reload() })
  const [map, chamber] = await Promise.all([createMap(), createChamber()])
  chamber.init(stage.r); stage.add('map', map); stage.add('chamber', chamber); map.bind(canvas)
  const game = new Game({ stage, map, chamber, canvas }); window.__game = game
  await stage.show('map'); await game.start(); bar.style.width = '100%'; clearInterval(tick); off()
  await new Promise(r => { const n = stage.frames; const w = () => stage.frames > n + 2 ? r() : setTimeout(w, 60); w() })
  $('#veil').classList.add('off'); setTimeout(() => $('#veil').classList.add('quick'), 600); window.__ready = true
  const later = window.requestIdleCallback || (f => setTimeout(f, 1500)); later(() => game.preload())
  document.addEventListener('visibilitychange', () => { stage.paused = document.hidden; audio.hush(document.hidden) })
}
boot().catch(e => { clearInterval(tick); console.error(e); txt.textContent = 'This device could not start the 3D view. Try a newer browser (Safari 26 or a recent Chrome), then reload.'; bar.parentElement.style.visibility = 'hidden' })
