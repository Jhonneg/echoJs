import { useEffect, useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { AlwaysDepth, ClampToEdgeWrapping, LinearFilter, PlaneGeometry, RepeatWrapping, SRGBColorSpace, TextureLoader, type IUniform, type Texture } from 'three'
import type { GraphicsQuality } from '../../engine/quality'
import * as shader from './backdropShaders'
import { ORDER, type DayUniforms } from './frame'

const path = import.meta.env.BASE_URL + 'models/lavender-day/backdrop-'
const textures = ['streaks', 'clouds', 'ranges', 'massif', 'far', 'near', 'sea'].map(name => path + name + '.webp')

type Layer = { name: string, order: number, solid: boolean, vertex: string, fragment: string, maps: Record<string, IUniform> }

// The two halves of each picture must not mix, so there are no mipmaps.
function prepare(texture: Texture, repeats: boolean) {
  texture.colorSpace = SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = LinearFilter
  texture.wrapS = repeats ? RepeatWrapping : ClampToEdgeWrapping
  return { value: texture }
}

/** The sky with the sun, the mountain and the drifting sea of clouds. */
export function Backdrop({ uniforms, quality }: { uniforms: DayUniforms, quality: GraphicsQuality }) {
  const loaded = useLoader(TextureLoader, textures)
  // The crests of the cloud banks are worked out per column.
  const plane = useMemo(() => new PlaneGeometry(1, 1, 96, 1), [])
  const layers = useMemo(() => {
    const [streaks, clouds, ranges, massif, far, near, sea] = loaded.map((texture, i) => prepare(texture, i === 6))
    // The order between the land and the clouds follows their distance; only the mountain writes depth.
    const all: Layer[] = [
      { name: 'sky', order: ORDER.sky, solid: false, ...shader.sky, maps: { streaks, clouds } },
      { name: 'ranges', order: ORDER.mountain - .1, solid: false, ...shader.ranges, maps: { map: ranges } },
      { name: 'massif', order: ORDER.mountain, solid: true, ...shader.massif, maps: { map: massif } },
      { name: 'farSea', order: ORDER.mountain + .1, solid: false, ...shader.farSea, maps: { map: sea } },
      { name: 'farRidge', order: ORDER.mountain + .2, solid: true, ...shader.farRidge, maps: { map: far } },
      { name: 'middleSea', order: ORDER.mountain + .3, solid: false, ...shader.middleSea, maps: { map: sea } },
      { name: 'nearRidge', order: ORDER.mountain + .4, solid: true, ...shader.nearRidge, maps: { map: near } },
      { name: 'nearSea', order: ORDER.sea, solid: false, ...shader.nearSea, maps: { map: sea } },
      { name: 'beams', order: ORDER.beams, solid: false, ...shader.beams, maps: {} },
    ]
    return all.map(({ maps, ...layer }) => ({ ...layer, uniforms: { ...uniforms, ...maps } }))
  }, [loaded, uniforms])
  const defines = useMemo((): Record<string, string> => quality === 'low' ? { LOW: '' } : {}, [quality])
  useEffect(() => () => {
    plane.dispose()
    // Only the decoded sources stay cached for subsequent visits.
    for (const texture of loaded) texture.dispose()
  }, [plane, loaded])

  return <>
    {layers.map(layer => <mesh key={layer.name + quality} geometry={plane} frustumCulled={false} renderOrder={layer.order}>
      <shaderMaterial uniforms={layer.uniforms} defines={defines} vertexShader={layer.vertex} fragmentShader={layer.fragment}
        transparent depthFunc={AlwaysDepth} depthWrite={layer.solid} toneMapped={false} />
    </mesh>)}
  </>
}
