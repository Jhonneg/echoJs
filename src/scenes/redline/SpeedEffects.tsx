import { useEffect, useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { FramebufferTexture, LinearFilter, type Mesh, type ShaderMaterial } from 'three'
import { peripheralBlur, type DriveState } from './drive'

const vertex = `
varying vec2 screen;
varying vec2 focus;
void main(){
  screen=uv;
  // Project the direction of travel, including mouse look and camera roll.
  vec4 ahead=projectionMatrix*viewMatrix*vec4(0.,0.,-1.,0.);
  focus=.5+.5*ahead.xy/ahead.w;
  gl_Position=vec4(position.xy,0.,1.);
}`

const fragment = `
uniform sampler2D frame;
uniform float blur;
uniform float turbo;
varying vec2 screen;
varying vec2 focus;
void main(){
  // Leave the car and horizon centre sharp even in portrait.
  float edge=smoothstep(.19,.51,abs(screen.x-.5));
  if(edge==0.) discard;
  vec2 ray=screen-focus;
  float nearRoad=1.-smoothstep(.30,.79,screen.y);
  float exposure=edge*(.012+.023*nearRoad)*blur;
  // A brief radial stretch as the boost engages. Draw samples inward so
  // the screen edges never expose the texture boundary.
  vec2 start=screen-ray*edge*edge*turbo*.038;
  vec3 sum=vec3(0.);
  for(int i=0;i<SAMPLES;i++){
    float t=float(i)/float(SAMPLES-1);
    sum+=texture2D(frame,start-ray*exposure*t).rgb;
  }
  gl_FragColor=vec4(sum/float(SAMPLES),1.);
}`

export function SpeedEffects({ drive, low }: { drive: RefObject<DriveState>; low: boolean }) {
  const quad = useRef<Mesh>(null)
  const material = useRef<ShaderMaterial>(null)
  const frame = useRef<FramebufferTexture | null>(null)
  useEffect(() => () => {
    frame.current?.dispose()
    frame.current = null
  }, [])
  useFrame(() => {
    const { speed, turbo } = drive.current
    const blur = peripheralBlur(speed)
    quad.current!.visible = blur > 0 || turbo > 0
    material.current!.uniforms.blur.value = blur
    material.current!.uniforms.turbo.value = turbo
  })
  return (
    <mesh ref={quad} frustumCulled={false} renderOrder={10} onBeforeRender={(renderer) => {
      // Last transparent draw, after the trails. Skip the copy entirely at cruise.
      const { width, height } = renderer.domElement
      if (frame.current?.image.width !== width || frame.current.image.height !== height) {
        frame.current?.dispose()
        frame.current = new FramebufferTexture(width, height)
        frame.current.minFilter = frame.current.magFilter = LinearFilter
      }
      material.current!.uniforms.frame.value = frame.current
      renderer.copyFramebufferToTexture(frame.current)
    }}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertex}
        fragmentShader={fragment}
        defines={{ SAMPLES: low ? 5 : 9 }}
        uniforms={{ frame: { value: null }, blur: { value: 0 }, turbo: { value: 0 } }}
        transparent
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}
