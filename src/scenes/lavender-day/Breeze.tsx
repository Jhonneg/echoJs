import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, type Mesh } from 'three'
import type { GraphicsQuality } from '../../engine/quality'
import { DAY } from './story'
import { KICKS, ORDER, projection, type DayUniforms } from './frame'
import { random } from './petalsPath'
import { petalsFragment, TINTS } from './petalsShaders'

const COUNT = { low: 480, standard: 1000 }, SIZE = { low: 1.25, standard: 1 }

/** Petals the wind carries across the whole picture all song long. The louder the song, the more of them. */
function createBreeze(count: number) {
  const r = random(29), geometry = new InstancedBufferGeometry(), trip = new Float32Array(count * 4), form = new Float32Array(count * 4)
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3))
  geometry.setIndex([0, 1, 2, 2, 1, 3])
  for (let i = 0; i < count; i++) {
    const far = r(), lane = Math.floor(r() * 5), seconds = 8 + 11 * far + 3 * r()
    // A whole number of trips fits in the wind clock's round, so nothing jumps when it wraps. The first petals are the first to fly.
    trip.set([r(), Math.round(DAY.windWrap / seconds), 3.2 * 11 ** far, (i + r()) / count], i * 4)
    form.set([lane, (r() + r() + r() - 1.5) / 1.5, r(), Math.floor(r() * 6) + .999 * r()], i * 4)
  }
  geometry.setAttribute('trip', new InstancedBufferAttribute(trip, 4)); geometry.setAttribute('form', new InstancedBufferAttribute(form, 4))
  geometry.instanceCount = count
  return geometry
}

const vertex = `
attribute vec4 trip, form;
uniform vec4 clock, air;
uniform vec2 kicks[${KICKS}];
varying vec4 vColor;
varying vec3 vLeaf;
varying float vTurn;
${projection}
const float ASPECT = 16./9., TAU = 6.2831853;
float sq(float x){ return x*x; }
// Where the petal is, e seconds of wind from now. Petals share five winding lanes, so they gather into loose ribbons.
vec3 fly(float e, out float along){
  float t = clock.x+e, lane = form.x, close = 1.-clamp(log(trip.z/3.2)/log(11.), 0., 1.);
  along = fract(trip.x+t*trip.y/${DAY.windWrap.toFixed(6)});
  float u = 1.10-1.22*along;
  // The two highest lanes leave the clouds and sail over the sun or past the summit.
  float climb = 1.-u, high = lane > 3.5 ? .50*smoothstep(.12, .95, climb) : lane > 2.5 ? .30*sin(3.14159*clamp(climb, 0., 1.)) : 0.;
  float v = mix(.35, .19, close)+.030*(min(lane, 2.)-1.)*(1.+1.8*close)+high;
  float gather = .35+.65*sq(sin(4.1*u+2.3*lane+.35*t));
  v += (.034+.030*close)*sin(6.5*u+1.9*lane+.25*t) + .010*sin(17.*u-.6*t+TAU*form.z) + form.y*gather*(.052+.075*close);
  // Every kick tosses them up a little.
  float hop = 0.;
  for (int i = 0; i < ${KICKS}; i++) { float age = kicks[i].x+e; if (kicks[i].x >= 0.) hop += kicks[i].y*smoothstep(0., .22, age)*exp(-2.6*age); }
  v += (.020+.030*close)*(.5+form.z)*hop/(1.+.4*hop);
  return vec3(u, v, trip.z);
}
void main(){
  float along, other, shown = clamp((air.x*1.08-trip.w)/.08, 0., 1.);
  vec3 now = fly(.0135, along), before = fly(-.0135, other);
  shown *= smoothstep(0., .06, along)*(1.-smoothstep(.93, 1., along));
  if (shown <= .004 || other > along) { gl_Position = vec4(2., 2., 2., 1.); vColor = vec4(0.); vLeaf = vec3(9.); vTurn = 0.; return; }
  vec3 at = .5*(now+before);
  float size = SIZE*mix(.0052, .0165, pow(3.2/at.z, .75))*(.7+.7*form.z)*sqrt(shown);
  float rate = floor((1.3+1.5*fract(form.z*7.3))*200.)/200., turned = cos(rate*clock.x+TAU*trip.x), flip = .30+.70*sqrt(turned*turned*.95+.05);
  float room = 1.12+.0011/size; vLeaf = vec3(position.xy*room, .16*(form.z*2.-1.)); vTurn = turned;
  vec2 leaf = position.xy*room*vec2(.30*flip, .5), go = (now.xy-before.xy)*vec2(ASPECT, 1.);
  float far = length(go), angle = atan(go.y, go.x)-1.5707963+.8*sin(1.1*clock.x+TAU*form.z), c = cos(angle), s = sin(angle);
  vec2 e = go/max(far, 1e-6), p = mat2(c, s, -s, c)*leaf*size;
  float half_ = max(size*length(vec2(dot(vec2(-s, c), e)*.5, dot(vec2(c, s), e)*.30*flip)), 1e-5);
  p += e*dot(p, e)/half_*far*.5;
  gl_Position = clipPoint(at.xy+p/vec2(ASPECT, 1.), at.z);
  float kind = floor(form.w);
  vec3 tint = ${TINTS}*(.88+.24*fract(form.w));
  vColor = vec4(tint, .92*clamp(shown*2., 0., 1.)*pow(max(2.*half_/(2.*half_+far), .10), .85));
}`

export function Breeze({ uniforms, quality }: { uniforms: DayUniforms, quality: GraphicsQuality }) {
  const low = quality === 'low', count = low ? COUNT.low : COUNT.standard, mesh = useRef<Mesh>(null)
  const geometry = useMemo(() => createBreeze(count), [count])
  const shader = useMemo(() => vertex.replace('SIZE', (low ? SIZE.low : SIZE.standard).toFixed(3)), [low])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(() => { if (mesh.current) mesh.current.visible = uniforms.air.value.x > 0 })
  return <mesh ref={mesh} geometry={geometry} frustumCulled={false} renderOrder={ORDER.petals}>
    <shaderMaterial key={quality} uniforms={uniforms} vertexShader={shader} fragmentShader={petalsFragment} transparent depthWrite={false} toneMapped={false} side={2} />
  </mesh>
}
