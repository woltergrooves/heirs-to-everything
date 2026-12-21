// The living map: real relief, sea, seasons, towns that grow, banners, armies, ships.
import * as THREE from 'three/webgpu'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { texture, uv, vec2, vec3, vec4, float, color, mix, smoothstep, uniform, normalMap, mx_noise_float, mx_fractal_noise_float, positionWorld, positionLocal, time, sin, cos, normalWorld, instanceIndex, hash, attribute, cameraPosition, normalize, dot, pow } from 'three/tsl'
import { track, A } from './assets.js'
import { Q } from './stage.js'
import { TOWNS, ARMS } from './geo.js'

const U = .1            // one world unit is 10 km
const EX = .00085 * 1.9 // metres to units, relief exaggerated so hills read from above
export async function createMap() {
  const meta = await track(fetch(A + 'map/meta.json').then(r => r.json()))
  const tl = new THREE.TextureLoader(), load = (n, srgb) => track(tl.loadAsync(A + 'map/' + n)).then(t => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 12; return t })
  const himg = track((async () => { const b = await (await fetch(A + 'map/height.png')).blob(); return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) })())
  const [cT, nT, mT, bmp] = await Promise.all([load('color.webp', true), load('normal.webp'), load('mask.webp'), himg])
  const cv = new OffscreenCanvas(meta.gw, meta.gh), cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0); const px = cx.getImageData(0, 0, meta.gw, meta.gh).data
  const W = meta.kmw * U, H = meta.kmh * U
  const metres = (i, j) => { i = Math.min(meta.gw - 1, Math.max(0, i)); j = Math.min(meta.gh - 1, Math.max(0, j)); const k = (j * meta.gw + i) * 4; return (px[k] * 256 + px[k + 1]) / 65535 * meta.hrange + meta.hmin }
  const lift = m => m < 0 ? m * .012 : .02 + m * EX * (1 - Math.min(.35, m / 9000))
  const heightAt = (x, z) => { const i = (x / W + .5) * meta.gw - .5, j = (z / H + .5) * meta.gh - .5, a = Math.floor(i), b = Math.floor(j), f = i - a, g = j - b; return lift((metres(a, b) * (1 - f) + metres(a + 1, b) * f) * (1 - g) + (metres(a, b + 1) * (1 - f) + metres(a + 1, b + 1) * f) * g) }
  const at = (lon, lat) => { const x = ((lon - meta.w) / (meta.e - meta.w) - .5) * W, z = (.5 - (lat - meta.s) / (meta.n - meta.s)) * H; return new THREE.Vector3(x, Math.max(.02, heightAt(x, z)), z) }

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .2, 260)
  const haze = new THREE.Color('#b9c3c8'); scene.background = haze; scene.fog = new THREE.Fog(haze, 46, 150)
  const snow = uniform(0), gold = uniform(0), spring = uniform(0), dusk = uniform(0)

  // land
  const nx = Math.round(420 * (Q.grid || 1)), ny = Math.round(nx * H / W), g = new THREE.PlaneGeometry(W, H, nx, ny); g.rotateX(-Math.PI / 2)
  { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i))); g.computeVertexNormals() }
  const m = new THREE.MeshStandardNodeMaterial({ roughness: .95 }); const mask = texture(mT), forest = mask.r, water = mask.g
  { const d = mx_noise_float(positionWorld.xz.mul(9)).mul(.5).add(mx_noise_float(positionWorld.xz.mul(31)).mul(.35)); const fine = mx_noise_float(positionWorld.xz.mul(74)), furrow = sin(positionWorld.x.mul(mx_noise_float(positionWorld.xz.mul(1.7)).mul(30).add(120)).add(positionWorld.z.mul(90))).mul(.5).add(.5)
    let c = texture(cT).rgb; c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .78).mul(vec3(1.0, .99, 1.04)); c = c.mul(float(1.25).add(d.mul(.34)).add(fine.mul(.16)).add(furrow.sub(.5).mul(.14).mul(forest.oneMinus())))
    c = mix(c, vec3(.035, .07, .085), smoothstep(.35, .8, water))
    c = mix(c, c.mul(vec3(1.32, .92, .5)), gold.mul(forest.mul(.85).add(.25))); c = mix(c, c.mul(vec3(.92, 1.16, .86)), spring)
    const s = smoothstep(.16, -.12, mask.b.add(d.mul(.34)).add(fine.mul(.12)).sub(snow.mul(.60))).mul(smoothstep(.5, .1, water)).mul(float(1).sub(forest.mul(.5))).mul(furrow.mul(.25).add(.72)); c = mix(c, mix(c, vec3(.42, .38, .33), .45), snow.mul(.8)); c = mix(c, vec3(.66, .70, .78), s)
    m.colorNode = c; m.normalNode = normalMap(texture(nT), float(1.35)); m.roughnessNode = mix(float(.95), float(.35), water.mul(smoothstep(.4, .9, water))) }
  const land = new THREE.Mesh(g, m); land.receiveShadow = true; land.castShadow = true; scene.add(land)

  // sea: slow swell, glitter, foam along the coast
  { const sg = new THREE.PlaneGeometry(W * 3, H * 3, 1, 1); sg.rotateX(-Math.PI / 2)
    const s = new THREE.MeshPhysicalNodeMaterial({ roughness: .22, transparent: true }), p = positionWorld.xz
    const uvs = vec2(p.x.div(W).add(.5), float(.5).sub(p.y.div(H))), inside = smoothstep(.0, .004, uvs.x).mul(smoothstep(1, .996, uvs.x)).mul(smoothstep(0, .004, uvs.y)).mul(smoothstep(1, .996, uvs.y))
    const shore = texture(mT, uvs.clamp(.001, .999)).b.mul(inside), n1 = mx_noise_float(vec3(p.mul(1.6), time.mul(.16))), n2 = mx_noise_float(vec3(p.mul(5.2), time.mul(.32))), n3 = mx_noise_float(vec3(p.mul(17), time.mul(.6)))
    const foam = smoothstep(.62, .9, sin(shore.mul(26).sub(time.mul(.55)).add(n2.mul(2.2))).mul(.5).add(.5)).mul(smoothstep(.12, .5, shore)).mul(smoothstep(.75, .45, shore)).mul(.4).mul(n3.mul(.5).add(.7))
    s.colorNode = mix(mix(color('#10303f'), color('#1b4a55'), n1.mul(.35).add(.4)), color('#4e7f7c'), smoothstep(.02, .55, shore)).add(foam)
    s.normalNode = normalize(vec3(n1.mul(.05).add(n2.mul(.07)).add(n3.mul(.05)), n2.mul(.05).add(n3.mul(.06)).sub(n1.mul(.04)), 1)); s.opacityNode = mix(float(.98), float(.80), smoothstep(.35, .62, shore))
    const sea = new THREE.Mesh(sg, s); sea.position.y = -.004; sea.receiveShadow = true; scene.add(sea) }

  const sun = new THREE.DirectionalLight('#ffe2b8', 3.6); sun.position.set(-30, 34, 18); scene.add(sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 5, far: 110 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03
  const hemi = new THREE.HemisphereLight('#a9c1dc', '#5d5340', 1.15); scene.add(hemi)

  // clouds: soft sheets that drift over the land, thinner when you come close
  const near = uniform(0), cloudMat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false })
  { const p = positionWorld.xz, d = mx_fractal_noise_float(vec3(p.mul(.12).add(vec2(time.mul(.006), time.mul(.0025))), time.mul(.006)), 4, 2.1, .52), e = mx_fractal_noise_float(vec3(p.mul(.36).add(vec2(time.mul(.012), 0)), 3), 3, 2, .5); const a = smoothstep(.2, .78, d.add(e.mul(.34)))
    cloudMat.colorNode = mix(vec3(.62, .66, .72), vec3(1, .97, .92), smoothstep(.1, .7, a)); cloudMat.opacityNode = a.mul(.42).mul(near.oneMinus()) }
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.2, H * 2.2), cloudMat); clouds.rotation.x = -Math.PI / 2; clouds.position.y = 5.2; clouds.renderOrder = 5; if (Q.bloom !== false) scene.add(clouds)

  // towns: little houses, church, walls; more of them as a town grows
  const mBox = (w, h, d, y = 0) => { const b = new THREE.BoxGeometry(w, h, d); b.translate(0, y + h / 2, 0); return b }
  const roof = (w, h, d, y) => { const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]), e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); e.translate(0, y, -d / 2); return e }
  const paint = (g, c) => { const n = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g; const k = new THREE.Color(c), a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); return n }
  const house = mergeGeometries([paint(mBox(.05, .045, .075), '#a89a82'), paint(roof(.062, .045, .085, .045), '#6e4636')])
  const church = mergeGeometries([paint(mBox(.075, .09, .17), '#b9ad97'), paint(roof(.09, .07, .18, .09), '#4a5560'), paint(mBox(.06, .2, .06).translate(0, 0, .1), '#bdb19b'), paint(new THREE.ConeGeometry(.045, .16, 8).translate(0, .28, .1), '#46525e')])
  const tower = mergeGeometries([paint(new THREE.CylinderGeometry(.022, .026, .1, 8).translate(0, .05, 0), '#a89c86'), paint(new THREE.ConeGeometry(.03, .045, 8).translate(0, .12, 0), '#5a4638')])
  const wall = paint(mBox(1, .055, .018), '#a89c86')
  const tm = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .9 }); { const s = smoothstep(.3, .8, normalWorld.y).mul(snow).mul(.85); const hv = hash(instanceIndex); tm.colorNode = mix(attribute('color').mul(mix(vec3(1.25, 1.2, 1.15), vec3(2.1, 1.9, 1.6), hv)), vec3(.85, .88, .93), s) }
  const inst = (g, n) => { const o = new THREE.InstancedMesh(g, tm, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.count = 0; scene.add(o); return o }
  const I = { house: inst(house, 2600), church: inst(church, 120), tower: inst(tower, 500), wall: inst(wall, 500) }
  const M = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), sc = new THREE.Vector3(), v = new THREE.Vector3()
  const put = (o, x, y, z, r, sx = 1, sy = 1, sz = 1) => { if (o.count >= o.instanceMatrix.count) return; qt.setFromAxisAngle(up, r); M.compose(v.set(x, y, z), qt, sc.set(sx, sy, sz)); o.setMatrixAt(o.count++, M) }
  const rnd = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6d2b79f5 | 0, ((s ^ s >>> 14) >>> 0) / 4294967296)
  const towns = {}
  for (const [id, t] of Object.entries(TOWNS)) { const p = at(t.lon, t.lat); towns[id] = { ...t, id, pos: p, r: .16 + t.tier * .075 } }
  function build(levels = {}) {
    for (const o of Object.values(I)) o.count = 0
    for (const [k, t] of Object.entries(towns)) {
      const s = 1.5, lv = levels[k] || 0, r0 = t.r * s * (1 + lv * .06), R = rnd(k.length * 977 + k.charCodeAt(0) * 131 + k.charCodeAt(1)), n = 18 + t.tier * 22 + lv * 12
      for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r0 * .84, x = t.pos.x + Math.cos(a) * d, z = t.pos.z + Math.sin(a) * d; if (d < .07 * s) continue; put(I.house, x, heightAt(x, z) - .004, z, a + (R() > .5 ? 1.57 : 0) + R() * .3, s * (.65 + R() * .45), s * (.65 + R() * .6), s * (.8 + R() * .5)) }
      put(I.church, t.pos.x, heightAt(t.pos.x, t.pos.z) - .004, t.pos.z, 1.2 + R(), s * (.8 + t.tier * .1), s * (.8 + t.tier * .13), s * (.8 + t.tier * .1)); if (t.tier + lv > 3) put(I.church, t.pos.x + r0 * .5, heightAt(t.pos.x + r0 * .5, t.pos.z - r0 * .3), t.pos.z - r0 * .3, .4, s * .8, s * .8, s * .8)
      if (t.tier > 1 || lv > 1) { const k2 = 9 + t.tier; for (let i = 0; i < k2; i++) { const a = i / k2 * 6.283, b = (i + 1) / k2 * 6.283, x = t.pos.x + Math.cos(a) * r0, z = t.pos.z + Math.sin(a) * r0, x2 = t.pos.x + Math.cos(b) * r0, z2 = t.pos.z + Math.sin(b) * r0; put(I.tower, x, heightAt(x, z) - .01, z, 0, s, s, s); put(I.wall, (x + x2) / 2, heightAt((x + x2) / 2, (z + z2) / 2) - .012, (z + z2) / 2, -Math.atan2(z2 - z, x2 - x), Math.hypot(x2 - x, z2 - z), s, s) } }
    }
    for (const o of Object.values(I)) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere() }
  }
  build()
  // woods: real trees near the camera's favourite lands
  { const cone = mergeGeometries([paint(new THREE.IcosahedronGeometry(.036, 0).scale(1, 1.2, 1).translate(0, .04, 0), '#7f9458')]); const tmat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 1 }); const h = hash(instanceIndex); tmat.colorNode = mix(mix(attribute('color').mul(h.mul(.55).add(.62)), vec3(.42, .2, .05).mul(h.mul(.8).add(.6)), gold.mul(.8)), vec3(.75, .79, .84), snow.mul(.62).mul(smoothstep(.0, .8, normalWorld.y)))
    const mc = new OffscreenCanvas(mT.image.width, mT.image.height), mcx = mc.getContext('2d', { willReadFrequently: true }); mcx.drawImage(mT.image, 0, 0); const md = mcx.getImageData(0, 0, mc.width, mc.height).data
    const N = Math.round(30000 * (Q.grid || 1)), o = new THREE.InstancedMesh(cone, tmat, N), R = rnd(77); o.count = 0; let tries = 0
    while (o.count < N && tries++ < N * 9) { const x = (R() - .5) * W, z = (R() - .5) * H, i = Math.floor((x / W + .5) * mc.width), j = Math.floor((z / H + .5) * mc.height), k = (j * mc.width + i) * 4; if (md[k] / 255 < .45 + R() * .5 || md[k + 1] > 60) continue; const s = .75 + R() * .7; put(o, x, heightAt(x, z) - .01, z, R() * 6, s, s * (.8 + R() * .5), s) } o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; scene.add(o) }

  // banners over seats, waving
  const flags = new Map(), flagGeo = new THREE.PlaneGeometry(.34, .24, 12, 1); flagGeo.translate(.17, 0, 0)
  const pole = new THREE.CylinderGeometry(.008, .008, .62, 6); pole.translate(0, .31, 0); const poleM = new THREE.MeshStandardNodeMaterial({ color: '#4a3626' })
  const armTex = new Map(); const arms = k => { if (armTex.has(k)) return armTex.get(k); const [a, b, c] = ARMS[k] || ARMS.other, q = new OffscreenCanvas(128, 90), x = q.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 128, 90)
    if (k === 'you') { const fl = (x0, y0) => { x.fillStyle = '#1b3a86'; x.fillRect(x0, y0, 64, 45); x.fillStyle = '#e0b640'; for (const [i, j] of [[16, 13], [48, 13], [32, 31]]) { x.beginPath(); x.ellipse(x0 + i, y0 + j, 3, 7, 0, 0, 7); x.fill(); x.fillRect(x0 + i - 7, y0 + j + 1, 14, 2.5) } for (let i = 0; i < 28; i++) { x.fillStyle = i % 2 ? '#e8e4da' : '#a3222a'; const p = i / 28 * 218; const [u, w] = p < 64 ? [p, 0] : p < 109 ? [60, p - 64] : p < 173 ? [173 - p - 4, 41] : [0, 218 - p - 6]; x.fillRect(x0 + u, y0 + w, 8, 4.5) } }, bn = (x0, y0) => { x.save(); x.beginPath(); x.rect(x0, y0, 64, 45); x.clip(); for (let i = -4; i < 10; i++) { x.fillStyle = i % 2 ? '#e0b640' : '#1b3a86'; x.beginPath(); x.moveTo(x0 + i * 13, y0 + 45); x.lineTo(x0 + i * 13 + 13, y0 + 45); x.lineTo(x0 + i * 13 + 58, y0); x.lineTo(x0 + i * 13 + 45, y0); x.fill() } x.strokeStyle = '#a3222a'; x.lineWidth = 8; x.strokeRect(x0, y0, 64, 45); x.restore() }; fl(0, 0); bn(64, 0); bn(0, 45); fl(64, 45) }
    else { x.fillStyle = b; if (k === 'france') for (const [i, j] of [[34, 26], [94, 26], [64, 62]]) { x.beginPath(); x.ellipse(i, j, 6, 15, 0, 0, 7); x.fill(); x.fillRect(i - 14, j + 3, 28, 5) } else if (k === 'rebel') { x.beginPath(); x.moveTo(64, 16); x.bezierCurveTo(96, 20, 92, 60, 64, 76); x.bezierCurveTo(36, 60, 32, 20, 64, 16); x.fill() } else { x.beginPath(); x.moveTo(38, 74); x.bezierCurveTo(30, 40, 44, 14, 74, 16); x.bezierCurveTo(98, 20, 92, 40, 80, 44); x.bezierCurveTo(96, 54, 92, 74, 84, 76); x.fill() } x.fillStyle = c; x.fillRect(0, 0, 128, 5); x.fillRect(0, 85, 128, 5) }
    const t = new THREE.CanvasTexture(q); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const fm = new THREE.MeshStandardNodeMaterial({ map: t, side: THREE.DoubleSide, roughness: .85 }); const w = sin(time.mul(4.2).sub(positionLocal.x.mul(19)).add(positionWorld.x.mul(3))); fm.positionNode = positionLocal.add(vec3(0, w.mul(positionLocal.x).mul(.035), w.mul(positionLocal.x).mul(.17))); armTex.set(k, fm); return fm }
  const mkFlag = (k, s = 1) => { const g = new THREE.Group(), f = new THREE.Mesh(flagGeo, arms(k)); f.position.y = .5; g.add(new THREE.Mesh(pole, poleM), f); g.scale.setScalar(s); g.userData.f = f; return g }
  function banner(id, k) { const t = towns[id]; if (!t) return; let g = flags.get(id); if (!g) { g = mkFlag(k, 1.25); g.position.copy(t.pos); g.position.y += .30 + t.tier * .05; scene.add(g); flags.set(id, g) } g.userData.f.material = arms(k) }

  // armies and ships
  const armies = new Map(); const man = mergeGeometries([paint(new THREE.CapsuleGeometry(.011, .024, 3, 6).translate(0, .024, 0), '#5c4a3a'), paint(new THREE.SphereGeometry(.009, 7, 5).translate(0, .05, 0), '#a7a9ac'), paint(new THREE.CylinderGeometry(.0015, .0015, .11, 4).translate(.014, .055, 0), '#6a5138')])
  function army(id, k, town, off = [.55, .35], n = 60) { let a = armies.get(id); if (!town) { if (a) { scene.remove(a.g); armies.delete(id) } return } const p = towns[town].pos.clone().add(new THREE.Vector3(off[0], 0, off[1])); if (!a) { const g = new THREE.Group(), o = new THREE.InstancedMesh(man, tm, 90); o.castShadow = true; for (let i = 0; i < 90; i++) { M.makeScale(1.5, 1.5, 1.5); M.setPosition((i % 15 - 7) * .05 + Math.sin(i * 7) * .008, 0, (Math.floor(i / 15) - 3) * .062); o.setMatrixAt(i, M) } const f = mkFlag(k, 1); f.position.set(0, 0, .22); g.add(o, f); g.position.copy(p); scene.add(g); a = { g, o }; armies.set(id, a) } a.o.count = Math.min(90, n); a.to = p }
  const sail = new THREE.MeshStandardNodeMaterial({ color: '#e6dcc4', side: THREE.DoubleSide, roughness: .9 }), hullM = new THREE.MeshStandardNodeMaterial({ color: '#4a3322', roughness: .85 }); const ships = []
  { const hg = new THREE.SphereGeometry(.09, 12, 8, 0, 6.283, 1.45, 1.7); hg.scale(1, .62, .42); const sg = new THREE.PlaneGeometry(.12, .12, 6, 6), p = sg.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .03 * Math.cos(p.getX(i) * 13) * Math.cos(p.getY(i) * 13)); sg.computeVertexNormals()
    const lanes = [[[2.6, 51.55], [3.0, 51.9], [3.6, 52.3], [2.4, 52.2]], [[1.3, 51.3], [2.3, 51.42], [3.05, 51.42], [2.2, 51.3]], [[1.75, 51.8], [2.6, 52.6], [3.4, 53.1], [2.2, 53.0]], [[2.9, 51.42], [3.25, 51.62], [2.7, 51.75], [2.2, 51.5]]]
    for (const l of lanes) for (let k = 0; k < 2; k++) { const s = new THREE.Group(), h = new THREE.Mesh(hg, hullM), a = new THREE.Mesh(sg, sail), mm = new THREE.Mesh(new THREE.CylinderGeometry(.004, .005, .22, 5), poleM); mm.position.y = .1; a.position.set(.01, .13, 0); a.rotation.y = Math.PI / 2; h.castShadow = a.castShadow = true; s.add(h, a, mm); s.scale.setScalar(1.25); scene.add(s); ships.push({ s, c: new THREE.CatmullRomCurve3(l.map(q => { const p = at(...q); p.y = .01; return p }), true), t: k * .5 + Math.random() * .2 }) } }
  // smoke over a town in trouble
  const smoke = new Map(), smk = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); { const u = uv(), n = mx_fractal_noise_float(vec3(u.mul(vec2(3, 2)).sub(vec2(0, time.mul(.35))), time.mul(.12)), 3); const w = u.y.mul(.28).add(.1), a = smoothstep(w, w.mul(.2), u.x.sub(.5).add(n.mul(.12).mul(u.y)).abs()).mul(smoothstep(0, .12, u.y)).mul(u.y.oneMinus()); smk.colorNode = vec3(.13, .12, .11).add(n.mul(.05)); smk.opacityNode = a.mul(n.mul(.5).add(.75)).mul(.85) }
  function trouble(id, on) { let s = smoke.get(id); if (on && !s) { s = new THREE.Group(); for (const [dx, dz, k] of [[-.1, .05, 1], [.14, -.08, .8]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.7 * k, 1.3 * k), smk); q.position.set(dx, .6 * k, dz); q.renderOrder = 4; s.add(q) } s.position.copy(towns[id].pos); scene.add(s); smoke.set(id, s) } if (s) s.visible = !!on }

  const ctl = new MapControls(camera, document.createElement('div')); ctl.enableDamping = true; ctl.dampingFactor = .07; ctl.minDistance = 4.2; ctl.maxDistance = 58; ctl.minPolarAngle = .12; ctl.maxPolarAngle = 1.18; ctl.zoomSpeed = .9; ctl.screenSpacePanning = false
  const SEAS = { spring: [0, 0, 1], summer: [0, .12, .2], autumn: [0, .95, 0], winter: [.85, .2, 0] }; let want = SEAS.winter, fly = null, tall = false
  const api = {
    scene, camera, ctl, towns, look: { bloom: .1, threshold: 1, vignette: .45, sat: 1.18, warm: [1.04, 1.0, .95], tone: 'agx', gain: 1.25, contrast: 1.22 },
    build, banner, army, trouble, at,
    bind(el) { ctl.disconnect(); ctl.connect(el) },
    resize(w, h) { tall = w < h; camera.fov = tall ? 42 : 32 },
    season(s) { want = SEAS[s] || want },
    snapSeason() { [snow.value, gold.value, spring.value] = want },
    focus(id, dist = 9, instant) { const t = towns[id]; if (!t) return; const p = t.pos, a = { t: p.clone(), d: dist * (tall ? 1.25 : 1) }; if (instant) { ctl.target.copy(a.t); camera.position.set(p.x, p.y + a.d * .72, p.z + a.d * .69); ctl.update(); fly = null } else { fly = { from: ctl.target.clone(), to: a.t, d0: camera.position.distanceTo(ctl.target), d1: a.d, k: 0 } } },
    enter() { ctl.enabled = true }, exit() { ctl.enabled = false },
    update(dt, t) {
      [snow, gold, spring].forEach((u, i) => { u.value = THREE.MathUtils.damp(u.value, want[i], 1.6, dt) })
      if (fly) { fly.k = Math.min(1, fly.k + dt / 1.5); const e = fly.k < .5 ? 4 * fly.k ** 3 : 1 - (-2 * fly.k + 2) ** 3 / 2; const dir = camera.position.clone().sub(ctl.target).normalize(); dir.lerp(new THREE.Vector3(0, .72, .69), e * .25).normalize(); ctl.target.lerpVectors(fly.from, fly.to, e); camera.position.copy(ctl.target).addScaledVector(dir, fly.d0 + (fly.d1 - fly.d0) * e + Math.sin(e * Math.PI) * 2.5); if (fly.k >= 1) fly = null }
      ctl.target.x = THREE.MathUtils.clamp(ctl.target.x, -W * .44, W * .44); ctl.target.z = THREE.MathUtils.clamp(ctl.target.z, -H * .44, H * .44); ctl.target.y = Math.max(0, heightAt(ctl.target.x, ctl.target.z)); ctl.update()
      const d = camera.position.distanceTo(ctl.target); near.value = THREE.MathUtils.clamp((16 - d) / 9, 0, 1); scene.fog.near = d * 1.6 + 6; scene.fog.far = d * 4 + 60
      const e = Math.min(30, d * .9 + 4); if (Math.abs(sun.shadow.camera.right - e) > 1.5) { Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e }); sun.shadow.camera.updateProjectionMatrix() } sun.target.position.copy(ctl.target); sun.position.copy(ctl.target).add(v.set(-30, 34, 18))
      for (const s of ships) { s.t = (s.t + dt * .0045) % 1; const p = s.c.getPointAt(s.t), n = s.c.getTangentAt(s.t); s.s.position.copy(p); s.s.position.y = .015 + Math.sin(t * 1.3 + s.t * 40) * .008; s.s.rotation.set(Math.sin(t + s.t * 30) * .05, Math.atan2(-n.z, n.x), Math.sin(t * 1.2 + s.t * 20) * .05) }
      for (const a of armies.values()) if (a.to) { const p = a.g.position; p.x = THREE.MathUtils.damp(p.x, a.to.x, 1.2, dt); p.z = THREE.MathUtils.damp(p.z, a.to.z, 1.2, dt); p.y = Math.max(.02, heightAt(p.x, p.z)) }
      for (const s of smoke.values()) if (s.visible) for (const q of s.children) q.quaternion.setFromEuler(new THREE.Euler(0, Math.atan2(camera.position.x - s.position.x, camera.position.z - s.position.z), 0))
      const fr = Math.atan2(camera.position.x - ctl.target.x, camera.position.z - ctl.target.z); for (const f of flags.values()) f.rotation.y = fr
    },
    project(id) { const t = towns[id]; v.copy(t.pos); v.y += .3 + t.tier * .06; const d = camera.position.distanceTo(v); v.project(camera); return { x: v.x, y: v.y, z: v.z, d } }
  }
  api.season('winter'); api.snapSeason()
  for (const [k, t] of Object.entries(TOWNS)) if (t.tier > 1 || ['cambrai', 'calais', 'dole', 'nevers', 'mons'].includes(k)) banner(k, ['burgundy', 'comte', 'nevers', 'artois', 'flanders'].includes(t.land) ? (k === 'ghent' ? 'rebel' : 'you') : ARMS[t.land] ? t.land : 'other')
  api.focus('bruges', 26, true)
  return api
}
