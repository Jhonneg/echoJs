import { AdditiveBlending, DoubleSide, ShaderMaterial, Vector2, Vector3, Vector4, type IUniform, type Texture } from 'three'
import { DRAGON_LIGHTS, haze, lighting, noise, sky } from './glsl'
import { MAX_GROUPS } from './idle'
import { PACE } from './music'
import { EYE_HEIGHT } from './view'

/** Values every part of the city shares, moved once a frame. */
export function cityUniforms() {
  const one = (value: number): IUniform<number> => ({ value })
  return {
    mist: one(1), wake: one(.62), wide: one(.47), playing: one(0), loud: one(0), melody: { value: new Float32Array(6) },
    climb: one(0), climbPower: one(0), hatRoom: one(0), hatPower: one(0), hatMast: one(0), roll: { value: new Vector3(0, 1, 0) },
    kicks: { value: new Vector4(99, 0, 99, 0) }, shimmer: { value: new Vector2(99, 0) }, comet: one(0), ringStep: one(0),
    signLit: one(1), dragonLights: { value: Array.from({ length: DRAGON_LIGHTS }, () => new Vector4()) },
  }
}
export type CityUniforms = ReturnType<typeof cityUniforms>

const world = /* glsl */`varying vec3 vWorld;`
const place = /* glsl */`vec4 spot = modelMatrix * vec4(position, 1.); vWorld = spot.xyz; gl_Position = projectionMatrix * viewMatrix * spot;`
const seen = /* glsl */`vec3 ray = vWorld - cameraPosition; float far = length(ray);`
const flatNormal = /* glsl */`vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld))); if (dot(n, ray) > 0.) n = -n;`

/** Tower walls: every window is computed from metres of wall, so it stays sharp at any size. */
export function facadeMaterial(music: CityUniforms) {
  return new ShaderMaterial({
    name: 'city-facade', uniforms: { ...music },
    vertexShader: /* glsl */`
      attribute vec3 _cell; attribute float _seed; attribute vec3 _accent; attribute vec4 _info;
      ${world} varying vec2 vWall; varying vec3 vNormal;
      flat varying vec3 vCell; flat varying float vSeed; flat varying vec3 vAccent; flat varying vec4 vInfo;
      void main() { vWall = uv; vNormal = normal; vCell = _cell; vSeed = floor(_seed * 100. + .5) / 100.; vAccent = _accent; vInfo = _info; ${place} }`,
    fragmentShader: /* glsl */`
      uniform float wake, wide, playing, loud, melody[6], climb, climbPower, hatRoom, hatPower; uniform vec3 roll;
      ${world} varying vec2 vWall; varying vec3 vNormal;
      flat varying vec3 vCell; flat varying float vSeed; flat varying vec3 vAccent; flat varying vec4 vInfo;
      ${noise} ${haze} ${sky} ${lighting}
      // Share of this pixel covered by the pane, so distant windows blur instead of sparkling.
      float covered(float x, float from, float size, float wide) {
        float a = x - wide * .5, b = x + wide * .5;
        return (floor(b) * size + clamp(fract(b) - from, 0., size) - floor(a) * size - clamp(fract(a) - from, 0., size)) / wide;
      }
      void main() {
        ${seen}
        vec2 at = vWall / vCell.xy, i = floor(at), f = fract(at), px = max(fwidth(at), vec2(1e-3));
        float pane = covered(at.x, .13, .74, px.x) * covered(at.y, .22, .60, px.y);
        float room = hash(vec3(i, vSeed)), storey = hash(vec3(3.3, i.y, vSeed + 7.7)), block = hash(vec3(floor(i.x / 4.), i.y, vSeed + 3.1));
        float share = vCell.z * 1.15 * (storey * 1.1 + step(.72, block) * .9);
        float lit = mix(step(room, share), clamp(share, 0., 1.), smoothstep(.45, .9, max(px.x, px.y)));
        float tone = hash(vec3(i, vSeed + 21.)), depth = hash(vec3(i, vSeed + 40.));
        float glow = pane * (.35 + f.y * .9) * (.25 + depth * depth * 1.5) * 1.15;
        vec3 warm = vec3(1., .50 + .36 * tone, .16 + .5 * tone), cool = vec3(.45, .6 - .2 * tone, 1.);
        float far01 = vInfo.y;
        vec3 c = glow * lit * mix(wake, wide, far01) * mix(warm, cool, smoothstep(.74, .80, tone));
        // Whole floors in the tower's own colour, in broad columns: still at rest, and one band of
        // the music each while it plays, low to high and back again along the wall.
        float column = floor((vWall.x + .41) / 7.9), bar = column * 1.7 + vInfo.w * .9;
        float resting = (.5 + .27 * sin(6.5973 + bar) + .20 * sin(9.7738 - bar * 1.9)) * .86;
        float level = mix(resting, .10 + .12 * loud + .80 * melody[int(abs(mod(column + vInfo.w, 10.) - 5.))], playing);
        float height = clamp((((i.y + .5) * vCell.y - 300.) / 100. + .08) / (vInfo.x + .08), 0., 1.3);
        c += glow * smoothstep(0., .035, level - height) * vInfo.z * (1. - smoothstep(.82, .90, room)) * (.30 + .85 * smoothstep(level - .22, level, height)) * .8 * vAccent;
        // A build climbs every tower floor by floor.
        float under = climb * 1.12 - .08 - height;
        c += glow * step(0., under) * (.24 + 1.5 * exp(-max(under, 0.) / .05)) * (1. - smoothstep(.88, .95, room)) * climbPower * vAccent;
        // A drop rolls a ring of light out from the roof: radius, softness, strength.
        float ahead = (roll.x - min(length(ray.xz), 1400.)) / roll.y;
        c += glow * roll.z * (ahead > 0. ? exp(-ahead / 1.9) : exp(-ahead * ahead / .2025)) * (vAccent * .75 + .25);
        // Each hat wakes a few single rooms.
        c += glow * hatPower * step(abs(mod(room * 46. - hatRoom + 46., 46.) - .5), .5) * step(far01, .5) * vec3(1., .95, .9);
        vec3 n = normalize(vNormal), look = ray / far; if (dot(n, look) > 0.) n = -n;
        float facing = 1. - abs(dot(n, look)), mirror = .04 + .96 * pow(facing, 5.);
        vec3 bounced = reflect(look, n);
        c += vec3(.016, .02, .042) * light(vWorld, n) + skyColour(max(bounced.y, 0.)) * mirror * mix(.25, .8, pane);
        // Rooms wake as the dragon passes their windows.
        c += glow * dragonNear * 2. * (1. - smoothstep(.88, .95, room)) * mix(vec3(1., .42, .10), vec3(1., .16, .10), tone);
        gl_FragColor = vec4(haze(c, ray, far), 1.);
      }`,
  })
}

/** Everything unlit: ledges, roofs, railings, tracks, and the figure. */
export function structureMaterial({ mist, signLit, dragonLights }: CityUniforms, colour: [number, number, number], shine: number, metal = 0) {
  return new ShaderMaterial({
    name: 'city-structure', side: DoubleSide, uniforms: { mist, signLit, dragonLights, colour: { value: colour }, shine: { value: shine }, metal: { value: metal } },
    vertexShader: `${world} void main() { ${place} }`,
    fragmentShader: /* glsl */`uniform vec3 colour; uniform float shine, metal; ${world} ${haze} ${sky} ${lighting}
      void main() { ${seen} ${flatNormal}
        vec3 look = ray / far; float edge = pow(1. - abs(dot(n, look)), 4.);
        vec3 c = colour * light(vWorld, n) + skyColour(max(reflect(look, n).y, 0.)) * (.05 + .5 * edge) * shine;
        // Moonlight on sloping sheet metal: the water tank's roof.
        c += metal * vec3(.40, .46, .66) * pow(max(dot(n, vec3(.42, .80, .43)), 0.), 22.) * step(.2, n.y) * step(n.y, .95);
        gl_FragColor = vec4(haze(c, ray, far), 1.); }`,
  })
}

/** What a light group does with the music, beyond its own brightness. */
export const DOES = { plain: 0, comet: 1, sleep: 2, edge: 3, halo: 4, mast: 5, dragon: 6 } as const
/** Glass tubes and letters. `levels` holds one brightness per light group, `does` its behaviour. */
export function neonMaterial(clock: IUniform<number>, music: CityUniforms, levels: Float32Array, does: Float32Array, shell = false) {
  return new ShaderMaterial({
    name: shell ? 'city-shell' : 'city-neon', side: DoubleSide,
    uniforms: { ...music, clock, levels: { value: levels }, does: { value: does } },
    vertexShader: /* glsl */`
      attribute vec4 _tint; attribute float _group; uniform float levels[${MAX_GROUPS}], does[${MAX_GROUPS}];
      ${world} varying vec3 vGlow; varying float vAlong; flat varying float vDoes, vLevel; ${shell ? 'varying vec3 vNormal;' : ''}
      void main() {
        int g = int(_group + .5); vGlow = _tint.rgb * 4.; vLevel = levels[g]; vAlong = _tint.a; vDoes = does[g];
        ${shell ? 'vNormal = normal;' : ''} ${place} }`,
    fragmentShader: /* glsl */`uniform float clock, playing, climb, comet, ringStep, hatPower, hatMast; uniform vec4 kicks; uniform vec2 shimmer;
      ${world} varying vec3 vGlow; varying float vAlong; flat varying float vDoes, vLevel; ${shell ? 'varying vec3 vNormal;' : ''} ${haze}
      // A kick's light running up a tower's edge, a short head with a longer tail.
      float runner(float age, float power) {
        float at = age / .4, off = vAlong - at; off /= off < 0. ? .20 : .05;
        return power * 2. * exp(-off * off) * max(0., 1. - at * .45);
      }
      void main() { ${seen}
        float k = vLevel; int does = int(vDoes + .5);
        if (does == 1) k *= .35 + (1.8 + 1.5 * climb) * exp(-fract(vAlong - comet) / .16);   // BIDU's ring carries a comet round
        else if (does == 2) k *= .15 + .95 * max(0., sin(6.2832 * (clock / 3.2 - vAlong * .28))); // the dragon's Zs drift up
        else if (does == 3) k += runner(kicks.x, kicks.y) + runner(kicks.z, kicks.w) + .30 * climb * step(vAlong, climb * 1.05);
        else if (does == 4) { float gap = (fract(vAlong * 6. - ringStep * .5) - .5) / .16; k += playing * (.25 * climb + 1.7 * exp(-gap * gap)); }
        else if (does == 5) k += hatPower * 1.1 * step(abs(floor(vAlong * 5.) - hatMast), .5);
        else if (does == 6) { float gap = (vAlong - shimmer.x / .95) / .09; k *= 1. + .55 * shimmer.y * exp(-gap * gap); }
        ${shell ? 'float rim = 1. - pow(abs(dot(normalize(vNormal), ray / far)), .7);' : ''}
        gl_FragColor = vec4(haze(vGlow * k${shell ? ' * mix(.42, 1.15, rim)' : ''}, ray, far), 1.); }`,
  })
}

/** Billboards. `boards` holds, for each: the ad showing, the one before it, seconds since the change, and brightness. */
export function screenMaterial(mist: IUniform<number>, board: Vector4, foot: number, now: Texture, last: Texture) {
  return new ShaderMaterial({
    name: 'city-screen', side: DoubleSide, uniforms: { mist, board: { value: board }, foot: { value: foot }, now: { value: now }, last: { value: last } },
    vertexShader: `varying vec2 vAt; ${world} void main() { vAt = uv; ${place} }`,
    fragmentShader: /* glsl */`uniform sampler2D now, last; uniform vec4 board; uniform float foot; varying vec2 vAt; ${world} ${haze}
      vec3 picture(sampler2D ad, vec2 at, vec2 dx, vec2 dy) { vec3 v = textureGrad(ad, at, dx, dy).rgb; return mix(v / 12.92, pow((v + .055) / 1.055, vec3(2.4)), step(.04045, v)); }
      void main() { ${seen}
        // Something in front hides the foot of some boards, so their pictures sit higher.
        vec2 at = vec2(vAt.x, (vAt.y - foot) / (1. - foot)), dx = dFdx(at) * .6, dy = dFdy(at) * .6; vec3 c = picture(now, at, dx, dy);
        // A new ad slides over the last behind a bright edge.
        float edge = 1.3 * board.z / ${PACE.wipe}, along = vAt.x * .8 + (1. - vAt.y) * .2;
        if (edge < 1.3) { if (along > edge) c = picture(last, at, dx, dy); float off = (along - edge) / .05; c += .38 * exp(-off * off); }
        float line = 32. * vAt.y; c *= 1.85 * board.w * (.92 + .08 * cos(6.2832 * line) * (1. - smoothstep(.25, .6, fwidth(line))));
        gl_FragColor = vec4(haze(c, ray, far), 1.); }`,
  })
}

/** Trains are painted onto a ribbon along each track. `rear` is where each train's rear end is, in metres. */
export function trainMaterial(mist: IUniform<number>, rear: Vector2, lengths: Vector2) {
  return new ShaderMaterial({
    name: 'city-trains', side: DoubleSide, uniforms: { mist, rear: { value: rear }, lengths: { value: lengths } },
    vertexShader: `attribute vec3 _track; varying vec3 vTrack; ${world} void main() { vTrack = _track; ${place} }`,
    fragmentShader: /* glsl */`uniform vec2 rear, lengths; varying vec3 vTrack; ${world} ${haze}
      void main() { ${seen}
        bool second = vTrack.z > .5; float a = vTrack.x - (second ? rear.y : rear.x), y = mod(a, 18.);
        if (a < 0. || a > (second ? lengths.y : lengths.x) || y < .5 || y > 17.5) discard;
        float pane = step(mod(y - 1.2, 1.95), 1.45) * step(1.2, y) * step(y, 16.8) * step(.42, vTrack.y) * step(vTrack.y, .78);
        gl_FragColor = vec4(haze(vec3(.012, .013, .03) + pane * vec3(1., .66, .32) * 2.3, ray, far), 1.); }`,
  })
}

/** Sky and moon, drawn behind everything. Rays come from the lens alone, so the reflection can use it too. */
export function skyMaterial(mist: IUniform<number>) {
  return new ShaderMaterial({
    name: 'city-sky', uniforms: { mist }, depthWrite: false,
    vertexShader: /* glsl */`varying vec3 vRay;
      void main() { vec3 v = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.); vRay = transpose(mat3(viewMatrix)) * v; gl_Position = vec4(position.xy, .999999, 1.); }`,
    fragmentShader: /* glsl */`varying vec3 vRay; ${noise} ${haze} ${sky}
      void main() {
        vec3 d = normalize(vRay); vec3 c = skyColour(d.y + (clouds(vec3(d.x, d.y * 3.2, -d.z) * 2.6 + 11.) - .5) * .34);
        // The moon is a ball 46 m across, 1,042 m away, with soft grey seas.
        vec3 m = normalize(vec3(-268., 448.4, -900.)); float across = length(d - m * dot(d, m)) / .0441, soft = fwidth(across);
        if (dot(d, m) > 0. && across < 1.1) {
          vec3 face = (d - m) * 1042. * .022 + 3.;
          vec3 seas = mix(vec3(.52, .52, .82), vec3(1., .97, 1.16), smoothstep(.34, .68, clouds(face)));
          c = mix(c, seas * .95, 1. - smoothstep(1. - soft, 1. + soft, across));
        }
        gl_FragColor = vec4(haze(c, d, 6000.), 1.); }`,
  })
}

const BEYOND = 2500 // metres; the last tower is much nearer
/** Aircraft far off behind the towers: a white lamp each, and a red one behind it. */
export function trafficMaterial(clock: IUniform<number>) {
  return new ShaderMaterial({
    name: 'city-traffic', transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { clock, size: { value: 4 } },
    vertexShader: /* glsl */`attribute vec4 flight; uniform float clock, size; varying vec3 vLamp;
      void main() {
        float x = mod(position.x + flight.x * (clock + flight.y) + 170., 340.) - 170., tail = flight.z;
        vLamp = mix(vec3(1., .95, .8), vec3(1.4, .15, .3), tail); gl_PointSize = size;
        vec3 spot = vec3(x - sign(flight.x) * 5. * tail, position.y + 1.5 * sin(clock * .8 + flight.y), position.z), eye = vec3(0., ${EYE_HEIGHT}, 0.);
        // Pushed out past the last tower along the line of sight, so every building hides them.
        gl_Position = projectionMatrix * viewMatrix * vec4(eye + (spot - eye) * ${BEYOND}. / -position.z, 1.); }`,
    fragmentShader: `varying vec3 vLamp; void main() { vec2 d = gl_PointCoord - .5; gl_FragColor = vec4(vLamp * exp(-dot(d, d) * 14.) * .9, 1.); }`,
  })
}

/** The wet roof: a mirror picture of the city, sharp in the puddles and smeared on rough concrete. */
export const roofShader = {
  name: 'city-roof',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, clock: { value: 0 }, wet: { value: 1 }, mist: { value: 1 }, texel: { value: new Vector2() } },
  vertexShader: /* glsl */`uniform mat4 textureMatrix; varying vec4 vMirror; ${world} void main() { vMirror = textureMatrix * vec4(position, 1.); ${place} }`,
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float clock, wet; uniform vec2 texel; varying vec4 vMirror; ${world}
    ${noise} ${haze} ${lighting}
    void main() { ${seen}
      vec2 p = vWorld.xz; float puddle = 1. - smoothstep(.44, .56, clouds(vec3(p * .22, 4.7)));
      float rough = mix(.30, .035, puddle);
      vec2 slope = (vec2(noise(vec3(p * 3.2, 0.)), noise(vec3(p * 3.2, 9.))) - .5) * .5 + (vec2(noise(vec3(p * 9., 3.)), noise(vec3(p * 9., 5.))) - .5) * .25 * (1. - puddle);
      float ring = 0.;
      if (wet > .5) {
        slope += (vec2(noise(vec3(p * vec2(2.4, 6.), clock * .9)), noise(vec3(p * vec2(3.1, 8.) + 40., clock * 1.3))) - .5) * .35;
        for (int k = 0; k < 2; k++) {   // drops land and leave a ring
          vec2 grid = p * (k == 0 ? .9 : 1.35) + float(k) * 17.3, id = floor(grid);
          float seed = hash(vec3(id, 1.)), beat = clock * (.55 + .5 * seed) + seed * 19., age = fract(beat);
          vec2 land = vec2(hash(vec3(id, floor(beat))), hash(vec3(id, floor(beat) + 91.))) * .5 + .25;
          float away = length(fract(grid) - land), wave = (1. - smoothstep(0., .030, abs(away - age * .25))) * (1. - age) * (1. - age);
          ring += wave; slope += normalize(fract(grid) - land + 1e-4) * wave * .7;
        }
      }
      vec2 at = vMirror.xy / vMirror.w + slope * vec2(.020, .034) * min(1., 14. / far) * mix(.55, .8, puddle);
      float blur = log2(1. + rough * 46.); vec2 reach = texel * exp2(blur) * vec2(.45, 1.1);
      vec3 mirror = unpack(textureLod(tDiffuse, at, blur * .7).rgb) * .34 + (unpack(textureLod(tDiffuse, at + reach * vec2(.4, 1.), blur).rgb) + unpack(textureLod(tDiffuse, at + reach * vec2(-1., .35), blur).rgb)
        + unpack(textureLod(tDiffuse, at + reach * vec2(1., -.35), blur).rgb) + unpack(textureLod(tDiffuse, at + reach * vec2(-.4, -1.), blur).rgb)) * .165;
      float grazing = pow(1. - abs(ray.y) / far, 5.), shine = .072 + .928 * grazing * mix(.8, 1.15, puddle);
      vec3 c = vec3(.018, .02, .03) * light(vWorld, vec3(0., 1., 0.)) + mirror * shine;
      // Between the puddles, rough concrete scatters the city's light into a pale, even sheen.
      vec3 wash = unpack(textureLod(tDiffuse, vMirror.xy / vMirror.w + vec2(0., .06), 6.).rgb) + unpack(textureLod(tDiffuse, vMirror.xy / vMirror.w + vec2(0., .22), 7.).rgb);
      float dry = 1. - puddle, grit = .8 + .4 * noise(vec3(p * 5.5, 2.)) * (.5 + noise(vec3(p * 31., 6.)));
      c = mix(c, c * 1.25 + (wash * .05 + vec3(.012, .011, .018)) * grit, dry);
      c += ring * (vec3(.06, .075, .13) + mirror) * .28;
      gl_FragColor = vec4(haze(c, ray, far), 1.); }`,
}

/** Rain picks up the colour of whatever glows behind it, from the last frame's blurred picture. */
export function rainMaterial(clock: IUniform<number>, behind: IUniform<Texture | null>) {
  return new ShaderMaterial({
    name: 'city-rain', transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { clock, behind, spread: { value: 1 }, turn: { value: 0 }, screen: { value: new Vector4(1, 1, 0, 0) } },
    vertexShader: /* glsl */`attribute vec4 streak; uniform float clock, spread, turn; uniform vec4 screen; varying vec2 vQuad; varying float vStrength;
      void main() {
        float away = streak.z, top = ${EYE_HEIGHT} + away * 1.1, span = top + 1.;
        float y = top - mod(streak.y * span + clock * 10.5 * (.9 + .2 * streak.w), span), size = .30 + .006 * away;
        // Streaks stay put as the camera leans; one that leaves the view comes back in on the other side.
        float reach = away * spread, side = mod(streak.x * reach - cos(turn) * cameraPosition.x - sin(turn) * cameraPosition.z + reach, 2. * reach) - reach;
        vec3 head = vec3(cos(turn) * side + sin(turn) * away, y, sin(turn) * side - cos(turn) * away) + vec3(cameraPosition.x, 0., cameraPosition.z);
        float wide = max(.0035, away * screen.x);
        vec3 right = vec3(cos(turn), 0., sin(turn));
        vec3 spot = head + (vec3(0., 1., 0.) + right * .11) * position.y * size + right * position.x * wide;
        vQuad = position.xy; vStrength = streak.w * (away > 8. ? .15 : .09) * smoothstep(-.1, .3, y);
        gl_Position = projectionMatrix * viewMatrix * vec4(spot, 1.); }`,
    fragmentShader: /* glsl */`uniform sampler2D behind; uniform vec4 screen; varying vec2 vQuad; varying float vStrength;
      void main() { vec3 lit = texture2D(behind, gl_FragCoord.xy * screen.zw).rgb;
        gl_FragColor = vec4((vec3(.17, .22, .47) + lit * 1.3) * sin(3.1416 * vQuad.y) * vStrength, 1.); }`,
  })
}
