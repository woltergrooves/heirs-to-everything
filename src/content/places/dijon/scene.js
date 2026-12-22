// The ducal residence in Dijon as it may have looked in 1384. North is -z, east is +x.
// From the building accounts: two courts (the great one north, the service court south), a great hall between them, the New Tower
// between hall and chapel, the treasury north of the tower, galleries painted red, a chancellery over the stables, a kitchen with
// four smoke holes, and the baths of the duchess, begun in 1384 or 1385. Exact sizes and places are a reconstruction.
import * as THREE from 'three/webgpu'
import { texture, vec2, vec3, float, color, mix, smoothstep, normalMap, mx_noise_float, mx_fractal_noise_float, positionWorld, uv, time, uniform, instanceIndex, hash } from 'three/tsl'
import { bag, breathe, clear } from '../../../engine/assets.js'
import { Q } from '../../../engine/device.js'
import { Builder, rnd } from '../../../kits/build.js'
import { surface, leaded, painted, sky } from '../../../kits/surface.js'
import { loadFolk } from '../../../kits/folk.js'
import { walkable, crowded } from '../../../kits/walk.js'

export default async function dijon({ canvas }) {
  const use = bag(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 420), R = rnd(1363)
  const names = { ash: 'sandstone_blocks_08', old: 'white_sandstone_bricks_03', tile: 'clay_roof_tiles_02', wood: 'medieval_wood', plank: 'wooden_planks', plaster: 'plastered_wall_04', reed: 'reed_roof_03', ground: 'grass_path_2', cobble: 'cobblestone_floor_04' }
  const T = {}, props = {}; let make
  await Promise.all([...Object.entries(names).map(async ([k, n]) => { T[k] = await use.pbr(n) }), ...['wine_barrel_01', 'wicker_basket_01', 'wooden_crate_02', 'jug_01'].map(async n => { props[n] = (await use.glb(n)).scene }), loadFolk(use, ['merchant', 'craft', 'porter', 'woman', 'maid', 'friar', 'guard']).then(f => { make = f }), sky(use, scene, { turn: 5.5, light: .5, bright: .8, fog: '#c9c2b4', haze: .0045 })])
  const M = {
    ash: surface(T.ash, .3, '#efe4d0', { n: 1.6, grey: .3, grime: .9 }), ash2: surface(T.ash, .3, '#d6cab4', { n: 1.6, grey: .3, grime: 1 }), stone: surface(T.ash, .5, '#f7ecd8', { n: 1, wet: .15, grey: .35, grime: .7 }), old: surface(T.old, .42, '#cfc6b6', { grey: .3, grime: .5 }), tile: surface(T.tile, .34, '#6f5a50', { grey: .55, wet: 0, grime: .6 }), tile2: surface(T.tile, .34, '#87695a', { grey: .45, wet: 0, grime: .5 }), lead: new THREE.MeshStandardNodeMaterial({ color: '#7d848a', metalness: .6, roughness: .5 }),
    wood: surface(T.wood, .5, '#8a6a4c'), beam: surface(T.plank, .11, '#a08060'), plank: surface(T.plank, .6, '#b08e66'), fresh: surface(T.plaster, .8, '#e0b880', { wet: .1 }), red: painted(T.plank, .5, '#9c2a1c'), plaster: surface(T.plaster, .3, '#e9dcc0', { n: 1.4 }), reed: surface(T.reed, .3, '#a58d62', { wet: 0 }), hay: surface(T.reed, 1.4, '#c9ac68', { wet: 0, grey: .2 }),
    glass: leaded(), dark: new THREE.MeshStandardNodeMaterial({ color: '#0d0b0a', roughness: 1 }), iron: new THREE.MeshStandardNodeMaterial({ color: '#26262a', metalness: .8, roughness: .6 }), gold: new THREE.MeshStandardNodeMaterial({ color: '#d8a83c', metalness: 1, roughness: .3 }), bronze: new THREE.MeshStandardNodeMaterial({ color: '#7a5a30', metalness: .9, roughness: .45 }),
    alab: new THREE.MeshPhysicalNodeMaterial({ color: '#efe6d6', roughness: .42, sheen: .3 }), soil: new THREE.MeshStandardNodeMaterial({ color: '#3a2a1c', roughness: 1 })
  }
  M.alab.colorNode = mix(color('#f2eadb'), color('#cdb996'), smoothstep(.55, .75, mx_fractal_noise_float(positionWorld.mul(vec3(3, 9, 3)), 3).mul(.5).add(.5)).mul(.5))

  // ---- ground: trodden gravel with tufts, paving along the buildings, cart tracks, puddles ----
  const wet = uniform(.4)
  { const p = positionWorld.xz, m = new THREE.MeshStandardNodeMaterial(), big = mx_fractal_noise_float(p.mul(.09), 4).mul(.5).add(.5), mid = mx_fractal_noise_float(p.mul(.45), 3).mul(.5).add(.5)
    const g = texture(T.ground.map, p.mul(.3)).rgb, g2 = texture(T.ground.map, p.mul(.083).add(.3)).rgb, c1 = texture(T.cobble.map, p.mul(.4)).rgb, arm = texture(T.cobble.arm, p.mul(.4)); const l = c1.r.add(c1.g).add(c1.b).div(3)
    // paved: a strip in front of the hall, a path to the north gate, the passage
    const strip = smoothstep(8.4, 9.4, p.y.add(mid.mul(1.6))).mul(smoothstep(27.5, 26.5, p.y)), path = smoothstep(2.4, 1.6, p.x.add(10).add(p.y.mul(.18)).abs().add(mid.mul(.9))).mul(smoothstep(12, 8, p.y)), pave = strip.max(path).mul(smoothstep(.86, .7, big))
    let c = g.mul(g2.mul(1.3).add(.45)).mul(vec3(1.05, .98, .86)); c = mix(c, vec3(.24, .18, .12).mul(mid.mul(.6).add(.7)), smoothstep(.52, .72, big).mul(.55)); c = mix(c, vec3(l).mul(vec3(1.02, .94, .8)), pave)
    const straw = smoothstep(.8, .87, mx_noise_float(p.mul(vec2(24, 5)).add(mx_noise_float(p.mul(1.1)).mul(9))).mul(.5).add(.5)).mul(smoothstep(26, 30, p.y).add(smoothstep(-14, -18, p.x))); c = mix(c, vec3(.55, .43, .2), straw.mul(.7).clamp(0, 1))
    const pud = smoothstep(.64, .72, mid.mul(.7).add(big.oneMinus().mul(.42))).mul(wet).mul(pave.oneMinus()); m.colorNode = mix(c, c.mul(.45), pud); m.roughnessNode = mix(mix(float(.95), arm.g, pave), float(.07), pud); m.normalNode = normalMap(mix(texture(T.ground.normalMap, p.mul(.3)), texture(T.cobble.normalMap, p.mul(.4)), pave), mix(float(1), float(.04), pud))
    const o = new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), m); o.receiveShadow = true; scene.add(o) }

  const b = new Builder(), PI = Math.PI
  // ---- small parts used again and again ----
  // a window with a stone cross, as in houses of that time
  const cross = (w, h, x, y, z, bars) => { b.box('stone', w + .5, .16, .36, x, y - .16, z + .04).box('stone', w + .56, .26, .34, x, y + h, z + .03); for (const s of [-1, 1]) b.box('stone', .22, h, .28, x + s * (w / 2 + .1), y, z + .02); b.box('glass', w, h, .04, x, y, z + .02).box('stone', .13, h, .2, x, y, z + .04).box('stone', w, .13, .2, x, y + h * .6, z + .04); if (bars) for (let i = 1; i < 6; i++) b.box('iron', .03, h, .03, x - w / 2 + w * i / 6, y, z + .17) }
  // steep roof with four sides; l: length of the ridge along x
  const hip = (mat, w, d, h, l, x, y, z) => { w /= 2; d /= 2; l /= 2; const A = [-w, 0, -d], B = [w, 0, -d], C = [w, 0, d], D = [-w, 0, d], P = [-l, h, 0], N = [l, h, 0], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([D, C, N, D, N, P, B, A, P, B, P, N, C, B, N, A, D, P].flat()), 3)); g.translate(x, y, z); b.add(mat, g, 1) }
  // roof that leans against a wall; front edge at zf, rising backwards
  const lean = (mat, w, run, rise, x, y, zf, over = .4) => { const L = Math.hypot(run, rise) + over, a = Math.atan2(rise, run), g = new THREE.BoxGeometry(w, .18, L); g.rotateX(a); g.translate(x, y + rise / 2 - Math.sin(a) * over / 2 + .1, zf - run / 2 + Math.cos(a) * over / 2); b.add(mat, g, 1) }
  const cap = (mat, w, run, rise, x, y, zf) => { const e = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(run, 0), new THREE.Vector2(run, rise)]), { depth: w, bevelEnabled: false }); e.rotateY(PI / 2); e.translate(x - w / 2, y, zf); b.add(mat, e, 1) } // sloping top of a buttress
  const chimney = (x, y, z, h) => { b.box('ash2', 1.3, h, .95, x, y, z).box('stone', 1.6, .25, 1.25, x, y + h - .5, z); for (const s of [-1, 1]) b.add('tile2', new THREE.CylinderGeometry(.2, .24, .8, 8).translate(x + s * .32, y + h + .35, z), 1) }
  const door = (w, h, x, z, y = 0, mat = 'wood') => b.window(w, h, x, y, z, { glass: mat, mull: 0, bar: false, t: .28, dep: .5 })
  const pole = (x, z, h, r = .07) => b.add('fresh', new THREE.CylinderGeometry(r, r * 1.15, h, 7).translate(x, h / 2, z), 1)
  const vane = (x, y, z, s = 1) => { b.add('lead', new THREE.ConeGeometry(.32 * s, 1.5 * s, 8).translate(x, y + .6 * s, z), 1).add('gold', new THREE.SphereGeometry(.17 * s, 12, 8).translate(x, y + 1.45 * s, z), 1).box('gold', .05, 1.5 * s, .05, x, y + 1.4 * s, z).box('gold', .95 * s, .5 * s, .03, x + .5 * s, y + 2.3 * s, z) }
  // scaffolding of round poles and boards, w along the wall, going up in lifts of 2.1 m
  const scaffold = (w, h, z, x = 0, n = Math.round(w / 2.4)) => { for (let i = 0; i <= n; i++) for (const k of [0, 1.4]) pole(x - w / 2 + w * i / n, z + k, h + 1.1); for (let y = 2.1; y <= h; y += 2.1) { b.box('fresh', w + .5, .07, 1.5, x, y, z + .7); for (const k of [0, 1.4]) b.box('fresh', w + .8, .09, .09, x, y + (k ? 1 : -.1), z + k) } }

  // ---- the great hall: a cellar floor, and one long room above it ----
  function hall() {
    b.at(-2, 0, 14, PI).solid(24, 11, 0, -5.5); const w = 24, d = 11, h = 12.4
    b.box('ash', w, h, d, 0, 0, -d / 2).box('stone', w + .3, .3, d + .3, 0, 4, -d / 2).box('stone', w + .5, .45, d + .5, 0, h - .3, -d / 2)
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 4.7; b.box('ash2', .9, 10.4, 1.1, x, 0, .4); cap('stone', 1, 1.1, 1.2, x, 10.4, 1) }
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 4.7; b.window(2, 6, x, 5.2, .03, { mull: 1, t: .24, dep: .34 }); if (i !== 4) b.window(.8, 1.1, x, 1.5, .03, { mull: 0, t: .18, pointed: false, glass: 'dark' }) }
    // roof with its ridge from west to east, gables at both ends
    b.at(-2, 0, 19.5, PI / 2).slab('tile', 11.4, 9.5, w + .4, 0, h, 0, .7, .22); for (const s of [-1, 1]) { b.gable('ash', 11.3, 9.6, .7, 0, h, s * (w / 2 + .05)); b.at(-2 + s * (w / 2 + .1), 0, 19.5, 0).box('stone', .5, 1.1, .5, 0, h + 9.4, 0); b.at(-2, 0, 19.5, PI / 2) }
    b.at(-2, 0, 19.5); for (const x of [-8, 0, 8]) chimney(x, h + 5.4, 2.2, 6.4); vane(0, h + 9.4, 0, .7)
    // south side, seen from the service court
    b.at(-2, 0, 25); for (let i = 0; i < 5; i++) { const x = (i - 2) * 4.7; cross(1.5, 2.6, x, 6, .02); b.window(.8, 1.1, x, 1.6, .02, { mull: 0, t: .18, pointed: false, glass: 'dark' }) } door(1.5, 2.6, -7, .02)
  }
  // ---- the New Tower, first called so because everything around it was old ----
  function tower() {
    b.at(16.5, 0, 19.5).solid(13, 12.4); const w = 13, d = 12, h = 22
    b.box('ash', w, h, d, 0, 0, 0); for (const y of [5.4, 10.8, 16.2]) b.box('stone', w + .28, .24, d + .28, 0, y, 0); b.box('stone', w + .5, .3, d + .5, 0, h - .35, 0).box('stone', w + .9, .35, d + .9, 0, h, 0)
    for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { b.box('stone', .3, .55, .5, -w / 2 + .5 + i, h - .55, s * (d / 2 + .25)); if (i < 12) b.box('stone', .5, .55, .3, s * (w / 2 + .25), h - .55, -d / 2 + .5 + i) }
    hip('tile', w + 1.5, d + 1.5, 13, 3.4, 0, h + .3, 0); vane(-1.7, h + 13, 0); vane(1.7, h + 13, 0); chimney(4.6, h + 1, 3, 8.6); chimney(-4.4, h + 1, 3.2, 8.6)
    for (const [r, f] of [[PI, d / 2], [-PI / 2, w / 2], [0, d / 2]]) { b.at(16.5, 0, 19.5, r); for (const [k, y] of [6.6, 12, 17.3].entries()) for (const x of r === PI ? [-3.6, 1.6] : [-2.8, 2.8]) cross(1.7, k === 2 ? 2.6 : 3, x, y, f + .02); if (r !== PI) for (const x of [-2.8, 2.8]) b.window(1, 2.2, x, 1.8, f + .02, { mull: 1, t: .18 }) }
    // a dormer in the steep roof
    b.at(16.5, 0, 19.5, PI); b.box('ash', 2.2, 3, 2.4, 0, h + .6, d / 2 - 1).gable('ash', 2.3, 1.9, .4, 0, h + 3.6, d / 2 + .1).slab('tile', 2.2, 1.8, 3.6, 0, h + 3.6, d / 2 - 1.7, .2, .12); cross(1.1, 1.8, 0, h + 1.3, d / 2 + .22)
    // stair turret in the corner with the hall
    b.at(10.6, 0, 13.4).solid(3.4, 3.4).add('ash', new THREE.CylinderGeometry(1.85, 1.95, 25, 8).rotateY(PI / 8).translate(0, 12.5, 0), 1).add('tile', new THREE.ConeGeometry(2.4, 6.6, 8).rotateY(PI / 8).translate(0, 28.2, 0), 1); vane(0, 31, 0, .7); b.at(10.6, 0, 13.4, PI); for (let i = 0; i < 6; i++) b.window(.34, 1.1, 0, 4 + i * 3.4, 1.72, { mull: 0, bar: false, t: .1, dep: .16 }); door(1.15, 2.3, 0, 1.75)
  }
  // ---- treasury and wardrobes, north of the tower: thick walls, small windows ----
  function treasury() {
    b.at(18.6, 0, 9.4).solid(8.8, 8.2); b.box('ash2', 8.8, 8.6, 8.2, 0, 0, 0).box('stone', 9.1, .25, 8.5, 0, 4.3, 0).box('stone', 9.3, .35, 8.7, 0, 8.4, 0); hip('tile2', 9.8, 9.2, 5.2, 2, 0, 8.7, 0); vane(0, 13.6, 0, .55)
    b.at(14.2, 0, 9.4, -PI / 2); for (const x of [-2.2, 2]) { b.window(.7, 1.3, x, 2, .02, { mull: 0, t: .2, pointed: false, glass: 'dark' }); for (let i = -1; i < 2; i++) b.box('iron', .04, 1.3, .04, x + i * .2, 2, .1); cross(1.1, 1.7, x, 5.5, .02) } b.at(18.6, 0, 5.3, PI); door(1.1, 2.2, 1.5, .02, 0, 'iron'); cross(1.2, 1.8, -1.8, 5.5, .02); cross(1.2, 1.8, 1.8, 5.5, .02)
    // the covered way from the tower to the chapel
    b.at(25, 0, 9.4); b.box('ash2', 4.6, 3.8, 3, 0, 4.4, 0).slab('tile2', 3, 1.8, 4.8, 0, 8.2, 0, .3, .14); b.at(25, 0, 9.4, PI).window(3, 4.2, 0, 0, 1.52, { mull: 0, bar: false, glass: 'dark', t: .4, dep: .5 }); cross(1, 1.6, 0, 5.4, 1.52)
  }
  // ---- the ducal chapel: choir to the north, and a nave that nobody has finished yet ----
  function chapel() {
    const Z = -4; b.at(27, 0, Z, -PI / 2).solid(62, 24, 0, -12)
    b.box('ash', 60, 7.6, 5.2, 0, 0, -2.6).box('stone', 60.3, .3, 5.5, 0, 7.5, -2.6).box('stone', 60.2, .5, 5.5, 0, 0, -2.6); lean('tile2', 60, 5, 3.2, 0, 7.8, 0)
    b.box('ash', 44, 18, 12, -8, 0, -11).box('stone', 44.4, .5, 12.5, -8, 17.8, -11); b.at(38, 0, Z - 8, 0).slab('tile', 12.4, 10, 44, 0, 18.2, 0, .5, .24)
    b.at(27, 0, Z, -PI / 2); for (let i = 0; i < 10; i++) { const x = -27 + i * 6, open = x > -9 && x < 3; if (open) continue; b.window(1.9, 4, x, 2.2, .02, { mull: 1, t: .2 }); b.box('ash2', 1, 12.5, 1.6, x + 3, 0, .3); const p = new THREE.ConeGeometry(.75, 2.4, 4); p.rotateY(PI / 4); p.translate(x + 3, 13.7, .3); b.add('stone', p, 1)
      if (x < 14) { b.window(2.2, 5.6, x, 11, -4.98, { mull: 1, t: .24, dep: .3 }); const f = new THREE.BoxGeometry(.55, .6, 6.4); f.rotateX(.62); f.translate(x + 3, 13.4, -2.2); b.add('stone', f, 1) } }
    // transept, its gable towards the court
    b.box('ash', 11.4, 18, 8, -3, 0, -3.4).gable('ash', 11.8, 10.4, .8, -3, 18, .35).box('stone', 12, .4, 8.4, -3, 17.8, -3.4); b.at(30, 0, Z - 3, PI / 2).slab('tile', 11.4, 10, 9.4, 0, 18.2, 1.4, .4, .24); b.at(27, 0, Z, -PI / 2).window(5, 10.4, -3, 5.6, .63, { mull: 3, t: .4, dep: .5 }); for (const s of [-1, 1]) { b.box('ash2', 1.5, 20, 1.8, -3 + s * 5.6, 0, .4); const p = new THREE.ConeGeometry(1.1, 4.4, 4); p.rotateY(PI / 4); p.translate(-3 + s * 5.6, 22.2, .4); b.add('stone', p, 1) } b.window(1.5, 1.7, -3, 20.4, .78, { mull: 0, pointed: false }); door(1.5, 2.8, -3, .66)
    // choir, many-sided, and a small wooden bell turret over the crossing
    b.at(38, 0, Z - 30).add('ash', new THREE.CylinderGeometry(6.4, 6.4, 18, 10).translate(0, 9, 0), 1).add('stone', new THREE.CylinderGeometry(6.8, 6.6, .5, 10).translate(0, 18, 0), 1).add('tile', new THREE.ConeGeometry(7.2, 10, 10).translate(0, 23.2, 0), 1).add('ash', new THREE.CylinderGeometry(11.4, 11.4, 7.6, 12).translate(0, 3.8, 0), 1).add('tile2', new THREE.CylinderGeometry(6.4, 11.9, 3.2, 12).translate(0, 9.3, 0), 1)
    for (let i = 0; i < 6; i++) { b.at(38, 0, Z - 30, PI + (i - 2.5) * PI / 5); b.window(1.7, 7, 0, 9.6, 6.15, { mull: 1, t: .2 }); b.window(1.6, 3.8, 0, 2.2, 11.1, { mull: 1, t: .2 }) }
    b.at(38, 0, Z - 3); b.box('beam', 2.6, 3.4, 2.6, 0, 27.6, 0).add('lead', new THREE.ConeGeometry(2.3, 7, 8).translate(0, 34.4, 0), 1); for (const r of [0, 1, 2, 3]) { b.at(38, 0, Z - 3, r * PI / 2); b.window(1.1, 2, 0, 28.6, 1.32, { frame: 'beam', glass: 'dark', mull: 1, t: .1 }) } b.at(38, 0, Z - 3); vane(0, 37.6, 0, .6)
    // the last bays: walls at different heights, scaffolding, a crane
    b.at(27, 0, Z, -PI / 2); for (const [x, h] of [[17, 14.6], [23, 12.2], [28, 9.4]]) b.box('ash2', x === 28 ? 4 : 6, h, 1.4, x, 0, -5.7).box('ash2', x === 28 ? 4 : 6, h - 1.4, 1.4, x, 0, -16.6); b.at(27, 0, Z, -PI / 2); scaffold(15, 14, -5.2, 22)
    b.at(38, 0, 17); b.box('fresh', .4, 24, .4, 0, 0, 0).box('fresh', 9, .3, .3, 2.6, 23.4, 0, 1).box('fresh', .22, 6, .22, 1.8, 19.4, 0, 1, -.7).box('iron', .03, 9, .03, 6.7, 14.4, 0).box('stone', 1.2, .7, .8, 6.7, 13.7, 0); const wh = new THREE.TorusGeometry(2, .12, 6, 28); wh.translate(-1.2, 17.4, .7); b.add('fresh', wh, 1); for (let i = 0; i < 6; i++) { const g = new THREE.BoxGeometry(4, .08, .08); g.rotateZ(i * PI / 6); g.translate(-1.2, 17.4, .7); b.add('fresh', g, 1) }
  }
  // ---- the chancellery: two gables, a stone stair, the stables below ----
  function chancery() {
    b.at(-21, 0, -8, PI / 2).solid(21, 10.6, 0, -5.3); b.box('old', 20.6, 9, 10, 0, 0, -5).box('stone', 20.9, .25, 10.3, 0, 4, -5)
    for (const s of [-1, 1]) { b.at(-21, 0, -8, PI / 2); b.gable('old', 10.3, 7.6, .6, s * 5.15, 9, -.3).slab('tile2', 10, 7.4, 10, s * 5.15, 9, -5.1, .45, .2); for (const x of [-2.4, 2.4]) cross(1.5, 2.3, s * 5.15 + x, 5.2, .02); cross(1.1, 1.6, s * 5.15, 10.6, .02); b.window(.5, .8, s * 5.15, 13.4, .02, { mull: 0, t: .12 })
      // stable doors in two halves; the upper half stands open
      for (const x of [-3.4, 0, 3.4]) { const X = s * 5.15 + x; if (Math.abs(X) < 2.5) continue; b.box('dark', 1.5, 2.5, .1, X, 0, .0).box('plank', 1.45, 1.25, .1, X, 0, .1).box('stone', 1.9, .25, .3, X, 2.5, .06); for (const k of [-1, 1]) b.box('stone', .22, 2.5, .3, X + k * .85, 0, .06); b.box('plank', .1, 1.2, .8, X + .85, 1.28, .5) } }
    for (const x of [-9.4, 0, 9.4]) { b.at(-26, 0, -8, PI / 2); chimney(x, 9, -1, 9.4) }
    // the stair to the hall upstairs
    b.at(-21, 0, -8, PI / 2); for (let i = 0; i < 14; i++) b.box('stone', .46, .3 * (i + 1), 1.8, -5.4 + i * .4, 0, 1.6); b.box('stone', 2.2, 4.2, 1.9, 1.2, 0, 1.6).solid(8, 2, -1.8, 1.6); for (let i = 0; i < 4; i++) b.box('stone', .14, 1, .14, .3 + i * .6, 4.2, 2.45); b.box('stone', 2.3, .14, .2, 1.2, 5.2, 2.45); b.box('dark', 1.2, 2.3, .08, 1.2, 4.2, .02).window(1.2, 2.3, 1.2, 4.2, .03, { mull: 0, bar: false, glass: 'wood', t: .2 })
  }
  // ---- the duke's rooms in the corner, the passage to the service court, and the red galleries ----
  function rooms() {
    b.at(-26, 0, 14, PI).solid(14, 11, 0, -5.5); b.box('old', 14, 9.6, 11, 0, 0, -5.5).box('stone', 14.3, .3, 11.3, 0, 9.4, -5.5); b.at(-24, 0, 19.5, PI / 2).slab('tile2', 11, 7.6, 20, 0, 9.6, -.4, .5, .2); b.gable('old', 11, 7.6, .6, 0, 9.6, 9.4); b.gable('old', 11, 7.6, .6, 0, 9.6, -10.2)
    // over the passage
    b.at(-16.5, 0, 19.5); b.box('old', 5, 5, 11, 0, 4.7, 0); for (const s of [-1, 1]) b.box('old', .5, 4.7, 11, s * 2.4, 0, 0).solid(.5, 11, s * 2.4, 0); b.box('beam', 4.6, .3, 11, 0, 4.45, 0); for (const r of [0, PI]) { b.at(-16.5, 0, 19.5, r).add('stone', (() => { const o = b.arch(5, 4.75, false), h = b.arch(4.1, 4.1, false), g0 = new THREE.Shape([new THREE.Vector2(-2.5, 0), new THREE.Vector2(2.5, 0), new THREE.Vector2(2.5, 4.9), new THREE.Vector2(-2.5, 4.9)]); g0.holes.push(new THREE.Path(h.getPoints(12).reverse())); const g = new THREE.ExtrudeGeometry(g0, { depth: .5, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, 5.2); return g })(), 1) }
    b.at(-26, 0, 14, PI); for (const x of [-4.4, 0, 4.4]) { cross(1.5, 2.2, x, 1.2, .02); } b.at(-26, 0, 25); for (const x of [-4.4, 0, 4.4]) { cross(1.5, 2.2, x, 5.6, .02); cross(1.2, 1.5, x, 1.4, .02) } chimney(-3, 9.6, -5.5, 10); chimney(4, 9.6, -5.5, 10)
    // galleries: a covered wooden walk on posts at first-floor height, along the rooms and past the passage to the hall stair
    b.at(-15.5, 0, 14, PI); const w = 27, z = 1.35, y = 4.35; b.box('red', w, .22, 2.6, 0, y - .22, z).box('red', w, .26, .26, 0, y - .5, 2.55); for (let i = 0; i <= 9; i++) { const x = -w / 2 + .15 + i * (w - .3) / 9; b.box('red', .24, y, .24, x, 0, 2.5).box('red', .18, 2.5, .18, x, y, 2.55); b.solid(.3, .3, x, 2.5); for (const s of [-1, 1]) if (i + s >= 0 && i + s <= 9) b.box('red', .9, .14, .14, x + s * .38, y - 1.05, 2.5, 1, s * .8) }
    b.box('red', w, .14, .16, 0, y + 1.05, 2.55).box('red', w, .2, .2, 0, y + 2.45, 2.55); for (let i = 0; i < 90; i++) b.box('red', .09, 1, .07, -w / 2 + .2 + i * (w - .4) / 89, y + .02, 2.55); lean('tile2', w + .5, 2.7, 1.3, 0, y + 2.7, 2.7, .5); b.box('dark', w - .6, 2.4, .05, 0, y, .02); for (let i = 0; i < 6; i++) { const x = -10 + i * 4; b.box('wood', 1.1, 2.1, .1, x, y, .06) }
    // stair from the court up to the gallery and the hall
    b.at(-2, 0, 14, PI); for (let i = 0; i < 14; i++) b.box('stone', .5, .311 * (i + 1), 2.2, -5.6 + i * .46, 0, 2.3); b.solid(7.2, 2.4, -2.4, 2.3); b.box('stone', 1.6, .311 * 14, 2.4, 1.3, 0, 2.3); for (let i = 0; i < 13; i += 2) b.box('stone', .12, .95, .12, -5.6 + i * .46, .311 * (i + 1), 3.3)
  }
  // ---- the wall to the town, and the back gate towards Our Lady's church ----
  function wall() {
    b.at(-21.2, 0, 5.6, PI / 2).solid(7, 1).box('old', 7, 5.4, 1, 0, 0, 0).box('stone', 7, .25, 1.3, 0, 5.4, 0)
    for (const [x, w] of [[-20.5, 15], [9.6, 30.6]]) b.at(x, 0, -24).solid(w, 1.4).box('old', w, 5.4, 1.2, 0, 0, 0).box('stone', w, .25, 1.6, 0, 5.4, 0); b.at(-9.4, 0, -24); b.box('ash2', 1.6, 7.2, 2.2, -3.2, 0, 0).box('ash2', 1.6, 7.2, 2.2, 3.2, 0, 0).box('ash2', 8, 2.4, 2.2, 0, 4.8, 0).box('stone', 8.4, .3, 2.6, 0, 7.1, 0).solid(8, 2.2); hip('tile2', 8.8, 3.4, 2.8, 4.6, 0, 7.4, 0); b.window(3.6, 4.2, 0, 0, 1.12, { mull: 1, bar: true, glass: 'wood', t: .4, dep: .5 }); b.box('red', 1.3, 1.5, .1, 0, 5.2, 1.16).box('gold', 1.0, 1.2, .06, 0, 5.35, 1.22)
    b.at(-30, 0, -22, PI / 2).solid(6, 1).box('old', 6, 5.4, 1, 0, 0, 0)
  }
  // ---- Our Lady's church across the lane, with the clock man from Courtrai ----
  function church() {
    b.at(-14, 0, -64); b.box('ash2', 46, 17, 11, 0, 0, 0).box('ash2', 46, 8, 20, 0, 0, 0).box('stone', 46.4, .4, 11.5, 0, 17, 0); b.at(-14, 0, -64, PI / 2).slab('tile', 11.5, 8.4, 46, 0, 17.2, 0, .4, .2); b.at(-14, 0, -54); for (let i = 0; i < 7; i++) { b.window(1.5, 4, -18 + i * 6, 2.4, .02, { mull: 1 }); b.window(1.6, 5, -18 + i * 6, 10.6, -4.48, { mull: 1 }); b.box('ash', .9, 11, 1.4, -15 + i * 6, 0, .2) }
    b.at(2, 0, -64); b.box('ash', 9, 31, 9, 0, 0, 0).box('stone', 9.5, .4, 9.5, 0, 31, 0); hip('tile', 10, 10, 8, .6, 0, 31.3, 0); for (const r of [0, -PI / 2]) { b.at(2, 0, -64, r); for (const x of [-2, 2]) b.window(1.5, 7, x, 21, 4.52, { mull: 1, glass: 'dark' }) }
    // west front: a tall flat screen, and the cage with bell and striker on its corner
    b.at(-38, 0, -64); b.box('ash', 5, 28, 21, 0, 0, 0).box('stone', 5.4, .4, 21.4, 0, 28, 0).box('stone', 5.3, .3, 21.3, 0, 12, 0).box('stone', 5.3, .3, 21.3, 0, 20, 0); b.at(-38, 0, -56); for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) b.box('beam', .24, 5.6, .24, x, 28.3, z); for (const y of [28.4, 33.6]) for (const s of [-1, 1]) b.box('beam', 3.5, .24, .24, 0, y, s * 1.6).box('beam', .24, .24, 3.5, s * 1.6, y, 0)
    hip('lead', 4.4, 4.4, 3.6, .3, 0, 33.8, 0); vane(0, 37, 0, .5); b.add('bronze', new THREE.LatheGeometry([[0, 1.35], [.45, 1.3], [.62, .9], [.72, .4], [1.02, 0]].map(q => new THREE.Vector2(...q)), 20).translate(.3, 30.2, 0), 1, true)
    b.box('red', .5, 1.1, .4, -1, 29.4, .5).box('lead', .22, 1, .24, -1, 28.5, .5).add('alab', new THREE.SphereGeometry(.24, 12, 8).translate(-1, 30.75, .5), 1).box('red', .5, .2, .5, -1, 30.92, .5).box('beam', 1.1, .09, .09, -.5, 30.3, .6, 1, .35).box('iron', .24, .24, .5, .05, 30.4, .6)
  }
  // ---- the service court: kitchen, well, stables, and the baths of the duchess ----
  const works = new Builder(), ready = new Builder()
  function kitchen() {
    b.at(10, 0, 36, -PI / 2).solid(13, 10, 0, -5); b.box('old', 13, 6.4, 10, 0, 0, -5).box('stone', 13.3, .3, 10.3, 0, 6.3, -5); b.at(15, 0, 36); hip('tile2', 11, 14, 7, 0, 0, 6.6, 0); for (const [x, z] of [[-2.4, -3], [2.4, -3], [-2.4, 3], [2.4, 3]]) { b.box('beam', 1.5, 2.4, 1.5, x, 8.4, z); for (let k = 0; k < 4; k++) b.box('dark', 1.56, .16, 1.3, x, 9 + k * .4, z); hip('tile2', 2, 2, 1.2, .2, x, 10.8, z) }
    b.at(10, 0, 36, -PI / 2); door(1.7, 2.7, 0, .02, 0, 'dark'); for (const x of [-4, 4]) cross(1.6, 1.8, x, 2, .02); b.box('plank', 3, .1, .9, 4, .8, .7); for (const x of [2.7, 5.3]) b.box('beam', .1, .8, .7, x, 0, .7)
    // the well, with a lead pipe to the kitchen trough
    b.at(3.4, 0, 33.4).solid(2.6, 2.6).add('stone', new THREE.CylinderGeometry(1.25, 1.35, .95, 16, 1, true).translate(0, .47, 0), 1).add('old', new THREE.CylinderGeometry(1.1, 1.1, .9, 16, 1, true).scale(1, 1, -1).translate(0, .5, 0), 1).add('stone', new THREE.TorusGeometry(1.2, .17, 6, 20).rotateX(PI / 2).translate(0, .95, 0), 1).add('dark', new THREE.CircleGeometry(1.15, 18).rotateX(-PI / 2).translate(0, .6, 0), 1); for (const s of [-1, 1]) b.box('beam', .16, 2.7, .16, s * 1.35, 0, 0); b.add('beam', new THREE.CylinderGeometry(.13, .13, 2.7, 9).rotateZ(PI / 2).translate(0, 2.1, 0), 1).add('fresh', new THREE.CylinderGeometry(.19, .19, .8, 9).rotateZ(PI / 2).translate(0, 2.1, 0), 1).box('iron', .02, 1.1, .02, .2, 1, .0); b.slab('tile2', 2.6, .9, 2.4, 0, 2.7, 0, .25, .1)
    const pipe = new THREE.CylinderGeometry(.06, .06, 5.4, 7); pipe.rotateZ(PI / 2); pipe.translate(4, .5, .9); b.add('lead', pipe, 1); b.box('stone', 1, .7, 2.4, 6, 0, 1.6).box('dark', .7, .05, 2.1, 6, .67, 1.6)
  }
  function stables() { b.at(10, 0, 51, -PI / 2).solid(13, 8, 0, -4); b.box('old', 13, 3.4, 8, 0, 0, -4); b.at(14, 0, 51).slab('reed', 8.4, 4.8, 13.6, 0, 3.4, 0, .7, .34).gable('plank', 8, 4.6, .2, 0, 3.4, -6.6).gable('plank', 8, 4.6, .2, 0, 3.4, 6.6); b.at(10, 0, 51, -PI / 2); for (const x of [-4.2, 0, 4.2]) b.box('dark', 2, 2.6, .1, x, 0, .01).box('plank', 1.95, 1.2, .1, x, 0, .1).box('beam', 2.4, .22, .24, x, 2.6, .06)
    for (const [x, z, s] of [[7.6, 47, 1], [8.2, 55.6, .8]]) { const g = new THREE.IcosahedronGeometry(1.5 * s, 3), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), k = 1 + .09 * Math.sin(X * 7 + Z * 5) * Math.cos(Y * 6 + X * 3); q.setXYZ(i, X * k * (1.1 - Y * .16), Math.max(0, Y * k * 1.15), Z * k * (1.1 - Y * .16)) } b.at(x, 0, z).solid(2.4 * s, 2.4 * s).add('hay', g, 1) } }
  function outer() { b.at(-9, 0, 58.6).solid(46, 1.4).box('old', 46, 4.8, 1.2, 0, 0, 0).box('stone', 46, .25, 1.6, 0, 4.8, 0); b.at(-32.4, 0, 42, PI / 2).solid(34, 1.2).box('old', 34, 4.8, 1.2, 0, 0, 0); b.at(18.5, 0, 28.8).solid(12, 1).box('old', 14, 6, 1, -2, 0, 0); b.at(-2, 0, 58); b.window(3.6, 4, 0, 0, -.02, { mull: 1, glass: 'wood', t: .4, dep: .5 }) }
  function baths() {
    for (const B of [works, ready]) B.at(-24, 0, 47, PI / 2)
    b.at(-24, 0, 47, PI / 2).solid(15, 9, 0, -4.5)
    // while they are building: half-high walls, a frame of oak, scaffolding, stone and timber waiting
    const W = works; W.box('ash2', 15, 3.1, .6, 0, 0, -.3).box('ash2', .6, 4.2, 9, -7.2, 0, -4.5).box('ash2', .6, 2.4, 9, 7.2, 0, -4.5).box('ash2', 15, 5, .6, 0, 0, -8.7); for (let i = 0; i <= 5; i++) { const x = -7 + i * 2.8; W.box('fresh', .24, 3.4, .24, x, 3.1, -.3).box('fresh', .24, 1.6, .24, x, 5, -8.7).box('fresh', .22, .26, 9, x, 6.5, -4.5); if (i < 5) for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(.18, .2, 6.2); g.rotateX(s * .78); g.translate(x, 8.8, -4.5 + s * 2.2); W.add('fresh', g, 1) } } W.box('fresh', 14.6, .26, .26, 0, 6.6, -.3)
    // when they are done: panelled rooms, a tall tiled roof, a stove that always smokes
    const D = ready; D.box('ash2', 15, 6.4, 9, 0, 0, -4.5).box('stone', 15.3, .3, 9.3, 0, 6.3, -4.5).box('stone', 15.2, .25, 9.2, 0, 3.3, -4.5); for (const x of [-5, -1.7, 1.7, 5]) for (const y of [1, 4]) { D.box('stone', 1.5, 1.6, .2, x, y, .05).box('glass', 1.2, 1.35, .05, x, y + .12, .16).box('stone', .1, 1.35, .1, x, y + .12, .18) } D.at(-28.5, 0, 47, 0).slab('tile', 9.2, 6.4, 15.6, 0, 6.6, 0, .5, .2).gable('ash2', 9.2, 6.3, .5, 0, 6.6, -7.3).gable('ash2', 9.2, 6.3, .5, 0, 6.6, 7.3).box('ash2', 1.4, 9, 1.2, 1.4, 8, 3)
  }
  for (const f of [hall, tower, treasury, chapel, chancery, rooms, wall, church, kitchen, stables, outer, baths]) { f(); await breathe() }

  // scaffolding in front of the baths belongs to the work
  { const keep = b.g; b.g = works.g; b.at(-24, 0, 47, PI / 2); scaffold(14, 6.2, .5); for (let i = 0; i < 9; i++) { b.at(-15.4 + (i % 3) * .1, 0, 40.4).add('fresh', new THREE.CylinderGeometry(.16, .18, 5, 8).rotateZ(PI / 2).translate(0, .18 + Math.floor(i / 4) * .32, (i % 4) * .36), 1) } b.g = keep; b.at(-15.4, 0, 41).solid(5.2, 1.8) }
  // ---- the garden of the baths: a trellis, beds, a little lawn wall ----
  { b.at(-13, 0, 51.5); for (const s of [-1, 1]) { for (let i = 0; i <= 8; i++) { b.box('beam', .07, 2.1, .07, -4 + i, 0, s * 4.4); } for (let k = 0; k < 4; k++) b.box('beam', 8.1, .05, .05, 0, .4 + k * .55, s * 4.4) } b.solid(8.4, .4, 0, -4.4).solid(8.4, .4, 0, 4.4); for (const [x, z] of [[-2.2, -2], [2.2, -2], [-2.2, 2], [2.2, 2]]) b.box('stone', 3, .36, 2.6, x, 0, z).box('soil', 2.7, .1, 2.3, x, .3, z).solid(3.1, 2.7, x, z) }
  // ---- the carver's lodge: tiny arches for a duke's tomb ----
  { b.at(23.4, 0, -17.2, -PI / 2); b.solid(7.4, 2.6, 0, .2); for (const x of [-3.6, 0, 3.6]) b.box('beam', .18, 3, .18, x, 0, 3).box('beam', .18, 3.9, .18, x, 0, -.6); lean('tile2', 8, 3.9, 1, 0, 3, 3.1, .5); b.box('beam', 7.6, .2, .2, 0, 2.9, 3); b.box('plank', 6.4, .09, 1.3, 0, .86, .5); for (const x of [-2.9, 0, 2.9]) for (const z of [0, 1]) b.box('beam', .12, .86, .12, x, 0, z)
    // a row of finished arches, one block just begun, one untouched
    for (let i = 0; i < 6; i++) { const x = -2.7 + i * .5; b.window(.3, .5, x, .98, .4, { frame: 'alab', glass: 'dark', mull: 0, bar: false, t: .05, dep: .12 }); const g = new THREE.ConeGeometry(.045, .26, 4); g.translate(x + .25, 1.72, .42); b.add('alab', g, 1); b.box('alab', .06, .66, .1, x + .25, .95, .42) } b.box('alab', 3.1, .07, .3, -1.45, .94, .42).box('alab', .9, .62, .5, 1, .95, .5).box('alab', .7, .5, .6, 2.4, .95, .5).box('alab', 1.5, .8, .9, 2.3, 0, 2.2).box('alab', 1.1, .6, .8, -2.6, 0, 2.3).solid(2, 1.2, 2.3, 2.2).solid(1.4, 1, -2.6, 2.3)
    for (const [x, r] of [[.2, .5], [.45, -.3], [1.75, .9]]) { const h = new THREE.CylinderGeometry(.018, .018, .34, 6); h.rotateZ(PI / 2); h.rotateY(r); h.translate(x, .97, .85); b.add('wood', h, 1); b.add('iron', new THREE.BoxGeometry(.07, .07, .14).rotateY(r).translate(x + .15 * Math.cos(r), .98, .85 - .15 * Math.sin(r)), 1) } }
  // ---- a cart with stone for the chapel, and a trestle ----
  { b.at(6, 0, -7, .7).solid(4.4, 2.2); b.box('plank', 3.6, .1, 1.7, 0, .95, 0); for (const s of [-1, 1]) { b.box('plank', 3.6, .45, .07, 0, 1.05, s * .85); const t = new THREE.TorusGeometry(.72, .07, 6, 24); t.translate(.2, .75, s * 1.02); b.add('beam', t, 1); for (let i = 0; i < 5; i++) { const g = new THREE.BoxGeometry(1.4, .06, .06); g.rotateZ(i * PI / 5); g.translate(.2, .75, s * 1.02); b.add('beam', g, 1) } b.box('beam', 2.6, .1, .1, -2.9, .85, s * .55) } b.box('stone', 1.2, .6, .9, .9, 1.05, 0).box('stone', 1, .5, .7, -.6, 1.05, .2).box('stone', .8, .45, .6, .8, 1.65, -.1) }
  // the town around: roofs and towers in the haze
  for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283 + R() * .1, d = 92 + R() * 46, w = 8 + R() * 6, h = 6 + R() * 5, x = Math.sin(a) * d, z = Math.cos(a) * d + 12; if (Math.abs(x + 14) < 40 && z < -44 && z > -86) continue; b.at(x, 0, z, R() * 6.3); b.box(R() > .5 ? 'plaster' : 'old', w, h, w * 1.5, 0, 0, 0); b.slab('tile2', w, w * .85, w * 1.55, 0, h, 0) }
  for (let i = 0; i < 9; i++) { const x = -48 + i * 11 + R() * 3; b.at(x, 0, -37 - R() * 3, (R() - .5) * .1); const w = 7 + R() * 2, h = 6 + R() * 2; b.box('plaster', w, h, 9, 0, 0, 0).gable('plaster', w, w * .8, .4, 0, h, 4.4).slab('tile2', w, w * .8, 9.4, 0, h, 0) }
  for (const [x, z, h, w] of [[-118, 34, 40, 11], [92, -60, 34, 9], [-60, 120, 36, 9]]) { b.at(x, 0, z); b.box('ash2', w, h, w, 0, 0, 0).add('lead', new THREE.ConeGeometry(w * .6, h * .7, 8).translate(0, h * 1.35, 0), 1).box('ash2', w * 1.1, 17, 34, 0, 0, 20).slab('tile', w * 1.1, 10, 35, 0, 17, 20) }
  await breathe(); b.meshes(M, scene); await breathe()
  const gWork = new THREE.Group(), gReady = new THREE.Group(); works.meshes(M, gWork); ready.meshes(M, gReady); scene.add(gWork, gReady); await breathe()

  // ---- light: a low sun from the south-west, straight on tower and chapel ----
  const sun = new THREE.DirectionalLight('#ffdcb2', 5.6); sun.position.set(-62, 46, 22); sun.target.position.set(2, 0, 10); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow * 1.5, Q.shadow * 1.5); Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 44, bottom: -44, near: 5, far: 190 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .03; sun.shadow.radius = 2; scene.add(sun, sun.target, new THREE.HemisphereLight('#bcd0e6', '#7a664a', .4))

  // ---- an old elm in the court; leaves come and go with the season ----
  const D = new THREE.Object3D(), leafy = uniform(new THREE.Color('#5c7a2e'))
  { const bark = surface(T.wood, .8, '#6a5a48'), limb = (x0, y0, z0, x1, y1, z1, r0, r1) => { const a = new THREE.Vector3(x0, y0, z0), c = new THREE.Vector3(x1, y1, z1), g = new THREE.CylinderGeometry(r1, r0, a.distanceTo(c), 8, 1); const m = new THREE.Mesh(g, bark); m.position.copy(a).lerp(c, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()); m.castShadow = m.receiveShadow = true; scene.add(m) }
    const [X, Z] = [-13, 4], tips = []; limb(X, 0, Z, X + .2, 4, Z, .42, .3); for (let i = 0; i < 4; i++) tips.push([X + (R() - .5) * 1.6, 7.6 + i * .5, Z + (R() - .5) * 1.6]); limb(X + .2, 3.9, Z, X, 8.6, Z, .2, .05); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28, e = [X + Math.cos(a) * 2.2, 6 + R() * 1.6, Z + Math.sin(a) * 2.2]; limb(X + .2, 3.4 + R() * .6, Z, ...e, .17, .09); for (let k = 0; k < 3; k++) { const q = a + (R() - .5) * 1.6, f = [e[0] + Math.cos(q) * 1.5, e[1] + .6 + R() * 1.6, e[2] + Math.sin(q) * 1.5]; limb(...e, ...f, .08, .025); tips.push(f) } }
    const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, .09, .13, .02, 0, .3, 0, 0, 0, 0, 0, .3, 0, -.09, .13, .02]), 3)); leaf.computeVertexNormals(); const lm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .7 }); lm.colorNode = leafy.mul(hash(instanceIndex).mul(.8).add(.6)); const n = Math.round(6500 * Q.grid), L = new THREE.InstancedMesh(leaf, lm, n); for (let i = 0; i < n; i++) { const t = tips[i % tips.length], a = R() * 6.28, h = Math.acos(2 * R() - 1), r = 1.35 * Math.cbrt(R()); D.position.set(t[0] + Math.sin(h) * Math.cos(a) * r, t[1] + Math.cos(h) * r * .8, t[2] + Math.sin(h) * Math.sin(a) * r); D.rotation.set(R() * 6, R() * 6, R() * 6); D.scale.setScalar(.7 + R() * .7); D.updateMatrix(); L.setMatrixAt(i, D.matrix) } L.castShadow = true; L.frustumCulled = false; scene.add(L)
    // the same leaves, greener, on the trellis and in the beds of the garden
    const gm = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .8 }); gm.colorNode = mix(color('#3f5a26'), color('#7a8a3a'), hash(instanceIndex)); const k = Math.round(2600 * Q.grid), G = new THREE.InstancedMesh(leaf, gm, k); for (let i = 0; i < k; i++) { if (i % 2) D.position.set(-17 + R() * 8, .2 + R() * R() * 2, 51.5 + (R() > .5 ? 1 : -1) * 4.4 + (R() - .5) * .25); else { const q = i / 2 % 4; D.position.set(-13 + (q % 2 ? 2.2 : -2.2) + (R() - .5) * 2.5, .38, 51.5 + (q > 1 ? 2 : -2) + (R() - .5) * 2.1) } D.rotation.set(R() * 1.2 - .6, R() * 6, R() * 1.2 - .6); D.scale.setScalar(.5 + R() * .6); D.updateMatrix(); G.setMatrixAt(i, D.matrix) } G.castShadow = true; G.frustumCulled = false; scene.add(G); scene.userData.leaves = [L, G]; b.at(X, 0, Z).solid(1, 1) }

  // ---- barrels, crates, baskets ----
  { const size = {}; for (const [n, o] of Object.entries(props)) size[n] = new THREE.Box3().setFromObject(o); const put = (n, h, list) => { const q = size[n], s = h / (q.max.y - q.min.y); props[n].updateMatrixWorld(true); props[n].traverse(m => { if (!m.isMesh) return; const o = new THREE.InstancedMesh(m.geometry, m.material, list.length), mm = new THREE.Matrix4(); list.forEach(([x, z, y = 0], i) => { D.position.set(x, y - q.min.y * s, z); D.rotation.set(0, i * 1.7, 0); D.scale.setScalar(s); D.updateMatrix(); o.setMatrixAt(i, mm.multiplyMatrices(D.matrix, m.matrixWorld)) }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o) }); if (h > .6) for (const [x, z, y] of list) if (!y) b.at(x, 0, z).solid(.75, .75) }
    put('wine_barrel_01', .95, [[8.9, 29.8], [8, 30.1], [8.5, 29.9, .95], [-6.6, 26.6], [-5.6, 26.5], [21.8, -11.6], [11.6, 5.6]]); put('wooden_crate_02', .45, [[8.7, 42.4], [9, 42.5, .45], [-20, 9.6], [21.9, -10.6], [-12.2, 26.8]]); put('wicker_basket_01', .42, [[8.4, 39.6], [8.8, 40.6], [2, 35.2], [-19.6, 10.7], [7.8, 45.2]]); put('jug_01', .32, [[9.3, 39.3, .9], [9.35, 40.1, .9]]) }

  // smoke from the kitchen and the baths
  const smoke = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), puffs = []; { const u = uv(), n = mx_fractal_noise_float(vec3(u.mul(vec2(3, 2)).sub(vec2(0, time.mul(.22))), time.mul(.1)), 3), w = u.y.mul(.36).add(.12), a = smoothstep(w, w.mul(.2), u.x.sub(.5).add(n.mul(.14).mul(u.y)).abs()).mul(smoothstep(0, .1, u.y)).mul(u.y.oneMinus()); smoke.colorNode = vec3(.62, .60, .57).add(n.mul(.08)); smoke.opacityNode = a.mul(n.mul(.5).add(.7)).mul(.42) }
  for (const [x, y, z, to] of [[12.6, 11, 33, scene], [17.4, 11, 39, scene], [-27.1, 17, 50, gReady], [-10, 24, 21.7, scene]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, 9), smoke); p.position.set(x, y + 4.4, z); p.renderOrder = 4; to.add(p); puffs.push(p) }

  // ---- walking: two courts and the passage between them ----
  const inside = (x, z) => x > -20.6 && x < 23.2 && z > -23.2 && z < 13.6 || x > -18.7 && x < -14.3 && z > 12 && z < 27 || x > -31 && x < 15 && z > 25.6 && z < 57.4
  const world = walkable({ camera, solids: b.solids, bounds: (x, z) => !inside(x, z), start: { x: -10.5, z: -17.5, yaw: -2.42, pitch: .16 } }), crowd = crowded({ world, make, scene, random: R })
  crowd.meet('carver', 'craft', 19.6, -17.6, -1.2, 'talk', rnd(41)); crowd.meet('clerk', 'merchant', -16.6, -4.2, 1.2, 'talk', rnd(77)); crowd.meet('nurse', 'woman', 10.4, 8.6, -2.3, 'talk', rnd(12)); crowd.meet('groom', 'porter', 6.2, 49.4, -1.4, 'talk', rnd(8))
  for (const [x, z, r] of [[-12.2, -22.4, 0], [-6.6, -22.4, 0], [8.6, 11.2, PI]]) crowd.stand('guard', x, z, r); crowd.stand('craft', 21.3, -14.6, -PI / 2, 'wares'); const mason = crowd.stand('craft', -20.6, 45, -PI / 2, 'wares'), mason2 = crowd.stand('porter', -14.4, 42.8, PI, 'wares'); crowd.stand('maid', 1.6, 34.6, 1.9, 'wares'); await breathe()
  { const N = Math.round(Q.crowd * .5), kinds = ['craft', 'woman', 'porter', 'maid', 'merchant', 'friar', 'porter', 'woman']; for (let i = 0; i < N; i++) { let x, z, t = 0; do { const low = i % 3 === 2; x = low ? -20 + R() * 28 : -18 + R() * 36; z = low ? 28 + R() * 26 : -20 + R() * 28 } while (world.hit(x, z, .6) && t++ < 60); crowd.wander(kinds[i % 8], x, z); await breathe() } }
  const things = {
    chancery: { x: -20, z: -8, r: 5.5 }, jacquemart: { x: -9.4, z: -23, r: 6.5 }, saintechapelle: { x: 24.5, z: -6, r: 7 }, tourneuve: { x: 14.5, z: 12, r: 5 }, dukehall: { x: 2, z: 13, r: 6 }, redgalleries: { x: -13, z: 11.5, r: 5 }, dukekitchen: { x: 8.6, z: 35, r: 5 }, duchessbaths: { x: -21, z: 47, r: 7 }, bathsgarden: { x: -10, z: 51.5, r: 5 }
  }
  const api = {
    scene, camera, me: world.me, crowd, things, look: { bloom: .16, threshold: 1, radius: .6, vignette: .5, sat: 1.1, warm: [1.05, 1, .93], tone: 'agx', gain: 1.2, contrast: 1.2 },
    resize(w, h) { camera.fov = w < h ? 74 : 60 },
    // season 0 winter to 3 autumn; baths: 0 while they are being built, 1 when they are done
    enter({ season = 2, rain = .4, baths = 0 } = {}) { wet.value = rain; gWork.visible = !baths; gReady.visible = !!baths; mason.o.visible = mason2.o.visible = !baths; for (const l of scene.userData.leaves) l.visible = season !== 0; leafy.value.set(['#5c7a2e', '#7f9a3a', '#56742c', '#b07a2a'][season]); world.enter(canvas()) },
    exit() { world.exit() }, dispose() { world.exit(); clear(scene); use.empty() },
    near: () => crowd.near(things), faceTo(id) { const f = crowd.cast[id]; if (f) world.face(f.o.position) },
    update(dt, t) { world.update(dt, t); crowd.update(dt); for (const p of puffs) p.rotation.y = Math.atan2(camera.position.x - p.position.x, camera.position.z - p.position.z) }
  }
  return api
}
