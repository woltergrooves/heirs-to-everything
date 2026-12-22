// Close-up people: materials by mesh name, expressions, gaze, blinking, breathing.
import * as THREE from 'three/webgpu'
import { texture, uv, vec3, vec4, float, mix, positionLocal, mx_noise_float, normalMap, bumpMap, smoothstep, uniform, color, normalView, positionViewDirection, dot, pow, positionWorld, sin } from 'three/tsl'
import { bag } from '../engine/assets.js'
import { Q } from '../engine/device.js'

const P = THREE.MeshPhysicalNodeMaterial
// half-drop repeat of six-petalled roses inside a pointed lattice, as woven silk
export const woven = u => {
  const v = vec3(u.x, u.y.add(u.x.floor().mod(2).mul(.5)), 0), c = v.fract().sub(.5), r = vec3(c.x, c.y, 0).length(), a = c.y.atan(c.x)
  const rose = smoothstep(.025, -.025, r.sub(a.mul(6).cos().mul(.05).add(.2))).mul(smoothstep(.055, .08, r)), eye = smoothstep(.045, .025, r)
  const k = c.x.abs().add(c.y.abs().mul(.62)), ogee = smoothstep(.028, .008, k.sub(.42).abs()).mul(.7)
  return rose.add(eye).add(ogee).clamp(0, 1)
}
export async function dress(def, use) {
  const flat = { srgb: true, repeat: false, flipY: false }, model = def.model
  const m = {}
  const skin = await use.tex(`tex/${model}_skin`, { ...flat, max: Q.skin })
  const s = m.skin = new THREE.MeshSSSNodeMaterial()
  const base = texture(skin), fine = mx_noise_float(positionLocal.mul(900)).mul(.5).add(mx_noise_float(positionLocal.mul(2300)).mul(.35))
  s.colorNode = base.rgb.mul(vec3(...(def.tone || [1, .96, .93])))
  s.roughnessNode = float(.47).add(mx_noise_float(positionLocal.mul(160)).mul(.05)).add(fine.mul(.05))
  s.normalNode = bumpMap(fine, .0007)
  s.specularIntensity = .55; s.sheen = .25; s.sheenRoughness = .55; s.sheenColor = new THREE.Color(.55, .32, .24)
  s.thicknessColorNode = vec3(.85, .16, .07).mul(.06); s.thicknessDistortionNode = float(.35); s.thicknessAmbientNode = float(.0); s.thicknessAttenuationNode = float(.55); s.thicknessPowerNode = float(3.5); s.thicknessScaleNode = float(2.2)
  const e = m.eye = new P({ roughness: .12, clearcoat: 1, clearcoatRoughness: .03 }); const et = texture(await use.tex('tex/eye_' + (def.eye || 'grey'), { ...flat, max: 512 })); e.colorNode = et.rgb.mul(vec3(.95, .93, .9)); e.envMapIntensity = 1.3
  const b = m.brows = new P({ roughness: .8, transparent: true, depthWrite: false }); const bt = texture(await use.tex('tex/' + (def.brow || 'eyebrow006'), flat)); b.colorNode = color(def.hair || '#4a3423'); b.opacityNode = bt.a.mul(def.browAlpha ?? .8)
  const l = m.lashes = new P({ roughness: .7, transparent: true, depthWrite: false, side: THREE.DoubleSide }); l.colorNode = color('#1a120d'); l.opacityNode = texture(await use.tex('tex/lash', flat)).a.mul(def.lash ?? .85)
  const [lin, vel, jac] = await Promise.all(['rough_linen', 'velour_velvet', 'quatrefoil_jacquard_fabric'].map(use.relief)) // only their relief is used
  const cloth = (c, o = {}) => { const M = new P({ roughness: o.rough ?? .85, side: THREE.DoubleSide, sheen: o.sheen ?? .4, sheenRoughness: .5 }); M.sheenColor = new THREE.Color(o.sheenColor || c); M.colorNode = color(c).mul(o.vary === false ? 1 : float(.92).add(mx_noise_float(positionLocal.mul(22)).mul(.12))); if (o.set) M.normalNode = normalMap(texture(o.set.normalMap, uv().mul(o.rep || 3)), float(o.ns ?? .6)); return M }
  m.veil = cloth(def.veil || '#efe8da', { set: lin, rep: 5, ns: .5, rough: .9, sheen: .15 })
  m.gown = cloth(def.gown || '#6d1220', { set: vel, rep: 2, sheen: 1, rough: .75, sheenColor: def.gownSheen || '#c2485a' })
  // brocade: gold quatrefoils woven into the cloak
  const c = m.mantle = cloth(def.mantle || '#132a4a', { set: jac, rep: 2.4, sheen: .7, rough: .7, sheenColor: def.mantleSheen || '#4a78b8' })
  { const g = woven(uv().mul(vec3(9, 7, 0).xy)); c.colorNode = mix(color(def.mantle || '#132a4a').mul(float(.85).add(mx_noise_float(positionLocal.mul(20)).mul(.2))), color('#a8792e'), g.mul(def.weave ?? .55)); c.metalnessNode = g.mul(.45); c.roughnessNode = float(.75).sub(g.mul(.3)) }
  m.gold = new P({ color: '#c9953a', metalness: 1, roughness: .32 }); m.silver = new P({ color: '#c8c8c4', metalness: 1, roughness: .35 })
  m.pearl = new P({ color: '#efe6da', roughness: .18, clearcoat: .8, sheen: .5 })
  m.fur = cloth(def.fur || '#5a3d28', { rough: 1, sheen: 1, sheenColor: '#a87e58' }); { const n = mx_noise_float(positionLocal.mul(vec3(520, 170, 520))).mul(.6).add(mx_noise_float(positionLocal.mul(vec3(190, 60, 190))).mul(.6)); m.fur.colorNode = color(def.fur || '#4a3222').mul(n.mul(.9).add(.8)); m.fur.normalNode = bumpMap(n, .012) }
  m.ermine = cloth('#e9e2d4', { rough: 1, sheen: .8, sheenColor: '#ffffff', vary: false })
  { const v0 = uv().mul(vec3(2, 1.5, 0).xy), v = vec3(v0.x, v0.y.add(v0.x.floor().mul(.5)), 0), cell = v.fract().sub(.5), spot = smoothstep(.17, .1, vec3(cell.x.mul(2.6), cell.y.mul(1.2), 0).length()); m.ermine.colorNode = mix(color('#e6dece'), color('#15100c'), spot.mul(.92)); m.ermine.normalNode = bumpMap(mx_noise_float(positionLocal.mul(700)), .003) }
  m.hair = cloth(def.hair || '#4a3423', { rough: .5, sheen: .8 }); m.hair.normalNode = bumpMap(mx_noise_float(positionLocal.mul(vec3(900, 60, 900))), .003)
  m.wool = cloth(def.wool || '#4b3b2b', { set: lin, rep: 4, rough: .95, sheen: .5 }); m.leather = new P({ color: '#3a2418', roughness: .55 })
  if (def.strands) { const st = texture(await use.tex('tex/' + def.strands, flat)); const h = m.strands = new P({ roughness: .55, side: THREE.DoubleSide, sheen: .6, alphaTest: .35 }); h.colorNode = st.rgb.mul(color(def.hair || '#7a5a3a')).mul(1.6); h.opacityNode = st.a; h.sheenColor = new THREE.Color('#a07c50') }
  m.steel = new P({ color: '#8d9096', metalness: 1, roughness: .38 })
  return m
}
// def is a face from content/faces.js: { model, look }. look.kin (0 to 1) is how much of the family nose someone has
export async function human({ model, look }) {
  const use = bag(), def = { ...look, model }; let g, mats
  try { [g, mats] = await Promise.all([use.glb(model), dress(def, use)]) } catch (e) { use.empty(); throw e }
  const root = g.scene.clone(true), morphs = [], eyes = []
  root.traverse(o => {
    if (!o.isMesh) return
    const n = o.material.name.replace(/\.\d+$/, ''); o.material = mats[n] || mats.wool
    o.castShadow = !['lashes', 'brows', 'eye'].includes(n); o.receiveShadow = !['lashes', 'brows'].includes(n); o.frustumCulled = false
    if (n === 'lashes' || n === 'brows') o.renderOrder = 2
    if (o.morphTargetInfluences) { o.morphTargetInfluences.fill(0); morphs.push(o) }
  })
  root.traverse(o => { if (/^eye[LR]/.test(o.name) && !eyes.includes(o) && !/^eye[LR]/.test(o.parent.name)) eyes.push(o) })
  const face = { target: {}, now: {}, gaze: new THREE.Vector2(), g: new THREE.Vector2(), next: 1.5, blink: 0, talk: 0, t: Math.random() * 9 }
  const head = new THREE.Group(); head.add(root)
  const set = (k, v) => { for (const m of morphs) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = v } }
  set('kin', look.kin || 0)
  return {
    root: head, mats, eyes, eyeY: eyes.reduce((y, e) => y + e.position.y / eyes.length, 0),
    dispose() { for (const m of Object.values(mats)) m.dispose(); use.empty() },
    mood(m) { face.target = { calm: {}, warm: { smile: .75 }, stern: { frown: .8 }, sad: { sad: .9 }, surprised: { surprise: .8 }, sly: { smile: .45, frown: .25 }, angry: { frown: 1, open: .05 } }[m] || {} },
    speak(s) { face.talk = s }, look(x, y) { face.gaze.set(x, y) },
    update(dt) {
      face.t += dt; const t = face.t
      for (const k of ['smile', 'frown', 'sad', 'surprise', 'open']) { let v = face.target[k] || 0; if (k === 'open' && face.talk > 0) v += Math.max(0, Math.sin(t * 11) * .5 + Math.sin(t * 17.3) * .4 + .1) * .75; face.now[k] = THREE.MathUtils.damp(face.now[k] || 0, v, k === 'open' ? 18 : 4, dt); set(k, face.now[k]) }
      if (face.talk > 0) { face.talk -= dt; set('purse', Math.max(0, Math.sin(t * 7.1)) * .35) } else set('purse', 0)
      face.next -= dt; if (face.next < 0) { face.blink = 1; face.next = 1.8 + Math.random() * 4.2 }
      if (face.blink > 0) { face.blink = Math.max(0, face.blink - dt * 6.5); set('blink', Math.sin((1 - face.blink) * Math.PI)) }
      const jx = Math.sin(t * .7) * .02 + Math.sin(t * 1.9) * .012; face.g.x = THREE.MathUtils.damp(face.g.x, face.gaze.x + jx, 9, dt); face.g.y = THREE.MathUtils.damp(face.g.y, face.gaze.y, 9, dt)
      for (const e of eyes) e.rotation.set(-face.g.y, face.g.x, 0)
      head.rotation.set(Math.sin(t * .43) * .012 + (face.talk > 0 ? Math.sin(t * 3.1) * .012 : 0), Math.sin(t * .31) * .035 + face.g.x * .12, Math.sin(t * .27) * .012); head.position.y = Math.sin(t * 1.25) * .0016
    }
  }
}
