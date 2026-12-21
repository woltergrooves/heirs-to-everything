// One canvas, one renderer, one loop. Places plug in here; only one of them is drawn at a time.
// A place is { scene, camera, look, update(dt, t) } and may have enter, exit, resize, prepare, dispose.
import * as THREE from 'three/webgpu'
import { pass, renderOutput, uniform, float, vec3, vec4, screenUV, mix, smoothstep, length, Fn, time, fract, sin, dot } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { Q, ratio, forceGL, session, comeBack } from './device.js'
import { note, facts } from './report.js'
const LOOK = { bloom: .25, threshold: .9, radius: .5, vignette: .35, warm: [1, 1, 1], sat: 1, contrast: 1, gain: 1, tone: 'aces' }

export class Stage {
  static async create(canvas) {
    const s = new Stage(); s.canvas = canvas
    // edge smoothing happens in the scene pass; a smoothed canvas on top would only cost memory
    const make = async gl => { const r = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: gl, powerPreference: 'high-performance' }); await r.init(); return r }
    try { s.r = await make(forceGL) } catch (e) {
      note('renderer', e); const c = canvas.cloneNode(); canvas.replaceWith(c); s.canvas = canvas = c; s.r = await make(true) // a canvas that gave out WebGPU cannot give WebGL
    }
    const r = s.r; s.backend = facts.backend = r.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2'
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap
    r.onDeviceLost = i => s.lost(i)
    Object.assign(s, { scale: 1, places: {}, now: null, clock: new THREE.Timer(), paused: false, covered: false, frames: 0, slow: 0, bad: 0, rest: 0 })
    s.resize(); addEventListener('resize', () => s.resize()); new ResizeObserver(() => s.resize()).observe(document.documentElement)
    r.setAnimationLoop(() => s.tick()); return s
  }
  resize(force) {
    const w = innerWidth || 800, h = innerHeight || 600; if (!force && w === this.w && h === this.h) return
    this.w = w; this.h = h; this.r.setPixelRatio(ratio(w, h, this.scale)); this.r.setSize(w, h)
    for (const p of Object.values(this.places)) this.fit(p)
  }
  fit(p) { p.camera.aspect = this.w / this.h; p.resize?.(this.w, this.h); p.camera.updateProjectionMatrix() }
  add(name, place) { this.places[name] = place; this.fit(place); return place }
  drop(name) { const p = this.places[name]; if (!p || p === this.now) return; delete this.places[name]; try { p.dispose?.() } catch (e) { note('dispose ' + name, e) } }
  // one shared set of buffers for all places: changing place swaps the scene, not the memory
  pipe(p) {
    if (!this.rp) {
      const u = this.u = Object.fromEntries(['bloom', 'threshold', 'radius', 'vignette', 'sat', 'contrast', 'gain', 'agx'].map(k => [k, uniform(0)])); u.warm = uniform(new THREE.Vector3(1, 1, 1))
      const sp = this.pass = pass(p.scene, p.camera, { samples: this.r.backend.compatibilityMode ? 0 : Q.samples }), c = sp.getTextureNode(), lit = Q.bloom ? c.add(bloom(c, u.bloom, u.radius, u.threshold)) : c
      const graded = Fn(() => { const col = lit.rgb.toVar(); col.assign(mix(vec3(dot(col, vec3(.2126, .7152, .0722))), col, u.sat).mul(u.warm)); const d = length(screenUV.sub(.5).mul(vec3(1.05, 1.15, 0).xy)); col.mulAssign(float(1).sub(smoothstep(.35, .95, d).mul(u.vignette))); return vec4(col.mul(u.gain), 1) })().toVar()
      const tm = mix(renderOutput(graded, THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace).rgb, renderOutput(graded, THREE.AgXToneMapping, THREE.SRGBColorSpace).rgb, u.agx)
      const n = fract(sin(dot(screenUV.add(fract(time)), vec3(12.9898, 78.233, 0).xy)).mul(43758.5453)).sub(.5).mul(.018) // fine grain hides banding in dark rooms
      this.rp = new THREE.RenderPipeline(this.r); this.rp.outputColorTransform = false; this.rp.outputNode = vec4(tm.sub(.5).mul(u.contrast).add(.5).add(n), 1)
    }
    if (this.dressed !== p) { this.dressed = p; const l = { ...LOOK, ...p.look }, u = this.u; for (const k in u) if (k === 'warm') u.warm.value.set(...l.warm); else if (k === 'agx') u.agx.value = l.tone === 'agx' ? 1 : 0; else u[k].value = l[k]; this.pass.scene = p.scene; this.pass.camera = p.camera }
    return this.rp
  }
  // prepares all materials of a place in small pieces, for exactly the buffer it will be drawn into
  async warm(p, tell = () => {}) {
    if (!this.pass) this.pipe(p); const r = this.r, sp = this.pass, was = [r.getRenderTarget(), r.getMRT()]; sp._setupRenderTarget(r); const v = r.getDrawingBufferSize(new THREE.Vector2()); sp.setSize(v.x, v.y)
    r.setRenderTarget(sp.renderTarget); r.setMRT(sp.getMRT()); let job; try { job = r.compileAsync(p.scene, p.camera, null, e => tell(e.loaded / Math.max(1, e.total))) } finally { r.setRenderTarget(was[0]); r.setMRT(was[1]) } await job
  }
  async show(name, arg) { const p = this.places[name]; if (!p) throw Error('no place ' + name); if (this.now && this.now !== p) this.now.exit?.(); await p.enter?.(arg); this.now = p; this.pipe(p); this.bad = 0; this.rest = 20; return p }
  // resolves when the place has really been drawn a few times
  async drawn(n = 3, limit = 30000) { const f = this.frames + n, t = performance.now(); while (this.frames < f && performance.now() - t < limit) await new Promise(r => setTimeout(r, 16)); return this.frames >= f }
  tick() {
    this.clock.update(); const raw = this.clock.getDelta(), dt = Math.min(raw, .05); if (!this.now || this.paused || this.covered || this.dead) return
    try { this.now.update(dt, this.clock.getElapsed()); this.pipe(this.now).render(); this.frames++; this.bad = 0 } catch (e) { if (this.bad++ === 0) note('frame', e); if (this.bad > 20) this.lost(e); return }
    // fewer pixels, step by step, when the device cannot keep 30 frames a second; the first frames of a new place do not count
    if (this.rest > 0) { this.rest--; this.slow = 0; return }
    if (document.visibilityState === 'visible') { this.slow = raw > .036 ? this.slow + 1 : Math.max(0, this.slow - .5); if (this.slow > 45 && this.scale > .56) { this.scale -= .15; this.slow = 0; this.rest = 20; this.resize(true) } }
  }
  // the graphics chip gave up. The run is saved after every step, so start again and continue there.
  lost(why) {
    if (this.dead) return; this.dead = true; note('graphics lost', why?.message || why); const n = +(session.get('heirs.lost') || 0) + 1; session.set('heirs.lost', n)
    if (n === 2 && this.backend === 'WebGPU') session.set('heirs.gl', '1'); if (n > 3) return this.onDead?.(); this.onLost?.(); setTimeout(comeBack, 350)
  }
}
