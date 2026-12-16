import { useLayoutEffect, useRef } from 'react'
import { type Mesh } from 'three'

// A still, pale moon in the sky gap between the substations. Placed by direction from the
// camera rest position so it reads the same at any distance; it stays inside the far plane and
// behind every tower, so their silhouettes can overlap its edge. Static: no audio response.
const MOON = { yaw: -0.2, elevation: 0.72, distance: 330, size: 52 } as const
const eye = [0, 1.2, 5] as const
const position = [
  eye[0] + Math.sin(MOON.yaw) * Math.cos(MOON.elevation) * MOON.distance,
  eye[1] + Math.sin(MOON.elevation) * MOON.distance,
  eye[2] - Math.cos(MOON.yaw) * Math.cos(MOON.elevation) * MOON.distance,
] as const

const vertex = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
// Disc radius is 0.36 of the plane's half-width; the rest is halo that fades to nothing at the edge.
const fragment = `
varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
void main(){
  vec2 p=(vUv-.5)*2.;
  float r=length(p)/.36;
  float disc=1.-smoothstep(.97,1.,r);
  // Soft maria, a few craters and limb darkening; lit a little more from the upper right.
  vec2 q=p/.36;
  float maria=noise(q*1.7+3.1)*.7+noise(q*4.+7.)*.3;
  float craters=0.;
  for(int i=0;i<6;i++){
    vec2 c=vec2(hash(vec2(float(i),1.)),hash(vec2(float(i),2.)))*1.3-.65;
    float s=.08+.1*hash(vec2(float(i),3.));
    craters+=smoothstep(s,s*.6,length(q-c))*.5-smoothstep(s*1.15,s,length(q-c))*.25;
  }
  float limb=sqrt(max(0.,1.-r*r));
  float light=.72+.28*dot(normalize(vec3(q,limb+.001)),normalize(vec3(.45,.35,.82)));
  vec3 surface=mix(vec3(.7,.64,.74),vec3(.38,.34,.5),smoothstep(.42,.7,maria));
  surface*=(1.-.3*craters)*(.6+.4*limb)*light;
  float halo=exp(-max(0.,r-1.)*2.2)*(1.-smoothstep(.6,1.,length(p)));
  vec3 glow=vec3(.72,.5,.95)*halo*.55;
  gl_FragColor=vec4(surface*disc+glow*(1.-disc),max(disc,halo*.5));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function Moon() {
  const mesh = useRef<Mesh>(null)
  useLayoutEffect(() => mesh.current!.lookAt(eye[0], eye[1], eye[2]), [])
  return (
    <mesh ref={mesh} name="nocturne-moon" position={position} renderOrder={-1}>
      <planeGeometry args={[MOON.size, MOON.size]} />
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} transparent depthWrite={false} />
    </mesh>
  )
}
