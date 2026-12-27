import { BufferGeometry, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearMipmapLinearFilter, Mesh, PlaneGeometry, PerspectiveCamera, Points, Vector2, type IUniform, type Object3D, type ShaderMaterial, type Texture } from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { GraphicsQuality } from '../../engine/quality'
import { createBillboards } from './billboards'
import { createDragon } from './dragon'
import { CAR_LENGTH, FLIGHTS, MAX_GROUPS, TRAINS, breath, playLevel, restLevel, trainAt } from './idle'
import { glowOf, rollRadius, ROLL_SECONDS, type CityMusic } from './music'
import { DOES, cityUniforms, facadeMaterial, neonMaterial, rainMaterial, roofShader, skyMaterial, structureMaterial, trafficMaterial, trainMaterial } from './materials'
import { rainStreaks, RAIN_COUNT } from './rain'
import { leanFrom, viewFor } from './view'

const behaviour = (group: string) => group.startsWith('STRIP') ? DOES.edge : group.startsWith('HALO') ? DOES.halo : group === 'RING' ? DOES.comet : group === 'ZZZ' ? DOES.sleep : group === 'TWK' ? DOES.mast : group === 'DRAGON' ? DOES.dragon : DOES.plain
const mix = (a: number, b: number, k: number) => a + (b - a) * k

const ROOF = { width: 80, front: 6, back: 23.5 }
const REFLECTION: Record<GraphicsQuality, { scale: number, most: number }> = { low: { scale: .4, most: 640 }, standard: { scale: .6, most: 1280 }, high: { scale: .8, most: 1920 } }

/** Builds the live city from its model file. The loader keeps the files; dispose() frees what this made. */
export function createCity(model: Object3D, person: Object3D, quality: GraphicsQuality) {
  const group = new Group(), clock = { value: 0 }, behind: IUniform<Texture | null> = { value: null }, shared = cityUniforms(), { mist } = shared
  const materials: ShaderMaterial[] = [], geometries: BufferGeometry[] = []
  const source = (name: string) => { const mesh = model.getObjectByName(name); if (!(mesh instanceof Mesh)) throw new Error(`The city model has no ${name}`); return mesh as Mesh<BufferGeometry> }
  const put = (from: Mesh<BufferGeometry>, mesh: Mesh) => {
    from.updateWorldMatrix(true, false); mesh.matrixAutoUpdate = false; mesh.matrix.copy(from.matrixWorld); mesh.name = `city-${from.name}`; mesh.frustumCulled = false; group.add(mesh)
  }
  const show = (from: Mesh<BufferGeometry>, material: ShaderMaterial) => { put(from, new Mesh(from.geometry, material)); materials.push(material) }

  show(source('facades'), facadeMaterial(shared))
  show(source('trim'), structureMaterial(shared, [.022, .026, .05], .6))
  show(source('props'), structureMaterial(shared, [.012, .013, .02], .8, 1))
  const lights = (name: string, shell = false) => {
    const mesh = source(name), names = (mesh.userData.groups ?? mesh.geometry.userData.groups) as string[], levels = new Float32Array(MAX_GROUPS), does = new Float32Array(MAX_GROUPS)
    names.forEach((n, i) => { levels[i] = restLevel(n); does[i] = behaviour(n) })
    show(mesh, neonMaterial(clock, shared, levels, does, shell))
    return { names, levels }
  }
  const groups = [lights('neon'), lights('dragon'), lights('shell', true)]
  const billboards = createBillboards(source('screens'), mist, quality)
  put(source('screens'), billboards.mesh)
  const rear = new Vector2()
  show(source('trains'), trainMaterial(mist, rear, new Vector2(TRAINS[0].cars * CAR_LENGTH, TRAINS[1].cars * CAR_LENGTH)))

  // The person under the umbrella.
  const coat = structureMaterial(shared, [.012, .013, .02], .5), figure = person.clone()
  materials.push(coat); figure.traverse(part => { if (part instanceof Mesh) part.material = coat }); group.add(figure)

  const sky = skyMaterial(mist), whole = new BufferGeometry()
  whole.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const dome = new Mesh(whole, sky); dome.frustumCulled = false; dome.renderOrder = 5; materials.push(sky); geometries.push(whole); group.add(dome)

  const drops = new InstancedBufferGeometry()
  drops.setAttribute('position', new Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); drops.setIndex([0, 1, 2, 0, 2, 3])
  const streaks = rainStreaks(RAIN_COUNT[quality]); drops.setAttribute('streak', new InstancedBufferAttribute(streaks, 4)); drops.instanceCount = streaks.length / 4
  const rainLook = rainMaterial(clock, behind), rain = new Mesh(drops, rainLook)
  rain.frustumCulled = false; rain.renderOrder = 6; materials.push(rainLook); geometries.push(drops); group.add(rain)

  const lamps = new BufferGeometry(), trafficLook = trafficMaterial(clock)
  lamps.setAttribute('position', new Float32BufferAttribute(FLIGHTS.flatMap(([x, y, away]) => [x, y, -away, x, y, -away]), 3))
  lamps.setAttribute('flight', new Float32BufferAttribute(FLIGHTS.flatMap(([, , , speed, ahead]) => [speed, ahead, 0, 0, speed, ahead, 1, 0]), 4))
  const traffic = new Points(lamps, trafficLook); traffic.frustumCulled = false; traffic.renderOrder = 6; materials.push(trafficLook); geometries.push(lamps); group.add(traffic)

  const slab = new PlaneGeometry(ROOF.width, ROOF.front + ROOF.back), roof = new Reflector(slab, { shader: roofShader, textureWidth: 1, textureHeight: 1, multisample: quality === 'low' ? 0 : 2, clipBias: .003 })
  roof.name = 'city-roof'; roof.rotation.x = -Math.PI / 2; roof.position.z = (ROOF.front - ROOF.back) / 2; roof.renderOrder = 4; geometries.push(slab); group.add(roof)
  const wet = roof.material as ShaderMaterial, mirror = roof.getRenderTarget()
  wet.uniforms.dragonLights = shared.dragonLights; wet.uniforms.signLit = shared.signLit
  // Rough concrete reads smaller copies of the mirror picture.
  mirror.texture.generateMipmaps = true; mirror.texture.minFilter = LinearMipmapLinearFilter
  const reflect = roof.onBeforeRender
  roof.onBeforeRender = (...pass) => { const raining = rain.visible; rain.visible = false; reflect.apply(roof, pass); rain.visible = raining }

  let drawn: { width: number, height: number, camera: PerspectiveCamera | null } = { width: 0, height: 0, camera: null }, facing = viewFor(16 / 9)
  let dragon: ReturnType<typeof createDragon> | undefined
  return {
    group,
    /** Give the city its flying dragon (dragon.glb). Until then the one in the sign sleeps through every drop. */
    welcome(model: Object3D) { dragon ??= createDragon(model, shared); group.add(dragon.group) },
    /** Fit the view to the window. Sizes are in drawn pixels. */
    fit(camera: PerspectiveCamera, width: number, height: number) {
      if (width === drawn.width && height === drawn.height && camera === drawn.camera) return
      drawn = { width, height, camera }
      const aspect = width / height, view = facing = viewFor(aspect), rad = Math.PI / 180
      camera.fov = view.fov; camera.aspect = aspect; camera.zoom = 1; camera.near = .3; camera.far = 3000; camera.updateProjectionMatrix()
      figure.position.set(view.figureX, 0, view.figureZ)
      const { scale, most } = REFLECTION[quality], k = Math.min(scale, most / Math.max(width, height)), w = Math.max(64, Math.round(width * k)), h = Math.max(64, Math.round(height * k))
      mirror.setSize(w, h); wet.uniforms.texel.value.set(1 / w, 1 / h)
      trafficLook.uniforms.size.value = Math.max(3, height / 900 * 5)
      const tall = Math.tan(view.fov / 2 * rad)
      rainLook.uniforms.spread.value = tall * aspect * 1.15; rainLook.uniforms.turn.value = view.yaw * rad
      rainLook.uniforms.screen.value.set(2 * tall / height, 0, 1 / width, 1 / height)
    },
    /** Stand where the mouse leads; `at` runs from -1 to 1 each way. */
    lean(camera: PerspectiveCamera, at: { x: number, y: number }) {
      const spot = leanFrom(facing, at); camera.position.set(spot.x, spot.y, spot.z); camera.rotation.set(spot.pitch, spot.turn, 0, 'YXZ')
    },
    /** Move everything that moves without music. `still` holds it all, without rain. `glow` is the last frame's blurred picture. */
    rest(seconds: number, still: boolean, glow: Texture) {
      behind.value = glow
      clock.value = seconds; wet.uniforms.clock.value = seconds; wet.uniforms.wet.value = still ? 0 : 1; rain.visible = !still
      rear.set(trainAt(0, seconds), trainAt(1, seconds))
    },
    /** Light the city for this moment of the music. A song at rest leaves it exactly as `rest` alone does. */
    play(m: CityMusic, seconds: number, still: boolean) {
      const flight = dragon?.fly(still ? Infinity : m.flight, still ? 0 : m.build, seconds), empty = !!flight?.flying, sign = flight?.sign ?? 1
      const { playing, build, drop, section } = m, roll = m.rollPower * glowOf(m.rollAge, .5), loud = section * .28 + drop * .3
      const kick = (age: number, fade: number) => Math.max(m.kickPowers[0] * glowOf(m.kickAges[0] - age, fade), m.kickPowers[1] * glowOf(m.kickAges[1] - age, fade))
      for (const { names, levels } of groups) names.forEach((n, i) => {
        let level = mix(restLevel(n), playLevel(n), playing)
        if (/^LAIN\d$/.test(n)) level += 1.7 * kick(Number(n[4]) * .065, .17) + .5 * roll
        else if (n === 'LAINF') level += .8 * kick(0, .25)
        else if (n === 'BIDU') level += .35 * build + .5 * roll
        else if (n === 'DRAGON') level *= breath(seconds) * sign
        else if (n === 'ZZZ') level *= flight?.asleep ?? 1
        // The empty frame dims, after a short stutter as the dragon tears loose.
        else if (n === 'FRAME' && empty && sign < .5) level *= .45 + (m.flight < .5 && Math.sin(m.flight * 40) > 0 ? .5 : 0)
        levels[i] = level
      })
      shared.signLit.value = sign
      mist.value = wet.uniforms.mist.value = 1 - .2 * build + .2 * drop
      shared.wake.value = (.62 + loud) * (1 - .45 * build); shared.wide.value = (.47 + loud) * (1 - .35 * build)
      shared.playing.value = playing; shared.loud.value = section; shared.melody.value.set(m.melody)
      shared.climb.value = m.climb; shared.climbPower.value = Math.min(1, build * 4)
      shared.hatRoom.value = m.hats * 17 % 46; shared.hatMast.value = m.hats % 5; shared.hatPower.value = 1.5 * m.hat; shared.ringStep.value = m.ringStep % 2
      const strong = 1 + .5 * drop
      shared.kicks.value.set(Math.min(99, m.kickAges[0]), m.kickPowers[0] * strong, Math.min(99, m.kickAges[1]), m.kickPowers[1] * strong)
      shared.shimmer.value.set(Math.min(99, m.shimmerAge), m.shimmerPower); shared.comet.value = (seconds * .175 + m.comet) % 1
      const age = m.rollAge, radius = rollRadius(Math.min(age, ROLL_SECONDS))
      shared.roll.value.set(radius, 13 + .07 * radius, age < ROLL_SECONDS ? 2.3 * m.rollPower * (1 - age / ROLL_SECONDS) : 0)
      billboards.draw(m, seconds, still)
    },
    dispose() { dragon?.dispose(); roof.dispose(); billboards.dispose(); materials.forEach(m => m.dispose()); geometries.forEach(g => g.dispose()) },
  }
}
