// Collects boxes, roofs and pointed windows per material, so a whole square is a handful of meshes.
import * as THREE from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export class Builder {
  constructor() { this.g = {}; this.m = new THREE.Matrix4(); this.solids = [] }
  at(x, y, z, ry = 0) { this.m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(1, 1, 1)); this.pos = [x, z, ry]; return this }
  add(mat, geo, uvScale = 1, keep) {
    let g = geo.index ? geo.toNonIndexed() : geo; const p = g.attributes.position
    if (!keep) { g.computeVertexNormals(); const n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); let s, t; if (b > .92 && b > a && b > c) { s = p.getX(i); t = p.getZ(i) } else if (a > c) { s = p.getZ(i); t = p.getY(i) / Math.max(.35, Math.hypot(n.getX(i), n.getZ(i))) } else { s = p.getX(i); t = p.getY(i) / Math.max(.35, Math.hypot(n.getX(i), n.getZ(i))) } u[i * 2] = s * uvScale; u[i * 2 + 1] = t * uvScale } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)) }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k)
    g.applyMatrix4(this.m); (this.g[mat] ||= []).push(g); return this
  }
  box(mat, w, h, d, x, y, z, s = 1, rot) { const g = new THREE.BoxGeometry(w, h, d); if (rot) g.rotateZ(rot); g.translate(x, y + h / 2, z); return this.add(mat, g, s) }
  // ridge runs along z
  gable(mat, w, h, d, x, y, z, s = 1) { const e = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]), { depth: d, bevelEnabled: false }); e.translate(x, y, z - d / 2); return this.add(mat, e, s) }
  slab(mat, w, h, d, x, y, z, over = .35, th = .16, s = 1) { const L = Math.hypot(w / 2, h), a = Math.atan2(h, w / 2); for (const k of [-1, 1]) { const g = new THREE.BoxGeometry(L + over, th, d); g.translate(-(L + over) / 2 + 0, th / 2, 0); if (k > 0) g.scale(-1, 1, 1), g.index && flip(g); const r = new THREE.Matrix4().makeRotationZ(k > 0 ? -a : a); g.applyMatrix4(r); g.translate(x, y + h, z); this.add(mat, g, s) } return this }
  arch(w, h, pointed = true) { const s = new THREE.Shape(), r = pointed ? h - w * .87 : h - w / 2; s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, r); if (pointed) { s.absarc(-w / 2, r, w, 0, Math.PI / 3, false); s.absarc(w / 2, r, w, Math.PI * 2 / 3, Math.PI, false) } else s.absarc(0, r, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s }
  // window with a deep stone or wooden surround; glass sits back from the wall face
  window(w, h, x, y, z, { frame = 'stone', glass = 'glass', t = .16, dep = .22, mull = 1, pointed = true, bar = true } = {}) {
    const out = this.arch(w + t * 2, h + t * 1.6, pointed), hole = this.arch(w, h, pointed); const pts = hole.getPoints(8).map(p => new THREE.Vector2(p.x, p.y + t * .55)); out.holes.push(new THREE.Path(pts.reverse()))
    const e = new THREE.ExtrudeGeometry(out, { depth: dep, bevelEnabled: false, curveSegments: 7 }); e.translate(x, y - t * .55, z - dep * .25); this.add(frame, e, 1)
    const g = new THREE.ShapeGeometry(hole, 7); g.translate(x, y, z + .012); this.add(glass, g, 1)
    for (let i = 1; i <= mull; i++) this.box(frame, .07, h * .8, .1, x - w / 2 + w * i / (mull + 1), y, z + .05); if (bar) this.box(frame, w, .07, .1, x, y + h * .5, z + .05); return this
  }
  solid(w, d, dx = 0, dz = 0) { const [x, z, r] = this.pos, c = Math.cos(r), s = Math.sin(r); this.solids.push({ x: x + dx * c + dz * s, z: z - dx * s + dz * c, w: w / 2, d: d / 2, c, s }); return this }
  meshes(mats, scene) { const out = {}; for (const [k, l] of Object.entries(this.g)) { const m = new THREE.Mesh(mergeGeometries(l), mats[k]); m.castShadow = !['glass', 'glow'].includes(k); m.receiveShadow = true; m.name = k; scene.add(m); out[k] = m } return out }
}
function flip(g) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t } }
export const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296)
