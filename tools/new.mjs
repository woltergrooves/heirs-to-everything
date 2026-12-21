// npm run new scene wool-strike | npm run new person isabella | npm run new place dijon
// Makes a working example with that name. It is in the game at once; change it from there.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { dirname } from 'node:path'
const [,, kind, raw] = process.argv, id = (raw || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), C = 'src/content/', title = id.split('-').map(w => w[0]?.toUpperCase() + w.slice(1)).join(' ')
if (!['scene', 'person', 'place'].includes(kind) || !id) { console.log('Use: npm run new scene|person|place name'); process.exit(1) }
const write = (p, t) => { if (existsSync(p)) { console.log(p + ' already exists'); process.exit(1) } mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, t); console.log('made', p) }
const next = () => Math.max(...readdirSync(C + 'people').map(f => +(readFileSync(C + 'people/' + f, 'utf8').match(/order: (\d+)/)?.[1] || 0))) + 1

if (kind === 'scene') write(`${C}scenes/85-${id}.js`, `// ${title}. One file can hold several scenes.
import { I, has } from '../words.js'
export default [
  // once: 1 plays a single time, cool: 12 may return after 12 turns. w: how likely (5 is normal). must instead of when: always comes.
  // a real event gets label: D (documented) or X (disputed) and fact: 'key' from content/facts.
  { id: '${id}', who: 'steward', mood: 'calm', label: I, once: 1, w: 5, when: s => s.turn > 3 && has(s, 'steward'),
    t: s => \`It is the year \${s.year}, my lord, and something new has happened.\`,
    c: [
      // l label, h hints for the player, if: when it can be chosen, do: f({ changes }) and return what happens
      { l: 'Pay for it.', h: 'gold- calm+', if: s => s.res.gold >= 8, do: (s, r, f) => { f({ gold: -8, unrest: { flanders: -10 } }); return 'It costs what it costs. Flanders is quieter for it.' } },
      { l: 'Leave it.', h: 'risk', do: (s, r, f) => { if (r.chance(.5)) { f({ authority: 3 }); return 'It solves itself, and you get the credit.' } f({ authority: -4 }); return 'It does not solve itself.' } }] }
]
`)
if (kind === 'person') write(`${C}people/${id}.js`, `// ${title}. order: place in lists and in the dice (keep new people at the end, so old seeds stay the same).
export default {
  id: '${id}', order: ${next()}, name: '${title}', born: 1350, sex: 'f', op: 10, // op: [20, 40] lets the dice decide
  // model: a close-up in public/assets/mdl (margaret, philip, john, ackerman, steward, joanna, noble), dressed by look
  model: 'joanna', // portrait: '${id}' needs public/assets/ui/${id}.webp, 256 x 302
  look: { eye: 'grey', hair: '#5b4330', brow: 'eyebrow006', gown: '#2a3f3a', gownSheen: '#6a9a88', mantle: '#2a2030', mantleSheen: '#8a6aa0', weave: .3 },
  role: 'A new face at court' // or per ruler: { philip: 'Your aunt', john: 'Your great-aunt' }
}
`)
if (kind === 'place') {
  const order = readdirSync(C + 'places').length + 1
  write(`${C}places/${id}/place.js`, `// ${title}: when you can go, who you can talk to and what you can look at. The 3D side is in scene.js.
export default {
  id: '${id}', order: ${order}, name: '${title}', sub: 'A quiet morning', sound: 'map',
  open: s => s.lands.burgundy.own,
  state: s => ({ rain: s.season % 2 ? .8 : .3 }), // passed to enter() in scene.js
  people: {
    guard: { name: 'A guard', button: 'Talk to the guard', says: s => s.lands.burgundy.unrest > 40 ? ['They throw things, my lord. Mostly turnips.', { authority: 1 }] : ['Nothing to report. I have been hoping for a dragon.', { unrest: { burgundy: -2 } }] }
  },
  things: { cloth: { button: 'Look at the clothes' } } // the key, or fact: 'key', is a fact in content/facts
}
`)
  write(`${C}places/${id}/scene.js`, `// ${title} in 3D. Ground, walls, light, people and walking are all here; make it a real place from this.
import * as THREE from 'three/webgpu'
import { texture, uv, color, normalMap, positionWorld } from 'three/tsl'
import { bag, breathe, clear } from '../../../engine/assets.js'
import { Q } from '../../../engine/device.js'
import { Builder, rnd } from '../../../kits/build.js'
import { loadFolk } from '../../../kits/folk.js'
import { walkable, crowded } from '../../../kits/walk.js'

export default async function place({ canvas }) {
  const use = bag(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 300), random = rnd(1384)
  const [stone, tile, wood, cobble, make] = await Promise.all([use.pbr('medieval_blocks_05'), use.pbr('clay_roof_tiles_02'), use.pbr('medieval_wood'), use.pbr('cobblestone_floor_04'), loadFolk(use, ['guard', 'craft', 'woman'])])
  scene.background = new THREE.Color('#a9bdd0'); scene.fog = new THREE.Fog('#a9bdd0', 40, 160)
  const mat = (t, rep, tint, u = uv()) => { const m = new THREE.MeshStandardNodeMaterial({ roughness: .95 }); m.colorNode = texture(t.map, u.mul(rep)).rgb.mul(color(tint)); m.normalNode = normalMap(texture(t.normalMap, u.mul(rep))); return m }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), mat(cobble, .36, '#c8c0b4', positionWorld.xz)); ground.receiveShadow = true; scene.add(ground)

  // walls and roofs, all in metres; solid() is what you cannot walk through
  const b = new Builder()
  for (const s of [-1, 1]) { b.at(s * 14, 0, 0, s * -Math.PI / 2).solid(40, 8, 0, -4); b.box('stone', 40, 7, 8, 0, 0, -4); for (let i = 0; i < 7; i++) b.window(1.2, 2.4, (i - 3) * 5, 1.4, .02); b.at(s * 18, 0, 0).slab('tile', 8, 4, 40, 0, 7, 0) } // the ridge of a slab runs along z
  b.at(0, 0, 20, Math.PI).solid(28, 8, 0, -4); b.box('stone', 28, 10, 8, 0, 0, -4); b.window(3, 5, 0, 0, .02, { mull: 0, bar: false, glass: 'wood' })
  await breathe(); b.meshes({ stone: mat(stone, .45, '#d9cdb6'), tile: mat(tile, .34, '#a87a64'), wood: mat(wood, .5, '#8a6a4c'), glass: new THREE.MeshStandardNodeMaterial({ color: '#1a2524', roughness: .2 }) }, scene)

  const sun = new THREE.DirectionalLight('#ffe0b8', 4); sun.position.set(-24, 34, -20); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 100 }); sun.shadow.normalBias = .03
  scene.add(sun, new THREE.HemisphereLight('#bcd0e6', '#6b5a46', 1.2))

  // where you stand, where it ends, and who is there
  const world = walkable({ camera, solids: b.solids, bounds: (x, z) => Math.abs(x) > 24 || z < -26 || z > 19, start: { x: 0, z: -18, yaw: Math.PI, pitch: .06 } }), crowd = crowded({ world, make, scene, random })
  crowd.meet('guard', 'guard', 2.4, 9, Math.PI); for (let i = 0; i < Q.crowd / 4; i++) { crowd.wander(i % 2 ? 'woman' : 'craft', (random() - .5) * 18, (random() - .5) * 24); await breathe() }
  const things = { cloth: { x: -7, z: 4, r: 4 } }
  return {
    scene, camera, me: world.me, look: { tone: 'agx', gain: 1.2, contrast: 1.15, vignette: .45 },
    resize(w, h) { camera.fov = w < h ? 74 : 60 }, enter() { world.enter(canvas()) }, exit() { world.exit() }, dispose() { world.exit(); clear(scene); use.empty() },
    near: () => crowd.near(things), faceTo(id) { world.face(crowd.cast[id].o.position) }, update(dt, t) { world.update(dt, t); crowd.update(dt) }
  }
}
`)
  // a stand-in until \`npm run still\` makes the real one
  if (!existsSync(`public/assets/still/${id}.webp`)) copyFileSync('public/assets/still/map.webp', `public/assets/still/${id}.webp`)
  console.log(`then: npm run dev, open lab.html?p=${id}, and npm run still ${id} for its loading picture`)
}
console.log('check it with: npm test')
