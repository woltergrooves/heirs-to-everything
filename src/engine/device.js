// What this device can carry. Also remembers when the game was killed by the browser, and then asks for less.
const q = new URLSearchParams(location.search)
const safe = s => ({ get: k => { try { return s().getItem(k) } catch { return null } }, set: (k, v) => { try { v === null ? s().removeItem(k) : s().setItem(k, v) } catch {} } })
export const keep = safe(() => localStorage), session = safe(() => sessionStorage)
export const LEVELS = ['low', 'medium', 'high']
export const touch = navigator.maxTouchPoints > 1
// pixels: the most pixels the 3D view may have. samples: edge smoothing. skin, tex: largest picture side. people: faces kept ready
export const SETTINGS = {
  low: { dpr: 1, pixels: 1.1e6, samples: 0, shadow: 1024, crowd: 18, grid: .55, bloom: false, skin: 1024, tex: 512, people: 1 },
  medium: { dpr: 1.6, pixels: 1.9e6, samples: 4, shadow: 1536, crowd: 34, grid: .8, bloom: true, skin: 1024, tex: 1024, people: 2 },
  high: { dpr: 2, pixels: touch ? 2.6e6 : 3.7e6, samples: 4, shadow: 2048, crowd: 46, grid: 1, bloom: true, skin: 2048, tex: 1024, people: touch ? 2 : 3 }
}
const best = () => { const ua = navigator.userAgent, mac = /Macintosh/.test(ua) && !touch; return /iPhone|Android/.test(ua) ? 'medium' : mac && (navigator.hardwareConcurrency || 4) <= 4 ? 'low' : 'high' }

// If the last page never said goodbye, the browser threw it away, most likely for memory. Come back one step lighter.
export const crashed = session.get('heirs.alive') === '1' && !q.has('quality')
if (crashed) { const now = keep.get('heirs.quality') || best(), i = LEVELS.indexOf(now); if (i > 0) keep.set('heirs.quality', LEVELS[i - 1]) }
const alive = v => session.set('heirs.alive', v ? '1' : null)
alive(!document.hidden); addEventListener('pagehide', () => alive(false)); document.addEventListener('visibilitychange', () => alive(!document.hidden)); addEventListener('pageshow', () => alive(true))

const asked = q.get('quality') || keep.get('heirs.quality')
export const quality = LEVELS.includes(asked) ? asked : best()
export const Q = SETTINGS[quality]
export const forceGL = q.has('gl') || session.get('heirs.gl') === '1'
export const ratio = (w, h, scale = 1) => Math.min(devicePixelRatio || 1, Q.dpr, Math.sqrt(Q.pixels / Math.max(1, w * h))) * scale

// restart and go straight back into the running dynasty
export function comeBack() { session.set('heirs.back', '1'); alive(false); location.reload() }
export const cameBack = session.get('heirs.back') === '1'; session.set('heirs.back', null)
