# Motion & reactivity

What each landscape does when the music plays. The short version shown in the app's Options is in [sceneHelp.ts](../src/components/sceneHelp.ts). Looks and owner choices are in [ART_DIRECTION](ART_DIRECTION.md). How the music is measured is in [ARCHITECTURE](ARCHITECTURE.md).

## Rules every landscape shares

- **Same measurements.** Every landscape reads six bands (sub-bass, bass, low mids, high mids, presence, air), fresh hits in the lows, mids and highs, and the song's shape: loud sections, build-ups and drops. A band is a frequency range, not one instrument.
- **Fast up, slow down.** Light rises quickly on a hit and fades more slowly. Values ease over real time, so the result does not depend on the frame rate.
- **Silence.** Music responses settle to a resting state. The scene may keep its own slow movement.
- **Stale data.** A reading older than 0.25 s counts as silence. Old hits are never played back late, and a new source starts fresh.
- **Song shape.** Loudness is judged over about 9 s, against the loudest part of the song so far. Build-ups are ignored in the first 4 s and drops in the first 8 s. Drops come at least 6 s apart. Gaps shorter than 1.5 s pause the reading, and longer ones reset it. The code is in [structure.ts](../src/audio/music/structure.ts).
- **Reactivity.** Each scene accepts a value from 0 to 1, and 0 means no response. The app always uses 1 and has no slider for it.
- **Reduced motion.** When the system asks for it, travel, shaking, hits and mouse movement stop. Some landscapes keep slow changes of light, noted below.
- **Flash limit.** No more than three flashes a second over a quarter of any 10° of the view, following WCAG 2.3.1. Large lights that follow hits keep a minimum gap, such as 0.34 s in Starsector and Dead Air. The [flash meter](../src/dev/neonCity/flashMeter.ts) gives an estimate, not a certificate. [VERIFICATION](VERIFICATION.md) lists the scripts that use it.
- **Camera.** The beat never shakes or rolls the camera. The exceptions are single moments: a short jolt on a big drop in Crimson Horizon, and a slight vibration while Redline's car accelerates.
- **Mouse.** Only a mouse moves the view, not touch. The movement is small and eased, and returns to the centre when the mouse leaves.
- **Frame data stays outside React state.**

## Nocturne — the neon city (2026-12-27)

| Music | Response |
| --- | --- |
| Kicks | Light runs up the tower edges and through the pink レイン (Lain) sign letter by letter. Kicks closer than 0.3 s shine half as bright. Every other kick can send a glint along the dragon |
| Snares | One billboard slides to its next ad in 0.2 s, at most every 0.42 s, or 0.24 s in a build. Dead Air's ad changes channel at most every 0.3 s |
| Hats | The rooftop rings turn and single rooms and antenna lamps light, at most every 0.11 s |
| Melody | Lit floors rise and fall, one of six frequency bands per column |
| Build-up | Light climbs every tower and BIDU's ring speeds up |
| Drop | A ring of light rolls from the roof to the horizon in 4 s, and the ads play their own bursts. Now and then the dragon also flies |
| Louder sections | More windows stay lit |

Every hit takes 35 ms to reach full light, then fades. Mid-range hits count as snares only when they are at least half as strong as the strongest recent one.

**The dragon's flight** takes 9.6 s. If the song builds up clearly, a neon "!" replaces its Zs. On the drop it leaves in sparks, turns past BIDU, crosses behind the person, climbs past the Lain sign, circles behind its tower and winds back into the sign. Windows near it light up gold and red, kicks send glints along it, and the roof reflects it. It grows a little in the open and moves along waves that hang still in the air, like a snake. It is meant to be rare: a drop wakes it, and it then rests for at least 60 s, snoring through build-ups without the "!". A drop in the first 20 s is usually the beat coming in, so it only counts after a clear build-up. In a song without drops, a kick in a loud part wakes it after 100 s without a flight. Pausing for more than a moment starts the song's clock again. If the music stops, it still flies home. With reduced motion it stays asleep.

To keep flashing under the limit, whatever crosses its body fades while it rushes past close by: rings, scales and claws. The crest cools from gold to crimson. The long tubes slide along themselves, so they stay bright.

Without music the dragon breathes every 3.2 s, trains and aircraft pass, BIDU's ring turns, rain falls and most ads keep moving gently. Silence, pause and Reactivity 0 return the city to this state. Reduced motion shows one still picture without rain, takes no hits and ignores the mouse. Only the number of lit windows still follows the loudness, over about 4 s.

The mouse moves the camera up to 1.2 m sideways and 0.5 m up or down, easing over 0.3 s, while it keeps facing a point 60 m away. The roof and the person slide one way and the far towers and moon the other. Rain stays in place, so near drops pass faster. The view returns to the centre when the mouse leaves the window or the window loses focus. Touch does not move it, and Reactivity does not change it.

## Bloom

The timings are in `src/scenes/bloom/music.ts`. The three sections after this one hold the details of the seam, the bass flash and the hover.

| Music | Response |
| --- | --- |
| None | The monolith hovers, the aurora drifts, the water moves and the rivers flow |
| Playing | The monolith rises by 3% of its height |
| Bass | The aurora brightens by up to 40% and the seam turns warmer |
| Low hits | One ring crosses the lake and the whole land flashes softly |
| Mids | The rivers brighten and widen. Each hit sends a pulse of light down them in 2.5 s |
| Highs | The aurora shimmers faster, and crystal edges and exposed ledges catch light |
| Brighter or darker sound | The aurora's colour shifts slowly between green and pink |
| Build-up | The aurora drifts up to three times faster and stretches up to 50% taller. The sky behind it darkens, mist climbs the slopes and a halo gathers round the seam |
| Drop | An aurora storm swells over about 0.15 s and fades over seconds. Light surges down the rivers in 1.8 s, three rings cross the lake and the mist clears |
| Loud section | A brighter, taller, quicker aurora over a darker sky and lake. It is held back during a build-up so the drop stands out |

The mountains and the lake's surface stay still, apart from its small waves and rings. The mouse turns the view by up to 2.5° sideways and 1.2° up or down. For a shared tab, **Pause floating** holds the monolith's hover.

With reduced motion the pose is fixed. There are no hits, storm, surge or stretching, only slow changes of light.

## Bloom level bars (2026-11-28)

While playing, the seam's lit height = knee(0.6·max band + 0.4·mean of six bands) × Reactivity, rise 0.03 s, fall 0.25 s; above it the seam is a 12% groove. Peak cap holds 0.6 s, then falls 0.5/s. Bar mode eases in/out over 0.6 s. At rest (loading, paused, silent, Reactivity 0) the bar is empty, so the seam is only the faint groove. Crystals rise by up to 0.12 × monolith height: left with max(subBass, bass), right with max(presence, air), same envelopes, on top of their bob. Reduced motion: 0.8 s / 2.5 s envelopes, no cap, one third of the crystal travel.

## Bloom bass flash and rivers (2026-11-28)

Fresh low hit (not reduced, Reactivity > 0): kick = max(kick, min(1, 2·strength·Reactivity)), decaying with τ 0.3 s; flash follows kick with τ 0.04 s. Ranges: lit += (lit·0.9 + aurora·0.25)·flash·(0.75 + 0.25·max(n.y, 0)). Curtains and aurora light ×(1 + 0.4·flash). Rivers: level = knee(min(1, 2·max(lowMids, highMids)))·Reactivity, rise 0.15 s / fall 0.6 s; gain 1 + 2.5·level; halo width ×(1 + level), core ×(1 + 0.35·level); + 2·flash on the glow; mid-hit pulse ×3.5, half-width 0.08.

## Bloom monolith hover (2026-12-24)

One sine wave. Agitation = Reactivity × (0.2·sound + 0.8·energy + 0.6·charge + 0.8·storm), limited to 0–1 and eased twice (0.6 s each up; 1.2 s then 0.6 s down). Height = the calm ±0.06 units × (1 + 6·agitation), up to ±0.42. Speed = 1 + 2.4·agitation on the hover's own clock, so a full cycle goes from 9 s down to 2.6 s. The yaw sway and the 3% playback lift are unchanged. Silence, a paused float and Reactivity 0 keep the calm hover; reduced motion holds still.

## Lavender Peaks — the petals become a curtain (2026-12-28)

The rules live in `src/scenes/lavender-day/story.ts` and the petals' path in `petalsPath.ts`.

| Music | Landscape |
|---|---|
| Loudness | Up to 1,000 petals (480 at Low) ride the wind in loose ribbons, some past the sun. The clouds flow up to three times faster, and bands of wind roll over the lavender. Cloud shadows cross the mountain. In quiet music all of this goes on gently. |
| Kicks | A wave of wind crosses the lavender, at most every 0.42 s, and runs on through the clouds. The flying petals hop. The sun's halo, its beams and the curtain breathe. |
| Notes | A soft pink and gold glow inside the sea of clouds, at most every 0.15 s. Brighter sounds glow farther away. |
| Build-up | Warm light climbs the mountain from its foot to the summit, the sunbeams strengthen and the first petals lift. Stems lean back just before the drop. It also answers build-ups that cut the bass while the highs rise. |
| Big drop | A gust tears the petals loose. Three loose strands of them wind around each other over the clouds, reach the summit after about 3 s and open into a curtain over the sun by about 6 s. There they keep rising slowly through the silk, fade out and start again at its hem. |
| Song settles | The curtain hangs for 8 to 28 s, then fades and drifts down over 6 s. |
| Smaller drop | A gust and about 300 petals, at most every 6 s. |

- **Rare on purpose:** the big moment rests 60 s, or 30 s after a clear build-up. In the first 20 s of a song it needs a build-up.
- **Songs without a drop:** a long loud section brings a gentler version, after at least 35 s.
- **Always pale:** nothing turns to dusk. The curtain only tints the cloud tops and the snow.
- **Mouse:** it shifts the view gently, with near plants moving more than the mountain. The view returns to the centre when the mouse leaves.
- **Reduced motion:** the picture stays still. Only the light follows the song, over several seconds.

## Crimson Horizon — the ground breaks apart (2026-12-27)

`src/scenes/crimson-horizon/story.ts` holds the timings.

| Music | What happens |
| --- | --- |
| Always | A straight flight at 24 m/s. The dark sun hovers by a quarter of a degree every 12 s |
| Bass | The sun swells by up to 20% and its rim brightens. Sustained bass gives 15% and hits 5% |
| Low hits | Light runs along the cracks at 150 m/s towards the sun, and floating slabs dip as it passes. Each hit also draws or brightens a line of one constellation, at most every 0.36 s |
| Mids | Each hit lights the undersides of a third of the slabs, taking turns |
| Treble | Sparks rising off the ground flare |
| Build-up | The sky darkens, the cracks widen, and pebbles and then larger stones lift |
| Drop | Light races down the valley in about 1 s. The ground comes loose as it passes and the sun catches fire from its rim inward |
| Loud section | The ground stays open for at least 7 s after a drop |
| Quieter for 2.5 s, or 3 s without bass | The slabs sink back over about 5 s, the cracks cool and the sun goes dark |
| No drop | After 14 s of a loud section, and 35 s into the song, the ground opens slowly. It stays open up to 60 s, then rests at least 60 s |

Breaking the ground is meant to be rare. After it closes, a drop only opens it again after 60 s, or 30 s if a clear build led up to it. In the first 20 s a drop needs a clear build too. During the rest the sun still flares on drops, and builds only stir the ground a little. While the ground is open, more drops only keep it open, and light runs down the valley again at most every 30 s.

Four small constellations take turns. Four hits draw one, four more hold it, then the next begins. A drop completes the figure at once. It fades after 3 s without hits.

Pausing, silence and Reactivity 0 close the ground. In between, Reactivity scales how far everything opens.

Slabs on the flight path either stay low or hang at least 16 m up. The high ones only rise while they are at least 45 m ahead and only sink while at least 85 m ahead, so none crosses the view.

The mouse moves the camera up to 1.6 m sideways and 0.85 m up or down, easing over 0.18 s. It returns to the centre when the mouse leaves or the window loses focus.

With reduced motion the flight stops, the ground stays whole and the mouse does nothing. Only the sun and its light follow the loudness, over several seconds.

## Starsector

The ship always flies forward at a steady angle, without banking. Only the mouse turns the view.

| Music | Response |
| --- | --- |
| Louder sections (FIELD) | Asteroids fly past near the window's edges: none in calm music, a few at a medium level. A build-up adds a little |
| FIELD above 60% for 2 s | The asteroids multiply and rush past with a short, soft blur, and 40 faint long streaks appear at the window's edges, until FIELD falls below 50% |
| Build-up (PRESSURE) | The drive charges, up to 90%. It lets go if the build-up fades |
| Any drop (RUPTURE) | Light flashes through the canopy. Asteroids and streaks do not react |
| Drop with FIELD at 80% or more, then or within 3 s | The ship jumps to the next place |
| Bass hits | One strike of light, at most every 0.34 s: lightning on Aurelia, flashes in Vesper's nebula, arcs between Glacialis's crystals, flares around The Abyss, light running along the cracks of one plate of the Shell |
| Loud sections | The Shell's star brightens, over a second or two |
| Bass | The black hole's disc heats up |
| Highs | Comet tails light up |
| Six bands | Meters on the console |

- **The jump** opens in 0.85 s, holds for 2 to 4 s and closes in 0.85 s. Asteroids and edge streaks are gone while it lasts. The tunnel is blue and magenta on every leg. The drive then rests for 20 s.
- **The route** is Aurelia, Vesper, Glacialis, The Abyss, The Shell, then round again. Songs that never jump move on after 90 s of music with a 6 s dissolve.
- **Subspace Resonance** draws FIELD, PRESSURE and RUPTURE for the last 60 s. It leaves after 2 s of silence.
- **Rare sights:** a freighter at Aurelia, a new star in Vesper, a comet breaking up in Glacialis and a wreck falling into The Abyss. The Shell has none. There is at most one per visit, in about 60% of visits, at least 90 s apart. Each starts only after 4 s of calm music and then ignores the beat.
- **Reduced motion:** no jumps, strikes, asteroids, streaks or rare sights. Only slow light remains.

## Redline

| Music | Response |
| --- | --- |
| Loudness | The car drives between 55 and 155 km/h, and speeds up and slows down gradually |
| Sub-bass | The horizon glows |
| Bass | The sun grows by up to 15%. Only its size changes, not its brightness |
| Strong kicks | The body dips on its springs. The exhausts fire short flames, at most every 0.3 s |
| Low mids | Light sweeps along the grass and the mountains |
| Mid hits | Light runs along the road edges, at most every 0.28 s |
| Upper mids | Turbine blades and roadside reflectors light |
| Treble | Grass tips and water crests sparkle |
| Build-up | The sunbeams strengthen |
| Louder sections | The sunset warms |
| Drop | Turbo, taillight trails and stronger sunbeams. Turbo and trails fade between 12 and 14 s, even if the car stays fast |

- **Speed effects:** the wing rises from 100 km/h, or during a drop. The sides of the picture blur above 85 km/h, and trails appear above 120 km/h.
- **Dusk:** the sun sinks from 45 s to 4 minutes of played music. Headlights and the first stars come on, but it never becomes full night. Very long mixes return to sunset between 7 and 9 minutes. More than 2.5 s of silence starts a new evening.
- **On their own clock:** turbines turn and grass sways without the music.
- **Mouse:** looks around the car.
- **Reduced motion:** the car and scenery stand still, with no music lighting and no dusk.

## Delirium — the planet in the water (2026-12-27)

The arc is the rim of a huge planet.

| Music | Response |
| --- | --- |
| Playing | The water shows a faint planet that the sky doesn't |
| Build-up, or 2.5 s without bass once the song has had some | The tide goes out and the wet sand shows the planet clearly |
| Drop | A glowing wave rolls in for 3.2 s while the planet appears in the sky and meteors shower down |
| Loud section | The planet stays |
| Quieter for 1.2 s | The planet fades back into the reflection, at the earliest 8 s after the drop |
| No drop | After 20 s of a loud section, and 45 s into the song, the planet rises slowly without a wave. It stays up to 45 s, then rests at least 45 s |

Waves come at most every 30 s, or every 60 s while a drop still holds the planet up. A drop in between still raises the planet or keeps it there. Pausing, silence and Reactivity 0 return the bay to rest. Reduced motion always shows the resting bay, without music responses.

To keep flashing under the limit, the wave's fine foam varies between cyan and lilac of equal brightness, not between light and dark.

The rest of the bay follows the instruments:

| Music | Response |
| --- | --- |
| Bass | The arc widens and brightens, and pink light spreads along the waterfront |
| Bass hits | The foam glows from violet to electric blue |
| Sustained energy | A violet halo builds around the arc over about 1 s |
| Sustained bass | A warm glow spreads above the horizon |
| Mids | Windows light up. Cloud edges turn rose-gold more slowly |
| Treble | Tower edges light, foam sparkles and high wisps turn violet |
| Treble hits | A meteor falls, at most every 0.16 s |
| Build-up | Up to four more meteors a second |
| Drop | Eleven meteors in about half a second |

The water reflects the skyline and the meteors. Palms, clouds and waves drift on their own clock, not with the music. The mouse moves the view up to 1.55 m sideways and 0.32 m up or down, and less sideways in portrait.

## Dead Air (2026-12-24)

| Music | On screen | In the room |
| --- | --- | --- |
| None for 1.7 s (0.4 s when paused) | Collapses to a line and a dot over 1.1 s, then static | Light falls, then returns as cold static |
| A song starts | Rolls and tunes in over 1.5 s | Takes the programme's colours |
| Bass and bass hits | The biggest thing in the programme (table below) | Light lifts by up to 30%, at most once every 0.34 s |
| Mids and mid hits | People, shapes and colours | Nothing |
| Treble and treble hits | Small bright things | Nothing |
| Build-up | Bands tear, snow rises, channels change every 3.6 s down to 0.9 s | Nothing |
| Drop | Channel changes to a loud programme | The programme leaves the screen in its own way in 0.5 s and is back within 4.5 s, at most every 14 s |

| Programme | Bass | Mids | Treble | On a drop |
| --- | --- | --- | --- | --- |
| Commercial (Buy Buy Buy) | Can jumps | Sunburst turns, price pops | Bubbles | Thrown big over wall and floor |
| Rave (No Sleep TV) | Speaker rims punch, a jump crosses three rows in 90 ms, diamonds ripple | Laser fans alternate, the DJ leans and the smiley winks | Paired lights chase across the truss and glow sticks echo them | DJ raises an arm, confetti falls, lasers fan out of the glass |
| News (808 News) | Skyline and reporter bounce, headline changes every 12 hits | Reporter talks, eyebrows lift, searchlight brightens | Wind in the hair | Headlines run round the walls and floor |
| Arcade (Insert Coin) | Ship fires, ground glows | Invaders march and explode | Stars | Big blocks, and the ship takes off |
| Kaleidoscope (Eye Candy) | Pattern comes closer, centre brightens | Pattern folds, a ring passes on hits | Glass lights up | The mirrors go on across the room |
| DJ (Wax Museum) | Shoulders lead the nod, torso rocks on alternate beats, level ring bounces | Left hand and vinyl scratch together for 0.42 s on every fourth hit | Lens, ring and mixer bars | DJ points up, a record of light turns round the set |
| Shapes (Square Dance) | Disc swells, tiles turn | Tiles swap | Dots | One tile after another |
| Deep sea (The Deep End) | Jellyfish swim | Weed sways, light brightens | Plankton | The room is under water |
| Tunnel (No Exit) | Gates | Rails | Stars | Rings race outward |
| Rocks (Rock Music) | Ship fires, rocks swell | Engine burns | Stars, saucer lights | Lines fly past |
| Weather (Heavy Weather) | Storm | Pressure lines | Rain and lightning | Rain on the wall, rings on the floor |
| Cartoon (3 AM Club) | Moon | Scarf | Sparks on the wires | The sky opens sideways |
| Test card (Please Stand By) | Bars, sound line | Bars, two dials | Bars, two dials | Its bars run up the wall and out over the boards |

A header along the top names the channel. It opens tall on every change, shrinks to a strip after 3.5 seconds and stays. With reduced motion it is always the strip. Static has none.

The channel changes in one of four ways, in turn: static, rewind, smear and zoom, each at most 0.62 s. Build-ups always cut through static.

Clicking the television also changes the channel, and the mouse looks around the room.

A programme stays 18 seconds and then waits for a bass hit, up to 23. A move between loud and calm parts can change it after 6 seconds. Reduced motion and Reactivity 0 leave the static and the channels as they are, with no response.
