// The Markt of Bruges, 1384, at eye level. North is -z, the belfry stands on the south side.
import * as THREE from 'three/webgpu'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { texture, uv, vec2, vec3, float, color, mix, smoothstep, normalMap, mx_noise_float, mx_fractal_noise_float, positionWorld, positionLocal, time, sin, uniform, normalWorld, bumpMap, step } from 'three/tsl'
import { bag, breathe, clear as wipe } from '../../../engine/assets.js'
import { Q } from '../../../engine/device.js'
import { Builder, rnd } from '../../../kits/build.js'
import { loadFolk } from '../../../kits/folk.js'
import { walkable, crowded } from '../../../kits/walk.js'

export default async function bruges({ canvas }) {
  const use = bag()
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, .08, 420), R = rnd(1384)
  const names = { brick: 'medieval_red_brick', tile: 'clay_roof_tiles_02', cobble: 'cobblestone_floor_04', wood: 'medieval_wood', plaster: 'plastered_wall_04', reed: 'reed_roof_03', linen: 'rough_linen', stone: 'medieval_blocks_05', plank: 'wooden_planks' }
  const T = {}, props = {}; let make, hdr
  await Promise.all([...Object.entries(names).map(async ([k, n]) => { T[k] = await use.pbr(n) }), ...['wine_barrel_01', 'wicker_basket_01', 'wicker_basket_02', 'wooden_crate_02', 'food_apple_01', 'jug_01', 'wooden_bowl_01'].map(async n => { props[n] = (await use.glb(n)).scene }), loadFolk(use).then(f => { make = f }), use.buffer('sky.hdr').then(b => { const d = new HDRLoader().parse(b); hdr = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); hdr.colorSpace = THREE.LinearSRGBColorSpace; hdr.minFilter = hdr.magFilter = THREE.LinearFilter; hdr.generateMipmaps = false; hdr.flipY = true; hdr.needsUpdate = true })])
  hdr.mapping = THREE.EquirectangularReflectionMapping
  scene.background = hdr; scene.environment = hdr; scene.environmentIntensity = .55; scene.backgroundIntensity = .85
  scene.backgroundRotation.y = scene.environmentRotation.y = 2.35
  scene.fog = new THREE.FogExp2('#c4c3bd', .0052)

  const S = (t, rep, tint = '#ffffff', o = {}) => { const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, side: o.side || THREE.FrontSide }), u = uv().mul(rep), stain = mx_fractal_noise_float(positionWorld.mul(vec3(.55, .2, .55)), 3).mul(.5).add(.5); const wet = smoothstep(1.6, 0, positionWorld.y).mul(o.wet ?? .3); const d = texture(t.map, u).rgb; m.colorNode = (o.grey ? mix(vec3(d.r.add(d.g).add(d.b).div(3)), d, 1 - o.grey) : d).mul(color(tint)).mul(stain.mul(.55).add(.72)).mul(wet.oneMinus()); m.normalNode = normalMap(texture(t.normalMap, u), float(o.n ?? 1)); const arm = texture(t.arm, u); m.roughnessNode = arm.g; m.aoNode = arm.r; return m }
  const wet = uniform(.5)
  const M = {
    brick: S(T.brick, .42, '#e2b7a2'), brick2: S(T.brick, .42, '#c9a58c', { grey: .3 }), brickd: S(T.brick, .42, '#a88474'), tile: S(T.tile, .34, '#a87a64', { grey: .35, wet: 0 }), slate: S(T.tile, .3, '#59626c', { grey: 1, wet: 0 }), wood: S(T.wood, .5, '#8a6a4c'), beam: S(T.plank, .11, '#a08060'), plank: S(T.plank, .6, '#a5835e'), plaster: S(T.plaster, .3, '#e6d6b4', { n: 1.4 }), plaster2: S(T.plaster, .3, '#c99f7a', { n: 1.4 }), stone: S(T.stone, .45, '#d9cdb6', { grey: .5 }), reed: S(T.reed, .3, '#a58d62', { wet: 0 }),
    dark: new THREE.MeshStandardNodeMaterial({ color: '#0d0b0a', roughness: 1 }), iron: new THREE.MeshStandardNodeMaterial({ color: '#26262a', metalness: .8, roughness: .6 })
  }
  { const g = M.glass = new THREE.MeshPhysicalNodeMaterial({ roughness: .18, metalness: .1 }); const u = positionWorld.x.add(positionWorld.z).mul(7), v = positionWorld.y.mul(7), a = u.add(v).fract().sub(.5).abs(), b = u.sub(v).fract().sub(.5).abs(), lead = smoothstep(.44, .48, a.max(b)); g.colorNode = mix(mix(color('#1a2524'), color('#31413a'), mx_noise_float(vec3(u.add(v).floor(), u.sub(v).floor(), 3)).add(.5)), color('#0b0b0b'), lead); g.roughnessNode = mix(float(.12), float(.8), lead); g.normalNode = bumpMap(mx_noise_float(vec3(u.add(v).floor(), u.sub(v).floor(), 1)).mul(a.sub(b)), .05) }

  // ground: worn cobbles, mud, straw and puddles
  { const g = new THREE.PlaneGeometry(220, 220, 1, 1); g.rotateX(-Math.PI / 2); const p = positionWorld.xz, u = p.mul(.36), m = new THREE.MeshStandardNodeMaterial(); const big = mx_fractal_noise_float(p.mul(.07), 4).mul(.5).add(.5), mid = mx_fractal_noise_float(p.mul(.42), 3).mul(.5).add(.5), fine = mx_noise_float(p.mul(9)).mul(.5).add(.5); const d = texture(T.cobble.map, u).rgb, arm = texture(T.cobble.arm, u); const mud = smoothstep(.5, .74, big.mul(.6).add(mid.mul(.5))).mul(.85), pud = smoothstep(.62, .70, mid.mul(.75).add(big.oneMinus().mul(.38)).sub(arm.r.mul(.06))).mul(wet)
    const l = d.r.add(d.g).add(d.b).div(3); let c = mix(vec3(l), d, .45).mul(vec3(.76, .73, .70)); c = mix(c, vec3(.17, .125, .085).mul(fine.mul(.5).add(.7)), mud); const st = smoothstep(.8, .86, mx_noise_float(p.mul(vec2(26, 5)).add(mx_noise_float(p.mul(1.1)).mul(9))).mul(.5).add(.5)).mul(smoothstep(.45, .6, mid)); c = mix(c, vec3(.52, .41, .2), st.mul(.75)); m.colorNode = mix(c, c.mul(.42), pud).mul(arm.r.mul(.5).add(.5)); m.roughnessNode = mix(mix(arm.g, float(.8), mud), float(.06), pud); m.normalNode = normalMap(texture(T.cobble.normalMap, u), mix(mix(float(1.2), float(.35), mud), float(.03), pud)); const o = new THREE.Mesh(g, m); o.receiveShadow = true; scene.add(o); }

  const b = new Builder()
  // ---- belfry: two square tiers and a plain timber roof (the octagon is a century later) ----
  function belfry() {
    b.at(0, 0, 40).solid(14, 14, 0, 4)
    const t1 = 27, t2 = 23, w1 = 13, w2 = 11.4
    b.box('brick', w1, t1, w1, 0, 0, 4); b.box('stone', w1 + .5, .5, w1 + .5, 0, t1 * .52, 4); b.box('stone', w1 + .8, .6, w1 + .8, 0, t1 - .6, 4)
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { b.box('brick2', 1.7, t1, 1.7, x * (w1 / 2 - .3), 0, 4 + z * (w1 / 2 - .3)); b.box('stone', 1.9, .4, 1.9, x * (w1 / 2 - .3), t1 * .52, 4 + z * (w1 / 2 - .3)); b.add('brick2', new THREE.CylinderGeometry(1.15, 1.15, 5, 8).translate(x * (w1 / 2 - .2), t1 + 2.5, 4 + z * (w1 / 2 - .2)), 1); b.add('slate', new THREE.ConeGeometry(1.45, 3.4, 8).translate(x * (w1 / 2 - .2), t1 + 6.7, 4 + z * (w1 / 2 - .2)), 1); b.box('brick', 1.3, t2, 1.3, x * (w2 / 2 - .3), t1, 4 + z * (w2 / 2 - .3)); b.add('slate', new THREE.ConeGeometry(1.0, 3, 8).translate(x * (w2 / 2 - .3), t1 + t2 + 2.2, 4 + z * (w2 / 2 - .3)), 1); b.add('brick', new THREE.CylinderGeometry(.8, .8, 1.6, 8).translate(x * (w2 / 2 - .3), t1 + t2 + .2, 4 + z * (w2 / 2 - .3)), 1) }
    b.box('brick', w2, t2, w2, 0, t1, 4); b.box('stone', w2 + .5, .5, w2 + .5, 0, t1 + t2 - .5, 4)
    const cren = (w, y) => { for (let i = 0; i < 9; i++) for (const [ax, s] of [['x', -1], ['x', 1], ['z', -1], ['z', 1]]) { const p = (i - 4) / 9 * w; ax === 'x' ? b.box('brick', w / 15, 1.1, .5, p, y, 4 + s * w / 2) : b.box('brick', .5, 1.1, w / 15, s * w / 2, y, 4 + p) } }; cren(w1, t1); cren(w2, t1 + t2)
    b.add('slate', new THREE.ConeGeometry(w2 * .66, 11, 4).rotateY(Math.PI / 4).translate(0, t1 + t2 + 5.4, 4), 1)
    // openings, front (north) and sides
    for (const r of [Math.PI, Math.PI / 2, -Math.PI / 2]) { b.at(0, 0, 44, r); const f = w1 / 2 + .02, g = w2 / 2 + .02
      if (r === Math.PI) { b.window(3.4, 6, 0, 0, f, { mull: 0, bar: false, glass: 'dark', dep: 1, t: .5 }); b.box('stone', 6, .35, 1.5, 0, 8.2, f + .5); for (let i = -4; i <= 4; i++) b.box('stone', .12, .95, .12, i * .68, 8.5, f + 1.15); b.box('stone', 6, .16, .22, 0, 9.42, f + 1.15); b.window(1.7, 4, 0, 8.6, f, { mull: 1 }) }
      for (const x of [-3.4, 3.4]) { b.window(1.25, 5.2, x, 16.4, f, { mull: 1 }); b.window(1.15, 3.2, x, 2.4, f, { mull: 1 }) } b.window(1.7, 6.4, 0, 16, f, { mull: 1 })
      for (const x of [-2.5, 2.5]) { b.window(2.2, 12, x, t1 + 5, g, { glass: 'dark', mull: 1, t: .3, dep: .5 }); for (let k = 0; k < 9; k++) b.box('beam', 2.1, .09, .3, x, t1 + 5.8 + k * 1.05, g + .02) } }
    b.at(0, 0, 40)
  }
  // ---- cloth halls on both sides of the tower ----
  function halls() {
    for (const s of [-1, 1]) { b.at(s * 24.5, 0, 41).solid(35.5, 12, 0, 5); const w = 35.5, h = 12.5, d = 12; b.box('brick', w, h, d, 0, 0, 5); b.box('stone', w + .2, .3, d + .3, 0, 6.1, 5); b.box('stone', w + .3, .4, d + .4, 0, h - .2, 5)
      { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-d / 2 - .3, 0), new THREE.Vector2(d / 2 + .3, 0), new THREE.Vector2(0, 7)]), { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2, h, 5); b.add('slate', g, 1) }
      for (let i = 0; i < 22; i++) b.box('brick', .9, 1.1, .4, -w / 2 + .8 + i * 1.62, h + .15, -1)
      b.at(s * 24.5, 0, 40.0, Math.PI); for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 4.3; b.window(1.7, 4.1, x, 7.2, .03, { mull: 1 }); if (i % 2 === (s > 0 ? 0 : 1)) b.window(2.3, 4.4, x, 0, .03, { mull: 0, bar: false, glass: 'dark', t: .3, dep: .5 }); else { b.window(1.5, 3.1, x, 1.5, .03, { mull: 1 }) } b.box('brick2', .55, h, .7, x + 2.15, 0, .15) } }
  }
  // ---- Waterhalle: a covered harbour over the canal, east side (its exact look is not known) ----
  function waterhalle() { b.at(56, 0, 0, -Math.PI / 2).solid(78, 20, 0, -6); const w = 78, h = 11, d = 20
    b.box('brick2', w, h, d, 0, 0, -6); b.box('stone', w + .2, .35, d + .2, 0, 5.6, -6); { for (const k of [-1, 1]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-5.4, 0), new THREE.Vector2(5.4, 0), new THREE.Vector2(0, 8)]), { depth: w + .8, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2 - .4, h, -6 + k * 5); b.add('tile', g, 1) } }
    for (let i = 0; i < 13; i++) { const x = (i - 6) * 5.9; i % 3 === 1 ? b.window(3.4, 4.7, x, 0, 4.02, { mull: 0, bar: false, glass: 'dark', t: .35, dep: .6 }) : b.window(1.5, 2.8, x, 1.7, 4.02, { mull: 1 }); b.window(1.6, 3.4, x, 6.7, 4.02, { mull: 1 }); b.box('brick', .7, h + 1.2, .8, x + 2.95, 0, 4.1); b.box('stone', .9, .3, 1, x + 2.95, h + 1.1, 4.1) } }
  // ---- St Christopher's chapel on the north side (appearance is a reconstruction) ----
  function chapel() { b.at(9, 0, -47).solid(10, 20, 0, -7); b.box('stone', 8.4, 9, 18, 0, 0, -7); b.gable('stone', 8.8, 7.2, .7, 0, 9, 2.0); b.slab('slate', 8.6, 7, 18, 0, 9, -7, .5, .2); b.window(3, 6.4, 0, 5.6, 2.36, { mull: 2, t: .3, dep: .35 }); b.window(1.9, 3.4, 0, 0, 2.05, { mull: 0, bar: false, glass: 'wood', t: .4, dep: .5 }); for (const x of [-1, 1]) { b.box('stone', 1.1, 10.4, 1.3, x * 4.2, 0, 2); b.add('stone', new THREE.ConeGeometry(.65, 2.4, 4).rotateY(.785).translate(x * 4.2, 11.6, 2), 1); for (let i = 0; i < 4; i++) { b.box('stone', 1, 7, .8, x * 4.5, 0, -14 + i * 4) } } b.box('wood', 1.7, 2.6, 1.7, 0, 15.4, -2); b.add('slate', new THREE.ConeGeometry(1.5, 5, 8).translate(0, 20.4, -2), 1) }

  function house(x, z, ry, w, floors, style, seed, dep = 13) {
    const r = rnd(seed), f0 = 3.5, f1 = 2.95, H = f0 + (floors - 1) * f1, rh = w * (.95 + r() * .35), brick = style === 'brick', wall = brick ? ['brick', 'brick2', 'brickd'][Math.floor(r() * 3)] : r() > .45 ? 'plaster' : 'plaster2', roof = r() > .28 ? 'tile' : 'reed'
    b.at(x, 0, z, ry).solid(w, dep, 0, -dep / 2)
    if (brick) { b.box(wall, w, H, dep, 0, 0, -dep / 2); b.gable(wall, w + .1, rh + .5, .55, 0, H, -.2); b.slab(roof, w, rh, dep - .7, 0, H, -dep / 2 - .3, .25, .2); for (const s of [-1, 1]) { const L = Math.hypot(w / 2, rh + .5), a = Math.atan2(rh + .5, w / 2); const g = new THREE.BoxGeometry(L + .3, .16, .75); g.rotateZ(s * -a + (s > 0 ? 0 : 0)); g.translate(s * w / 4, H + (rh + .5) / 2 + .1, -.2); b.add('stone', g, 1) } b.box('stone', w + .06, .16, .14, 0, f0 - .1, .03)
      const n = w > 6.4 ? 3 : 2; for (let f = 1; f < floors; f++) for (let i = 0; i < n; i++) b.window(.95, 1.75, (i - (n - 1) / 2) * w / (n + .15), f0 + (f - 1) * f1 + .55, .02, { mull: 1, t: .13 }); b.window(.9, 1.6, 0, H + .6, .1, { mull: 1, t: .13 }); if (w > 6) b.window(.5, .8, 0, H + 3.1, .1, { mull: 0, t: .1 }) }
    else { let j = 0; b.box(wall, w, f0, dep, 0, 0, -dep / 2); for (let f = 1; f < floors; f++) { j = f * .38; b.box(wall, w, f1, dep + j, 0, f0 + (f - 1) * f1, -dep / 2 + j / 2); const y = f0 + (f - 1) * f1; b.box('beam', w + .1, .3, .34, 0, y - .06, j + .02); b.box('beam', w + .1, .2, .16, 0, y + f1 - .2, j + .04); const n = Math.round(w / 1.05); for (let i = 0; i <= n; i++) { const px = -w / 2 + .09 + i * (w - .18) / n; b.box('beam', .17, f1 - .3, .14, px, y + .22, j + .03); b.box('beam', .16, .16, .7, px, y - .2, j - .22) } for (const s of [-1, 1]) b.box('beam', .14, 1.35, .12, s * (w / 2 - .62), y + .3, j + .035, 1, s * .62); const m = Math.max(2, Math.round(w / 2.1)); for (let i = 0; i < m; i++) b.window(.78, 1.15, (i - (m - 1) / 2) * w / m, y + .95, j + .06, { frame: 'beam', mull: 1, t: .09, dep: .16, pointed: false }) }
      b.gable(wall, w, rh, .3, 0, H, j - .15); for (const s of [-1, 1]) { const L = Math.hypot(w / 2, rh), a = Math.atan2(rh, w / 2); const g = new THREE.BoxGeometry(L + .6, .28, .12); g.rotateZ(-s * a); g.translate(s * (w / 4 + .06), H + rh / 2 - .06, j + .52); b.add('beam', g, 1) } b.box('beam', w * .52, .18, .12, 0, H + rh * .45, j + .03); b.box('beam', .16, rh * .92, .12, 0, H, j + .03); b.window(.7, 1, 0, H + .55, j + .06, { frame: 'beam', mull: 1, t: .09, dep: .14, pointed: false }); b.slab(roof, w, rh, dep + j + .9, 0, H, -dep / 2 + j / 2 + .15, .5, .24) }
    // ground floor: door, shop window with folding shutter as a counter
    const dx = (r() > .5 ? 1 : -1) * (w / 2 - 1.15); b.window(1.15, 2.35, dx, 0, .02, { frame: brick ? 'stone' : 'beam', glass: 'wood', mull: 0, bar: false, t: .16, dep: .3 }); const sx = -dx * .45, sw = w - 3.1; b.window(sw, 1.35, sx, 1.05, .02, { frame: 'beam', glass: 'dark', mull: Math.round(sw / 1.2), bar: false, t: .12, pointed: false }); b.box('plank', sw, .07, .62, sx, .98, .36); for (const s of [-1, 1]) b.box('beam', .08, .5, .08, sx + s * sw * .42, .5, .3, 1, 0)
    b.box('plank', sw + .3, .06, 1, sx, 2.78, .5); if (r() > .5) { b.box('iron', .05, .05, 1.1, dx, 3.15, .6); b.box('plank', .06, .6, .7, dx, 2.5, .85) } b.box('brickd', .9, 2.4, .9, w * .22, H + rh * .45, -dep * .55)
  }
  for (const f of [belfry, halls, waterhalle, chapel]) { f(); await breathe() }
  { let s = 1; const row = (x, z, dx, dz, ry, L) => { let p = 0; while (p < L) { const w = 5.2 + R() * 2.6; if (p + w > L + 1.5) break; house(x + dx * (p + w / 2), z + dz * (p + w / 2), ry + (R() - .5) * .012, w, R() > .42 ? 3 : 2, R() > .56 ? 'brick' : 'timber', s++ * 7919); p += w + .04 } }
    row(-47, 33, 0, -1, Math.PI / 2, 72); row(-44, -44, 1, 0, 0, 42); row(18, -45, 1, 0, 0, 30)
    row(-66, 40, 0, -1, Math.PI / 2, 80) }
  // skyline behind: roofs and church towers in the haze
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R() * .1, d = 86 + R() * 46, w = 8 + R() * 7, h = 7 + R() * 5; b.at(Math.sin(a) * d, 0, Math.cos(a) * d, R() * 6.3); b.box(R() > .5 ? 'brick2' : 'plaster2', w, h, w * 1.6, 0, 0, 0); b.slab(R() > .3 ? 'tile' : 'reed', w, w * .8, w * 1.65, 0, h, 0) }
  for (const [x, z, h, w] of [[-52, 122, 62, 12], [96, 30, 34, 10], [-120, 20, 36, 10]]) { b.at(x, 0, z); b.box('brick2', w, h, w, 0, 0, 0); b.add('slate', new THREE.ConeGeometry(w * .62, h * .62, 8).translate(0, h * 1.31, 0), 1); b.box('brick2', w * 1.1, 17, 36, 0, 0, 22); b.slab('slate', w * 1.1, 11, 37, 0, 17, 22) }

  // ---- stalls ----
  const cloths = ['#8f2f2a', '#c7b48a', '#36506b', '#7a6a34', '#a8622f', '#d8ccb0', '#4c5b3a'], stalls = []
  const cm = c => { const k = 'c' + c; if (!M[k]) { const m = S(T.linen, .8, '#ffffff', { side: THREE.DoubleSide, wet: 0 }); m.colorNode = color(c).mul(mx_noise_float(positionWorld.mul(1.3)).mul(.2).add(.95)); M[k] = m } return k }
  const sag = (w, d, h1, h2) => { const g = new THREE.PlaneGeometry(w, d, 14, 10); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + .5, v = p.getZ(i) / d + .5; p.setY(i, h1 + (h2 - h1) * v - .22 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) - .05 * Math.abs(Math.sin(u * Math.PI * 3)) * (v > .95 ? 1 : 0)) } return g }
  function stall(x, z, ry, goods, k) { const w = 3.4, d = 2; b.at(x, 0, z, ry).solid(w + .1, d - .4, 0, .2); for (const [px, pz, h] of [[-1, -1, 2.75], [1, -1, 2.75], [-1, 1, 2.15], [1, 1, 2.15]]) b.box('beam', .09, h, .09, px * w / 2, 0, pz * d / 2); b.box('beam', w, .07, .07, 0, 2.7, -d / 2); b.box('beam', w, .07, .07, 0, 2.1, d / 2); b.add(cm(cloths[k % cloths.length]), sag(w + .5, d + .7, 2.84, 2.2), 1); b.box('plank', w, .06, .95, 0, .86, .45); for (const px of [-1.5, 1.5]) b.box('beam', .08, .86, .08, px, 0, .8), b.box('beam', .08, .86, .08, px, 0, .1); { const g = new THREE.PlaneGeometry(w, .72, 24, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * .025 * (.6 - p.getY(i))); g.translate(0, .52, .95); b.add(cm(cloths[(k + 3) % cloths.length]), g, 1) } stalls.push({ x, z, ry, goods }) }
  const kinds = ['cloth', 'fruit', 'bread', 'spice', 'fish', 'cheese', 'pots', 'furs', 'wine']
  { let k = 0; for (const [z, ry] of [[-21, 0], [-14.2, Math.PI], [-1.5, 0], [5.3, Math.PI], [18, 0]]) for (const x of [-28.5, -22.5, -16.5, -10.5, 9.5, 15.5, 21.5, 27.5]) { stall(x + (R() - .5), z + (R() - .5) * 1.2, ry + (R() - .5) * .16, kinds[k % 9], k); k++ } }
  // goods
  const goods = new THREE.Group(), mm = new THREE.Matrix4(); scene.add(goods)
  const laid = {}, place = (n, x, y, z, s, ry = 0, st) => { (laid[n] ||= []).push([x, y, z, s, ry, st]) }
  const size = {}; for (const [n, o] of Object.entries(props)) { const q = new THREE.Box3().setFromObject(o); size[n] = q; }
  const fit = (n, h) => h / (size[n].max.y - size[n].min.y), base = (n, s) => -size[n].min.y * s
  const instG = {}, inst = (key, geo, mat, x, y, z, rx, ry, rz, s, c, st) => { (instG[key] ||= { geo, mat, l: [] }).l.push([x, y, z, rx, ry, rz, s, c, st]) }
  const bolt = new THREE.CylinderGeometry(.085, .085, .95, 14), loaf = new THREE.SphereGeometry(.12, 12, 8).scale(1.25, .62, 1), chs = new THREE.CylinderGeometry(.17, .17, .11, 22), heap = new THREE.ConeGeometry(.17, .2, 18), fish = new THREE.SphereGeometry(.05, 10, 6).scale(3.4, .5, 1), pelt = new THREE.PlaneGeometry(.55, .9, 5, 7).rotateX(-1.57), pot = new THREE.LatheGeometry([[0, 0], [.08, 0], [.13, .08], [.12, .17], [.07, .23], [.09, .27]].map(p => new THREE.Vector2(...p)), 16)
  const white = new THREE.MeshStandardNodeMaterial({ roughness: .85 }), bread = new THREE.MeshStandardNodeMaterial({ roughness: .9 }), shiny = new THREE.MeshStandardNodeMaterial({ roughness: .3, metalness: .5 }), fur = new THREE.MeshStandardNodeMaterial({ roughness: 1, side: THREE.DoubleSide }); bread.normalNode = bumpMap(mx_noise_float(positionLocal.mul(30)), .02); fur.normalNode = bumpMap(mx_noise_float(positionLocal.mul(vec3(90, 90, 26))), .03)
  stalls.forEach((s, i) => { const c = Math.cos(s.ry), n = Math.sin(s.ry), at = (x, z) => [s.x + x * c + z * n, s.z - x * n + z * c], r = rnd(i * 97 + 5)
    const col = (...a) => a[Math.floor(r() * a.length)]
    if (s.goods === 'cloth') { for (let k = 0; k < 13; k++) { const [x, z] = at(-1.4 + (k % 7) * .46, .32 + (k > 6 ? .1 : .1)); inst('bolt', bolt, white, x, .98 + (k > 6 ? .16 : 0), z, Math.PI / 2, 0, -s.ry, 1, col('#7a1f24', '#2b4668', '#375231', '#b58a3a', '#5b3558', '#a8a08c', '#8a3a22'), i) } }
    else if (s.goods === 'fruit') { for (let k = 0; k < 4; k++) { const [x, z] = at(-1.25 + k * .82, .45), sc = fit('wicker_basket_02', .24); place('wicker_basket_02', x, .89 + base('wicker_basket_02', sc), z, sc, r() * 6, i); for (let a = 0; a < 16; a++) { const q = r() * 6.28, d = Math.sqrt(r()) * .10; inst('apple', props.food_apple_01, null, x + Math.cos(q) * d, 1.09 + (1 - d / .10) * .07, z + Math.sin(q) * d, r() * 3, r() * 6, 0, 1, k % 2 ? '#e8e29a' : '#ffffff', i) } } }
    else if (s.goods === 'bread') for (let k = 0; k < 26; k++) { const [x, z] = at(-1.4 + r() * 2.8, .18 + r() * .55); inst('loaf', loaf, bread, x, .95 + (k > 17 ? .12 : 0), z, 0, r() * 6, 0, .8 + r() * .4, col('#a8743a', '#8f5a2a', '#c08a4a'), i) }
    else if (s.goods === 'spice') for (let k = 0; k < 12; k++) { const [x, z] = at(-1.35 + (k % 6) * .54, .24 + Math.floor(k / 6) * .42); const sc = fit('wooden_bowl_01', .11); place('wooden_bowl_01', x, .89 + base('wooden_bowl_01', sc), z, sc, r() * 6, i); inst('heap', heap, white, x, 1.03, z, 0, 0, 0, .72, col('#b5651d', '#7a2f14', '#c9a227', '#3a2a1c', '#8a5a2b', '#d6c9a0'), i) }
    else if (s.goods === 'fish') for (let k = 0; k < 40; k++) { const [x, z] = at(-1.4 + r() * 2.8, .16 + r() * .6); inst('fish', fish, shiny, x, .92 + r() * .05, z, 0, s.ry + (r() - .5) * .7, 0, .8 + r() * .5, col('#8d9aa3', '#6f7f8c', '#a9b0ae'), i) }
    else if (s.goods === 'cheese') for (let k = 0; k < 15; k++) { const [x, z] = at(-1.3 + (k % 8) * .37, .3 + (k > 7 ? .08 : 0)); inst('chs', chs, bread, x, .95 + (k > 7 ? .11 : 0), z, 0, r() * 6, 0, .9 + r() * .2, col('#d2a94e', '#c08f38', '#dec27a'), i) }
    else if (s.goods === 'pots') for (let k = 0; k < 16; k++) { const [x, z] = at(-1.4 + (k % 8) * .4, .2 + Math.floor(k / 8) * .42); inst('pot', pot, bread, x, .89, z, 0, r() * 6, 0, .8 + r() * .5, col('#8a4a2c', '#6d3a24', '#9b6a3e', '#5a5a4a'), i) }
    else if (s.goods === 'furs') for (let k = 0; k < 9; k++) { const [x, z] = at(-1.3 + k * .32, .45); inst('pelt', pelt, fur, x, .91 + k * .012, z, 0, s.ry + (r() - .5) * .3, 0, 1, col('#5b3a22', '#2c211a', '#8a6a44', '#b7a68c'), i) }
    else for (let k = 0; k < 3; k++) { const [x, z] = at(-1.1 + k * 1.1, .42), sc = fit('jug_01', .3); place('jug_01', x, .89 + base('jug_01', sc), z, sc, r() * 6, i) }
    const [bx, bz] = at(1.9 + r() * .3, -.2), sb = fit('wine_barrel_01', .95); if (i % 2 === 0) { place('wine_barrel_01', bx, base('wine_barrel_01', sb), bz, sb, r() * 6); b.at(bx, 0, bz).solid(.8, .8) } else { const sc = fit('wooden_crate_02', .42); place('wooden_crate_02', bx, base('wooden_crate_02', sc), bz, sc, r() * 6); const s2 = fit('wicker_basket_01', .4); place('wicker_basket_01', bx + .1, base('wicker_basket_01', s2), bz + .75, s2, r() * 6) } })
  const D = new THREE.Object3D(), sets = [], heaps = []
  // every basket, barrel and bowl of a kind is one draw
  for (const [n, l] of Object.entries(laid)) { props[n].updateMatrixWorld(true); props[n].traverse(m => { if (!m.isMesh) return; const o = new THREE.InstancedMesh(m.geometry, m.material, l.length); o.userData = { l, w: m.matrixWorld.clone() }; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; goods.add(o); heaps.push(o) }) }
  for (const [k, g] of Object.entries(instG)) { let geo = g.geo, mat = g.mat, k0 = 1; if (k === 'apple') { let ms; g.geo.updateMatrixWorld(true); g.geo.traverse(m => { if (m.isMesh) ms = m }); geo = ms.geometry.clone().applyMatrix4(ms.matrixWorld); geo.computeBoundingBox(); k0 = .075 / (geo.boundingBox.max.y - geo.boundingBox.min.y); mat = ms.material } const o = new THREE.InstancedMesh(geo, mat, g.l.length); g.l.forEach((a, i) => { D.position.set(a[0], a[1], a[2]); D.rotation.set(a[3], a[4], a[5]); D.scale.setScalar(a[6] * k0); D.updateMatrix(); o.setMatrixAt(i, D.matrix); o.setColorAt(i, new THREE.Color(a[7])) }); o.castShadow = k !== 'fish'; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); sets.push(o) }

  // canal corner with a boat, north-east
  { const wm = new THREE.MeshPhysicalNodeMaterial({ roughness: .06, color: '#1f2b24' }), p = positionWorld.xz; wm.normalNode = bumpMap(mx_noise_float(vec3(p.mul(1.4), time.mul(.35))).mul(.6).add(mx_noise_float(vec3(p.mul(4.5), time.mul(.6))).mul(.3)), .05); const w = new THREE.Mesh(new THREE.PlaneGeometry(11, 26).rotateX(-Math.PI / 2), wm); w.position.set(47.5, .035, -55); scene.add(w); b.at(47.5, 0, -55).solid(11.6, 26); b.box('stone', .7, .42, 26, -5.8, 0, 0); b.box('stone', .7, .42, 26, 5.8, 0, 0); b.box('stone', 12.3, .42, .7, 0, 0, 13); for (const [x, z, r] of [[-2.6, 5, .1], [2.4, -2, -.2]]) { const s = new THREE.Shape(); s.moveTo(-1, -3); s.quadraticCurveTo(-1.2, 0, -1, 2.4); s.quadraticCurveTo(-.5, 3.9, 0, 4.2); s.quadraticCurveTo(.5, 3.9, 1, 2.4); s.quadraticCurveTo(1.2, 0, 1, -3); const h = s.clone(); const i = new THREE.Path(s.getPoints(10).map(q => new THREE.Vector2(q.x * .86, q.y * .93))); h.holes.push(i); const g = new THREE.ExtrudeGeometry(h, { depth: .7, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.rotateY(r); g.translate(x, .05, z); b.add('beam', g, 1); const fl = new THREE.ShapeGeometry(s); fl.rotateX(-Math.PI / 2); fl.rotateY(r); fl.translate(x, .3, z); b.add('plank', fl, 1); for (let k = 0; k < 4; k++) b.box('cc', .1, .1, .1, 0, -5, 0) } delete b.g.cc }
  // a well-worn mounting block and town pillory post are left out: nothing attests them here
  await breathe(); b.meshes(M, scene); await breathe()

  const sun = new THREE.DirectionalLight('#ffd3a0', 6.2); sun.position.set(58, 47, -46); sun.target.position.set(-2, 0, 8); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow * 1.5, Q.shadow * 1.5); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 5, far: 190 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 2; scene.add(sun, sun.target)
  scene.add(new THREE.HemisphereLight('#bcd0e6', '#6b5a46', .35))
  // birds
  const birds = new THREE.InstancedMesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .16, 0, 0, -.16, .55, .12, 0, 0, 0, .16, -.55, .12, 0, 0, 0, -.16]), 3)), new THREE.MeshBasicNodeMaterial({ color: '#2a2a2e', side: THREE.DoubleSide }), 18); birds.frustumCulled = false; scene.add(birds)

  // ---- crowd ----
  const world = walkable({ camera, solids: b.solids, bounds: (x, z) => Math.abs(x) > 45.6 || z > 38.6 || z < -43.6, start: { x: -1.5, z: -29, yaw: Math.PI, pitch: .12 } }), { hit } = world
  const crowd = crowded({ world, make, scene, random: R })
  const kindsW = ['craft', 'woman', 'porter', 'maid', 'merchant', 'craft', 'woman', 'friar', 'porter', 'maid']
  const spot = () => { for (let i = 0; i < 60; i++) { const p = { x: (R() - .5) * 78, z: -34 + R() * 66 }; if (!hit(p.x, p.z, .6)) return p } return { x: 0, z: 0 } }
  const N = Q.crowd || 24
  for (const [i, s] of stalls.entries()) { if (i % 3 === 2 || crowd.all.length > N * .42) continue; crowd.stand(['woman', 'merchant', 'craft', 'maid'][i % 4], s.x - .75 * Math.sin(s.ry), s.z - .75 * Math.cos(s.ry), s.ry, 'wares').stall = i; await breathe() }
  for (let i = crowd.all.length; i < N; i++) { const p = spot(); crowd.wander(kindsW[i % 10], p.x, p.z); await breathe() }
  for (const x of [-3.4, 3.4]) crowd.stand('guard', x, 36.6, Math.PI)
  // the people worth talking to; what they say is in place.js
  for (const [id, kind, x, z, ry, act] of [['merchant', 'merchant', 3.4, -17.5, -2.6], ['weaver', 'craft', -5.2, -4.5, 2.4], ['fishwife', 'woman', 5.2, 9.5, -2.4], ['friar', 'friar', 3.5, -38, .5, 'fold']]) crowd.meet(id, kind, x, z, ry, act, rnd(id.length * 71 + 3))
  const things = {
    belfry: { x: 0, y: 12, z: 39, r: 11 }, waterhalle: { x: 51.5, y: 5, z: 0, r: 11 }, chapel: { x: 9, y: 6, z: -44, r: 9 }, houses: { x: -46, y: 5, z: -8, r: 12 }, halls: { x: 24, y: 6, z: 39, r: 12 }, cloth: { x: stalls.find(s => s.goods === 'cloth').x, y: 1.4, z: stalls.find(s => s.goods === 'cloth').z, r: 4.5 }, canal: { x: 43, y: 1, z: -44, r: 8 }
  }

  const api = {
    scene, camera, me: world.me, crowd, things, look: { bloom: .16, threshold: 1, radius: .6, vignette: .5, sat: 1.12, warm: [1.04, 1, .94], tone: 'agx', gain: 1.18, contrast: 1.2 },
    resize(w, h) { camera.fov = w < h ? 74 : 60 },
    enter(st) { api.state(st); world.enter(canvas()) }, exit() { world.exit() },
    near: () => crowd.near(things), faceTo(id) { const f = crowd.cast[id]; if (f) world.face(f.o.position) },
    dispose() { world.exit(); wipe(scene); use.empty() },
    // trade 0..1 decides how many stalls are stocked and how many people come
    state({ trade = .7, unrest = .2, rain = .5 } = {}) { wet.value = rain; const open = i => (i * 7 % 40) / 40 < .25 + trade * .8; for (const o of heaps) { o.userData.l.forEach((a, i) => { D.position.set(a[0], a[5] === undefined || open(a[5]) ? a[1] : -9, a[2]); D.rotation.set(0, a[4], 0); D.scale.setScalar(a[3]); D.updateMatrix(); mm.multiplyMatrices(D.matrix, o.userData.w); o.setMatrixAt(i, mm) }); o.instanceMatrix.needsUpdate = true } crowd.all.forEach((f, i) => { if (f.stall !== undefined) f.o.visible = open(f.stall); else if (!f.fixed) f.o.visible = (i % 10) / 10 < .3 + trade * .85 }); for (const [n, s] of Object.values(instG).entries()) { const o = sets[n]; s.l.forEach((a, i) => { D.position.set(a[0], open(a[8]) ? a[1] : -9, a[2]); D.rotation.set(a[3], a[4], a[5]); D.scale.setScalar(a[6] * (Object.keys(instG)[n] === 'apple' ? .075 / (o.geometry.boundingBox.max.y - o.geometry.boundingBox.min.y) : 1)); D.updateMatrix(); o.setMatrixAt(i, D.matrix) }); o.instanceMatrix.needsUpdate = true } },
    update(dt, t) {
      world.update(dt, t); crowd.update(dt)
      for (let i = 0; i < 18; i++) { const a = t * .16 + i * .5, r = 24 + (i % 5) * 5; D.position.set(Math.cos(a) * r - 4, 46 + Math.sin(t * .4 + i) * 4 + (i % 4) * 2, Math.sin(a) * r + 30); D.rotation.set(0, -a, Math.sin(t * 7 + i * 2) * .5); D.scale.setScalar(.8); D.updateMatrix(); birds.setMatrixAt(i, D.matrix) } birds.instanceMatrix.needsUpdate = true
    }
  }
  return api
}
