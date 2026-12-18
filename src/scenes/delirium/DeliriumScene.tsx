import { useEffect, useMemo } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import { LinearMipmapLinearFilter, Mesh, OrthographicCamera, ShaderMaterial, TextureLoader, WebGLRenderTarget } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { LandscapeCanvas } from '../../engine/LandscapeCanvas'
import type { GraphicsQuality } from '../../engine/quality'
import artwork from './neon-shores.webp'
import { environmentGeometry, framing, width, height } from './environment'
import { cityVertex, cityFragment, landscapeVertex, materials } from './shaders'
import './delirium.css'

function Bay() {
  const { nodes } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/delirium/harbour.glb`)
  const art = useLoader(TextureLoader, artwork)
  const aspect = useThree(state => state.size.width / state.size.height)
  const viewport = useThree(state => state.viewport)
  const { left, bottom, span, rise } = framing(aspect)
  const layers = useMemo(() => environmentGeometry(), [])
  useEffect(() => () => Object.values(layers).forEach(layer => layer.dispose()), [layers])

  // Match the Blender camera. Render the towers at twice the design resolution
  // so small windows survive filtering in both the skyline and the water.
  const city = useMemo(() => {
    const camera = new OrthographicCamera(0, 800, 320, 0, 1, 1200)
    camera.position.z = 600
    const material = new ShaderMaterial({ vertexShader: cityVertex, fragmentShader: cityFragment })
    const mesh = new Mesh((nodes.Harbour as Mesh).geometry, material)
    const target = new WebGLRenderTarget(1600, 640, {
      generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
    })
    return { mesh, camera, target }
  }, [nodes])
  useEffect(() => () => {
    city.mesh.material.dispose()
    city.target.dispose()
  }, [city])

  useFrame(({ gl }) => {
    const previous = gl.getRenderTarget()
    gl.setRenderTarget(city.target)
    gl.render(city.mesh, city.camera)
    gl.setRenderTarget(previous)
  }, -1)

  const sx = viewport.width / span, sy = viewport.height / rise
  const uniforms = {
    art: { value: art }, harbour: { value: city.target.texture },
    aspect: { value: aspect }, span: { value: span }, left: { value: left },
  }
  return <group name="Delirium" scale={[sx / width, sy / height, 1]}
    position={[-viewport.width / 2 - left * sx, -viewport.height / 2 - bottom * sy, 0]}>
    {(Object.keys(layers) as (keyof typeof layers)[]).map((name, order) =>
      <mesh key={name} name={name} geometry={layers[name]} renderOrder={order}>
        <shaderMaterial transparent depthWrite={false} toneMapped={false}
          premultipliedAlpha={name === 'harbour'}
          vertexShader={landscapeVertex} fragmentShader={materials[name]}
          uniforms={{ ...uniforms, distanceBand: { value: name === 'farRange' ? 1 : name === 'nearRange' ? .2 : 0 } }} />
      </mesh>)}
  </group>
}

export default function DeliriumScene({ quality }: { quality: GraphicsQuality }) {
  return <section className="delirium-stage" aria-label="Delirium, a neon skyline reflected in a palm-framed bay">
    <LandscapeCanvas cameraTilt={false} reactivity={0} reducedMotion quality={quality} frameloop="demand"
      fallback={<p className="delirium-fallback">Delirium needs WebGL. Audio still works.</p>}>
      <Bay />
    </LandscapeCanvas>
    <div className="delirium-brand" aria-hidden="true">Delirium</div>
  </section>
}
