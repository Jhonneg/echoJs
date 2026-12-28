// Today's cockpit with its dashboard lowered, the glass cleared, and the bobblehead.
import { BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RoundedBoxGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type Color } from './three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { airframe, airframeLights, cockpitView, hullFragment, hullVertex, modelAirframe, routeLayout } from '../../scenes/starsector/cockpit'
import { createFlight } from '../../scenes/starsector/flight'
import { createResonance, drawResonance, RESONANCE } from '../../scenes/starsector/resonance'
import { createRouteMap, drawRouteMap } from '../../scenes/starsector/routeMap'

/** How far the dashboard drops, in half screen heights. */
export const DROP = .15
const drop = (y: number) => y - DROP * Math.max(0, Math.min(1, (-.02 - y) / .30))
const lowered = hullVertex.replace('vec4 view=modelViewMatrix', `local.y-=${DROP}*clamp((-.02-local.y)/.30,0.,1.);\n  vec4 view=modelViewMatrix`)
// The reflections and lamps are painted where the dashboard used to be.
const repainted = hullFragment.replace('vec2 p=vec2(abs(local.x),local.y);', `vec2 p=vec2(abs(local.x),local.y+${DROP}*smoothstep(-.02,-.40,local.y));`)

export async function hull(halfHeight: number, uniforms: ShaderMaterial['uniforms']) {
  const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/starsector/cockpit.glb`)
  const { position, color } = (scene.getObjectByName('cockpit-hull') as Mesh).geometry.attributes, index = (scene.getObjectByName('cockpit-hull') as Mesh).geometry.index
  const data = modelAirframe(position, color, index?.array ?? Array.from({ length: position.count }, (_, i) => i), airframeLights(airframe()))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(data.positions, 3)); geometry.setAttribute('finish', new BufferAttribute(data.finishes, 4))
  const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader: lowered, fragmentShader: repainted, side: DoubleSide }))
  mesh.scale.set(halfHeight, halfHeight, 1); mesh.frustumCulled = false
  return mesh
}

export type Glass = { region: number, charge: number, field: number }
export function drawGlass(canvas: HTMLCanvasElement, width: number, height: number, glass: Glass) {
  const dpr = Math.min(1.5, devicePixelRatio), c = canvas.getContext('2d')!
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); c.scale(dpr, dpr)
  const s = createFlight(), map = createRouteMap(), r = createResonance()
  s.region = s.visibleRegion = map.region = map.ring = glass.region; map.ship = glass.region + .35; s.charge = glass.charge
  if (glass.charge) s.phase = 'charge'
  // A made-up minute of a song: verse, build, drop, chorus.
  for (let i = 0; i < RESONANCE.samples; i++) {
    const t = i / RESONANCE.samples, loud = t < .3 ? .3 : t < .52 ? .42 : glass.field
    r.field[i] = loud + .05 * Math.sin(i * .11) + .03 * Math.sin(i * .37)
    r.pressure[i] = t > .34 && t < .52 ? (t - .34) / .18 * .9 : t > .86 ? glass.charge * (t - .86) / .14 : 0
  }
  r.rupture[Math.floor(RESONANCE.samples * .52)] = 1; r.head = RESONANCE.samples - 1; r.shown = 1
  const scale = Math.min(height, width * .79), w = Math.min(width * .12, height * .22)
  c.save(); c.translate(width * .5, height * .452)
  drawResonance(c, r, -width * .285, -height * .405, w, w * .3, Math.max(9, scale * .014)); c.restore()
  const centre = 1 - 2 * cockpitView.mapCenter
  c.translate(width * .5, height * (.5 - drop(centre) / 2)); drawRouteMap(c, routeLayout(width, height), map, s)
}

/** An astronaut on a spring. `nod` leans the head, in radians. */
export function bobblehead(key: Color, fill: Color, nod: number) {
  const doll = new Group(), head = new Group(), body = new Group()
  const white = new MeshStandardMaterial({ color: 0xd9dbe2, roughness: .42 }), dark = new MeshStandardMaterial({ color: 0x262c3d, roughness: .5, metalness: .3 })
  const gold = new MeshPhysicalMaterial({ color: 0xe08a1e, roughness: .12, metalness: .85, clearcoat: 1, clearcoatRoughness: .05, emissive: 0x3a1602 })
  const orange = new MeshStandardMaterial({ color: 0xe4571b, roughness: .5 }), steel = new MeshStandardMaterial({ color: 0x9fb0c8, roughness: .28, metalness: .9 })
  const cyan = new MeshBasicMaterial({ color: 0x55e9ff }), shine = new MeshBasicMaterial({ color: 0xfff2d6, transparent: true, opacity: .75 })
  const add = (to: Group, g: BufferGeometry, m: Mesh['material'], x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); to.add(o); return o }
  // Stand, legs, body with a backpack, arms with one hand raised.
  add(body, new CylinderGeometry(.62, .70, .13, 48), dark, 0, .065); add(body, new TorusGeometry(.645, .022, 10, 60), cyan, 0, .12, 0, Math.PI / 2)
  for (const x of [-1, 1]) {
    add(body, new CapsuleGeometry(.155, .22, 8, 20), white, x * .19, .40); add(body, new RoundedBoxGeometry(.30, .17, .42, 4, .07), dark, x * .20, .21, .05)
    add(body, new TorusGeometry(.158, .028, 8, 28), orange, x * .19, .40, 0, Math.PI / 2)
  }
  add(body, new RoundedBoxGeometry(.74, .66, .50, 6, .2), white, 0, .86); add(body, new RoundedBoxGeometry(.62, .62, .26, 4, .09), steel, 0, .92, -.32)
  add(body, new RoundedBoxGeometry(.34, .20, .08, 3, .03), dark, 0, .86, .25); add(body, new SphereGeometry(.032, 12, 12), cyan, -.09, .86, .295); add(body, new SphereGeometry(.032, 12, 12), orange, .0, .86, .295); add(body, new SphereGeometry(.032, 12, 12), new MeshBasicMaterial({ color: 0xffc765 }), .09, .86, .295)
  add(body, new CapsuleGeometry(.115, .30, 8, 18), white, -.46, .82, .06, .3, 0, -.42); add(body, new SphereGeometry(.13, 20, 16), dark, -.555, .60, .13)
  add(body, new CapsuleGeometry(.115, .28, 8, 18), white, .50, 1.03, .06, 0, 0, -.95); add(body, new CapsuleGeometry(.105, .22, 8, 18), white, .69, 1.29, .10, .2, 0, .12); add(body, new SphereGeometry(.13, 20, 16), dark, .67, 1.49, .13)
  add(body, new TorusGeometry(.117, .026, 8, 24), orange, .69, 1.36, .10, Math.PI / 2 + .2)
  const coil = Array.from({ length: 90 }, (_, i) => { const t = i / 89, a = t * Math.PI * 9; return new Vector3(Math.cos(a) * .12, 1.16 + t * .30, Math.sin(a) * .12) })
  add(body, new TubeGeometry(new CatmullRomCurve3(coil), 180, .02, 8), steel)
  // The head is far too big, as it should be.
  add(head, new SphereGeometry(.66, 56, 40), white, 0, .62).scale.set(1, .94, .96)
  add(head, new SphereGeometry(.56, 56, 40), gold, 0, .63, .185).scale.set(1, .80, .93)
  const rim = add(head, new TorusGeometry(.49, .055, 14, 72), dark, 0, .63, .40); rim.scale.set(1.04, .84, 1)
  for (const x of [-1, 1]) { add(head, new CylinderGeometry(.17, .17, .10, 32), orange, x * .665, .60, 0, 0, 0, Math.PI / 2); add(head, new CylinderGeometry(.09, .09, .14, 24), dark, x * .68, .60, 0, 0, 0, Math.PI / 2) }
  add(head, new CylinderGeometry(.013, .013, .26, 10), steel, .43, 1.20, -.05, 0, 0, -.25); add(head, new SphereGeometry(.045, 16, 12), cyan, .465, 1.335, -.05)
  add(head, new CircleGeometry(.085, 28), shine, -.21, .83, .655, -.45, -.38).scale.set(1.5, .7, 1)
  add(body, new CircleGeometry(1.05, 48), new MeshBasicMaterial({ color: 0x02040a, transparent: true, opacity: .45, depthWrite: false }), .12, -.01, 0, -Math.PI / 2)
  head.position.y = 1.42; head.rotation.set(nod, -.10, .10)
  doll.add(body, head)
  const sun = new DirectionalLight(key, 3.1), back = new DirectionalLight(fill, 1.7), lamp = new DirectionalLight(0x59dcff, .7)
  sun.position.set(-3, 3, 1.2); back.position.set(3, 1.5, -3); lamp.position.set(0, -3, 2)
  const lights = new Group(); lights.add(sun, back, lamp, new HemisphereLight(0x8fa6e0, 0x141a30, 1.15))
  return { doll, lights }
}
