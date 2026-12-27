import * as THREE from 'three'
import type { GraphicsQuality } from '../../engine/quality'
import { CHUNK_LENGTH, random, type Shape } from './ground'
import { createSlabs, createStones, moveSlabs, moveStone, poseSlab } from './debris'
import { VOLUME } from './noiseVolume'
import { castFragment, castVertex, gritFragment, gritVertex, rockFragment, rockVertex } from './rock'
import { FAR, runOf, STORY, type Story } from './story'
import { periodStart, type FloorData, type TerrainEntry } from './terrainStream'

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export interface RockFiles { broken: Map<number, Shape>, stone: THREE.Texture }

/** The slabs scripts/crimson-slabs.py broke, by the number of the slab. */
export function readSlabs(file: ArrayBuffer): Map<number, Shape> {
  const size = new DataView(file).getUint32(0, true), table = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as number[][], broken = new Map<number, Shape>()
  const count = table.reduce((n, t) => n + t[4], 0), even = (n: number) => Math.ceil(n / 4) * 4, start = 4 + size, places = new Int16Array(file, start, count * 3), next = start + even(count * 6)
  const ways = new Int8Array(file, next, count * 3), marks = new Uint8Array(file, next + count * 3, count * 2), index = new Uint16Array(file, next + even(count * 5))
  for (const [id, , , at, n, from, length] of table) broken.set(id, {
    position: Float32Array.from(places.subarray(at * 3, (at + n) * 3), v => v / 1000), normal: Float32Array.from(ways.subarray(at * 3, (at + n) * 3), v => v / 127),
    part: Float32Array.from({ length: n }, (_, i) => marks[(at + i) * 2] / 200), edge: Float32Array.from({ length: n }, (_, i) => marks[(at + i) * 2 + 1] / 100), index: index.slice(from, from + length),
  })
  return broken
}
export async function loadRock(base: string): Promise<RockFiles> {
  const [file, stone] = await Promise.all([
    fetch(`${base}slabs.bin`).then(r => { if (!r.ok) throw Error(`slabs.bin: ${r.status}`); return r.arrayBuffer() }),
    new THREE.TextureLoader().loadAsync(`${base}stone.jpg`),
  ])
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.anisotropy = 8
  return { broken: readSlabs(file), stone }
}

// Stones and pebbles: planes cut through a ball leave flat broken faces.
function boulder(seed: number, detail: number) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const r = random(seed)
    let k = 1
    for (let c = 0; c < 15; c++) { const a = r() * 6.283, y = r() * 2 - 1, q = Math.sqrt(1 - y * y), d = v.x * q * Math.cos(a) + v.y * y + v.z * q * Math.sin(a), cut = .55 + .3 * r(); if (d > cut) k = Math.min(k, cut / d) }
    p.setXYZ(i, v.x * k, v.y * k * .72, v.z * k)
  }
  g.computeVertexNormals(); g.deleteAttribute('uv')
  return g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(p.count).fill(.3), 1)).setAttribute('edge', new THREE.BufferAttribute(new Float32Array(p.count).fill(1), 1))
}
function solid(shape: Shape) {
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(shape.position, 3)).setAttribute('normal', new THREE.BufferAttribute(shape.normal, 3))
    .setAttribute('part', new THREE.BufferAttribute(shape.part, 1)).setAttribute('edge', new THREE.BufferAttribute(shape.edge, 1)).setIndex(new THREE.BufferAttribute(shape.index, 1))
}

/** The valley itself: ground, slabs, stones, grit and the sun's shadows. The sky belongs to the scene. */
export function createWorld(quality: GraphicsQuality, floor: FloorData, rock: RockFiles, sunDir: THREE.Vector3, lightDir: THREE.Vector3) {
  const low = quality === 'low', group = new THREE.Group(), value = <T>(v: T) => ({ value: v })
  const volume = (data: Uint8Array<ArrayBuffer>, format: THREE.PixelFormat) => {
    const t = new THREE.Data3DTexture(data, VOLUME, VOLUME, VOLUME)
    t.format = format as typeof t.format; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
    t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true
    return t
  }
  const slopeMap = volume(floor.volume.slopes, THREE.RGBAFormat), roughMap = volume(floor.volume.rough, THREE.RedFormat)
  const shadowWidth = low ? 1024 : 2048, shadowMap = new THREE.DepthTexture(shadowWidth, shadowWidth / 2, THREE.UnsignedIntType)
  shadowMap.compareFunction = THREE.LessEqualCompare; shadowMap.minFilter = shadowMap.magFilter = THREE.LinearFilter
  const shadows = new THREE.WebGLRenderTarget(shadowWidth, shadowWidth / 2, { depthTexture: shadowMap, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
  const slabs = createSlabs(floor.cells), pieceData = new Float32Array(slabs.length * 8), pieces = new THREE.DataTexture(pieceData, slabs.length * 2, 1, THREE.RGBAFormat, THREE.FloatType)
  const u = {
    front: value(FAR), pitLevel: value(0), eyeZ: value(0), wave: value(FAR), waveLevel: value(0), charge: value(0), torn: value(0), pitGlow: value(1), open: value(0), dark: value(0),
    runs: value(Array.from({ length: STORY.runs }, () => new THREE.Vector2(-FAR, 0))), sunDir: value(sunDir), lightDir: value(lightDir), shadowMatrix: value(new THREE.Matrix4()),
    shadowMap: value(shadowMap), stoneMap: value(rock.stone), slopeMap: value(slopeMap), roughMap: value(roughMap), pieces: value(pieces),
  }
  const materials: THREE.ShaderMaterial[] = [], bodies: { mesh: THREE.Mesh, look: THREE.Material, cast: THREE.Material }[] = []
  const skin = (kind?: 'GROUND' | 'STONE') => {
    const defines: Record<string, string> = { ...(kind && { [kind]: '' }), ...(low && { PLAIN: '' }) }
    // Slabs lean every way, and pit walls are seen from inside.
    const look = new THREE.ShaderMaterial({ vertexShader: rockVertex, fragmentShader: rockFragment, uniforms: u, defines, side: THREE.DoubleSide, toneMapped: false })
    const cast = new THREE.ShaderMaterial({ vertexShader: castVertex, fragmentShader: castFragment, uniforms: u, defines, side: THREE.DoubleSide, colorWrite: false })
    materials.push(look, cast)
    return { look, cast }
  }
  const groundSkin = skin('GROUND'), slabSkin = skin(), stoneSkin = skin('STONE')

  // Every slab in one draw: whole pieces while the ground is closed, broken ones once their sides show.
  const shapes = floor.cells.map((cell, i) => [floor.shapes[i], rock.broken.get(cell.id)] as const), all = shapes.flat() as Shape[]
  const batch = new THREE.BatchedMesh(slabs.length, all.reduce((n, s) => n + s.part.length, 0), all.reduce((n, s) => n + s.index.length, 0), slabSkin.look)
  const ids = shapes.map(pair => pair.map(shape => { if (!shape) throw Error('slabs.bin does not match the ground; run scripts/crimson-slabs.ts'); const g = solid(shape), id = batch.addGeometry(g); g.dispose(); return id }))
  slabs.forEach(s => batch.addInstance(ids[s.geometry][0]))
  batch.name = 'crimson-slabs'; batch.frustumCulled = false; group.add(batch); bodies.push({ mesh: batch, ...slabSkin })

  const stones = createStones(low ? .5 : 1), kinds = [1, 1, 3, 3].map((detail, k) => {
    const mine = stones.filter((s, i) => s.big === k > 1 && i % 2 === k % 2), geometry = boulder((k + 1) * 7919, low ? Math.min(2, detail) : detail)
    const origin = new THREE.InstancedBufferAttribute(new Float32Array(mine.length * 3), 3).setUsage(THREE.DynamicDrawUsage); geometry.setAttribute('origin', origin)
    const mesh = new THREE.InstancedMesh(geometry, stoneSkin.look, mine.length)
    mesh.name = `crimson-stones-${k}`; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh); bodies.push({ mesh, ...stoneSkin })
    return { mesh, origin, stones: mine }
  })

  const gritU = { travel: value(0), eyeZ: u.eyeZ, pixels: value(1), clock: value(0), dust: value(0), high: value(0), tall: value(3) }
  const count = low ? 1800 : 5000, a = new Float32Array(count * 4), r = random(311)
  for (let i = 0; i < count; i++) a.set([(r() - .5) * 42, r(), r(), .012 + .04 * r() ** 4], i * 4)
  const grit = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)).setAttribute('a', new THREE.BufferAttribute(a, 4)),
    new THREE.ShaderMaterial({ vertexShader: gritVertex, fragmentShader: gritFragment, uniforms: gritU, transparent: true, premultipliedAlpha: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
  grit.name = 'crimson-grit'; grit.renderOrder = 20; grit.frustumCulled = false; group.add(grit); materials.push(grit.material)

  const chunks = new Map<number, THREE.Mesh>(), light = new THREE.OrthographicCamera(-80, 80, 46, -14, 1, 170), toShadow = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1)
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), angles = new THREE.Euler(), place = new THREE.Vector3(), scale = new THREE.Vector3(), pose = [0, 0, 0, 0, 0, 0, 1]
  const compose = (base: number, flat = 1) => matrix.compose(place.set(pose[0], pose[1], base - pose[2]), turn.setFromEuler(angles.set(pose[3], pose[4], pose[5])), scale.set(pose[6], pose[6] * flat, pose[6]))
  return {
    group, slabs,
    setChunks(entries: TerrainEntry[]) {
      const wanted = new Set(entries.map(e => e.index))
      for (const [index, mesh] of chunks) if (!wanted.has(index)) { group.remove(mesh); mesh.geometry.dispose(); chunks.delete(index); bodies.splice(bodies.findIndex(b => b.mesh === mesh), 1) }
      for (const { index, data } of entries) {
        if (chunks.has(index)) continue
        const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(data.position, 3)).setAttribute('normal', new THREE.BufferAttribute(data.normal, 3)).setIndex(new THREE.BufferAttribute(data.index, 1)), detail = new THREE.InterleavedBuffer(data.detail, 3)
        ;['part', 'edge', 'pit'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(detail, 1, i)))
        const mesh = new THREE.Mesh(g, groundSkin.look)
        mesh.name = `crimson-chunk-${index}`; mesh.frustumCulled = false; mesh.renderOrder = 2 // most of it is behind the slabs
        chunks.set(index, mesh); group.add(mesh); bodies.push({ mesh, ...groundSkin })
      }
    },
    /** Puts everything where the story has it. `pixels` is how many a metre covers one metre away. */
    update(story: Story, distance: number, dt: number, pixels: number) {
      const base = periodStart(distance), z = (v: number) => Math.max(-FAR, Math.min(FAR, v - base))
      u.front.value = z(story.front); u.wave.value = z(story.wave); u.waveLevel.value = story.waveLevel; u.eyeZ.value = distance - base
      u.pitLevel.value = story.pit; u.charge.value = story.charge; u.torn.value = story.torn; u.pitGlow.value = lerp(.25, 1, story.torn); u.open.value = story.open; u.dark.value = story.charge
      u.runs.value.forEach((run, i) => { const [at, power] = runOf(story, i); run.set(z(at), power) })
      for (const [index, mesh] of chunks) { const at = index * CHUNK_LENGTH - base; mesh.position.z = -at; mesh.visible = at < distance - base + 240 && at + CHUNK_LENGTH > distance - base - 2 }
      moveSlabs(slabs, story, distance, dt)
      slabs.forEach((s, i) => {
        batch.setVisibleAt(i, s.visible)
        if (!s.visible) return
        poseSlab(s, story, distance, pose); batch.setMatrixAt(i, compose(base))
        batch.setGeometryIdAt(i, ids[s.geometry][s.grown > .004 ? 1 : 0])
        // Where it lies at rest, then its own veins, the light under it and the line around it.
        pieceData.set([s.cell.x, s.cell.y, base - s.z, 0, s.pick[5] * 9, story.mids[s.group], s.trace, 0], i * 8)
      })
      pieces.needsUpdate = true
      for (const { mesh, origin, stones } of kinds) {
        let n = 0
        for (const s of stones) if (moveStone(s, story, distance, dt, pose)) { mesh.setMatrixAt(n, compose(base, s.flat)); origin.setXYZ(n++, s.x, 0, base - pose[2]) }
        mesh.count = n; mesh.instanceMatrix.needsUpdate = origin.needsUpdate = true
      }
      gritU.travel.value = distance % 115; gritU.pixels.value = pixels; gritU.clock.value = story.clock; gritU.high.value = story.high
      gritU.dust.value = story.dust * (.8 + .3 * story.treble); gritU.tall.value = lerp(3 + 8 * story.charge, 19, story.torn); grit.visible = story.dust > .002
    },
    /** The sun's view of the ground. It moves in whole shadow pixels, so edges don't crawl. */
    shade(gl: THREE.WebGLRenderer, scene: THREE.Scene, x: number) {
      const wide = 160 / shadowWidth, long = wide * .75 / lightDir.y, z = -Math.round((u.eyeZ.value + 62) / long) * long, side = Math.round(x / wide) * wide
      light.position.set(side, 0, z).addScaledVector(lightDir, 85); light.lookAt(side, 0, z); light.updateMatrixWorld()
      u.shadowMatrix.value.copy(toShadow).multiply(light.projectionMatrix).multiply(light.matrixWorldInverse)
      const others = scene.children.filter(o => o !== group && o.visible), dusty = grit.visible
      others.forEach(o => { o.visible = false }); grit.visible = false; bodies.forEach(b => { b.mesh.material = b.cast })
      gl.setRenderTarget(shadows); gl.clear(); gl.render(scene, light)
      others.forEach(o => { o.visible = true }); grit.visible = dusty; bodies.forEach(b => { b.mesh.material = b.look })
    },
    dispose() {
      for (const mesh of chunks.values()) mesh.geometry.dispose()
      batch.dispose(); for (const k of kinds) { k.mesh.geometry.dispose(); k.mesh.dispose() }
      grit.geometry.dispose(); for (const m of materials) m.dispose()
      shadows.dispose(); shadowMap.dispose(); pieces.dispose(); slopeMap.dispose(); roughMap.dispose()
    },
  }
}
export type World = ReturnType<typeof createWorld>
