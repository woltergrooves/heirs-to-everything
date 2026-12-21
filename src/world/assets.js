import * as THREE from 'three/webgpu'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const A = 'assets/', tl = new THREE.TextureLoader(), gl = new GLTFLoader(), cache = new Map()
let done = 0, total = 0; const subs = new Set()
export const onProgress = f => (subs.add(f), () => subs.delete(f))
// props keep their pictures in separate files, because some hosts block pictures packed inside a model
const PROPS = ['wicker_basket_01', 'wicker_basket_02', 'wine_barrel_01', 'wooden_bowl_01', 'food_apple_01', 'jug_01', 'wooden_crate_02', 'brass_candleholders']
const track = p => { total++; subs.forEach(f => f(done, total)); return p.finally(() => { done++; subs.forEach(f => f(done, total)) }) }
const once = (k, f) => { if (!cache.has(k)) cache.set(k, track(f())); return cache.get(k) }
export const tex = (name, { srgb = false, repeat = true, aniso = 8, flipY = true } = {}) => once('t' + name + flipY, async () => {
  const t = await tl.loadAsync(A + 'tex/' + name + '.webp'); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.flipY = flipY; return t
})
export const pbr = async name => { const [map, normalMap, arm] = await Promise.all([tex(name + '_diff', { srgb: true }), tex(name + '_nor'), tex(name + '_arm')]); return { map, normalMap, arm } }
export const glb = name => once('m' + name, () => gl.loadAsync(A + 'mdl/' + name + (PROPS.includes(name) ? '.gltf' : '.glb')))
export const json = name => once('j' + name, async () => (await fetch(A + name)).json())
export { track, once, A }
