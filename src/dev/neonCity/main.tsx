// Development page for Nocturne's Neon City (ROADMAP NC01, NC02). Not part of the app or its build.
//   ?quality=low|standard|high   ?t=2.1 holds one moment   ?scene=nocturne shows today's Nocturne for comparison
//   ?bare=1 hides the music controls   ?step=song|hammer&from=8 waits for a check to ask for each frame
import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '../../index.css'
import './page.css'
import { createMusicFeatureStore } from '../../audio/musicFeatures'
import type { GraphicsQuality } from '../../engine/quality'
import type { CityMusic } from '../../scenes/neon-city/music'
import { NOCTURNE_ALL_ON } from '../../scenes/nocturne/lighting'
import NocturneScene from '../../scenes/nocturne/NocturneScene'
import { createSources } from './sources'
import { Stage } from './Stage'
import { createStepping } from './stepping'

const asked = new URLSearchParams(location.search), wanted = asked.get('quality'), held = asked.get('t'), old = asked.get('scene') === 'nocturne'
const quality: GraphicsQuality = wanted === 'low' || wanted === 'high' ? wanted : 'standard'
const at = held === null || !Number.isFinite(Number(held)) ? undefined : Number(held)
const stepping = !old && asked.has('step') ? createStepping(asked.get('step')!, Number(asked.get('from')) || 0) : undefined
const sources = !old && at === undefined && !stepping ? createSources() : undefined
const silence = createMusicFeatureStore().reader

// What the checks read. `record` collects one row a frame while it is a list.
const row = (m: CityMusic) => ({ songAt: sources?.position() ?? null, kicks: m.kicks, snares: m.snares, hats: m.hats, kick: m.kick, snare: m.snare, hat: m.hat, build: m.build, section: m.section, drops: m.drops, rollAge: m.rollAge, melody: Array.from(m.melody) })
const page = { ready: false, music: undefined as CityMusic | undefined, record: null as ReturnType<typeof row>[] | null, stepping }
Object.assign(window, { __neonCity: page })
const drawn = () => { page.ready = true }
const heard = (music: CityMusic) => { page.music = music; page.record?.push(row(music)) }
if (old) setTimeout(drawn, 2500)

createRoot(document.getElementById('root')!).render(<StrictMode><Suspense fallback={null}>
  {old ? <NocturneScene musicFeatures={silence} quality={quality} lighting={NOCTURNE_ALL_ON} lightingMode="audio" reactivity={1} />
    : <Stage quality={quality} at={at} onDrawn={drawn} musicFeatures={stepping?.reader ?? sources?.reader} clock={stepping?.clock} onMusic={heard} sources={asked.has('bare') ? undefined : sources} />}
</Suspense></StrictMode>)
