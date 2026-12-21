// Every download goes through here: with a time limit, three tries, and a count for the loading bar.
// A failed file is forgotten again, so the next try starts fresh.
import * as THREE from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Q } from './device.js'
const A = 'assets/', TRIES = [0, 700, 2200], LIMIT = 25000
/* the build knows the fingerprint of every file: an unchanged file stays in the browser's cache, a changed one is fetched */
const MARKS = typeof __ASSETS__ === 'object' ? __ASSETS__ : {}
export const url = p => A + p + (MARKS[p] ? '?v=' + MARKS[p] : '')
const manager = new THREE.LoadingManager(); manager.setURLModifier(u => { const i = u.indexOf(A); if (i < 0 || u.includes('?')) return u; const p = u.slice(i + A.length); return u.slice(0, i) + url(p) })
const gltf = new GLTFLoader(manager)

// ---- counting, for the bar
let done = 0, total = 0; const subs = new Set(), tell = () => subs.forEach(f => f(total ? done / total : 1))
export const onProgress = f => { subs.add(f); return () => subs.delete(f) }
export const count = p => { total++; tell(); return p.finally(() => { done++; tell(); if (done === total) done = total = 0 }) }

const pause = ms => new Promise(r => setTimeout(r, ms))
// lets the browser draw and react in the middle of long work
let slice = 0
export const breathe = async () => { if (performance.now() - slice < 10) return; await (globalThis.scheduler?.yield ? scheduler.yield() : pause(0)); slice = performance.now() }

async function download(p, as) {
  let err; for (const wait of TRIES) {
    if (wait) await pause(wait); const stop = new AbortController(), t = setTimeout(() => stop.abort(), LIMIT)
    try { const r = await fetch(url(p), { signal: stop.signal }); if (!r.ok) throw Error(r.status + ' ' + p); return await r[as]() } catch (e) { err = e.name === 'AbortError' ? Error('too slow: ' + p) : e } finally { clearTimeout(t) }
  } throw Error('could not load ' + p + ' (' + err.message + ')')
}
const cache = new Map()
const once = (k, f) => { let c = cache.get(k); if (!c) { c = { n: 0, p: count(f()) }; cache.set(k, c); c.p.catch(() => cache.delete(k)) } return c }

// pictures are unpacked outside the main thread, and made smaller on small devices
async function picture(p, { srgb, repeat, flipY, max = Q.tex, aniso = 8 }) {
  const blob = await download(p, 'blob'), o = { imageOrientation: flipY ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
  let b = await createImageBitmap(blob, o); if (Math.max(b.width, b.height) > max) { const k = max / Math.max(b.width, b.height); try { const c = await createImageBitmap(blob, { ...o, resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }); b.close(); b = c } catch {} }
  const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; return t
}
const free = v => { if (v?.isTexture) { v.dispose(); v.image?.close?.() } else v?.scene?.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const x of Object.values(m)) if (x?.isTexture) x.dispose(); m.dispose() } }) }

// A bag remembers what one place or person uses. Empty the bag and everything nobody else uses leaves the memory.
export function bag() {
  const mine = new Set(), take = (k, f) => { const c = once(k, f); if (!mine.has(k)) { mine.add(k); c.n++; c.p.catch(() => mine.delete(k)) } return c.p }
  const b = {
    tex: (n, { srgb = false, repeat = true, flipY = true, max, aniso } = {}) => take('t:' + n + flipY, () => picture(n + '.webp', { srgb, repeat, flipY, max, aniso })),
    // a stone, wood or cloth: colour, relief and roughness
    pbr: async n => { const [map, normalMap, arm] = await Promise.all([b.tex(`tex/${n}_diff`, { srgb: true }), b.tex(`tex/${n}_nor`), b.tex(`tex/${n}_arm`)]); return { map, normalMap, arm } },
    relief: async n => ({ normalMap: await b.tex(`tex/${n}_nor`) }),
    glb: n => take('m:' + n, async () => gltf.parseAsync(await download(`mdl/${n}.glb`, 'arrayBuffer'), A + 'mdl/')),
    json: n => take('j:' + n, () => download(n, 'json')),
    blob: n => count(download(n, 'blob')),
    buffer: n => count(download(n, 'arrayBuffer')),
    empty() { for (const k of mine) { const c = cache.get(k); if (c && --c.n <= 0) { cache.delete(k); c.p.then(free, () => {}) } } mine.clear() }
  }; return b
}
// throws away what a scene built itself; pictures and models belong to a bag
export function clear(scene) { scene.traverse(o => { if (o.isMesh || o.isInstancedMesh) { o.geometry?.dispose(); for (const m of [o.material].flat()) m?.dispose(); o.dispose?.() } if (o.isLight) o.dispose?.() }); scene.environment?.dispose?.(); scene.clear() }
