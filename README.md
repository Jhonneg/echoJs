


# ECHO

ECHO is a music visualizer that runs entirely in your browser. You play a song, and the whole window becomes a hand-crafted world that moves with it. Bass swells the sun, melodies light up the mountains, a build-up gathers tension, and the drop releases it across the whole scene.

There is nothing to sign up for and no server. Your audio is analysed on your own machine and is never recorded, uploaded or stored.

![Bloom: a monolith over a still lake, under aurora curtains](docs/images/bloom.jpg)

## Landscapes

Pick a landscape from the toolbar at the bottom of the screen. You can switch while music plays without interrupting it. All eight landscapes respond to music.

In [Transmission](docs/evidence/transmission/crt-transitions.mp4), the camera drifts around a 3D BIDU ELETRONICS television in the Void. Move the mouse to change the viewing angle. In silence the screen shows [moving static](docs/evidence/transmission/static.mp4). Play music and BIDU TV switches between [Test Signal](docs/evidence/transmission/test-signal.jpg), [Liquid](docs/evidence/transmission/liquid.jpg), a [Moon Milk commercial](docs/evidence/transmission/moon-milk.jpg), [Vector](docs/evidence/transmission/vector.jpg) and [After Hours](docs/evidence/transmission/after-hours.mp4). A new phrase after a rest or a shift in the mix can change the channel. A band of static rolls through the picture as the colors separate and settle. On a drop, the image collapses into a glowing line and springs open. Bass makes the carton bounce, mids bend the test card trace and treble lights the stars. Each 2D picture lights the bezel and reflects across the floor. Reduced motion keeps the camera centered and the snow still, even during playback.

In [After Hours](docs/evidence/transmission/after-hours.jpg), a figure in a fedora waits under a streetlamp as a sedan passes. Bass widens the pool of light on the pavement, mids brighten the HOTEL sign and treble picks out the rain. The car and sign reflect in the wet street.

In [Delirium](docs/evidence/delirium/shore/bay.mp4), clouds drift past a neon arc, palms sway and waves leave a sheen on the sand. The [arc pulses with the bass](docs/evidence/delirium/arc/bass.mp4) and its violet glow builds through louder passages. Bass lights the waterfront, mids brighten groups of windows and treble traces the towers in cool light. The [bay reflects all three](docs/evidence/delirium/lights/harbour.mp4). Bass brightens the [blue-violet foam](docs/evidence/delirium/bioluminescence/foam.mp4) and treble scatters tiny sparks through the wash.

Over longer notes, [light spreads through the clouds](docs/evidence/delirium/atmosphere/sky.mp4). Bass warms the horizon, mids pick out rose-gold edges and treble turns the high wisps violet. Treble hits send thin streaks across the sky. They brighten and fall more often during a build-up, then [shower over the bay on a drop](docs/evidence/delirium/streaks/shower.mp4). [Meteor reflections](docs/evidence/delirium/bioluminescence/bay.mp4) break into streaks of light on the moving water. Move the mouse to [shift the view across the beach](docs/evidence/delirium/camera/parallax.mp4).

| | |
|---|---|
| ![Bloom](docs/images/bloom.jpg) | ![Nocturne](docs/images/nocturne.jpg) |
| **Bloom.** A cracked monolith with a glowing seam floats over a mirror-still lake. Snow-capped ranges rise behind it under green and pink aurora, with glowing rivers in the valleys. Bass fills the sky with aurora light and low hits ripple the lake. A build-up quickens the aurora, darkens the sky and lifts the mist, and the drop breaks into an aurora storm over the land and the lake. The bigger the song gets, the higher, lower and faster the monolith hovers. | **Nocturne.** A rainy industrial crossing at night under a railway bridge, with distant towers. Magenta, cyan and violet lights each answer to a different part of the music. A figure waits by the station, whose warm light grows with the song. Bass hits run down the LAIN sign, and the ring on the BIDU sign spins faster in a build-up. Builds light the street toward you, drops call an express train across the bridge, and the towers slowly fill with light over a whole section. |
| ![Lavender Peaks](docs/images/enchanted-lavender.jpg) | ![Crimson Horizon](docs/images/crimson-horizon.jpg) |
| **Lavender Peaks.** Even in calm songs, soft moonlight filters through the clouds and grows as the music fills out, and a build-up widens the glow behind them. A drop parts the clouds and draws the view into the valley. Mist rolls beneath a rippling aurora as amber fireflies rise in groups. Moonlight sweeps from the snowy peaks into the lavender. Thin clouds cross the steady moon, with silver wisps flowing around its rim. | **Crimson Horizon.** An eclipsed sun hovers above the valley, drifting slowly as it pulses with the bass. Loud sections hold it partly open and light the valley. Plasma curls inward during a build-up while the landscape stays dark. Bass hits light branching veins along the valley floor. Treble accents lift glowing embers above the banks. On a drop the sun ignites and the clouds turn crimson. A red glow lingers on the ridges as the sun settles, and the eclipse returns when the music calms. Four bass beats trace a constellation. It shines for four more, then scatters into stardust as the next one appears. |
| **Starsector.** The view from an interceptor's cockpit, flying between four destinations: Aurelia, Vesper, Glacialis and The Abyss. Fast rhythms send debris and star trails rushing past, and the dashboard meters follow the music. A build-up charges the hyperdrive, and a big enough drop launches a jump through a tunnel in the colours of the places at each end. Bass hits set off lightning on Aurelia, flashes in Vesper’s nebula, arcs between Glacialis’s crystals and flares around the black hole. In calm music you may catch a rare sight: a passing freighter, a newborn star, a comet breaking apart or a wreck falling into the black hole. | **Redline.** A chase view behind a wedge-shaped sports car on an endless drive at sunset, through golden plains, sandstone mesas, a lake causeway and a pine pass. The car speeds up with the intensity of the music. Bass lights the horizon and expands the sun, kicks dip the car and fire the exhausts, and a drop kicks in turbo, a rear wing and taillight trails. Over a long song the sun sinks into dusk and the headlights come on. You can choose the car's paint. |

## Videos 

https://github.com/user-attachments/assets/03625f8e-48e8-4406-8363-0666c1adacd8



https://github.com/user-attachments/assets/5ad2cbf9-6c7c-4cfa-acf2-f77a67a16bd1






## How it works

1. **Choose a source.** Either *Share a tab* (a browser tab that is playing music) or *Open audio file* (a file from your computer).
2. **ECHO listens.** The audio is split into frequency bands. ECHO also tracks overall energy, onsets (the moments a note or beat starts) and slower context such as how dense or bright the music is. Nothing leaves your browser.
3. **The landscape responds.** All seven scenes map those signals to light, motion, fog, colour and camera, so a quiet passage and a drop look clearly different.

ECHO is a companion to your music, not a player or a streaming service. It does not connect to Spotify, YouTube or any other service. It only sees audio you choose to share.

### Controls

- **Landscape picker** opens picture cards for Nocturne, Bloom, Lavender Peaks, Crimson Horizon, Starsector, Redline, Delirium and Transmission. Use ‹ › or the ← / → keys to step between landscapes. Keys 1–8 jump straight to one in card order and also work in fullscreen.
- **Share a tab:** in the browser's picker, choose a tab and turn on *Share tab audio*. Keep playing in that tab. The browser also asks for video; ECHO does not read or show it.
- **Open audio file:** pick a local file. A small player appears on the scene with Play/Pause/Replay, the elapsed and total time, a position bar to jump within the track (drag it, or focus it and use ← / → for 5 seconds and Home / End) and a volume slider, which changes only what you hear. Space plays and pauses the file, also in fullscreen, unless a button or field has focus.
- **Colours** change with the landscape. The controls use Bloom's pink, Lavender's periwinkle, Crimson's rose, Nocturne's window cyan, Starsector's HUD cyan, Redline's sunset coral and Delirium's violet.
- **Status:** above the controls, a dot and a word show what is happening: *Playing*, *Paused*, *Receiving* from a tab, *Waiting for sound* and so on. The dot is filled while sound is flowing. Hover over it, or open Options, for the full sentence. With no source connected nothing is shown. Problems, such as a file that cannot be played or a tab without audio, appear in full with a button to recover. Most can be closed with ×; a problem with the audio analysis itself stays until it is fixed, because the landscape has stopped responding.
- **Options:** status and *Disconnect* / *Cancel sharing* at the top; then the landscape, whose *how it reacts* heading opens a short list of what each part of the music does, with Nocturne lighting or Redline paint below it; then *Display* with graphics quality. On short screens, such as a phone held sideways, Options opens along the right edge in place of the player and the other controls move beside it:
  - *High (Nocturne only)* renders Nocturne at up to twice the resolution on high-density screens, with richer rain, reflections and steam. Other landscapes have no High setting yet and use Standard, which Options points out; your choice is kept for when you return to Nocturne.
  - *Standard* is the default.
  - *Low* is softer and renders fewer pixels for slower machines.
- **Landscape options:**
  - *Bloom:* pause or resume the monolith's floating while sharing a tab.
  - *Nocturne:* switch the lighting from *Audio* to *Manual preview* and set each light group yourself.
  - *Redline:* pick a body paint or a custom colour.
- In most landscapes, moving the mouse shifts the view slightly.
- Everything works from the keyboard. Reduced-motion preferences are respected, and silence is handled gracefully (the scenes settle rather than freezing or flashing).

### Browser support

Built and tested on **desktop Chrome on Linux**. Tab-audio sharing needs a Chromium-based desktop browser; other browsers may only support local files. A GPU with WebGL is required.

## Tech stack

| | |
|---|---|
| Language | [TypeScript](https://www.typescriptlang.org/) 7 |
| UI | [React](https://react.dev/) 19 |
| Graphics | [three.js](https://threejs.org/) with [React Three Fiber](https://r3f.docs.pmnd.rs/), plus custom GLSL shaders |
| Audio | Web Audio API for analysis, with local analysis code for bands, onsets, music context and song structure (build-ups and drops) |
| 3D models | [Blender](https://www.blender.org/) 5.3 for Nocturne's street, Starsector's cockpit hull, Redline's car body and wing, and Delirium's [coast and skyline](references/delirium/Coast.blend) |
| Build | [Vite](https://vite.dev/) 8 |
| Lint / tests | [oxlint](https://oxc.rs/docs/guide/usage/linter), Node's built-in test runner |

There is no backend, no database and no analytics. The runtime dependencies are `react`, `react-dom`, `three` and `@react-three/fiber`. Blender is only needed to rebuild the models. The exported models are already in the repository, in `public/models/` and `src/scenes/redline/`.

## Getting started

You need **Node.js 24** and npm. It was developed with Node 24.11.0 and npm 11.6.1.

```sh
git clone https://github.com/Jhonneg/echoJs.git
cd echoJs
npm ci
npm run dev -- --host 127.0.0.1
```

Open the address Vite prints (normally <http://127.0.0.1:5173/>), choose a landscape, then use **Open audio file** or **Share a tab**.


### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Typecheck and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check only |
| `npm run lint` | Lint with oxlint (warnings fail) |
| `npm test` | Run the unit tests |
| `npm run fixture` | Generate a synthetic test WAV (add `-- --long` for 45 seconds) |

While the dev server runs, a development-only audio lab is at `/audio-lab.html`. It plays generated test signals through the analysis and shows its values, including an experimental estimate of whether a voice is singing. The lab is not part of the production build.

## Project layout

```
src/
  App.tsx          application shell, toolbar and source controls
  audio/           tab capture, local files, frequency bands, onsets, music context, song structure
  engine/          shared canvas, camera tilt, quality and performance
  components/      toolbar, player, status and settings UI
  scenes/
    bloom/  nocturne/  lavender-peaks/  crimson-horizon/  starsector/  redline/  delirium/  transmission/
  dev/             development-only audio lab
public/models/     3D models exported from Blender
tests/             unit tests for audio maths and scene logic
scripts/           browser verification and evidence scripts, Blender model scripts (*.py)
docs/              vision, architecture, art direction, decisions, progress
references/        art references for each landscape
```

Each scene keeps its own shaders, motion and music response, and takes its input from the shared audio features. Scene code does not depend on how the audio was captured.

## Documentation

The `docs/` folder holds the project's working record:

- [VISION.md](docs/VISION.md): what ECHO is and is not
- [ARCHITECTURE.md](docs/ARCHITECTURE.md): audio and rendering contracts
- [ART_DIRECTION.md](docs/ART_DIRECTION.md): the look of each landscape
- [DECISIONS.md](docs/DECISIONS.md): why things are the way they are
- [PROGRESS.md](docs/PROGRESS.md): current status, with evidence under [docs/evidence/](docs/evidence/)

## Status

ECHO is a work in progress and a proof of concept. It has been checked with automated tests and in a headless browser, but not on a range of real hardware, so frame rate on your machine may vary. Try *Low* graphics quality if it runs slowly.
I may add more landscapes in the future, who knows.

