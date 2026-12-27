// Development page for Nocturne's city, with controls the checks need. Not part of the app or its build.
//   ?quality=low|standard|high   ?t=2.1 holds one moment
//   ?bare=1 hides the music controls   ?step=song|hammer&from=8 waits for a check to ask for each frame
import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '../../index.css'
import './page.css'
import type { GraphicsQuality } from '../../engine/quality'
import type { CityMusic } from '../../scenes/neon-city/music'
import { createSources } from './sources'
import { Stage } from './Stage'
import { createStepping } from './stepping'

const asked = new URLSearchParams(location.search), wanted = asked.get('quality'), held = asked.get('t')
const quality: GraphicsQuality = wanted === 'low' || wanted === 'high' ? wanted : 'standard'
const at = held === null || !Number.isFinite(Number(held)) ? undefined : Number(held)
const stepping = asked.has('step') ? createStepping(asked.get('step')!, Number(asked.get('from')) || 0) : undefined
const sources = at === undefined && !stepping ? createSources() : undefined

// What the checks read. `record` collects one row a frame while it is a list.
const row = (m: CityMusic) => ({ songAt: sources?.position() ?? null, kicks: m.kicks, snares: m.snares, hats: m.hats, kick: m.kick, snare: m.snare, hat: m.hat, build: m.build, section: m.section, drops: m.drops, rollAge: m.rollAge, melody: Array.from(m.melody) })
const page = { ready: false, music: undefined as CityMusic | undefined, record: null as ReturnType<typeof row>[] | null, stepping }
Object.assign(window, { __neonCity: page })
// Ready once the city is drawn and its dragon, which loads after it, can fly.
let seen = false, awake = false
const drawn = () => { seen = true; page.ready = awake }, dragon = () => { awake = true; page.ready = seen }
const heard = (music: CityMusic) => { page.music = music; page.record?.push(row(music)) }

createRoot(document.getElementById('root')!).render(<StrictMode><Suspense fallback={null}>
  <Stage quality={quality} at={at} onDrawn={drawn} onDragon={dragon} musicFeatures={stepping?.reader ?? sources?.reader} clock={stepping?.clock} onMusic={heard} sources={asked.has('bare') ? undefined : sources} />
</Suspense></StrictMode>)
