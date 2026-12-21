// One canvas, one renderer, one loop. Places (map, Bruges, chamber) plug in here.
import * as THREE from 'three/webgpu'
import { pass, renderOutput, uniform, float, vec3, vec4, screenUV, mix, smoothstep, length, Fn, time, fract, sin, dot } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'

const q = new URLSearchParams(location.search)
export const quality = (() => {
  const saved = (() => { try { return localStorage.getItem('heirs.quality') } catch { return null } })()
  if (q.get('quality')) return q.get('quality')
  if (saved) return saved
  const ua = navigator.userAgent, mac = /Macintosh/.test(ua) && navigator.maxTouchPoints < 2
  if (/iPhone|Android/.test(ua)) return 'medium'
  if (mac && (navigator.hardwareConcurrency || 4) <= 4) return 'low'
  return 'high'
})()
export const Q = { low: { dpr: 1, shadow: 1024, crowd: 14, grid: .55, bloom: false }, medium: { dpr: 1.6, shadow: 1536, crowd: 24, grid: .8, bloom: true }, high: { dpr: 2, shadow: 2048, crowd: 34, grid: 1, bloom: true } }[quality] || {}

export class Stage {
  static async create(canvas) {
    const s = new Stage(); s.canvas = canvas
    const make = async forceWebGL => {
      const r = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL, powerPreference: 'high-performance' })
      await r.init(); return r
    }
    const gl = q.has('gl') || (() => { try { return sessionStorage.getItem('heirs.gl') === '1' } catch { return false } })()
    try { s.r = await make(gl) } catch (e) {
      // a canvas that already gave out a WebGPU context cannot give WebGL: swap it for a fresh one
      const c = canvas.cloneNode(); canvas.replaceWith(c); s.canvas = canvas = c; s.r = await make(true)
    }
    const r = s.r
    s.backend = r.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2'
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap
    s.scale = 1; s.places = {}; s.now = null; s.clock = new THREE.Timer(); s.speed = 1; s.paused = false
    s.pipes = new Map(); s.resize(); addEventListener('resize', () => s.resize()); new ResizeObserver(() => s.resize()).observe(document.documentElement)
    s.frames = 0; s.slow = 0
    r.setAnimationLoop(() => s.tick())
    return s
  }
  resize() {
    const w = innerWidth || 800, h = innerHeight || 600
    this.w = w; this.h = h
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, Q.dpr) * this.scale); this.r.setSize(w, h)
    for (const p of Object.values(this.places)) { p.camera.aspect = w / h; p.resize?.(w, h); p.camera.updateProjectionMatrix() }
  }
  add(name, place) { this.places[name] = place; place.camera.aspect = this.w / this.h; place.resize?.(this.w, this.h); place.camera.updateProjectionMatrix(); return place }
  async show(name, arg) {
    const p = this.places[name]; if (!p) return
    if (this.now && this.now !== p) this.now.exit?.()
    await p.enter?.(arg)
    this.now = p; this.pipe(p); return p
  }
  pipe(p) {
    if (this.pipes.has(p)) return this.pipes.get(p)
    const rp = new THREE.RenderPipeline(this.r), sp = pass(p.scene, p.camera), c = sp.getTextureNode()
    let out = c
    const lk = Object.assign({ bloom: .25, threshold: .9, radius: .5, vignette: .35, warm: [1, 1, 1], sat: 1, contrast: 1, gain: 1 }, p.look)
    if (Q.bloom && lk.bloom) out = c.add(bloom(c, lk.bloom, lk.radius, lk.threshold))
    const graded = Fn(() => {
      const col = out.rgb.toVar(), l = dot(col, vec3(.2126, .7152, .0722))
      col.assign(mix(vec3(l), col, lk.sat).mul(vec3(...lk.warm)))
      const d = length(screenUV.sub(.5).mul(vec3(1.05, 1.15, 0).xy)); col.mulAssign(float(1).sub(smoothstep(.35, .95, d).mul(lk.vignette)))
      return vec4(col.mul(lk.gain), 1)
    })()
    const tm = renderOutput(graded, lk.tone === 'agx' ? THREE.AgXToneMapping : THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace)
    // fine film grain hides banding in dark rooms
    const n = fract(sin(dot(screenUV.add(fract(time)), vec3(12.9898, 78.233, 0).xy)).mul(43758.5453)).sub(.5).mul(.018)
    rp.outputColorTransform = false; rp.outputNode = vec4(tm.rgb.sub(.5).mul(lk.contrast).add(.5).add(n), 1); this.pipes.set(p, rp); return rp
  }
  tick() {
    this.clock.update(); const raw = this.clock.getDelta(), dt = Math.min(raw, .05)
    if (!this.now || this.paused) return
    this.now.update(dt, this.clock.getElapsed())
    try { this.pipe(this.now).render() } catch (e) {
      if (this.backend === 'WebGPU') { try { sessionStorage.setItem('heirs.gl', '1') } catch {} location.reload() } throw e
    }
    this.frames++
    // drop resolution step by step when the device cannot keep 30 fps
    if (this.frames > 90 && document.visibilityState === 'visible') { this.slow = raw > .036 ? this.slow + 1 : Math.max(0, this.slow - .5); if (this.slow > 45 && this.scale > .56) { this.scale -= .15; this.slow = 0; this.resize() } }
  }
}
