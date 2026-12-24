import { useMemo, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Vector2, type Mesh, type ShaderMaterial } from 'three'
import { sun, sunHeight, sunScale } from './sun'
import { LOOP, type DriveState } from './drive'
import { addLandmarks, regionShader } from './regions'
import { blades, meadow, meadowPeriod } from './meadow'
import { addBendSigns } from './highway'
import type { Lighting } from './music'
import { Facets } from './shapes'
import { atmosphere, evening, grading, groundFragment, groundVertex, path, skyFragment, skyVertex, sunVertex } from './horizon'

function roadside(low: boolean) {
  const g = new Facets()
  for (const side of [-1, 1]) {
    // Steel guard posts and weathered fence rails.
    for (let i = 0; i < 100; i++) {
      g.anchor = i * 5
      const x = side * 6.48 - 1.9
      g.box(x, 0.49, 0, 0.12, 1.02, 0.14, 0x412135, 0xffaf4b, 0x341829)
      for (const y of [0.46, 0.85]) g.box(x, y, -2.5, 0.08, 0.075, 5.05, 0x502231, 0xf39042, 0x6c302b)
      if (i % 4 === 0) {
        g.blade = 1
        g.box(x, 0.87, 0.08, 0.085, 0.095, 0.025, 0xffdb79)
        g.blade = 0
      }
    }
    // Roadside marker posts.
    for (let i = 0; i < 25; i++) {
      g.anchor = i * 20 + 8
      const x = side * 4.37 - 1.9
      g.box(x, 0.34, 0, 0.13, 0.68, 0.12, 0xc98257, 0xffdaa0, 0x593144)
      g.blade = 1
      g.box(x, 0.55, 0.07, 0.135, 0.16, 0.02, 0x301731)
      g.box(x, 0.55, 0.09, 0.08, 0.065, 0.01, 0xffc352)
      g.blade = 0
    }
  }
  g.period = LOOP
  addBendSigns(g)
  for (const offset of [4500, 0, 500]) plains(g, offset)
  const sails = addLandmarks(g, low)
  return { ...g.buffers(), grass: meadow(low), sails }
}

function plains(g: Facets, offset: number) {
  for (let i = 0; i < 10; i++) {
    const x = -10.3
    g.anchor = offset + i * 50 + 24
    g.box(x, 5, 0, 0.29, 10, 0.28, 0x29192d, 0xffb16b, 0x402034)
    for (const y of [8.3, 9.42]) g.box(x, y, 0, 3.2, 0.16, 0.2, 0x31172c, 0x97432a)
    g.box(x + 0.36, 7.7, 0, 0.5, 0.94, 0.48, 0x372037, 0xbd5e33)
    for (const u of [-1.38, -0.48, 0.48, 1.38]) {
      g.box(x + u, 9.61, 0, 0.12, 0.36, 0.13, 0x331d36)
      if (offset === 500 && i === 9) continue
      for (let j = 0; j < 20; j++) {
        const a = j / 20,
          b = (j + 1) / 20
        const y = (t: number) => 9.78 - 5.8 * t * (1 - t)
        g.anchor = offset + i * 50 + 24 + a * 50
        g.quad(0x361830, [x + u, y(a), 0], [x + u, y(b), -2.5], [x + u, y(b) - 0.038, -2.5], [x + u, y(a) - 0.038, 0])
      }
      g.anchor = offset + i * 50 + 24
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
    g.anchor = offset + s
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
}

const vertex = `
${path}
${regionShader}
${evening}
${atmosphere}
uniform float turbineAngle;
#ifdef MEADOW
attribute vec4 tuft;
#else
attribute vec3 link;
attribute vec3 tint;
#endif
varying vec3 paint;
uniform float warmth;
uniform float glint;
uniform float terrainLight;
uniform float terrainPhase;
uniform float markerLight;
void main(){
  #ifdef MEADOW
  float s=mod(tuft.y-travel+16.,${meadowPeriod.toFixed(1)})-16.;
  vec3 area=regions(travel+s);
  float tip=max(0.,position.y);
  float height=tuft.z*(1.-.43*area.x-.18*area.z)*(1.-area.y);
  float distant=smoothstep(56.,82.,s);
  height*=1.-distant;
  // Two overlapping gusts share the windmill clock. Only the tips bend.
  float phase=tuft.x*.56+tuft.y*${4 * 2 * Math.PI / meadowPeriod};
  float gust=sin(phase-turbineAngle)+.45*sin(phase*2.+turbineAngle*2.);
  float lean=.18+.145*gust+.31*(tuft.w-.5);
  // Turn the clumps in depth while the wind stays in world space.
  float yaw=tuft.w*6.2831853;
  vec2 axis=vec2(cos(yaw),sin(yaw));
  vec2 offset=mat2(axis,-axis.y,axis.x)*position.xz*(.68+.40*tuft.z);
  height*=1.+offset.x*(tuft.w-.5)*1.4;
  vec3 p=vec3(tuft.x+offset.x+lean*height*tip*tip,
              position.y*height-.08*(area.y+distant),offset.y);
  // Recessed roots, darker near faces and a backlit rim on the tips.
  float light=clamp(.27*fract(tuft.w*13.)+.91*tip-.82*offset.y,0.,1.);
  vec3 tint=mix(vec3(.52,.21,.08),vec3(1.16,.83,.29),light);
  tint=mix(tint,mix(vec3(.32,.09,.13),vec3(.95,.48,.19),light),area.x);
  tint=mix(tint,mix(vec3(.105,.07,.17),vec3(.58,.34,.43),light),area.z);
  tint*=.62+.38*smoothstep(0.,.48,tip);
  #else
  float s=mod(link.x-travel+60.,link.z)-60.;
  if(s>440.) {
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec3 p=position;
  // link.y is zero for static props, one for reflectors, otherwise the hub X.
  if(abs(link.y)>1.) {
    float a=p.y+link.x+turbineAngle;
    p.xy=vec2(link.y,28.)+p.x*vec2(cos(a),sin(a));
  }
  p.y-=smoothstep(315.,435.,s)*56.;
  #endif
  s-=p.z;
  float heightAboveRoad=p.y;
  p.xy+=bend(s);
  vec3 skyArea=regions(travel);
  float fog=.61*smoothstep(18.,395.,s)+.38*lowHaze(s,heightAboveRoad);
  // Low beams, so they catch the verge, posts and signs but not the treetops.
  float beam=headlights(p.x,s)*exp(-.5*max(0.,heightAboveRoad-.5-.02*s));
  vec3 lit=nightfall(tint)+tint*vec3(1.25,1.08,.78)*beam;
  paint=mix(lit,mist(skyArea),fog);
  paint+=vec3(.18,.096,.045)*warmth*tint.r*(1.-.6*dusk);
  #ifdef MEADOW
  float ripple=sin(.32*s+.42*abs(tuft.x+1.9)-terrainPhase+.22*gust);
  paint*=.89;
  paint+=vec3(.88,.57,.18)*terrainLight*smoothstep(.22,.98,ripple)*(.28+.72*tip);
  float fleck=smoothstep(.67,.95,fract(tuft.w*17.));
  paint+=vec3(.94,1.,.91)*glint*fleck*tip*tip;
  #else
  if(abs(link.y)>1.) {
    paint+=vec3(1.2,.84,.46)*markerLight*(.38+.62*position.x/14.);
  } else if(link.y==1.) {
    paint+=vec3(1.1,.96,.65)*(markerLight+3.*beam);
  }
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p.xy,-s,1.);
}`
const fragment = `
${grading}
varying vec3 paint;
void main(){ gl_FragColor=vec4(grade(paint),1.); }`

const sunShader = { SUN_SURFACE: 1 }
const grassShader = { MEADOW: 1 }

type Props = { drive: RefObject<DriveState>; lighting: RefObject<Lighting>; low: boolean }

export function Scenery({ drive, lighting, low }: Props) {
  const sphere = useRef<Mesh>(null)
  const surface = useRef<ShaderMaterial>(null)
  const sky = useRef<ShaderMaterial>(null),
    ground = useRef<ShaderMaterial>(null)
  const field = useRef<ShaderMaterial>(null),
    props = useRef<ShaderMaterial>(null)
  const world = useMemo(() => roadside(low), [low])
  const groundDefines = useMemo(() => ({ SAIL_COUNT: world.sails.length / 3 }), [world])
  const uniforms = useMemo(() => ({
    sun: { value: new Vector2(sun.x, sun.y) }, dusk: { value: 0 }, sunScale: { value: 1 }, travel: { value: 0 }, turbineAngle: { value: 0 }, speed: { value: 0 },
    warmth: { value: 0 }, rays: { value: 0 }, glint: { value: 0 },
    horizonGlow: { value: 0 }, terrainLight: { value: 0 }, terrainPhase: { value: 0 }, markerLight: { value: 0 },
    waveAge: { value: 1 }, waveStrength: { value: 0 },
    sails: { value: world.sails },
  }), [world])
  useFrame(({ camera }) => {
    const { distance, turbineAngle } = drive.current
    const light = lighting.current
    for (const material of [ground.current!, field.current!, props.current!]) {
      material.uniforms.travel.value = distance
      material.uniforms.warmth.value = light.warmth
      material.uniforms.turbineAngle.value = turbineAngle
    }
    const scale = sunScale(light.sunPulse)
    const height = sunHeight(light.dusk)
    for (const material of [sky.current!, surface.current!, ground.current!, field.current!, props.current!]) {
      material.uniforms.dusk.value = light.dusk
      material.uniforms.sun.value.y = height
    }
    const centre = sphere.current!.position
    centre.set(sun.x * sun.depth, height * sun.depth, -sun.depth).add(camera.position)
    sphere.current!.scale.setScalar(scale)
    for (const material of [sky.current!, surface.current!]) {
      const u = material.uniforms
      u.travel.value = distance
      u.warmth.value = light.warmth
      u.sunScale.value = scale
      u.rays.value = light.rays
      u.horizonGlow.value = light.horizonGlow
      u.terrainLight.value = light.terrainLight
      u.terrainPhase.value = light.terrainPhase
    }
    ground.current!.uniforms.sunScale.value = scale
    field.current!.uniforms.terrainLight.value = light.terrainLight
    field.current!.uniforms.terrainPhase.value = light.terrainPhase
    props.current!.uniforms.markerLight.value = light.markerLight
    ground.current!.uniforms.speed.value = drive.current.speed
    ground.current!.uniforms.glint.value = field.current!.uniforms.glint.value = light.glint
    ground.current!.uniforms.waveAge.value = light.waveAge
    ground.current!.uniforms.waveStrength.value = light.waveStrength
  })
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
      <mesh ref={sphere} name="Redline sun" renderOrder={3}>
        <sphereGeometry args={[sun.depth * sun.radius, 64, 40]} />
        <shaderMaterial
          ref={surface}
          defines={sunShader}
          uniforms={uniforms}
          vertexShader={sunVertex}
          fragmentShader={skyFragment}
          depthWrite={false}
        />
      </mesh>
      <mesh frustumCulled={false} renderOrder={-1}>
        <planeGeometry args={[1800, 1000, 3, 500]} />
        <shaderMaterial
          ref={ground}
          defines={groundDefines}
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
          <bufferAttribute attach="attributes-link" args={[world.link, 3]} />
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
