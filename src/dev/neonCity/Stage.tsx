import { useState, type ComponentProps } from 'react'
import NeonCityScene from '../../scenes/neon-city/NeonCityScene'
import { Controls } from './Controls'
import type { Sources } from './sources'

type Scene = Omit<ComponentProps<typeof NeonCityScene>, 'reactivity'>
/** The city, with the music controls when `sources` is given. */
export function Stage({ sources, ...scene }: Scene & { sources?: Sources }) {
  const [reactivity, setReactivity] = useState(1)
  return <>
    <NeonCityScene {...scene} reactivity={reactivity} />
    {sources && <Controls sources={sources} reactivity={reactivity} onReactivity={setReactivity} />}
  </>
}
