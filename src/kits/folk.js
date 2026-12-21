// Townspeople: cloned rigs, own colours, walking and gesturing without animation files.
import * as THREE from 'three/webgpu'
import { texture, uv, color, float, vec3, positionLocal, mx_noise_float, normalMap, bumpMap } from 'three/tsl'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
export const KINDS = {
  merchant: { c1: ['#2e3a5c', '#5a1f26', '#2f3d2c', '#3a2a38'], c2: ['#7a2a24', '#1f2430', '#6a5228'], leg: '#2a2522', h: 1.02 },
  craft: { c1: ['#6a5638', '#5c6450', '#7a4a34', '#4e5a68'], c2: ['#4a3a2c', '#5a2a22', '#3c4438'], leg: '#5a4632', h: 1 },
  porter: { c1: ['#56483a', '#6b5a42', '#46503f'], c2: ['#6a3b26', '#38424c', '#584a30'], leg: '#3e3a34', h: .99 },
  woman: { c1: ['#5b2a2c', '#38506a', '#5e5a34', '#4a3550'], c2: ['#7a6a4a'], leg: '#333', h: 1 },
  maid: { c1: ['#6f7a48', '#8a4a38', '#4a6070', '#7a6a3a'], c2: ['#a87a3a', '#3f4a5a', '#7a3030'], leg: '#333', h: .99 },
  friar: { c1: ['#6a5e4e'], c2: ['#6a5e4e'], leg: '#4a4038', h: 1 },
  guard: { c1: ['#8a6a2a', '#7c6a48'], c2: ['#55585c'], leg: '#3a3430', h: 1.02 }
}
const BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r']
// use: the bag of the place they live in; kinds: only the ones you need
export async function loadFolk(use, kinds = Object.keys(KINDS)) {
  const lin = await use.relief('rough_linen'), lib = {}
  const mats = new Map(), cloth = (c, o = {}) => { const k = c + (o.k || ''); if (mats.has(k)) return mats.get(k); const m = new THREE.MeshStandardNodeMaterial({ roughness: o.r ?? .92, metalness: o.m ?? 0, side: THREE.DoubleSide }); m.colorNode = color(c).mul(mx_noise_float(positionLocal.mul(9)).mul(.2).add(.9)).mul(o.b || .72); if (o.mail) m.normalNode = bumpMap(mx_noise_float(positionLocal.mul(260)), .01); else if (!o.m) m.normalNode = normalMap(texture(lin.normalMap, uv().mul(3)), float(.5)); mats.set(k, m); return m }
  await Promise.all(kinds.map(async k => { const [g, t] = await Promise.all([use.glb('folk_' + k), use.tex(`tex/folk_${k}_skin`, { srgb: true, repeat: false, flipY: false, max: 512 })]); const skin = new THREE.MeshStandardNodeMaterial({ roughness: .62 }); skin.colorNode = texture(t).rgb.mul(vec3(1.02, .94, .88)); lib[k] = { g: g.scene, skin } }))
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), E = new THREE.Euler()
  return function make(kind, r = Math.random) {
    const K = KINDS[kind], L = lib[kind], o = clone(L.g), pick = a => a[Math.floor(r() * a.length)], c1 = pick(K.c1), c2 = pick(K.c2), B = {}
    o.updateMatrixWorld(true)
    o.traverse(n => { if (n.isBone && BONES.includes(n.name)) { const w = new THREE.Quaternion(), p = new THREE.Quaternion(); n.getWorldQuaternion(w); n.parent.getWorldQuaternion(p); B[n.name] = { n, w, p: p.invert() } } if (!n.isMesh) return
      const m = n.material.name.replace(/\.\d+$/, ''); n.material = m === 'skin' ? L.skin : m === 'cloth1' ? cloth(c1) : m === 'cloth2' ? cloth(c2) : m === 'white' ? cloth('#d8cfbc') : m === 'hose' ? cloth(K.leg) : m === 'steel' ? cloth('#7c8086', { m: 1, r: .42, k: 's' }) : m === 'steel2' ? cloth('#55585e', { m: .9, r: .5, k: 'm', mail: true }) : m === 'wood' ? cloth('#5a4028', { k: 'w' }) : cloth('#33241a', { r: .7 }); n.castShadow = true; n.receiveShadow = true; n.frustumCulled = true })
    // rotate a bone about the model's own axes, whatever its rest pose is
    const rot = (b, x, y = 0, z = 0) => { const j = B[b]; if (!j) return; qa.setFromEuler(E.set(x, y, z)); j.n.quaternion.copy(qb.copy(j.p).multiply(qa).multiply(qc.copy(j.w))) }
    const s = (K.h + (r() - .5) * .09); o.scale.setScalar(s); const f = { o, kind, ph: r() * 6, walk: 0, act: 'idle', t: r() * 20, look: 0, B }
    const down = kind === 'guard' ? .66 : .78
    f.pose = dt => {
      f.t += dt; const t = f.t, w = f.walk; f.ph += dt * 6.3 * w; const a = Math.sin(f.ph), b = Math.sin(f.ph + Math.PI), sw = .42 * w
      rot('thigh_l', a * sw); rot('thigh_r', b * sw); rot('calf_l', Math.max(0, Math.cos(f.ph)) * -0 + Math.max(0, -Math.cos(f.ph)) * .75 * w * -1 * -1); rot('calf_r', Math.max(0, Math.cos(f.ph)) * .75 * w); rot('foot_l', -.12 * a * w); rot('foot_r', -.12 * b * w)
      const br = Math.sin(t * 1.4) * .012, tw = a * .06 * w; rot('spine_01', .02 + br, tw); rot('spine_02', br, 0); rot('neck_01', 0, f.look * .4); rot('head', Math.sin(t * .6) * .04, f.look * .6 + Math.sin(t * .37) * .16 * (1 - w))
      let lx = b * .38 * w, rx = a * .38 * w, le = -.22 - .2 * w, re = -.22 - .2 * w, lz = 0, rz = 0
      if (f.act === 'talk') { lx = -.38 + Math.sin(t * 2.1) * .14; le = -1.05 + Math.sin(t * 2.7) * .3; rx = -.3 + Math.sin(t * 1.7 + 1) * .2; re = -.95 + Math.sin(t * 2.3 + 2) * .35 } else if (f.act === 'wares') { lx = -.55 + Math.sin(t * .9) * .1; le = -.75 + Math.sin(t * 1.3) * .15; rx = -.5 + Math.sin(t * .8 + 2) * .15; re = -.7 + Math.sin(t * 1.1 + 1) * .2 } else if (f.act === 'fold' || kind === 'friar') { lx = -.35; rx = -.35; le = -1.25; re = -1.25; lz = .35; rz = -.35 }
      if (kind === 'guard') { rx = -.18; re = -.45 }
      rot('upperarm_l', lx, 0, -down); rot('upperarm_r', rx, 0, down); rot('lowerarm_l', le, lz ? -.7 : 0, 0); rot('lowerarm_r', re, rz ? .7 : 0, 0)
      o.position.y = f.y0 + Math.abs(Math.cos(f.ph)) * .025 * w
    }; f.y0 = 0; return f
  }
}
