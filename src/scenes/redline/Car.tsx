import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, DoubleSide, type Group, type ShaderMaterial } from 'three'
import { Facets, type Point } from './shapes'
import { chassisPose, RADIUS } from './drive'

const ink = 0x110e20,
  rubber = 0x0f0d17,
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
const axles = [-1.34, 1.64]
for (const side of [-1, 1]) {
  function section([z, w, h]: number[]): Point[] {
    return [
      [0, h, z],
      [side * (w - 0.16), h, z],
      [side * (w - 0.046), h - 0.022, z],
      [side * w, h - 0.085, z],
      [side * w, 0.716, z],
    ]
  }
  for (let i = 1; i < stations.length; i++) {
    const a = section(stations[i - 1]),
      b = section(stations[i])
    for (let j = 0; j < 4; j++) g.quad([-1, -1.5, -0.8, -0.54][j], a[j], b[j], b[j + 1], a[j + 1])
  }
  // Flared wheel wells, with the sill cut around each tyre.
  function edge(z: number): Point {
    const dist = Math.min(...axles.map((a) => Math.abs(z - a)))
    const y = dist > 0.375 ? 0.302 : 0.34 + Math.sqrt(0.375 ** 2 - dist ** 2)
    return [side * (z > 0.7 ? 1.026 : 0.954), y, z]
  }
  for (let k = 0; k < 110; k++) {
    const a = edge(-2.26 + 0.04 * k),
      b = edge(-2.26 + 0.04 * (k + 1))
    g.quad(-0.55, a, b, [b[0], 0.72, b[2]], [a[0], 0.72, a[2]])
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
for (let i = 0; i < 9; i++) {
  g.box(
    0,
    1.215 - i * 0.032,
    0.625 + i * 0.133,
    1.24 + i * 0.025,
    0.029,
    0.128,
    0x1c1327,
    i < 2 ? 0x935062 : 0x644155
  )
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
  for (const x of [0.473, 0.752]) {
    g.box(side * x, 0.675, 2.203, 0.266, 0.204, 0.023, 0x9b1027)
    g.box(side * x, 0.684, 2.219, 0.246, 0.162, 0.012, 0xff2d22)
    g.box(side * x, 0.704, 2.228, 0.221, 0.094, 0.01, 0xff8161)
    g.box(side * x, 0.713, 2.234, 0.208, 0.026, 0.008, 0xffdd90)
  }
  for (let j = 0; j < 6; j++) g.box(side * 0.615, 0.554 + j * 0.046, 2.246, 0.584, 0.014, 0.018, 0x351021)
  g.box(side * 0.853, 0.331, 2.196, 0.164, 0.032, 0.014, 0xe82726)
  // Dark valance surrounds the twin rolled exhaust tips on each side.
  g.box(side * 0.557, 0.249, 2.201, 0.38, 0.158, 0.056, ink)
  for (const x of [0.476, 0.635]) {
    for (let i = 0; i < 18; i++) {
      const point = (k: number, r: number, z: number): Point => [
        side * x + r * Math.cos((k * Math.PI) / 9),
        0.248 + r * Math.sin((k * Math.PI) / 9),
        z,
      ]
      g.quad(
        i < 9 ? 0x976359 : steel,
        point(i, 0.068, 2.22),
        point(i + 1, 0.068, 2.22),
        point(i + 1, 0.068, 2.32),
        point(i, 0.068, 2.32)
      )
      g.quad(
        i < 9 ? 0xffdaae : 0xa8888e,
        point(i, 0.068, 2.32),
        point(i + 1, 0.068, 2.32),
        point(i + 1, 0.052, 2.32),
        point(i, 0.052, 2.32)
      )
      g.tri(0x0a0812, point(i, 0.052, 2.32), point(i + 1, 0.052, 2.32), [side * x, 0.248, 2.32])
    }
  }
  for (let j = 0; j < 3; j++) g.box(side * (0.106 + j * 0.134), 0.191, 2.196, 0.025, 0.103, 0.104, 0x423042)
}
// Ducktail with a thin sunlit lip.
g.box(0, 0.885, 2.09, 1.963, 0.058, 0.168, -0.78)
g.box(0, 0.934, 2.151, 2.036, 0.057, 0.142, -1.16, -1.9)
g.box(0, 0.962, 2.213, 2.009, 0.008, 0.029, 0xffba71)
g.box(0, 0.858, 2.188, 1.943, 0.021, 0.025, ink)
// Embossed plate lettering.
g.box(0, 0.35, 2.239, 0.546, 0.169, 0.035, ink)
g.box(0, 0.35, 2.26, 0.513, 0.134, 0.014, 0xefbc86)
const letters = ['75655', '74747', '65556', '44447', '72227', '57775', '74747']
letters.forEach((letter, i) => {
  for (let y = 0; y < 5; y++)
    for (let x = 0; x < 3; x++) {
      if (Number(letter[y]) & (4 >> x))
        g.box((i * 4 + x - 13) * 0.016, 0.35 + (2 - y) * 0.018, 2.269, 0.0165, 0.0185, 0.005, ink)
    }
})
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
const shell = g.buffers()
const vertex = `
attribute vec3 tint;
uniform vec3 enamel;
uniform float distanceAlong;
varying vec3 rgb;
void main(){
  float facing = normalize(cameraPosition - (modelMatrix*vec4(position,1.)).xyz).x;
  float highlight=smoothstep(.72,.99,abs(position.x+.18*facing));
  float value=-tint.r;
  vec3 body=mix(vec3(.075,.038,.112),enamel,min(value*.93,1.));
  body+=max(0.,value-1.)*vec3(1.,.71,.36);
  body+=highlight*vec3(.32,.086,.033)*value;
  rgb=tint.r<0.?body:tint;
  vec3 p=position;
  // The glass slopes in above the shoulders. Roll the outer corners
  // of the bumper forward to catch a narrow band of reflected sky.
  p.y=.34+(position.y-.34)*.86;
  p.z-=.09*smoothstep(.89,1.04,abs(p.x))*smoothstep(1.97,2.14,p.z);
  if(tint.r<0.){
    float shine=1.-smoothstep(.01,.14,abs(position.x-.48*sin(distanceAlong*.020106193)-.41*facing));
    rgb+=vec3(.26,.12,.044)*shine*value;
    rgb*=.72+.28*smoothstep(.26,.77,p.y);
    rgb+=vec3(.45,.15,.055)*smoothstep(.92,1.,abs(p.x))*smoothstep(.41,.8,p.y);
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment = `varying vec3 rgb; void main(){ gl_FragColor=vec4(rgb,1.); }`

function Wheel({ side, z }: { side: number; z: number }) {
  return (
    <group position={[side * (z > 0 ? 0.847 : 0.803), RADIUS, z]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[RADIUS, RADIUS, 0.375, 40]} />
        <meshBasicMaterial color={rubber} />
      </mesh>
      {[-0.09, 0, 0.09].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[RADIUS, 0.004, 4, 40]} />
          <meshBasicMaterial color="#0a0911" />
        </mesh>
      ))}
      <group position={[side * 0.19, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.229, 0.019, 6, 32]} />
          <meshBasicMaterial color={chrome} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} rotation={[(i * Math.PI) / 5, 0, 0]}>
            <boxGeometry args={[0.022, 0.44, 0.038]} />
            <meshBasicMaterial color={steel} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

export function Car({ paint, distance }: { paint: string; distance: RefObject<number> }) {
  const chassis = useRef<Group>(null),
    wheels = useRef<Group>(null)
  const finish = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(
    () => ({ enamel: { value: new Color(paint).convertLinearToSRGB() }, distanceAlong: { value: 0 } }),
    [paint]
  )
  useFrame(() => {
    const s = distance.current
    finish.current!.uniforms.distanceAlong.value = s
    const pose = chassisPose(s)
    chassis.current!.position.y = pose.heave
    chassis.current!.rotation.x = pose.pitch
    chassis.current!.rotation.z = 0.006 * pose.turn
    for (const wheel of wheels.current!.children) wheel.rotation.x = pose.wheel
  })
  return (
    <>
      <group ref={chassis}>
        <mesh>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[shell.position, 3]} />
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
      </group>
      <group ref={wheels}>
        {axles.map((z) => [-1, 1].map((side) => <Wheel key={side + ':' + z} side={side} z={z} />))}
      </group>
    </>
  )
}
