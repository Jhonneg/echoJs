import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, type ShaderMaterial } from 'three'
import { Facets } from './shapes'
import { groundFragment, groundVertex, path, skyFragment, skyVertex } from './horizon'

function meadow(low: boolean) {
  const g = new Facets()
  let seed = 83
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const grass: number[] = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < (low ? 9400 : 17500); i++) {
      g.anchor = rand() * 500
      const x = side * (4.56 + rand() ** 2 * 37) - 1.9
      const height = 0.24 + rand() ** 2 * 0.63
      grass.push(x, g.anchor, height, rand())
    }
    // Steel guard posts and weathered fence rails.
    for (let i = 0; i < 100; i++) {
      g.anchor = i * 5
      const x = side * 6.48 - 1.9
      g.box(x, 0.49, 0, 0.12, 1.02, 0.14, 0x412135, 0xffaf4b, 0x341829)
      for (const y of [0.46, 0.85]) g.box(x, y, -2.5, 0.08, 0.075, 5.05, 0x502231, 0xf39042, 0x6c302b)
      if (i % 4 === 0) {
        g.box(x, 0.87, 0.08, 0.085, 0.095, 0.025, 0xffdb79)
      }
    }
    // Roadside marker posts.
    for (let i = 0; i < 25; i++) {
      g.anchor = i * 20 + 8
      const x = side * 4.37 - 1.9
      g.box(x, 0.34, 0, 0.13, 0.68, 0.12, 0xc98257, 0xffdaa0, 0x593144)
      g.box(x, 0.55, 0.07, 0.135, 0.16, 0.02, 0x301731)
      g.box(x, 0.55, 0.09, 0.08, 0.065, 0.01, 0xffc352)
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = -10.3
    g.anchor = i * 50 + 24
    g.box(x, 5, 0, 0.29, 10, 0.28, 0x29192d, 0xffb16b, 0x402034)
    for (const y of [8.3, 9.42]) g.box(x, y, 0, 3.2, 0.16, 0.2, 0x31172c, 0x97432a)
    g.box(x + 0.36, 7.7, 0, 0.5, 0.94, 0.48, 0x372037, 0xbd5e33)
    for (const u of [-1.38, -0.48, 0.48, 1.38]) {
      g.box(x + u, 9.61, 0, 0.12, 0.36, 0.13, 0x331d36)
      for (let j = 0; j < 20; j++) {
        const a = j / 20,
          b = (j + 1) / 20
        const y = (t: number) => 9.78 - 5.8 * t * (1 - t)
        g.anchor = i * 50 + 24 + a * 50
        g.quad(0x361830, [x + u, y(a), 0], [x + u, y(b), -2.5], [x + u, y(b) - 0.038, -2.5], [x + u, y(a) - 0.038, 0])
      }
      g.anchor = i * 50 + 24
    }
  }
  // Turbine blades are authored in hub space and rotated by the vertex shader.
  for (const [x, s] of [
    [47, 82],
    [66, 145],
    [58, 213],
    [85, 254],
    [-64, 165],
    [-57, 245],
    [-85, 340],
    [62, 424],
  ]) {
    g.anchor = s
    g.quad(0x602f47, [x - 1.28, 0, 0], [x + 1.28, 0, 0], [x + 0.52, 28, 0], [x - 0.52, 28, 0])
    g.quad(0xffac65, [x - 1.28, 0, 0], [x - 0.95, 0, 0], [x - 0.37, 28, 0], [x - 0.52, 28, 0])
    g.box(x, 28, 0, 1.7, 1.35, 2, 0x47233e, 0xffb167)
    g.blade = x
    for (let j = 0; j < 3; j++) {
      const a = (j * 2 * Math.PI) / 3
      g.quad(0x593046, [0, 0, 1.1], [2.8, a, 1.1], [14, a + 0.092, 1.1], [3.5, a + 0.32, 1.1])
    }
    g.blade = 0
  }
  return { ...g.buffers(), grass: new Float32Array(grass) }
}

const vertex = `
${path}
#ifdef MEADOW
attribute vec4 tuft;
#else
attribute vec2 link;
attribute vec3 tint;
#endif
varying vec3 paint;
void main(){
  #ifdef MEADOW
  float s=mod(tuft.y-travel+60.,500.)-60.;
  vec3 p=vec3(position.x+tuft.x,position.y*tuft.z,position.z);
  vec3 tint=mix(vec3(.56,.19,.08),vec3(1.,.74,.24),.67*tuft.w+.33*position.y);
  #else
  float s=mod(link.x-travel+60.,500.)-60.;
  vec3 p=position;
  if(link.y!=0.) {
    float a=p.y+link.x+travel*.075398224;
    p.xy=vec2(link.y,28.)+p.x*vec2(cos(a),sin(a));
  }
  #endif
  s-=p.z;
  p.y-=smoothstep(330.,435.,s)*48.;
  p.xy+=bend(s);
  paint=mix(tint,vec3(1.,.49,.25),smoothstep(18.,480.,s)*.95);
  gl_Position=projectionMatrix*viewMatrix*vec4(p.xy,-s,1.);
}`
const fragment = `
varying vec3 paint;
void main(){ gl_FragColor=vec4(paint,1.); }`

// One grass clump, repeated along both shoulders in a single instanced draw.
const blades = new Float32Array([
  -0.035, -0.05, 0, 0.031, -0.05, 0, 0.14, 0.76, 0.02, 0.06, -0.05, 0.2, 0.115, -0.05, 0.2, 0.3, 1, 0.24, 0.2, -0.05,
  0.07, 0.25, -0.05, 0.07, 0.41, 0.71, 0.09, 0.32, -0.05, 0.3, 0.39, -0.05, 0.3, 0.43, 0.58, 0.36,
])
const grassShader = { MEADOW: 1 }

export function Scenery({ distance, low }: { distance: RefObject<number>; low: boolean }) {
  const sky = useRef<ShaderMaterial>(null),
    ground = useRef<ShaderMaterial>(null)
  const field = useRef<ShaderMaterial>(null),
    props = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ travel: { value: 0 } }), [])
  useFrame(() => {
    sky.current!.uniforms.travel.value = distance.current
    ground.current!.uniforms.travel.value = distance.current
    field.current!.uniforms.travel.value = distance.current
    props.current!.uniforms.travel.value = distance.current
  })
  const world = useMemo(() => meadow(low), [low])
  return (
    <>
      <mesh frustumCulled={false} renderOrder={2}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={sky}
          uniforms={uniforms}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          depthWrite={false}
        />
      </mesh>
      <mesh frustumCulled={false} renderOrder={-1}>
        <planeGeometry args={[1800, 1000, 1, 500]} />
        <shaderMaterial
          ref={ground}
          uniforms={uniforms}
          vertexShader={groundVertex}
          fragmentShader={groundFragment}
          side={DoubleSide}
        />
      </mesh>
      <mesh frustumCulled={false}>
        <instancedBufferGeometry key={low ? 'low' : 'standard'} instanceCount={world.grass.length / 4}>
          <bufferAttribute attach="attributes-position" args={[blades, 3]} />
          <instancedBufferAttribute attach="attributes-tuft" args={[world.grass, 4]} />
        </instancedBufferGeometry>
        <shaderMaterial
          ref={field}
          defines={grassShader}
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fragment}
          side={DoubleSide}
        />
      </mesh>
      <mesh frustumCulled={false}>
        <bufferGeometry key={low ? 'low' : 'standard'}>
          <bufferAttribute attach="attributes-position" args={[world.position, 3]} />
          <bufferAttribute attach="attributes-tint" args={[world.tint, 3]} />
          <bufferAttribute attach="attributes-link" args={[world.link, 2]} />
        </bufferGeometry>
        <shaderMaterial
          ref={props}
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fragment}
          side={DoubleSide}
        />
      </mesh>
    </>
  )
}
