// Everything a place needs to be walked through: looking, walking, bumping into walls, and a crowd that lives its own life.
//   const world = walkable({ camera, solids, bounds, start })      solids come from Builder.solid()
//   const crowd = crowded({ world, make, scene, random })          make comes from loadFolk()
import * as THREE from 'three/webgpu'
const damp = THREE.MathUtils.damp, turnTo = a => Math.atan2(Math.sin(a), Math.cos(a))

export function walkable({ camera, solids, bounds, start }) {
  // is there something at this spot? bounds(x, z) says where the world ends
  const hit = (x, z, r) => { if (bounds(x, z)) return true; for (const s of solids) { const dx = x - s.x, dz = z - s.z, lx = Math.abs(dx * s.c - dz * s.s), lz = Math.abs(dx * s.s + dz * s.c); if (lx < s.w + r && lz < s.d + r) return true } return false }
  const clear = (a, c, r = .35) => { const d = Math.hypot(c.x - a.x, c.z - a.z), n = Math.ceil(d / .5); for (let i = 1; i <= n; i++) if (hit(a.x + (c.x - a.x) * i / n, a.z + (c.z - a.z) * i / n, r)) return false; return true }
  const me = { x: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, bob: 0, goal: null, keys: {}, ...start }
  let el = null, drag = null, turn; const ray = new THREE.Raycaster(), v2 = new THREE.Vector2()
  const go = (x, z) => { const p = { x, z }; for (let i = 0; i < 40 && hit(p.x, p.z, .45); i++) { p.x += (me.x - p.x) * .08; p.z += (me.z - p.z) * .08 } me.goal = p; me.stuck = 0 }
  const on = {
    pointerdown: e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), id: e.pointerId }; el.setPointerCapture?.(e.pointerId) },
    pointermove: e => { if (!drag || e.pointerId !== drag.id) return; const k = 2.4 / Math.min(innerWidth, 900); me.yaw += (e.clientX - drag.x) * k; me.pitch = THREE.MathUtils.clamp(me.pitch + (e.clientY - drag.y) * k, -.7, 1.15); drag.x = e.clientX; drag.y = e.clientY },
    pointerup: e => { if (!drag) return; const d = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy); if (d < 12 && performance.now() - drag.t < 420) { v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v2, camera); const o = ray.ray.origin, q = ray.ray.direction; if (q.y < -.01) { const k = -o.y / q.y; if (k < 90) go(o.x + q.x * k, o.z + q.z * k) } else me.goal = null } drag = null },
    pointercancel: () => { drag = null }
  }
  const key = e => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; me.keys[e.code] = e.type === 'keydown'; if (/Arrow|Key[WASD]/.test(e.code)) me.goal = null }
  return {
    me, hit, clear, go, others: [],
    enter(canvas) { this.exit(); el = canvas; for (const k in on) el.addEventListener(k, on[k]); addEventListener('keydown', key); addEventListener('keyup', key); Object.assign(me, { vx: 0, vz: 0, goal: null, keys: {} }, start) },
    exit() { if (!el) return; for (const k in on) el.removeEventListener(k, on[k]); removeEventListener('keydown', key); removeEventListener('keyup', key); el = drag = null },
    face(p) { turn = Math.atan2(-(p.x - me.x), -(p.z - me.z)) },
    update(dt, t) {
      const K = me.keys, f = (K.KeyW || K.ArrowUp ? 1 : 0) - (K.KeyS || K.ArrowDown ? 1 : 0), s = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), sp = K.ShiftLeft ? 4.6 : 2.7; let tx = 0, tz = 0
      if (f || s) { const l = Math.hypot(f, s); tx = (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) / l * sp; tz = (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) / l * sp }
      else if (me.goal) { const dx = me.goal.x - me.x, dz = me.goal.z - me.z, d = Math.hypot(dx, dz); if (d < .35) me.goal = null; else { const q = Math.min(3.4, d * 2 + .6); tx = dx / d * q; tz = dz / d * q } }
      me.vx = damp(me.vx, tx, 9, dt); me.vz = damp(me.vz, tz, 9, dt)
      const block = (x, z) => hit(x, z, .38) || this.others.some(c => c.o.visible && Math.hypot(c.o.position.x - x, c.o.position.z - z) < .5), nx = me.x + me.vx * dt, nz = me.z + me.vz * dt, was = block(me.x, me.z); let moved = false
      if (was || !block(nx, me.z)) { me.x = nx; moved = true } if (was || !block(me.x, nz)) { me.z = nz; moved = true }
      if (!moved && me.goal) { me.stuck = (me.stuck || 0) + dt; const q = Math.sign(Math.sin(t * .7)) || 1, sx = me.x - me.vz * dt * q, sz = me.z + me.vx * dt * q; if (!block(sx, sz)) { me.x = sx; me.z = sz } if (me.stuck > 2.5) me.goal = null }
      const v0 = Math.hypot(me.vx, me.vz); me.bob += v0 * dt * 2.3
      if (turn !== undefined) { const d = turnTo(turn - me.yaw); me.yaw += d * Math.min(1, dt * 5); me.pitch += (0 - me.pitch) * Math.min(1, dt * 5); if (Math.abs(d) < .02 || drag) turn = undefined }
      camera.position.set(me.x + Math.cos(me.yaw) * Math.sin(me.bob) * .018, 1.66 + Math.abs(Math.cos(me.bob)) * .035 * Math.min(1, v0 / 2.5), me.z); camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ')
    }
  }
}

export function crowded({ world, make, scene, random }) {
  const all = world.others, cast = {}, { me, hit, clear } = world
  const put = (f, x, z, ry = 0) => { f.o.position.set(x, 0, z); f.o.rotation.y = ry; scene.add(f.o); all.push(f); return f }
  return {
    all, cast,
    // someone who stays where he is
    stand(kind, x, z, ry, act = 'idle') { const f = put(make(kind, random), x, z, ry); f.act = act; f.fixed = true; return f },
    // someone who wanders about
    wander(kind, x, z) { const f = put(make(kind, random), x, z); f.speed = .8 + random() * .5; f.wait = random() * 4; return f },
    // someone you can talk to: always the same face and place. id is the name in place.js
    meet(id, kind, x, z, ry, act = 'talk', dice = random) { const f = put(make(kind, dice), x, z, ry); f.fixed = true; f.act = act; f.id = id; cast[id] = f; return f },
    // the nearest person or thing you could do something with; things: { id: { x, z, r } }
    near(things = {}) { let best = null, bd = 1e9; for (const [id, f] of Object.entries(cast)) { const d = Math.hypot(f.o.position.x - me.x, f.o.position.z - me.z); if (d < 3.4 && d < bd) { bd = d; best = { type: 'person', id } } } if (best) return best; for (const [id, t] of Object.entries(things)) { const d = Math.hypot(t.x - me.x, t.z - me.z); if (d < t.r && d < bd) { bd = d; best = { type: 'thing', id } } } return best },
    update(dt) {
      for (const c of all) { if (!c.o.visible) continue; const p = c.o.position, d = Math.hypot(p.x - me.x, p.z - me.z)
        if (!c.fixed) {
          if (c.goal) { const dx = c.goal.x - p.x, dz = c.goal.z - p.z, l = Math.hypot(dx, dz); if (l < .3) { c.goal = null; c.wait = 1.5 + Math.random() * 6 } else { const sx = p.x + dx / l * c.speed * dt, sz = p.z + dz / l * c.speed * dt, close = Math.hypot(sx - me.x, sz - me.z) < .75; if (!close) { p.x = sx; p.z = sz } c.walk = damp(c.walk, close ? 0 : c.speed / 1.1, 6, dt); c.o.rotation.y += turnTo(Math.atan2(dx, dz) - c.o.rotation.y) * Math.min(1, dt * 4) } }
          else { c.walk = damp(c.walk, 0, 6, dt); c.wait -= dt; if (c.wait < 0) { for (let i = 0; i < 12; i++) { const g = { x: p.x + (Math.random() - .5) * 26, z: p.z + (Math.random() - .5) * 26 }; if (!hit(g.x, g.z, .6) && clear(p, g)) { c.goal = g; break } } c.wait = 1 } }
        } else if (c.id && d < 6) c.o.rotation.y += turnTo(Math.atan2(me.x - p.x, me.z - p.z) - c.o.rotation.y) * Math.min(1, dt * 2.2)
        const lk = turnTo(Math.atan2(me.x - p.x, me.z - p.z) - c.o.rotation.y); c.look = damp(c.look, d < 5 && Math.abs(lk) < 1.3 ? lk : 0, 3, dt)
        // far away people cost less: no shadow, and they move ten times a second
        const sh = d < 26; if (sh !== c.sh) { c.sh = sh; c.o.traverse(m => { if (m.isMesh) m.castShadow = sh }) } c.tick = (c.tick || 0) + dt; if (d < 22 || c.tick > .1) { c.pose(c.tick); c.tick = 0 } }
    }
  }
}
