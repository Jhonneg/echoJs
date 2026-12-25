import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import { CanvasTexture, CatmullRomCurve3, SRGBColorSpace, type ShaderMaterial, type Texture, TextureLoader, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { MusicFeatureReader } from '../../audio/musicFeatures'
import { advanceBroadcast, createBroadcast, tuningProgress } from './broadcast'
import { testSignal } from './testSignal'
import { createMoonMilk } from './moonMilk'
import { vector } from './vector'
import { createAfterHours } from './afterHours'
import * as cabinet from './cabinet'
import { cabinetFragment, cabinetVertex, pictureLayers } from './screenLight'
import * as crt from './crt'
import artwork from './void.webp'

function Aerial({ side }: { side: number }) {
  return <group position={[side * 77, 272, -78]} rotation={[0, 0, side * -.655]}>
    <mesh position-y={8}>
      <cylinderGeometry args={[6, 8, 25, 16]} />
      <meshPhongMaterial color="#9bafc3" specular="#ffffff" />
    </mesh>
    {[0, 1, 2].map(i => <group key={i} position-y={i * 77}>
      <mesh position-y={38.5}>
        <cylinderGeometry args={[3.5-i*.65, 3.5-i*.65, 77, 12]} />
        <meshPhongMaterial color="#91a9c4" specular="#ffffff" shininess={22} />
      </mesh>
      <mesh position-y={77}>
        <sphereGeometry args={[i === 2 ? 5 : 4, 12, 8]} />
        <meshPhongMaterial color="#cce2ff" specular="#ffffff" />
      </mesh>
    </group>)}
  </group>
}

type Props = { reduced: boolean, screenLight: Texture, musicFeatures: MusicFeatureReader }

export function Television({ reduced, screenLight, musicFeatures }: Props) {
  const broadcast = useRef(createBroadcast())
  const program = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 480
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    const draw = { test: testSignal, commercial: createMoonMilk(), vector, afterHours: createAfterHours() }
    return { texture, draw, context: canvas.getContext('2d')!, upload() { texture.needsUpdate = true } }
  }, [])
  useEffect(() => () => program.texture.dispose(), [program])
  const signal = useRef<ShaderMaterial>(null)
  // Advance once before the floor mirror (-1), sharing its field with the main view.
  useFrame(({ clock }, delta) => {
    if (!signal.current) return
    const u = signal.current.uniforms
    u.seconds.value = clock.elapsedTime % 600
    const b = broadcast.current
    const now = performance.now()/1000
    const channel = advanceBroadcast(b, musicFeatures.read(), now, delta)
    u.onAir.value = channel !== null
    u.tuning.value = tuningProgress(b, now)
    u.dropCut.value = b.dropCut
    u.liquidChannel.value = channel === 'liquid'
    if (channel === 'liquid') {
      u.programTime.value = b.time
      u.bands.value.set(b.low, b.mid, b.high)
      return
    }
    const frame = Math.floor(b.time * 24)
    if (!channel || frame === b.frame) return
    b.frame = frame
    program.draw[channel](program.context, b)
    program.upload()
  }, -2)
  const source = useLoader(TextureLoader, artwork)
  const art = useMemo(() => {
    const texture = source.clone()
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [source])
  useEffect(() => () => art.dispose(), [art])
  const parts = useMemo(() => {
    return {
      foot: new RoundedBoxGeometry(48, 28, 44, 2, 4),
      back: new RoundedBoxGeometry(824, 525, 350, 4, 24),
      face: cabinet.faceplate(), controls: cabinet.controlPanel(), badge: cabinet.badge(),
      upper: cabinet.dial(340), lower: cabinet.dial(463),
      signal: cabinet.screen(), glass: cabinet.glass(),
    }
  }, [])
  useEffect(() => () => {
    for (const geometry of Object.values(parts)) geometry.dispose()
  }, [parts])
  const cord = useMemo(() => new CatmullRomCurve3([
    new Vector3(346,-247,-382), new Vector3(442,-275,-322),
    new Vector3(610,-276,-370), new Vector3(820,-276,-305), new Vector3(1250,-276,-490),
  ]), [])

  return <group name="BIDU ELETRONICS">
    <mesh geometry={parts.back} position={[0,7,-211]}>
      <meshPhongMaterial color="#3b3e42" specular="#999c9e" shininess={35} />
    </mesh>
    {[parts.face, parts.controls, parts.badge, parts.upper, parts.lower].map(part =>
      <mesh key={part.uuid} geometry={part}>
        <shaderMaterial vertexShader={cabinetVertex} fragmentShader={cabinetFragment}
          uniforms={{ artwork: { value: art }, screenLight: { value: screenLight } }} />
      </mesh>)}
    <mesh name="2D broadcast" layers-mask={pictureLayers} geometry={parts.signal}>
      {reduced
        ? <meshBasicMaterial map={art} toneMapped={false} />
        : <shaderMaterial ref={signal} vertexShader={crt.vertex} fragmentShader={crt.fragment}
            uniforms={{ artwork: { value: art }, seconds: { value: 0 },
              broadcast: { value: program.texture }, onAir: { value: false },
              tuning: { value: 1 }, dropCut: { value: false },
              liquidChannel: { value: false }, programTime: { value: 0 }, bands: { value: new Vector3() } }} />}
    </mesh>
    <mesh name="Curved cover" geometry={parts.glass}>
      <meshPhongMaterial transparent opacity={.035} depthWrite={false} color="#253849"
        specular="#cceaff" shininess={72} toneMapped={false} />
    </mesh>
    <mesh position={[0,277,-78]}>
      <boxGeometry args={[164,14,45]} />
      <meshPhongMaterial color="#4f6478" />
    </mesh>
    {[-1,1].map(side => <group key={side}>
      <Aerial side={side} />
      {[-55,-323].map(z => <mesh key={z} geometry={parts.foot} position={[side*355,-266,z]}>
        <meshPhongMaterial color={z === -55 ? '#303339' : '#101115'} />
      </mesh>)}
      <mesh position={[side*412,7,-81]}>
        <boxGeometry args={[2,482,5]} />
        <meshPhongMaterial color="#121416" />
      </mesh>
      <mesh position={[side*412,7,-89]}>
        <boxGeometry args={[2,482,4]} />
        <meshPhongMaterial color="#696966" />
      </mesh>
      {Array.from({length: 13}, (_, i) =>
        <mesh key={i} position={[side*412,104,-115-i*14]}>
          <boxGeometry args={[3,118,6]} />
          <meshBasicMaterial color="#03070a" />
        </mesh>)}
    </group>)}
    <mesh>
      <tubeGeometry args={[cord, 64, 3.7, 8, false]} />
      <meshPhongMaterial color="#10171e" specular="#516274" shininess={40} />
    </mesh>
  </group>
}
