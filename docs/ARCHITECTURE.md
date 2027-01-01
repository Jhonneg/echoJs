# Technical architecture

This page describes the code as it is now. Older designs and their sections are in Git at `4319ecb`. Reasons for decisions are in [DECISIONS.md](DECISIONS.md), and motion rules in [MOTION.md](MOTION.md).

## Stack

React 19, TypeScript, Vite, three.js and React Three Fiber, with the Web Audio API. There is no backend, no state library and no postprocessing package. Checks use TypeScript, oxlint and Node's own test runner. Node runs the tests and scripts directly from TypeScript. Add a dependency only for a concrete need, and verify the installed version before relying on an example.

## Boundaries

- `src/audio/`: sources, capture lifecycle, analysis. It knows nothing about the interface or rendering.
- `src/engine/`: the shared canvas host, quality levels, antialiasing and graphics health.
- `src/scenes/<landscape>/`: one folder per landscape. No media APIs and no signal processing.
- `src/components/`: controls, status, landscape cards, help text and control colours.
- `src/dev/`: development pages, `/audio-lab.html` and `/neon-city.html`. They are not in the production build.
- `public/models/`: models and data the scenes load. `src/assets/landscapes/`: card pictures.
- `tests/` and `scripts/`: unit tests, browser checks and asset builders.

`App.tsx` owns the sources, one analysis and the ordinary settings. Changing the landscape, the quality or fullscreen must never restart the sound. Each scene receives a `MusicFeatureReader`, the quality and `reactivity`, which is now always 1. Bloom also receives `playing`, and Redline its paint colour. Scenes do not receive the older `AudioSignal`.

Frame-rate data stays out of React state. The controls sample health and activity twice a second.

## Privacy

- Captured or opened audio stays in the browser. No upload, analytics of sound, `MediaRecorder`, WebRTC, raw signal logs or stored media bytes.
- The video track that tab sharing requires is never shown, read, recorded or sent.
- Do not hide the browser's capture indicator, bypass a permission prompt or work around protected media.
- Test with generated or permitted audio only, not a commercial streaming service.

## Tab capture

`tabCapture.ts`, for desktop Chromium browsers. This is the riskiest part of the app.

- It needs a secure context (localhost or HTTPS) and a click. `getDisplayMedia({ video: true, audio: true })` is called before any `await`, so the click still counts. Permission cannot be reused silently.
- The request must include video even though ECHO does not use it. The track is kept only to follow the capture's lifecycle.
- If there is no audio track, all tracks stop at once and the message explains what to do. Denial, cancelling and unsupported browsers also release everything.
- The stream goes to the analyser with no audible output, because the source tab already plays the sound.
- Disconnecting, the browser's own stop button, replacing the source and unmounting all release tracks, listeners and nodes. A stream that arrives after its request was cancelled is discarded.
- Silence is not the same as a missing audio track. The status shows "Waiting for sound" for a connected but silent tab.
- `connect()` reports connected, failed, cancelled or skipped, so the app can bring back the file it had released.

## Local input

`localFile.ts` plays a file through an object URL and an `HTMLAudioElement`: element, analyser, output gain, speakers.

- The element's volume is fixed at `ANALYSIS_VOLUME` (0.5). The volume control sets only the output gain, so the visuals do not depend on it.
- An element gets one source node, created at the first Play and never again.
- `probeAudioFile` checks a new file, for at most 8 seconds, before it replaces a working source.
- Seeking resets the music analysis and waits one FFT window, so a jump is not read as a hit.
- Replaced files have their object URLs revoked. Supported formats depend on the browser.

## Signal processing

`analysis.ts` runs one `AnalyserNode` once per animation frame.

- The audio context asks for 96 kHz and interactive latency. It uses the device default only when 96 kHz is not supported. A higher rate does not add detail to the source.
- FFT size is 4096 above 48 kHz and 2048 otherwise, with no built-in smoothing. Bins are about 23 Hz wide.
- Frequency limits follow the actual sample rate, are clamped to Nyquist, and exclude their upper edge.
- Broad bands: 20 to 250, 250 to 4000 and 4000 to 20000 Hz.
- Six bands: sub bass 20 to 80, bass 80 to 250, low mids 250 to 800, high mids 800 to 2500, presence 2500 to 6000, air 6000 to 20000 Hz.
- `health.ts` reports idle, starting, running, suspended or error. Health is separate from the musical values.

`AudioSignal` (`features.ts`, `sixBands.ts`, `flux.ts`) is the older set of smoothed 0 to 1 values. It is still computed, for the audio lab and the optional camera tilt. New work uses the contract below.

## Shared music contract

`src/audio/musicFeatures.ts` defines it, and `src/audio/music/` calculates it.

```ts
interface OnsetEvent {
  session: number; sequence: number; band: 'low' | 'mid' | 'high'
  timeSeconds: number; emittedAtSeconds: number; strength: number
}
interface MusicFeaturesV1 {
  version: 1; session: number; frame: number; updatedAtSeconds: number
  status: 'inactive' | 'priming' | 'active'
  sampleRate: number; fftSize: number
  energy: { low: number; mid: number; high: number; overall: number; six: SixBandValues }
  sequence: number; events: readonly OnsetEvent[]
  context: { intensity: number; brightness: number; brightnessValid: boolean; activity: number }
  song?: Readonly<Structure>
}
interface MusicFeatureReader { read(): MusicFeaturesV1 }
```

`read()` returns a borrowed view that is reused. `musicFeaturesFresh(view, now)` is true while the status is active and the view is at most 0.25 seconds old.

### Values

- **Energy** (`energy.ts`): RMS estimated from the spectrum, scaled as `min(1, rms / 0.5)`. It is not loudness in LUFS, and there is no automatic gain. `overall` is not smoothed.
- **Onsets** (`onsets.ts`): sudden rises in each broad band, judged against the last second of that band.
  - Hits in one band are at least 120 ms apart. A 40 ms look after the peak confirms each one, so events arrive slightly late.
  - Design targets: a peak within 100 ms, reported within 150 ms.
  - A low hit must also reach 20% of the strongest recent peak, so small bass movements do not count.
  - `strength` is the rise in RMS divided by 0.5. Events are kept for up to 10 seconds, 256 at most.
  - The bands are frequency ranges, not instruments. A low onset is not proof of a kick.
- **Context** (`context.ts`): `intensity` rises over about 0.75 s and falls over 1.5 s. `brightness` is the spectral centre between 100 Hz and 10 kHz, and counts only while `brightnessValid` is true. `activity` is how much hits happen over 4 seconds.
- **Song structure** (`structure.ts`): how loud the current section is, whether a build is rising, and when a drop lands. All of it is judged against the song itself.
  - A build needs 4 seconds of music before it can start to count, and 10 to count fully.
  - A drop is a sharp jump in the bass, near the song's loudest bass so far. It needs 8 seconds of music first and 6 seconds since the last drop.
  - A silence under 1.5 seconds pauses the reading. A longer one restarts it.
- **Song memory**: `view.song` is one structure for all landscapes, updated on every analysis frame. A scene keeps its own `Structure` and calls `resetStructure(own, view.song)` on a new session. It joins the song already playing and does not replay a drop that has landed.

There is no tempo, beat grid, genre, key, mood or instrument detection.

### Rules for scenes

- Interpret the values. Never create an analyser or process the signal in a scene.
- Read once per frame. Copy the numbers you need and do not keep the view.
- Track events by `session` and `sequence`. Ignore old events after a pause, a reopened scene or a stale gap.
- Settle to rest on silence, a stale or inactive view, or `reactivity` 0.
- Under reduced motion, leave out quick accents and large movement.
- Keep any history bounded.
- A mid onset covers 250 to 4000 Hz. An effect for the high mids must also check that band's own energy.
- Event times and `updatedAtSeconds` are seconds. `AudioSignal.updatedAt` is milliseconds.

## Development tools for audio

`/audio-lab.html` shows the analysis for generated sounds, a local file or a shared tab. Live data stays in memory. Exports contain only results from generated sounds. The lab also holds an adaptive range experiment, which the app does not use.

`music/voice.ts` estimates how likely a voice is, for the lab only. It is not in the contract, the scenes or the build. It follows pitch from 80 to 1000 Hz and combines syllable rhythm, pitch movement within a note, vowel shape and centre panning. Mono sound switches the panning cue off.

## Scene strategy

- One canvas is active at a time. Bloom is in the main bundle. The other seven load on demand, and are fetched while idle after the first landscape has drawn.
- A failed load offers a retry and keeps the current landscape. The latest choice wins. `LandscapeBoundary` and `renderHealth.ts` offer a restart after a crash or a lost graphics context, and the sound keeps playing.
- Compose with flat art, simple geometry and shaders before large models.
- Keep frame values in refs, plain objects or shader uniforms. Create no resources per frame. Release textures, geometry and render targets on unmount.
- Keep music logic in plain modules without three.js, so tests can step it.
- Every scene respects `prefers-reduced-motion`. Views that follow the pointer respond to a mouse only, and return to the centre when it leaves.
- A scene that draws its own frame uses `useFrame` with a positive priority.

`LandscapeCanvas` hosts every scene. Its shared bass camera tilt still exists, but all eight scenes turn it off.

| Quality | Pixel ratio |
|---|---|
| High | 1 to 2, Nocturne only. Other scenes use Standard and the choice is kept. |
| Standard | 1 to 1.5 |
| Low | 0.75 |

**Antialiasing.** The canvas is created with `antialias: false`, and `multisample.ts` supplies 4x antialiasing in its own buffer, resolved after each frame. Do not turn the canvas option back on: with it, whole meshes vanished for single frames (see DECISIONS, 2026-12-24). Copying the canvas to a texture works. `readPixels` on the default framebuffer reads a multisampled buffer, and anything drawn outside the Fiber loop is not shown until the next frame.

## Nocturne: the neon city

`src/scenes/neon-city/`

- **`NeonCityScene.tsx`** hosts the scene in `LandscapeCanvas`, with a perspective camera and no camera tilt. One `useFrame` at priority 1 reads `MusicFeatureReader` once, updates the state, lights the city and draws the picture. No frame data goes through React state.
- **`music.ts`** is the whole music response as one plain state without three.js, so tests can step it. It counts hits, eases levels, follows builds and drops through the shared `audio/music/structure.ts`, and picks each billboard's ad.
- **`city.ts`** builds the scene from `city.glb` and `figure.glb` and passes the state to the shaders through shared uniforms. `materials.ts` calculates windows, haze, sky, neon and rain. The wet roof is a three.js `Reflector` with its own shader.
- **`dragon.ts`** bends the straight model `dragon.glb` along its route in the vertex shader, as dark glass with neon tubes, and sets the lights it throws on the city. `dragonPath.ts` holds the route and `flight.ts` the timing; both work without three.js, so tests can check them. The model loads after the city, and never with reduced motion. `scripts/nocturne-dragon.py` makes it in Blender.
- **`billboards.ts`** gives each of the five boards two small canvases: the current ad and the one it slides over. `adArt.ts` draws the eight ads, about 30 times a second. Their Japanese text uses `signs.woff2`, a 10 KB font with only the characters shown, so it looks the same on computers without a Japanese font. The scene waits for it before drawing. After changing any ad text, run `scripts/nocturne-signs.py`. The same font shapes the Japanese tower signs in `scripts/nocturne-city.py`, so for those run it before the city export. The canvases have no colour space because sRGB uploads are slow; the shader converts the colours.
- **`frame.ts`** draws the scene into a 16-bit target, blurs its bright parts at seven sizes, adds them back as glow and applies the final colour curve.
- **`view.ts`** sets the camera for the window's shape and leans it with the mouse. The model leaves out surfaces that can't be seen from within about 2.5 m of that spot, so moving the camera further needs a new export from `scripts/nocturne-city.py`.

Quality changes the pixel ratio, the number of raindrops (700, 1,500 or 2,200), the size of the roof's reflection and the size of the billboard pictures. Low uses 2× antialiasing instead of 4×.

## The other landscapes

- **Bloom** (`bloom/`): five mountain ranges are real terrain sharing one shader program. A sky dome holds four aurora curtains, whose light also falls on the land, monolith and crystals. The range shader paints the rivers. The lake is a three.js `Reflector` with its own shader. `composition.ts` frames the fixed camera for each window shape, and `music.ts` holds the music response.
- **Lavender Peaks** (`lavender-day/`): flat painted layers from Blender with their own projection in `frame.ts`, and instanced plants from `meadow-plants.bin`. The vertex shader moves 16,000 petals (7,000 on Low) along the paths in `petalsPath.ts`. `story.ts` holds the music response. `scripts/lavender-day-backdrop.py` and `scripts/lavender-day-meadow.py` rebuild the art.
- **Crimson Horizon** (`crimson-horizon/`): a worker builds the valley in chunks, and `terrainStream.ts` keeps a window of them. Travel waits if the ground ahead is not ready. The floor repeats every 134.4 m. Slabs that lift come from `slabs.bin`, and each moves on its own spring (`debris.ts`). After changing a shape in `ground.ts`, run `scripts/crimson-slabs.ts`; a test fails if they do not match. `frame.ts` adds the glow, light shafts (not on Low) and colour curve.
- **Starsector** (`starsector/`): shaders draw four of the sky places. The Shell (`shell.ts`) is real geometry between the sky and the asteroids: about 18,000 triangles (7,500 on Low), holding only what the cockpit can see of it. Its cracks, broken edges and small panels are drawn by its shader. The hull is `cockpit.glb` on wide screens, with a version built in code for portrait, loading and failures. The instruments are a 2D canvas over the glass. `flight.ts` runs the jump from cruise to recovery. A drop starts a jump only when the FIELD gauge is at 80% or more. Bass strikes are at least 0.34 s apart, which keeps them under three a second.
- **Redline** (`redline/`): a 5,000 m loop of road built in code, with car parts from Blender in `wing.json` and `coachwork.json`. `drive.ts` sets the speed, from 55 to 155 km/h, and `music.ts` the lighting. The paint colour is chosen in Options.
- **Delirium** (`delirium/`): `harbour.glb` and `coast.glb` under a shader sky. Water and wet sand sample a mirrored picture 640 pixels tall (320 on Low). `planet.ts` holds the story: the tide goes out on a build, and the wave and planet come on the drop. Reduced motion draws only when needed.
- **Dead Air** (`dead-air/`): `room.glb` lit with light pictures rendered ahead in Blender and mixed live. The screen shows thirteen programmes: twelve drawn on a 640 by 480 canvas and one made by a shader. `signal.ts` holds the music response and chooses the channel. A button over the TV also changes it.

## Targets

These are aims, not guarantees: 60 FPS on a documented reference desktop, near or above 30 FPS on Low, and under 10 MB of scene assets without audio. Record hardware, browser, viewport, pixel ratio, settings and duration with every measurement. The method is in [VERIFICATION.md](VERIFICATION.md#performance-procedure).

## References

- https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia
- https://developer.mozilla.org/en-US/docs/Web/API/Screen_Capture_API
- https://developer.mozilla.org/en-US/docs/Web/API/AnalyserNode
- https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/createMediaElementSource
- https://r3f.docs.pmnd.rs/advanced/pitfalls

Use documentation that matches the installed versions. These are starting points, not tested claims about any machine.
