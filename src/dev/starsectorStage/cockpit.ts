// Today's cockpit for the test page, lit by a place the app doesn't know yet.
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, ShaderMaterial } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { asteroidField, rockFragment, rockVertex } from '../../scenes/starsector/asteroids'
import { airframe, airframeLights, cockpitView, hullFragment, hullVertex, modelAirframe, routeLayout } from '../../scenes/starsector/cockpit'
import type { Flight } from '../../scenes/starsector/flight'
import { projectHud } from '../../scenes/starsector/hud'
import type { Resonance } from '../../scenes/starsector/resonance'
import { createRouteMap } from '../../scenes/starsector/routeMap'

export const fov = 58
const halfHeight = Math.tan((fov * Math.PI) / 360)
type Uniforms = ShaderMaterial['uniforms']

/** Swap one piece of today's shader, and fail loudly if the app has changed it. */
export function swap(shader: string, theirs: string, ours: string) {
  if (shader.split(theirs).length !== 2) throw Error('The app shader no longer has exactly one ' + theirs)
  return shader.replace(theirs, ours)
}

export function rocks(uniforms: Uniforms, theirLight: string, light: string) {
  const field = asteroidField(), geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(field.positions, 3))
  geometry.setAttribute('placement', new BufferAttribute(field.placements, 4))
  const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader: rockVertex, fragmentShader: swap(rockFragment, theirLight, light) }))
  mesh.frustumCulled = false
  return mesh
}

export async function hull(uniforms: Uniforms, theirLight: string, light: string) {
  const { scene } = await new GLTFLoader().loadAsync('/models/starsector/cockpit.glb')
  const { attributes, index } = (scene.getObjectByName('cockpit-hull') as Mesh).geometry
  const order = index?.array ?? Array.from({ length: attributes.position.count }, (_, i) => i)
  const data = modelAirframe(attributes.position, attributes.color, order, airframeLights(airframe()))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(data.positions, 3))
  geometry.setAttribute('finish', new BufferAttribute(data.finishes, 4))
  const mesh = new Mesh(geometry, new ShaderMaterial({ uniforms, vertexShader: swap(hullVertex, theirLight, light), fragmentShader: hullFragment, side: DoubleSide }))
  mesh.scale.set(halfHeight, halfHeight, 1)
  mesh.frustumCulled = false
  return mesh
}

const map = createRouteMap()
export function instruments(canvas: HTMLCanvasElement, width: number, height: number, s: Flight, resonance: Resonance, place: number) {
  const region = s.visibleRegion
  s.visibleRegion = place
  projectHud(canvas, width, height, s, false, map, resonance)
  s.visibleRegion = region
  // The map only knows four places, so leave its screen empty.
  const c = canvas.getContext('2d')!, { rx } = routeLayout(width, height), half = height * 0.066, scale = canvas.width / width
  c.setTransform(scale, 0, 0, scale, 0, 0)
  c.clearRect(width / 2 - rx * 1.45, height * cockpitView.mapCenter - half, rx * 2.9, half * 2)
}
