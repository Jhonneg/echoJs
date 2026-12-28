// Today's cockpit with its dashboard lowered and the glass cleared.
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { airframe, airframeLights, cockpitView, hullFragment, hullVertex, modelAirframe, routeLayout } from '../../scenes/starsector/cockpit'
import { createFlight } from '../../scenes/starsector/flight'
import { createResonance, drawResonance, RESONANCE } from '../../scenes/starsector/resonance'
import { createRouteMap, drawRouteMap } from '../../scenes/starsector/routeMap'

/** How far the dashboard drops, in half screen heights. */
const DROP = .15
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

export function createGlass(region: number) {
  const flight = createFlight(), map = createRouteMap(), resonance = createResonance()
  flight.region = flight.visibleRegion = map.region = map.ring = region; map.ship = region + .35
  return { flight, map, resonance }
}
export type Glass = ReturnType<typeof createGlass>
/** A made-up minute of a song for the still pictures: verse, build, drop, chorus. */
export function poseGlass({ flight, resonance: r }: Glass, charge: number, field: number) {
  flight.charge = charge; if (charge) flight.phase = 'charge'
  for (let i = 0; i < RESONANCE.samples; i++) {
    const t = i / RESONANCE.samples, loud = t < .3 ? .3 : t < .52 ? .42 : field
    r.field[i] = loud + .05 * Math.sin(i * .11) + .03 * Math.sin(i * .37)
    r.pressure[i] = t > .34 && t < .52 ? (t - .34) / .18 * .9 : t > .86 ? charge * (t - .86) / .14 : 0
  }
  r.rupture[Math.floor(RESONANCE.samples * .52)] = 1; r.head = RESONANCE.samples - 1; r.shown = 1
}
export function drawGlass(canvas: HTMLCanvasElement, width: number, height: number, { flight, map, resonance }: Glass) {
  const dpr = Math.min(1.5, devicePixelRatio), c = canvas.getContext('2d')!
  canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr); c.scale(dpr, dpr)
  const scale = Math.min(height, width * .79), w = Math.min(width * .12, height * .22)
  c.save(); c.translate(width * .5, height * .452)
  drawResonance(c, resonance, -width * .285, -height * .405, w, w * .3, Math.max(9, scale * .014)); c.restore()
  const centre = 1 - 2 * cockpitView.mapCenter
  c.translate(width * .5, height * (.5 - drop(centre) / 2)); drawRouteMap(c, routeLayout(width, height), map, flight)
}
