import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import { AdditiveBlending, Vector2, Vector4, type ShaderMaterial } from 'three'
import type { District } from './district'
import { faultAge, signPower } from './cityMotion'
import { SIGNS, signPulse } from './signs'

export const bladeX = 3.75, bladeY = 4.26, bladeZ = -1.77

// Stroke lettering in local sign coordinates. Bake the paths once at module load.
const letters = {
  N: [0, 0, 0, 1, 1, 0, 1, 1],
  O: [0.2, 0, 0, 0.2, 0, 0.8, 0.2, 1, 0.8, 1, 1, 0.8, 1, 0.2, 0.8, 0, 0.2, 0],
  D: [0, 0, 0, 1, 0.64, 1, 1, 0.75, 1, 0.25, 0.64, 0, 0, 0],
  U: [0, 1, 0, 0.2, 0.2, 0, 0.8, 0, 1, 0.2, 1, 1],
  L: [0, 1, 0, 0, 1, 0],
  S: [1, 1, 0.18, 1, 0, 0.84, 0, 0.65, 0.18, 0.5, 0.82, 0.5, 1, 0.35, 1, 0.16, 0.82, 0, 0, 0],
  F: [1, 1, 0, 1, 0, 0.5, 0.8, 0.5, 0, 0.5, 0, 0],
  W: [0, 1, 0.18, 0, 0.5, 0.55, 0.82, 0, 1, 1],
  K: [0, 1, 0, 0, 0, 0.46, 1, 1, 0, 0.46, 1, 0],
  A: [0, 0, 0.5, 1, 1, 0, 0.84, 0.32, 0.16, 0.32],
  R: [0, 0, 0, 1, 0.82, 1, 1, 0.83, 1, 0.63, 0.82, 0.47, 0, 0.47, 0.5, 0.47, 1, 0],
  B: [0, 0, 0, 1, 0.82, 1, 1, 0.84, 1, 0.65, 0.8, 0.5, 0, 0.5, 0.8, 0.5, 1, 0.35, 1, 0.15, 0.82, 0, 0, 0],
  I: [0.17, 1, 0.83, 1, 0.5, 1, 0.5, 0, 0.17, 0, 0.83, 0],
  T: [0, 1, 1, 1, 0.5, 1, 0.5, 0],
}
function lettering(word: (keyof typeof letters)[], vertical: boolean) {
  const strokes: string[] = []
  word.forEach((key, i) => {
    const path = letters[key]
    const offset = i - (word.length - 1) / 2
    const point = (j: number) => {
      const x = (path[j] - 0.5) * 0.72 + (vertical ? 0 : offset * 1.12)
      const y = path[j + 1] - 0.5 - (vertical ? offset * 1.39 : 0)
      return 'vec2(' + x.toFixed(3) + ',' + y.toFixed(3) + ')'
    }
    for (let j = 2; j < path.length; j += 2)
      strokes.push('d=min(d,line(p,' + point(j - 2) + ',' + point(j) + '));')
  })
  return strokes.join('\n')
}
const vertex = `varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
function signShader(vertical: boolean) {
  return `
  varying vec2 vUv;
  uniform float time;
  uniform float power;
  ${vertical ? 'uniform vec4 letters;\n  uniform float focus;' : 'uniform float orbit;\n  uniform float charge;\n  uniform vec2 pulse; // spread, level'}
  float line(vec2 p,vec2 a,vec2 b){
    vec2 v=b-a;
    return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
  }
  float textDistance(vec2 p){
    float d=10.;
    ${vertical ? lettering(['L', 'A', 'I', 'N'], true) : lettering(['B', 'I', 'D', 'U'], false)}
    return d;
  }
  ${vertical ? '' : `
  float softworksDistance(vec2 p){
    float d=10.;
    ${lettering(['S', 'O', 'F', 'T', 'W', 'O', 'R', 'K', 'S'], false)}
    return d;
  }`}
  float neon(float d,float w){
    return 1.-smoothstep(w*.5,w*1.4,d)+.34*exp(-d*0.42/w);
  }
  void main(){
    vec2 p=vUv-.5;
    vec3 color;
    ${
      vertical
        ? `
      vec2 q=p*vec2(1.34,6.12);
      float d=textDistance(q);
      // Which letter this is, top to bottom, blended across the gaps between them.
      float slot=clamp(1.5-q.y/1.39,0.,3.);
      int upper=int(min(floor(slot),2.));
      float lit=mix(letters[upper],letters[upper+1],smoothstep(.36,.64,slot-float(upper)));
      float sweep=pow(.5+.5*cos(vUv.y*5.-time*2.),4.);
      color=vec3(1.,.42,.47)*neon(d,.07)*(.64+.42*sweep)*(1.-.45*focus*(1.-lit));
      // A bass hit burns the tube hotter and throws a wider halo.
      color+=lit*(vec3(1.,.62,.6)*neon(d,.085)+vec3(.4,.02,.08)*exp(-d*4.));
      // Fade the halo before the panel's edge so its rectangle never shows.
      vec2 inset=min(vUv,1.-vUv);
      color*=smoothstep(0.,.17,inset.x)*smoothstep(0.,.06,inset.y);
    `
        : `
      // Projected orbital travel ad. A small satellite passes behind the globe.
      vec2 q=(p-vec2(0.,.105))*vec2(1.28,1.);
      float disk=length(q)-.236;
      vec2 r=mat2(.94,.342,-.342,.94)*q;
      float front=step(0.,-r.y);
      float band=abs(length(r*vec2(.63,2.3))-.25);
      float angle=orbit;
      vec2 moon=vec2(.397*cos(angle),.109*sin(angle));
      float mask=max(front,smoothstep(-.01,.01,disk));
      float stripes=smoothstep(-.25,.18,sin(132.*q.y+time*1.5));
      float face=(1.-smoothstep(-.012,0.,disk))*(.08+.23*stripes);
      color=vec3(.03,.69,1.)*(face+neon(abs(disk),.006));
      color+=mask*vec3(1.,.32,.1)*(neon(band,.009)*(1.+.15*charge)+neon(length(r-moon),.02)*(1.+charge));
      // A build draws a bright tail behind the satellite, so the ring is seen to turn.
      float behind=mod(angle-atan(r.y/.109,r.x/.397),6.2832);
      color+=mask*charge*vec3(1.,.5,.18)*2.6*exp(-behind*.95)*neon(band,.016);
      // The drop: one ring spreads from the planet's own and fades before the sign's edge.
      float wave=abs(length(r*vec2(.63,2.3))-.25*(1.+.55*pulse.x));
      color+=pulse.y*vec3(1.,.5,.2)*(1.8*neon(wave,.014)+1.2*mask*neon(band,.012));
      if(p.y<-.14){
        float name=textDistance((p+vec2(0.,.255))*vec2(6.8,8.4));
        float subtitle=softworksDistance((p+vec2(0.,.406))*vec2(11.2,11.8));
        color+=vec3(.38,.92,1.)*(neon(name,.078)+neon(subtitle,.075));
      }
      color*=.84+.16*sin(vUv.y*312.-time*3.);
    `
    }
    gl_FragColor=vec4(color*power,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`
}
const biduSoftworks = signShader(false),
  lain = signShader(true)
export function NeonAds({ district, reduced }: { district: RefObject<District>; reduced: boolean }) {
  const left = useRef<ShaderMaterial>(null),
    right = useRef<ShaderMaterial>(null)
  useFrame(() => {
    const t = district.current.clock
    left.current!.uniforms.time.value = right.current!.uniforms.time.value = t
    const { signs } = district.current, bidu = left.current!.uniforms, wave = signPulse(signs)
    bidu.power.value = 0.57 + 0.28 * district.current.shop
    bidu.orbit.value = t * SIGNS.orbit + signs.lead
    bidu.charge.value = signs.charge
    bidu.pulse.value.set(wave.spread, wave.level)
    right.current!.uniforms.focus.value = signs.focus
    right.current!.uniforms.letters.value.fromArray(signs.letters)
    right.current!.uniforms.power.value = signPower(faultAge(t, reduced))
  })
  return (
    <>
      <mesh position={[-4.04, 1.84, -1.17]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.12, 2.29]} />
        <shaderMaterial
          ref={left}
          vertexShader={vertex}
          fragmentShader={biduSoftworks}
          uniforms={{ time: { value: 0 }, power: { value: 1 }, orbit: { value: 0 }, charge: { value: 0 }, pulse: { value: new Vector2() } }}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
      <mesh position={[bladeX, bladeY, bladeZ + .21]}>
        <planeGeometry args={[0.65, 2.33]} />
        <shaderMaterial
          ref={right}
          vertexShader={vertex}
          fragmentShader={lain}
          uniforms={{ time: { value: 0 }, power: { value: 1 }, letters: { value: new Vector4() }, focus: { value: 0 } }}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
    </>
  )
}
