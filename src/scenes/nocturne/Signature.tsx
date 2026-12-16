import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, type ShaderMaterial } from 'three'
import { SIGNATURE_CENTER, signaturePaths } from '../signature'

// The owner's signature as a small neon tag. Strokes are baked into the shader once at module load.
function strokes() {
  const lines: string[] = []
  const vec = (path: number[], j: number) => 'vec2(' + path[j].toFixed(3) + ',' + path[j + 1].toFixed(3) + ')'
  for (const path of signaturePaths)
    for (let j = 2; j < path.length; j += 2) lines.push('d=min(d,line(p,' + vec(path, j - 2) + ',' + vec(path, j) + '));')
  return lines.join('\n')
}

const vertex = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const fragment = `
varying vec2 vUv;
uniform float time;
float line(vec2 p,vec2 a,vec2 b){
  vec2 v=b-a;
  return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
}
float neon(float d,float w){
  return 1.-smoothstep(w*.5,w*1.4,d)+.3*exp(-d*.42/w);
}
void main(){
  // Plane spans 7 x 3.1 glyph units, centred on the word.
  vec2 p=(vUv-.5)*vec2(7.,3.1)+vec2(${SIGNATURE_CENTER[0].toFixed(2)},${SIGNATURE_CENTER[1].toFixed(2)});
  float d=10.;
  ${strokes()}
  float hum=.92+.08*sin(time*7.3)*sin(time*2.1);
  // Fade the halo before the plane's edges so no rectangle shows.
  vec2 edge=smoothstep(0.,.12,vUv)*smoothstep(0.,.12,1.-vUv);
  vec3 color=vec3(.86,.5,1.)*neon(d,.09)*hum*edge.x*edge.y;
  gl_FragColor=vec4(color*.85,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function Signature({ reducedMotion }: { reducedMotion: boolean }) {
  const material = useRef<ShaderMaterial>(null)
  useFrame(({ clock }) => {
    material.current!.uniforms.time.value = reducedMotion ? 0 : clock.elapsedTime
  })
  return (
    <mesh name="jonee-signature" position={[-4.02, 0.74, -2.2]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[0.9, 0.4]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={{ time: { value: 0 } }}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </mesh>
  )
}
