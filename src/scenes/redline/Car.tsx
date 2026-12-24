import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, Vector2, type Group, type ShaderMaterial } from 'three'
import { Facets, type Point } from './shapes'
import { addCoachwork, axles, lampOffsets, wheelBuffers } from './coachwork'
import { chassisPose, fullThrottle, type DriveState, RADIUS } from './drive'
import { regionShader } from './regions'
import { evening, grading, sunPosition } from './horizon'
import { sun, sunHeight } from './sun'
import type { Lighting } from './music'

const ink = 0x110e20,
  steel = 0x53445a,
  chrome = 0xffc08a
const g = new Facets()
// Cross-sections of the wedge, from the nose to the tail.
const stations = [
  [-2.26, 0.88, 0.47],
  [-2, 0.95, 0.54],
  [-1.64, 0.98, 0.76],
  [-1.15, 0.98, 0.8],
  [-0.75, 0.95, 0.8],
  [0.25, 0.94, 0.81],
  [0.79, 1.01, 0.9],
  [1.5, 1.048, 0.94],
  [2.02, 1.03, 0.93],
  [2.15, 0.974, 0.89],
]
for (const side of [-1, 1]) {
  function section([z, w, h]: number[]): Point[] {
    return [
      [0, h, z],
      [side * (w - 0.16), h, z],
      [side * (w - 0.046), h - 0.022, z],
      [side * w, h - 0.085, z],
      [side * w, z > 0.7 ? 0.783 : 0.716, z],
    ]
  }
  for (let i = 1; i < stations.length; i++) {
    const a = section(stations[i - 1]),
      b = section(stations[i])
    for (let j = 0; j < 4; j++) g.quad([-1, -1.5, -0.8, -0.54][j], a[j], b[j], b[j + 1], a[j + 1])
  }
  // Flared wheel wells, with the sill cut around each tyre.
  function edge(z: number): Point {
    const dist = Math.min(...axles.map((a) => Math.abs(z - a.z)))
    // Tyres retain their circular profile when the painted shell is compressed.
    const y = dist > 0.375 ? 0.302 : 0.34 + Math.sqrt(0.375 ** 2 - dist ** 2) / 0.86
    const width = z > 0.7 ? 1.026 : 0.954
    return [side * (width + (dist < 0.42 ? 0.026 : 0)), y, z]
  }
  function arch(p: Point): Point {
    return [p[0] - side * 0.012, p[1] + 0.026, p[2]]
  }
  for (let k = 0; k < 110; k++) {
    const a = edge(-2.26 + 0.04 * k),
      b = edge(-2.26 + 0.04 * (k + 1))
    const h = a[2] > 0.7 ? 0.8 : 0.72
    g.quad(-0.87, a, b, arch(b), arch(a))
    g.quad(-0.55, arch(a), arch(b), [b[0], h, b[2]], [a[0], h, a[2]])
  }
  g.box(side * 0.96, 0.22, 0, 0.12, 0.115, 1.91, -0.45, -1, -0.64)
  g.box(side * 0.962, 0.48, 0.04, 0.025, 0.38, 1.69, ink)
  for (let k = 0; k < 5; k++) g.box(side * 0.978, 0.316 + k * 0.078, 0.03, 0.069, 0.042, 1.72, -0.56, -1, -0.7)
  g.box(side * 0.932, 0.911, -0.59, 0.24, 0.05, 0.086, ink)
  g.box(side * 1.065, 0.936, -0.62, 0.22, 0.115, 0.19, ink, -1.55, -0.9)
  // Trapezoidal greenhouse and buttresses behind the side glass.
  const a: Point = [side * 0.866, 0.795, -1.06],
    b: Point = [side * 0.627, 1.246, -0.27]
  const c: Point = [side * 0.66, 1.245, 0.535],
    d: Point = [side * 0.875, 0.864, 0.92]
  g.quad(0x211939, a, b, c, d)
  g.quad(-1.28, c, d, [side * 0.872, 0.935, 1.72], [side * 0.714, 1.214, 0.57])
  g.quad(-0.6, c, [side * 0.872, 0.935, 1.72], [side * 0.73, 0.934, 1.72], [side * 0.59, 1.195, 0.55])
  g.box(side * 0.627, 1.245, 0.113, 0.045, 0.034, 0.85, -1.6)
}
g.box(0, 0.4, -2.19, 1.78, 0.38, 0.18, -0.8)
g.box(0, 0.512, 1.97, 1.97, 0.365, 0.24, -0.48)
g.box(0, 1.24, 0.135, 1.28, 0.048, 0.845, -1.05, -1.6)
g.quad(0xd57658, [-0.86, 0.8, -1.08], [0.86, 0.8, -1.08], [0.63, 1.24, -0.27], [-0.63, 1.24, -0.27])
g.quad(ink, [-0.64, 1.22, 0.56], [0.64, 1.22, 0.56], [0.755, 0.937, 1.75], [-0.755, 0.937, 1.75])
// Fold the louvres over the dark rear glass, leaving a slim reflected edge.
for (let i = 0; i < 8; i++) {
  const w = 0.619 + i * 0.016
  const y = 1.23 - i * 0.036
  const z = 0.59 + i * 0.148
  g.quad(i < 2 ? 0x83445b : 0x4b324c,
    [-w, y, z], [w, y, z], [w + 0.011, y - 0.012, z + 0.107], [-w - 0.011, y - 0.012, z + 0.107])
  g.box(0, y - 0.022, z + 0.107, 2 * w + 0.022, 0.025, 0.014, ink, 0x965566)
}
g.box(0, 1.256, 0.55, 1.29, 0.024, 0.043, 0xff9859)
g.box(0, 1.215, 0.699, 0.37, 0.017, 0.02, 0xff3827)
// Rear fascia. The painted shoulders wrap a recessed, ribbed grille.
g.box(0, 0.637, 2.128, 1.956, 0.486, 0.087, -0.85)
g.box(0, 0.673, 2.177, 1.855, 0.304, 0.032, ink)
g.box(0, 0.83, 2.184, 1.88, 0.023, 0.046, -1.32)
for (let i = 0; i < 8; i++) g.box(0, 0.546 + i * 0.035, 2.202, 0.66, 0.013, 0.025, 0x302738)
g.box(0, 0.67, 2.22, 0.056, 0.077, 0.012, chrome)
g.box(0, 0.672, 2.23, 0.031, 0.046, 0.01, ink)
g.box(0, 0.457, 2.15, 2.004, 0.092, 0.154, -0.52, -1.4)
g.box(0, 0.386, 2.174, 2.015, 0.049, 0.125, ink)
g.box(0, 0.326, 2.127, 1.89, 0.081, 0.124, -0.7, -1)
g.box(0, 0.252, 2.123, 1.4, 0.094, 0.129, ink, steel)
g.box(0, 0.262, 2.2, 1.47, 0.022, 0.034, -0.32)
for (const side of [-1, 1]) {
  g.box(side * 0.963, 0.69, 2.122, 0.095, 0.348, 0.135, -0.83, -1.41, -0.53)
  g.box(side * 0.987, 0.63, 2.037, 0.077, 0.398, 0.15, -1, -1.65, -0.47)
  // Smoked surround beneath the lenses and a black recess behind each pair of pipes.
  g.box(side * 0.615, 0.675, 2.196, 0.587, 0.245, 0.021, 0x180c1c)
  g.box(side * 0.853, 0.331, 2.196, 0.164, 0.032, 0.014, 0xe82726)
  g.box(side * 0.557, 0.249, 2.201, 0.38, 0.16, 0.056, ink)
}
g.box(0, 0.865, 2.179, 1.94, 0.078, 0.072, -0.7)
g.box(0, 0.86, 2.216, 1.87, 0.025, 0.008, ink)
// Embossed plate lettering.
g.box(0, 0.35, 2.239, 0.546, 0.169, 0.035, ink)
g.box(0, 0.35, 2.26, 0.513, 0.134, 0.014, 0xefbc86)
// JONEE, five cells high. N is four cells wide so its diagonal reads.
const E = ['###', '#..', '###', '#..', '###']
const letters = [
  ['..#', '..#', '..#', '#.#', '.#.'],
  ['###', '#.#', '#.#', '#.#', '###'],
  ['#..#', '##.#', '#.##', '#..#', '#..#'],
  E,
  E,
]
let column = -(letters.reduce((width, rows) => width + rows[0].length + 1, -1) - 1) / 2
for (const rows of letters) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++)
      if (row[x] === '#') g.box((column + x) * 0.016, 0.35 + (2 - y) * 0.018, 2.269, 0.0165, 0.0185, 0.005, ink)
  })
  column += rows[0].length + 1
}
// Corner returns, bumper seams and the inset number-plate recess.
for (const side of [-1, 1]) {
  g.quad(
    -0.36,
    [side * 0.97, 0.287, 2.19],
    [side * 1.01, 0.38, 2.19],
    [side * 0.94, 0.38, 2.2],
    [side * 0.83, 0.287, 2.2]
  )
  g.box(side * 0.59, 0.489, 2.229, 0.749, 0.011, 0.005, -1.45)
  g.box(side * 0.942, 0.688, 2.195, 0.016, 0.277, 0.016, -1.14)
  g.box(side * 0.895, 0.303, 2.202, 0.085, 0.015, 0.017, ink)
  g.box(side * 0.39, 0.348, 2.206, 0.134, 0.088, 0.014, -0.39)
  g.box(side * 0.39, 0.354, 2.218, 0.079, 0.012, 0.009, steel)
  g.box(side * 0.272, 0.351, 2.25, 0.017, 0.159, 0.029, -0.4)
  g.box(side * 0.235, 0.35, 2.275, 0.012, 0.012, 0.005, steel)
}
g.box(0, 0.45, 2.242, 0.556, 0.019, 0.082, -0.25, -0.5)
g.box(0, 0.434, 2.261, 0.38, 0.009, 0.018, 0xffce8e)
const firstWingVertex = addCoachwork(g)
const shell = g.buffers()
const travel = new Float32Array(shell.position.length / 3)
for (let i = firstWingVertex; i < travel.length; i++) {
  if (shell.position[i * 3 + 1] > 1.3) travel[i] = 0.5
}
const vertex = `
attribute vec3 tint;
attribute float travel;
uniform float deployment;
varying vec3 rgb;
varying vec3 surface;
varying vec3 world;
void main(){
  rgb=tint;
  vec3 p=position;
  // The glass slopes in above the shoulders. Roll the outer corners
  // of the bumper forward to catch a narrow band of reflected sky.
  p.y=.34+(position.y-.34-travel*(1.-deployment))*.86;
  p.z-=.09*smoothstep(.89,1.04,abs(p.x))*smoothstep(1.97,2.14,p.z);
  surface=p;
  world=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment = `
${grading}
${regionShader}
${sunPosition}
${evening}
varying vec3 rgb;
varying vec3 surface;
varying vec3 world;
uniform vec3 enamel;
uniform float distanceAlong;

// Approximate the environment as broad bands in the reflected view.
// Preserve the hand-painted facets beneath a lighter clear coat.
vec3 clearCoat(vec3 base,vec3 normal,vec3 area){
  vec3 eye=normalize(cameraPosition-world);
  vec3 ray=reflect(-eye,normal);
  float grazing=1.-abs(dot(normal,eye));
  float cool=area.y+area.z;
  vec3 ground=mix(vec3(.84,.39,.10),vec3(.54,.12,.09),area.x);
  ground=mix(ground,vec3(.84,.39,.72),area.y);
  ground=mix(ground,vec3(.27,.17,.40),area.z);
  vec3 rim=mix(vec3(1.,.66,.32),vec3(1.,.61,.86),cool);
  vec3 sky=mix(rim,vec3(.32,.16,.50),smoothstep(.13,.66,ray.y));
  vec3 light=mix(ground,sky,smoothstep(-.12,.12,ray.y));
  float horizon=1.-smoothstep(.02,.17,abs(ray.y-.08));
  float shine=1.-smoothstep(.005,.16,length(ray-normalize(vec3(sun,-1.))));
  float coat=.09+.28*grazing*grazing+.1*horizon;
  return mix(base,light,coat)+rim*(.12*horizon+.58*shine);
}

void main(){
  vec3 p=surface;
  vec3 color=rgb;
  // Derive the visible face after suspension, wing and bumper deformation.
  vec3 normal=normalize(cross(dFdx(world),dFdy(world)));
  if(rgb.r<0.){
    float value=-rgb.r;
    float shoulder=smoothstep(.77,1.04,abs(p.x));
    vec3 area=regions(distanceAlong);
    color=mix(vec3(.07,.038,.115),enamel,min(value*.9,1.));
    color*=.63+.37*smoothstep(.25,.82,p.y);
    color+=vec3(.42,.24,.16)*max(0.,value-1.);
    // A shallow crown across the top panels rolls the highlight off the edges.
    normal=normalize(normal+vec3(.48*p.x*max(0.,normal.y),0.,0.));
    color=clearCoat(color,normal,area);
    color+=mix(vec3(.2,.095,.035),vec3(.14,.085,.23),area.y+area.z)*shoulder*value;
    // Keep more of the paint than of the scenery, so the car still leads the picture.
    color=mix(color,nightfall(color),.62);
  }
  // Lamp spill on the recess and bumper stays attached to the chassis.
  if(p.z>2.12){
    float x=abs(p.x);
    float dx=min(abs(x-${lampOffsets[0]}),abs(x-${lampOffsets[1]}));
    float d=length(max(vec2(dx,abs(p.y-.63))-vec2(.10,.06),0.));
    color+=vec3(.31,.034,.015)*(1.+.5*dusk)*exp(-14.*d);
    color+=vec3(.095,.009,.005)*(1.+1.8*dusk)*exp(-5.*d);
  }
  gl_FragColor=vec4(grade(color),1.);
}`

// Two ribbons in one draw, one at the lamps and one at the exhaust tips.
// X and Y are shell coordinates after compression, Z is distance along the ribbon.
const ribbons = new Float32Array([0.66, 0.261].flatMap(y => [
  -1.15, y, 0, -1.15, y, 1, 1.15, y, 1,
  -1.15, y, 0, 1.15, y, 1, 1.15, y, 0,
]))
const trailVertex = `
uniform float strength;
uniform float turbo;
uniform float kick;
varying vec3 ribbon;
void main(){
  ribbon=position;
  float z=position.y>.5
    ? 2.26+position.z*strength*(3.35+1.05*turbo)
    : 2.32+position.z*(turbo*1.65+kick*(.95-.3*turbo));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,z,1.);
}`
const trailFragment = `
uniform float strength;
uniform float turbo;
uniform float kick;
varying vec3 ribbon;
void main(){
  float x=abs(ribbon.x);
  float fade=1.-ribbon.z;
  if(ribbon.y>.5){
    float d=min(abs(x-${lampOffsets[0]}),abs(x-${lampOffsets[1]}));
    float core=1.-smoothstep(.018,.106,d);
    float halo=1.-smoothstep(.0,.255,d);
    vec3 light=vec3(.87,.095,.052)*core+vec3(.38,.026,.032)*halo;
    light+=turbo*vec3(.45,.23,.09)*core;
    gl_FragColor=vec4(light,strength*fade*smoothstep(0.,.38,fade));
  }else{
    float d=min(abs(x-.476),abs(x-.635));
    float jet=1.-smoothstep(.005,.069,d/(.22+.78*fade));
    float glow=1.-smoothstep(.0,.19,d);
    vec3 flame=mix(vec3(1.,.16,.015),vec3(1.,.88,.51),fade*fade);
    gl_FragColor=vec4(flame*jet+vec3(.76,.16,.025)*glow,max(turbo,min(1.,1.3*kick))*fade);
  }
}`

const wheel = wheelBuffers()
const wheelVertex = `
attribute vec3 tint;
varying vec3 rgb;
void main(){
  vec3 p=(modelMatrix*vec4(position,1.)).xyz;
  rgb=tint*(.5+.5*smoothstep(.02,.57,p.y));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const wheelFragment = `varying vec3 rgb; void main(){ gl_FragColor=vec4(rgb,1.); }`

function Wheel({ side, x, z }: { side: number; x: number; z: number }) {
  return (
    <mesh position={[side * x, RADIUS, z]} scale={[side, 1, 1]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[wheel.position, 3]} />
        <bufferAttribute attach="attributes-tint" args={[wheel.tint, 3]} />
      </bufferGeometry>
      <shaderMaterial vertexShader={wheelVertex} fragmentShader={wheelFragment} side={DoubleSide} />
    </mesh>
  )
}

type Props = { paint: string; drive: RefObject<DriveState>; lighting: RefObject<Lighting> }
export function Car({ paint, drive, lighting }: Props) {
  const chassis = useRef<Group>(null),
    wheels = useRef<Group>(null)
  const finish = useRef<ShaderMaterial>(null)
  const trails = useRef<ShaderMaterial>(null)
  const trailUniforms = useMemo(() => ({ strength: { value: 0 }, turbo: { value: 0 }, kick: { value: 0 } }), [])
  const uniforms = useMemo(
    () => ({ enamel: { value: new Color(paint).convertLinearToSRGB() }, distanceAlong: { value: 0 }, sun: { value: new Vector2(sun.x, sun.y) }, dusk: { value: 0 }, deployment: { value: 0 } }),
    [paint]
  )
  useFrame(() => {
    finish.current!.uniforms.distanceAlong.value = drive.current.distance
    finish.current!.uniforms.dusk.value = lighting.current.dusk
    finish.current!.uniforms.sun.value.y = sunHeight(lighting.current.dusk)
    const effect = fullThrottle(drive.current.speed, drive.current.sustain, drive.current.actionSeconds)
    finish.current!.uniforms.deployment.value = effect.wing
    trails.current!.uniforms.strength.value = effect.trails
    trails.current!.uniforms.turbo.value = drive.current.turbo
    trails.current!.uniforms.kick.value = lighting.current.flame
    const pose = chassisPose(drive.current, lighting.current.dip)
    chassis.current!.position.y = pose.heave
    chassis.current!.rotation.x = pose.pitch
    chassis.current!.rotation.z = pose.roll
    for (const wheel of wheels.current!.children) wheel.rotation.x = pose.wheel
  })
  return (
    <>
      <group ref={chassis}>
        <mesh>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[shell.position, 3]} />
            <bufferAttribute attach="attributes-travel" args={[travel, 1]} />
            <bufferAttribute attach="attributes-tint" args={[shell.tint, 3]} />
          </bufferGeometry>
          <shaderMaterial
            ref={finish}
            uniforms={uniforms}
            vertexShader={vertex}
            fragmentShader={fragment}
            side={DoubleSide}
          />
        </mesh>
        <mesh>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[ribbons, 3]} />
          </bufferGeometry>
          <shaderMaterial
            ref={trails}
            uniforms={trailUniforms}
            vertexShader={trailVertex}
            fragmentShader={trailFragment}
            transparent
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={wheels}>
        {axles.map(({ x, z }) => [-1, 1].map((side) => <Wheel key={side + ':' + z} side={side} x={x} z={z} />))}
      </group>
    </>
  )
}
