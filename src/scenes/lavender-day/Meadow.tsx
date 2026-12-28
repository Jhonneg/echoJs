import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { DoubleSide, FileLoader, SRGBColorSpace, TextureLoader } from 'three'
import type { GraphicsQuality } from '../../engine/quality'
import { ORDER, type DayUniforms } from './frame'
import { meadowPlants, thinMeadow } from './meadowGeometry'
import { plantsFragment, plantsVertex, slopeFragment, slopeVertex } from './meadowShaders'

const path = import.meta.env.BASE_URL + 'models/lavender-day/'
class BinaryLoader extends FileLoader<ArrayBuffer> { override responseType = 'arraybuffer' }

/** The lavender slope: a painted ground and far field, with living plants on its near half. The shaders do all the moving. */
export function Meadow({ uniforms, quality }: { uniforms: DayUniforms, quality: GraphicsQuality }) {
  const slope = useLoader(TextureLoader, path + 'meadow-slope.webp')
  const data = useLoader(BinaryLoader, path + 'meadow-plants.bin')
  const plants = useMemo(() => meadowPlants(data), [data])
  const painted = useMemo(() => {
    for (const texture of [slope]) texture.colorSpace = SRGBColorSpace
    return { ...uniforms, slope: { value: slope } }
  }, [uniforms, slope])
  useEffect(() => thinMeadow(plants, quality === 'low'), [plants, quality])
  useEffect(() => () => {
    slope.dispose()
    for (const plant of plants) plant.geometry.dispose()
  }, [slope, plants])
  return <>
    <mesh frustumCulled={false} renderOrder={ORDER.meadow}>
      <planeGeometry />
      <shaderMaterial uniforms={painted} vertexShader={slopeVertex} fragmentShader={slopeFragment}
        transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </mesh>
    {plants.map(({ geometry }, i) =>
      <mesh key={i} geometry={geometry} frustumCulled={false} renderOrder={ORDER.plants}>
        <shaderMaterial uniforms={uniforms} vertexShader={plantsVertex} fragmentShader={plantsFragment}
          side={DoubleSide} transparent forceSinglePass toneMapped={false} />
      </mesh>)}
  </>
}
