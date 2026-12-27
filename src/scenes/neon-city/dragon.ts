// The dragon awake, a neon sign on the loose: glass and glowing tubes bent along the route, the light it throws on the city, the sparks from
// its sign, and the "!" over its head when a build is about to break.
import { AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, DoubleSide, FloatType, FrontSide, Group, LinearFilter, Mesh, RGBAFormat, ShaderMaterial, type IUniform, type Object3D } from 'three'
import { createPath, OPEN_SIZE, PATH_STEPS, SIGN } from './dragonPath'
import { flightMoment, travelled } from './flight'
import { DRAGON_LIGHTS, haze, pack } from './glsl'
import type { CityUniforms } from './materials'

// Bends the straight model: a point `s` metres behind the nose sits where the nose was `s` metres ago.
const bend = /* glsl */`
  uniform sampler2D path; uniform float total, nose, size, sway;
  void look(float at, out vec4 spot, out vec4 back) {
    float u = (clamp(at / total, 0., 1.) * ${PATH_STEPS - 1}. + .5) / ${PATH_STEPS}.;
    spot = texture2D(path, vec2(u, .25)); back = texture2D(path, vec2(u, .75));
  }
  // Its waves hang still in the air, so it slithers along them like a snake.
  vec3 bent(vec3 p, vec3 n, out vec3 normal) {
    float s = -p.x * size, travel = nose, at = nose - max(s, 0.); vec4 here, back, after, before, unused;
    look(at, here, back); look(at + .9, after, unused); look(at - .9, before, unused);
    vec3 fore = normalize(after.xyz - before.xyz + 1e-5), up = normalize(back.xyz - fore * dot(back.xyz, fore)), side = cross(fore, up);
    float big = min(size, here.w), deep = back.w, loose = smoothstep(.35, 1., deep) * sway * smoothstep(2., 34., s);
    normal = normalize(fore * n.x + up * n.y + side * n.z);
    return here.xyz + fore * max(-s, 0.) * big / max(size, 1e-4) + up * p.y * big + side * p.z * big * deep
      - side * sin((s - travel) * .13) * 2.1 * loose + up * cos((s - travel) * .10) * .35 * loose;
  }`

function skin(shared: Record<string, IUniform>, length: number, shell: boolean) {
  return new ShaderMaterial({
    name: shell ? 'dragon-shell' : 'dragon-neon', side: shell ? FrontSide : DoubleSide, transparent: true, depthWrite: shell, uniforms: shared,
    vertexShader: /* glsl */`attribute vec4 _tint; attribute float _group; varying vec3 vWorld, vNormal, vGlow; varying float vAlong; flat varying float vPart; ${bend}
      void main() {
        vec3 p = (modelMatrix * vec4(position, 1.)).xyz; vWorld = bent(p, ${shell ? 'normal' : '_group > 2.5 ? vec3(0., p.yz) : normal'}, vNormal); vGlow = _tint.rgb * 8.; vAlong = -p.x / ${length.toFixed(2)}; vPart = _group;
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.); }`,
    fragmentShader: /* glsl */`uniform float light, speed, glass; uniform vec4 kicks; varying vec3 vWorld, vNormal, vGlow; varying float vAlong; flat varying float vPart; ${haze}
      float glint(float age, float power) { float off = (vAlong - age / .8) / .07; return power * exp(-off * off); } // a kick runs down its back
      void main() {
        vec3 ray = vWorld - cameraPosition; float far = length(ray), k = light * (1. + 1.1 * (glint(kicks.x, kicks.y) + glint(kicks.z, kicks.w)));
        // Whatever crosses the body would flicker many times a second as it rushes past close by, so there
        // it fades. The long tubes slide along themselves and stay bright (WCAG 2.3.1).
        float rush = smoothstep(.28, .55, speed / far);
        ${shell ? `// In the sign the skin glows red, like the sleeping dragon's. Out in the open it clears to dark
        // glass that only lights up along its edges.
        float facing = abs(dot(normalize(vNormal), ray / far)), rim = pow(1. - facing, 2.4);
        float crest = vPart > 1.5 && vPart < 2.5 ? 1. - .75 * rush : 1.;
        vec3 skin = vGlow * mix(mix(.5, 1.25, 1. - pow(facing, .7)), .10 + 3. * rim * (vPart > .5 ? 1. - .7 * rush : 1.), glass);
        gl_FragColor = vec4(haze(skin * k, ray, far), mix(1., min(1., .55 + .6 * rim), glass) * crest); }` : `// A long line fades as it turns to the far side, instead of blinking along the body's edge. The
        // crest cools from gold to crimson, which is far less bright, and a faint streak joins its teeth.
        float clear = vPart > 4.5 ? 1. - .8 * rush : vPart > 3.5 ? .35 * rush : vPart > 2.5 ? smoothstep(.02, .25, -dot(normalize(vNormal), ray / far)) : vPart > 1.5 ? 1. - .25 * rush : vPart > .5 ? 1. - .97 * rush : 1.;
        gl_FragColor = vec4(haze(mix(vGlow, vec3(.34, .02, .06), vPart > 1.5 && vPart < 2.5 ? rush : 0.) * mix(.82, 1.2, glass) * k, ray, far), clear); }`}`,
  })
}

const SPARKS = 260
const CORNERS = [[28.5, 69], [53.5, 69], [28.5, 37], [53.5, 37], [41, 53]] // the sign's four brackets, and its middle
function sparkShower() {
  let seed = 7
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const from = new Float32Array(SPARKS * 12), speed = new Float32Array(SPARKS * 16), corner = new Float32Array(SPARKS * 8), index: number[] = []
  for (let i = 0; i < SPARKS; i++) {
    const [x, y] = CORNERS[i % 5], way = random() * Math.PI * 2, fast = 4 + 15 * random() ** 2, late = random() * (i % 5 === 4 ? .25 : .9)
    const start = [x + random(), y + random(), 3 - SIGN.away], go = [Math.cos(way) * fast, Math.sin(way) * fast + 5, 3 + 9 * random(), late]
    for (let c = 0; c < 4; c++) { from.set(start, (i * 4 + c) * 3); speed.set(go, (i * 4 + c) * 4); corner.set([c & 1, c > 1 ? 1 : -1], (i * 4 + c) * 2) }
    index.push(i * 4, i * 4 + 1, i * 4 + 3, i * 4, i * 4 + 3, i * 4 + 2)
  }
  const geometry = new BufferGeometry(), since: IUniform<number> = { value: 0 }
  geometry.setAttribute('position', new BufferAttribute(from, 3)); geometry.setAttribute('speed', new BufferAttribute(speed, 4)); geometry.setAttribute('corner', new BufferAttribute(corner, 2)); geometry.setIndex(index)
  const material = new ShaderMaterial({
    name: 'dragon-sparks', transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { since },
    vertexShader: /* glsl */`attribute vec4 speed; attribute vec2 corner; uniform float since; varying float vHot;
      void main() {
        float age = since - speed.w; vec3 fall = vec3(0., -13., 0.), at = position + speed.xyz * age + fall * age * age * .5, go = speed.xyz + fall * age;
        vHot = age > 0. ? clamp(1. - age / 1.5, 0., 1.) : 0.;
        at += go * .05 * corner.x + normalize(cross(go, at - cameraPosition)) * .11 * corner.y;
        gl_Position = vHot > 0. ? projectionMatrix * viewMatrix * vec4(at, 1.) : vec4(2.); }`,
    fragmentShader: /* glsl */`${pack} varying float vHot; void main() { gl_FragColor = vec4(pack(vec3(1., .55, .2) * 9. * vHot), 1.); }`,
  })
  const mesh = new Mesh(geometry, material); mesh.renderOrder = 6
  return { mesh, since }
}

function exclamation(mist: IUniform<number>) {
  const spots: number[] = [], index: number[] = []
  const shape = (points: number[][]) => { const first = spots.length / 3; for (const [x, y] of points) spots.push(x, y, 0); for (let i = 1; i < points.length - 1; i++) index.push(first, first + i, first + i + 1) }
  shape([[-.34, 1.5], [.34, 1.5], [.62, 5.4], [-.62, 5.4]])
  shape(Array.from({ length: 16 }, (_, i) => [.52 * Math.cos(i / 8 * Math.PI), .52 + .52 * Math.sin(i / 8 * Math.PI)]))
  const geometry = new BufferGeometry(); geometry.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3)); geometry.setIndex(index)
  const mesh = new Mesh(geometry, new ShaderMaterial({
    name: 'dragon-alarm', side: DoubleSide, uniforms: { mist },
    vertexShader: 'varying vec3 vWorld; void main() { vec4 spot = modelMatrix * vec4(position, 1.); vWorld = spot.xyz; gl_Position = projectionMatrix * viewMatrix * spot; }',
    fragmentShader: /* glsl */`varying vec3 vWorld; ${haze} void main() { vec3 ray = vWorld - cameraPosition; gl_FragColor = vec4(haze(vec3(1., .74, .40) * 3.4, ray, length(ray)), 1.); }`,
  }))
  mesh.position.set(38.6, 56.6, 5.1 - SIGN.away)
  return mesh
}

/** `model` is dragon.glb. The loader's geometry is ours to free: nothing else uses it. */
export function createDragon(model: Object3D, city: CityUniforms) {
  const source = (name: string) => { const mesh = model.getObjectByName(name); if (!(mesh instanceof Mesh)) throw new Error(`The dragon model has no ${name}`); return mesh as Mesh<BufferGeometry> }
  const { length, coil } = source('shell').userData as { length: number, coil: number[][] }, path = createPath(coil), group = new Group()
  const route = new DataTexture(path.data, PATH_STEPS, 2, RGBAFormat, FloatType)
  route.minFilter = route.magFilter = LinearFilter; route.needsUpdate = true
  const shared = { mist: city.mist, kicks: city.kicks, path: { value: route }, total: { value: path.total }, nose: { value: path.coiled }, size: { value: 0 }, sway: { value: 0 }, light: { value: 1 }, speed: { value: 0 }, glass: { value: 0 } }
  const body = (['shell', 'neon'] as const).map(name => {
    const from = source(name), mesh = new Mesh(from.geometry, skin(shared, length, name === 'shell'))
    from.updateWorldMatrix(true, false); mesh.matrixAutoUpdate = false; mesh.matrix.copy(from.matrixWorld)
    mesh.renderOrder = name === 'shell' ? 5.4 : 5.5 // the glass lets the sky (5) through
    return mesh
  })
  const sparks = sparkShower(), alarm = exclamation(city.mist), meshes = [...body, sparks.mesh, alarm]
  for (const mesh of meshes) { mesh.frustumCulled = false; group.add(mesh) }

  const dark = () => city.dragonLights.value.forEach(lamp => lamp.set(0, 0, 0, 0))
  // It draws two empty frames first, so nothing has to be prepared on the drop itself.
  let ready = false, prepared = 0
  return {
    group,
    /** Move to `age` seconds after take-off. Returns what the sign shows meanwhile. */
    fly(age: number, build: number, seconds: number) {
      ready ||= !flightMoment(age, 0).flying // loaded in the middle of a flight: wait for the next one
      const now = flightMoment(ready ? age : Infinity, build), preparing = prepared < 2 && !now.flying, open = path.total - path.coiled
      if (preparing) prepared++
      for (const mesh of body) mesh.visible = now.flying || preparing
      shared.nose.value = path.coiled + now.travelled * open
      shared.size.value = now.flying ? SIGN.size + (OPEN_SIZE - SIGN.size) * now.grown : 0
      shared.speed.value = now.flying ? (travelled(age + .02) - travelled(age - .02)) / .04 * open : 0
      shared.glass.value = now.grown; shared.sway.value = now.sway; shared.light.value = now.light
      sparks.mesh.visible = now.sparks >= 0 || preparing; sparks.since.value = Math.max(0, now.sparks)
      alarm.visible = now.alarm > .01 || preparing; alarm.scale.setScalar(preparing ? 0 : 1.5 * now.alarm * (1 + .12 * Math.sin(seconds * 26)))
      if (now.cast > 0) city.dragonLights.value.forEach((lamp, i) => { const p = path.at(shared.nose.value - length * shared.size.value * (i + .4) / DRAGON_LIGHTS * .9); lamp.set(p.x, p.y, p.z, now.cast * (i ? 1 - .09 * i : 1.3)) })
      else dark()
      return now
    },
    dispose() { dark(); route.dispose(); for (const mesh of meshes) { mesh.geometry.dispose(); mesh.material.dispose() } },
  }
}
