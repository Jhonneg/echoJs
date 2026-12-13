import { type RefObject, useLayoutEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, Color, InstancedMesh, Object3D } from 'three'
import { useThree } from '@react-three/fiber'
import { cityWidth, SKYLINE, SKYLINE_TOWERS, skylineWindows } from './skyline'
import { Megastructures } from './Megastructures'
import { CityLife } from './CityLife'
import type { District } from './district'

// Distant skyline and reactive cloud bank behind the three active industrial towers.
const glowVertex = `varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const glowFragment = `uniform vec3 glow;
  uniform float strength;
  uniform float centerV;
  uniform float charge;
  uniform float release;
  uniform float quiet;
  varying vec2 vUv;
  float noise(vec2 p) {
    vec2 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec4 seed=dot(cell,vec2(17.,131.))+vec4(0.,17.,131.,148.);
    vec4 n=fract(sin(seed)*43758.54);
    return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y);
  }
  void main() {
    float up = max(0.0, vUv.y - centerV);
    float down = max(0.0, centerV - vUv.y);
    float sky = exp(-up * 6.0) * exp(-down * 7.0);
    sky *= 1.0 - smoothstep(0.25, 0.5, abs(vUv.x - 0.5));
    vec2 p=vUv*vec2(6.,11.);
    float haze=noise(p)*.52+noise(p*2.25)*.27+noise(p*5.)*.15+noise(p*12.)*.06;
    vec3 clouds=mix(vec3(.035,.085,.24),glow*strength,smoothstep(.29,.78,haze));
    // A violet build gathers above the station. Its release spreads
    // through the cloud gaps and cools to blue during the breakdown.
    float lateral = abs(vUv.x - .5);
    float crown = 1. - smoothstep(.025, .32, lateral);
    clouds += vec3(.54,.015,.49) * charge * crown * (.4 + haze);
    clouds = mix(clouds, vec3(.016,.16,.38) * (.55 + haze), quiet);
    clouds += vec3(1.3,.36,.09) * release * (.35 + haze);
    gl_FragColor = vec4(clouds, sky);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function Skyline({ district }: { district: RefObject<District> }) {
  const width = useThree(state => cityWidth(state.size.width / state.size.height))
  const windows = useRef<InstancedMesh>(null)
  const { lit } = useMemo(() => skylineWindows(), [])
  const glow = useMemo(() => ({
    glow: { value: new Color(SKYLINE.glow.color) },
    strength: { value: SKYLINE.glow.strength },
    charge: { value: 0 }, release: { value: 0 }, quiet: { value: 0 },
    // The glow's brightest line sits at the skyline (in the plane's 0–1 height).
    centerV: { value: (SKYLINE.glow.brightestY - (SKYLINE.glow.centerY - SKYLINE.glow.height / 2)) / SKYLINE.glow.height },
  }), [])
  useLayoutEffect(() => {
    const mesh = windows.current
    if (!mesh) return
    const transform = new Object3D(), tints = SKYLINE.tints.map(tint => new Color(tint))
    lit.forEach((window, index) => {
      transform.position.set(window.x, window.y, window.z)
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
      mesh.setColorAt(index, tints[window.tint])
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [lit])
  return <group name="nocturne-skyline">
    <mesh name="nocturne-skyline-glow" position={[0, SKYLINE.glow.centerY, SKYLINE.glow.z]}>
      <planeGeometry args={[SKYLINE.glow.width, SKYLINE.glow.height]} />
      <shaderMaterial uniforms={glow} vertexShader={glowVertex} fragmentShader={glowFragment} transparent depthWrite={false} blending={AdditiveBlending} />
    </mesh>
    <group scale={[width, 1, 1]}>
      <Megastructures district={district} />
      <CityLife district={district} />
      {SKYLINE_TOWERS.map((tower, index) => <mesh key={index} name="nocturne-skyline-tower" position={[tower.x, tower.height / 2, tower.z]}>
        <boxGeometry args={[tower.width, tower.height, tower.depth]} />
        <meshBasicMaterial color={tower.z < -150 ? '#394575' : SKYLINE.towerColor} fog={false} />
      </mesh>)}
      <instancedMesh name="nocturne-skyline-windows" ref={windows} args={[undefined, undefined, lit.length]}>
        <planeGeometry args={[SKYLINE.window.width, SKYLINE.window.height]} />
        <meshBasicMaterial fog={false} />
      </instancedMesh>
    </group>
  </group>
}
