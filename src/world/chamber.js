// A candle-lit room for conversations, face to face.
import * as THREE from 'three/webgpu'
import { texture, uv, vec3, float, color, mix, mx_noise_float, positionWorld, positionLocal, time, sin, smoothstep, normalMap, uniform } from 'three/tsl'
import { person, woven } from './people.js'
import { pbr, glb } from './assets.js'
import { Q } from './stage.js'
export const CAST = {
  margaret: { name: 'margaret', eye: 'grey', hair: '#5b4330', brow: 'eyebrow006', veil: '#efe7d8', gown: '#5e0f1c', mantle: '#14294a' },
  philip: { name: 'philip', eye: 'brown', hair: '#6b4a30', brow: 'eyebrow010', strands: 'bob02', gown: '#0f0f12', gownSheen: '#5a5a70', mantle: '#4a0d14', mantleSheen: '#b84a50', wool: '#1a1a20' },
  john: { name: 'john', eye: 'brown', hair: '#5a4030', brow: 'eyebrow010', strands: 'bob02', gown: '#1f3a2a', gownSheen: '#5a9a70', mantle: '#23262e', mantleSheen: '#7a86a0', wool: '#5c1018' },
  ackerman: { name: 'ackerman', eye: 'blue', hair: '#6a5a48', brow: 'eyebrow010', gown: '#4a4a40', gownSheen: '#8a8a78', wool: '#6a3a22', weave: 0 },
  steward: { name: 'steward', eye: 'grey', hair: '#a09a90', brow: 'eyebrow010', gown: '#22201e', gownSheen: '#6a625a', mantle: '#2c2a28', mantleSheen: '#8a8078', wool: '#141414', weave: 0 },
  joanna: { name: 'joanna', eye: 'blue', hair: '#a8a098', brow: 'eyebrow006', gown: '#15161c', gownSheen: '#5a6078', mantle: '#101014', mantleSheen: '#5a5a70', weave: .12 },
  noble: { name: 'noble', eye: 'grey', hair: '#3a2a20', brow: 'eyebrow010', strands: 'bob02', gown: '#2a3f6a', gownSheen: '#7a98d0', wool: '#1f2a44', mantle: '#3a2a14', mantleSheen: '#a08050', weave: .3 }
}
export async function createChamber() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#050403')
  const camera = new THREE.PerspectiveCamera(24, 1, .05, 30)
  const env = new THREE.Scene(); { // small warm light box for reflections in eyes, gold and skin
    const box = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m) }
    env.background = new THREE.Color('#0b0806'); box('#9fb6d8', 5, 4, 2, 1.5, 1.6, 2.6); box('#ffb060', 7, -3.5, .8, 2.5, .8, .8); box('#ffb060', 4, -3, 1.2, 3.2, .4, .4); box('#3a2414', 1.2, 0, 0, -5, 8, 4)
  }
  const [stone, wood, jac, candle] = await Promise.all([pbr('medieval_blocks_05'), pbr('medieval_wood'), pbr('quatrefoil_jacquard_fabric'), glb('brass_candleholders')])
  const std = (s, rep, c, o = {}) => { const m = new THREE.MeshStandardNodeMaterial({ roughness: 1, ...o }); const u = uv().mul(vec3(...rep, 0).xy); m.colorNode = texture(s.map, u).rgb.mul(color(c)); m.normalNode = normalMap(texture(s.normalMap, u)); m.roughnessNode = texture(s.arm, u).g; return m }
  const add = (g, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.receiveShadow = true; scene.add(o); return o }
  add(new THREE.PlaneGeometry(9, 5), std(stone, [4, 2.2], '#8b7a66'), 0, .8, -2.6)
  // wall hanging with woven gold flowers on dark red
  { const g = new THREE.PlaneGeometry(3.4, 3.2, 120, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(x * 9) * .035 + Math.sin(x * 23 + 1) * .012) } g.computeVertexNormals()
    const m = new THREE.MeshPhysicalNodeMaterial({ roughness: .8, sheen: .6, side: THREE.DoubleSide }); const pat = woven(uv().mul(vec3(13, 10, 0).xy)); m.colorNode = mix(color('#3f0a12'), color('#a9782c'), pat.mul(.75)).mul(float(.8).add(mx_noise_float(positionLocal.mul(6)).mul(.25))); m.metalnessNode = pat.mul(.35); m.sheenColor = new THREE.Color('#8a2a34'); add(g, m, .1, .9, -2.35) }
  { const post = std(wood, [.4, 3], '#6a4a32'); for (const x of [-1.9, 2.05]) add(new THREE.BoxGeometry(.22, 4, .22), post, x, .8, -2.2); add(new THREE.BoxGeometry(6, .24, .26), post, 0, 1.85, -2.2) }
  // table edge in front
  add(new THREE.BoxGeometry(3, .06, .9), std(wood, [3, 1], '#5d3d26'), 0, .02, .95)
  const flames = [], fm = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  { const u = uv(), y = u.y, x = u.x.sub(.5).add(sin(time.mul(7).add(positionWorld.x.mul(40))).mul(y).mul(.05)); const w = float(.23).mul(y.oneMinus().pow(.7)).mul(smoothstep(0, .22, y).mul(.75).add(.25)); const core = smoothstep(w, w.mul(.35), x.abs()); fm.colorNode = mix(vec3(1.0, .33, .05), vec3(1, .83, .5), core.mul(y.oneMinus().add(.3))).mul(core).mul(6) }
  const wax = new THREE.MeshPhysicalNodeMaterial({ color: '#e8d6b0', roughness: .5, emissive: '#7a4412', emissiveIntensity: .35 })
  const mkCandle = (x, y, z, h) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.012, .013, h, 14), wax); c.position.set(x, y + h / 2, z); scene.add(c); const f = new THREE.Mesh(new THREE.PlaneGeometry(.03, .06), fm); f.position.set(x, y + h + .028, z); scene.add(f); flames.push(f) }
  { const src = candle.scene; const b = new THREE.Box3().setFromObject(src), k = .34 / (b.max.y - b.min.y); src.scale.setScalar(k); src.position.set(-.56, .05 - b.min.y * k, .34); const brass = new THREE.MeshPhysicalNodeMaterial({ color: '#b98a3c', metalness: 1, roughness: .34, envMapIntensity: 1.3 }), tallow = new THREE.MeshPhysicalNodeMaterial({ color: '#e8d6b0', roughness: .5, emissive: '#7a4412', emissiveIntensity: .3 }); src.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material = /candle(?!holder)|wax|wick/i.test(o.material.name) ? tallow : brass } }); scene.add(src) }
  mkCandle(-1.35, .62, -1.5, .2); mkCandle(-1.5, .56, -1.55, .16); mkCandle(1.35, .7, -1.9, .18); mkCandle(1.5, .63, -1.8, .13)
  const key = new THREE.SpotLight('#ffb878', 5.2, 6, .55, .8, 2); key.position.set(-1.15, 1.18, 1.35); key.target.position.set(0, .62, .02); key.castShadow = true; key.shadow.mapSize.set(Q.shadow, Q.shadow); key.shadow.camera.near = .4; key.shadow.camera.far = 4; key.shadow.radius = 3; key.shadow.bias = -.0004; key.shadow.normalBias = .004; scene.add(key, key.target)
  const win = new THREE.SpotLight('#b4c8ea', 4.2, 8, .7, 1, 2); win.position.set(1.5, 1.1, 1.0); win.target.position.set(0, .6, 0); scene.add(win, win.target)
  const rim = new THREE.SpotLight('#ffcf98', 6, 6, .6, 1, 2); rim.position.set(-.9, 1.4, -1.4); rim.target.position.set(0, .65, 0); scene.add(rim, rim.target)
  const back = new THREE.PointLight('#ff9a48', 2.2, 5, 2); back.position.set(-1.3, .95, -1.5); scene.add(back)
  const back2 = new THREE.PointLight('#ff9a48', 1.8, 5, 2); back2.position.set(1.4, 1, -1.75); scene.add(back2)
  scene.add(new THREE.HemisphereLight('#6b7690', '#2a180c', .35))
  const alt = { anthony: { gown: '#3a1218', gownSheen: '#a05058', wool: '#2a2a30', mantle: '#1c2a20', mantleSheen: '#6a9a78' }, girl: { gown: '#1d3a34', gownSheen: '#5a9a88', mantle: '#3a1a2c', mantleSheen: '#a8587c' }, grandson: { gown: '#17171c', wool: '#101014', mantle: '#2a1a3a', mantleSheen: '#7a5aa8' } }
  const cast = {}; let who = null, w = 1, h = 1, envDone = false
  const api = {
    scene, camera, look: { bloom: .35, threshold: .85, radius: .7, vignette: .55, sat: 1.05 }, cast,
    frame() { const portrait = w / h < 1; const y = who ? who.eyeY : .69; camera.fov = portrait ? 27 : 22; const d = portrait ? 1.62 : 1.5; const side = w >= 640 && w / h > 1.15 ? -.215 * 2 * d * Math.tan(camera.fov * Math.PI / 360) * w / h : 0; camera.position.set(side * .92, y + .02, d); camera.userData.ox = 0; api.aim = new THREE.Vector3(side, y - (portrait ? .17 : .07), 0) },
    resize(a, b) { w = a; h = b; api.frame() },
    init(renderer) { const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromScene(env, .02).texture; scene.environmentIntensity = .42 },
    async enter({ name = 'margaret', mood = 'calm', as } = {}) { const def = { ...CAST[name], ...(alt[as] || {}) }; if (alt[as]) name = as; if (!cast[name]) { cast[name] = await person(def); let y = 0; cast[name].eyes.forEach(e => y += e.position.y / cast[name].eyes.length); cast[name].eyeY = y; scene.add(cast[name].root) } for (const k in cast) cast[k].root.visible = k === name; who = cast[name]; who.mood(mood); api.frame(); api.who = who },
    update(dt, t) { const f = 1 + Math.sin(t * 9.1) * .03 + Math.sin(t * 23.7) * .025 + Math.sin(t * 5.3) * .03; key.intensity = 5.2 * f; back.intensity = 2.2 * (2 - f); who?.update(dt); camera.position.x += (Math.sin(t * .21) * .012 - (camera.userData.ox || 0)); camera.userData.ox = Math.sin(t * .21) * .012; camera.lookAt(api.aim); for (const m of flames) m.quaternion.copy(camera.quaternion) }
  }
  return api
}
