// Notices when a newer version of the game is online. The run is saved after every step, so an update costs nothing.
import { note } from './report.js'
import { comeBack } from './device.js'
const mine = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev'; let told = false, last = 0
async function look(tell) { if (told || mine === 'dev' || performance.now() - last < 60000 && last) return; last = performance.now(); try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const { version } = await r.json(); if (version && version !== mine) { told = true; tell() } } catch {} }
export function watchForUpdates(tell) {
  setTimeout(() => look(tell), 15000); setInterval(() => look(tell), 10 * 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) look(tell) })
  // an open tab from before an update asks for files that are gone: fetch the new version instead of getting stuck
  addEventListener('vite:preloadError', e => { e.preventDefault(); note('old version', e.payload); comeBack() })
}
