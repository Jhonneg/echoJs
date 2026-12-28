


# ECHO

ECHO is a music visualizer that runs entirely in your browser. You play a song, and the whole window becomes a hand-crafted world that moves with it. Bass swells the sun, melodies light up the mountains, a build-up gathers tension, and the drop releases it across the whole scene.

There is nothing to sign up for and no server. Your audio is analysed on your own machine and is never recorded, uploaded or stored.

![Bloom: a monolith over a still lake, under aurora curtains](docs/images/bloom.jpg)

## Landscapes

Pick a landscape from the toolbar at the bottom of the screen. You can switch while music plays without interrupting it. All eight landscapes respond to music.

In [Delirium](docs/evidence/delirium/shore/bay.mp4), clouds drift past a neon arc, palms sway and waves leave a sheen on the sand. The [arc pulses with the bass](docs/evidence/delirium/arc/bass.mp4) and its violet glow builds through louder passages. Bass lights the waterfront, mids brighten groups of windows and treble traces the towers in cool light. The [bay reflects all three](docs/evidence/delirium/lights/harbour.mp4). Bass brightens the [blue-violet foam](docs/evidence/delirium/bioluminescence/foam.mp4) and treble scatters tiny sparks through the wash. The arc is the rim of a huge planet. As a song builds, the tide goes out and the planet shows in the wet sand. On the drop a glowing wave rolls in and the planet appears in the sky.

Over longer notes, [light spreads through the clouds](docs/evidence/delirium/atmosphere/sky.mp4). Bass warms the horizon, mids pick out rose-gold edges and treble turns the high wisps violet. Treble hits send thin streaks across the sky. They brighten and fall more often during a build-up, then [shower over the bay on a drop](docs/evidence/delirium/streaks/shower.mp4). [Meteor reflections](docs/evidence/delirium/bioluminescence/bay.mp4) break into streaks of light on the moving water. Move the mouse to [shift the view across the beach](docs/evidence/delirium/camera/parallax.mp4).

[Dead Air](docs/evidence/dead-air/shows/shows.mp4) is one old television in a dark room, with a cat watching. It shows static until a song starts, then tunes in to [thirteen programmes](docs/evidence/dead-air/shows/shows.jpg) that play along. There is a rave, a DJ, a news reporter live from the street, two arcade games, a cola commercial, the deep sea, a weather forecast, a late-night cartoon and more. A header names each channel. Bass moves the biggest thing on screen, mids move people, shapes and colours, and treble adds sparks, rain and bubbles. The channel changes with the song and a build-up breaks up the reception. On a drop the programme [leaves the screen in its own way](docs/evidence/dead-air/shows/drops.jpg): lasers sweep the walls, the room fills with water, headlines circle the room. Whatever is on lights the room and shines in the floorboards. Click the television to change the channel yourself.

| | |
|---|---|
| ![Bloom](docs/images/bloom.jpg) | ![Nocturne](docs/images/nocturne.jpg) |
| **Bloom.** A cracked monolith with a glowing seam floats over a mirror-still lake. Snow-capped ranges rise behind it under green and pink aurora, with glowing rivers in the valleys. Bass fills the sky with aurora light and low hits ripple the lake. A build-up quickens the aurora, darkens the sky and lifts the mist, and the drop breaks into an aurora storm over the land and the lake. The bigger the song gets, the higher, lower and faster the monolith hovers. | **Nocturne.** A neon city in the rain, seen from a rooftop where someone waits under an umbrella. Kicks run light up the towers and down the pink Lain sign. Snares change the Japanese billboards, which advertise ECHO's other landscapes and a cola. Hats turn the rooftop rings and light single rooms, and the melody moves whole floors of windows. A build-up climbs every tower. On a drop a ring of light rolls out to the horizon and the billboards burst into life. Once or twice in a song, a drop wakes the neon dragon on the tallest tower, and it flies through the city and back into its sign. |
| ![Lavender Peaks](docs/images/lavender-day.jpg) | ![Crimson Horizon](docs/images/crimson-horizon.jpg) |
| **Lavender Peaks.** A pale morning above a sea of clouds, with a snowy mountain on one side and the sun on the other. Petals ride the wind all song long, more of them the louder it gets. Kicks send waves through the lavender and the clouds, and melody notes glow inside the clouds. In a build-up warm light climbs the mountain and the first petals lift. On a big drop a gust tears thousands loose. They stream over the clouds, climb the mountain and open into a curtain of silk above the sun, then drift down when the song settles. Smaller drops bring a gust and a burst of petals. | **Crimson Horizon.** A straight flight through a dark mountain valley towards an eclipsed sun that beats with the bass. Kicks send light along the cracks in the ground, and every few beats the stars trace another constellation. A build-up darkens the sky, widens the cracks and lifts stones off the floor. On a drop the sun catches fire from its rim inward, light races down the valley and the ground breaks into huge slabs with molten undersides. You fly between them while the song stays loud. When it calms down they sink back into place and the sun goes dark. |
| **Starsector.** The view from an interceptor's cockpit, flying between four destinations: Aurelia, Vesper, Glacialis and The Abyss. Fast rhythms send debris and star trails rushing past, and the dashboard meters follow the music. A build-up charges the hyperdrive, and a big enough drop launches a jump through a tunnel in the colours of the places at each end. Bass hits set off lightning on Aurelia, flashes in Vesper’s nebula, arcs between Glacialis’s crystals and flares around the black hole. In calm music you may catch a rare sight: a passing freighter, a newborn star, a comet breaking apart or a wreck falling into the black hole. | **Redline.** A chase view behind a wedge-shaped sports car on an endless drive at sunset, through golden plains, sandstone mesas, a lake causeway and a pine pass. The car speeds up with the intensity of the music. Bass lights the horizon and expands the sun, kicks dip the car and fire the exhausts, and a drop kicks in turbo, a rear wing and taillight trails. Over a long song the sun sinks into dusk and the headlights come on. You can choose the car's paint. |

## Videos 

https://github.com/user-attachments/assets/03625f8e-48e8-4406-8363-0666c1adacd8



https://github.com/user-attachments/assets/5ad2cbf9-6c7c-4cfa-acf2-f77a67a16bd1






## How it works

1. **Choose a source.** Either *Share a tab* (a browser tab that is playing music) or *Open audio file* (a file from your computer).
2. **ECHO listens.** The audio is split into frequency bands. ECHO also tracks overall energy, onsets (the moments a note or beat starts) and slower context such as how dense or bright the music is. Nothing leaves your browser.
3. **The landscape responds.** The seven reactive scenes map those signals to light, motion, fog, colour and camera, so a quiet passage and a drop look clearly different.

ECHO is a companion to your music, not a player or a streaming service. It does not connect to Spotify, YouTube or any other service. It only sees audio you choose to share.

### Controls

- **Landscape picker** opens picture cards for Nocturne, Bloom, Lavender Peaks, Crimson Horizon, Starsector, Redline, Delirium and Dead Air. Use ‹ › or the ← / → keys to step between landscapes. Keys 1–8 jump straight to one in card order and also work in fullscreen.
- **Share a tab:** in the browser's picker, choose a tab and turn on *Share tab audio*. Keep playing in that tab. The browser also asks for video; ECHO does not read or show it.
- **Open audio file:** pick a local file. A small player appears on the scene with Play/Pause/Replay, the elapsed and total time, a position bar to jump within the track (drag it, or focus it and use ← / → for 5 seconds and Home / End) and a volume slider, which changes only what you hear. Space plays and pauses the file, also in fullscreen, unless a button or field has focus.
- **Colours** change with the landscape. The controls use Bloom's pink, Lavender's orchid, Crimson's rose, Nocturne's neon cyan, Starsector's HUD cyan, Redline's sunset coral, Delirium's violet and Dead Air's tube green.
- **Status:** above the controls, a dot and a word show what is happening: *Playing*, *Paused*, *Receiving* from a tab, *Waiting for sound* and so on. The dot is filled while sound is flowing. Hover over it, or open Options, for the full sentence. With no source connected nothing is shown. Problems, such as a file that cannot be played or a tab without audio, appear in full with a button to recover. Most can be closed with ×; a problem with the audio analysis itself stays until it is fixed, because the landscape has stopped responding.
- **Options:** status and *Disconnect* / *Cancel sharing* at the top; then the landscape, whose *how it reacts* heading opens a short list of what each part of the music does, with Redline paint below it; then *Display* with graphics quality. On short screens, such as a phone held sideways, Options opens along the right edge in place of the player and the other controls move beside it:
  - *High (Nocturne only)* renders Nocturne at up to twice the resolution on high-density screens, with more rain, sharper reflections and sharper billboards. Other landscapes have no High setting yet and use Standard, which Options points out; your choice is kept for when you return to Nocturne.
  - *Standard* is the default.
  - *Low* is softer and renders fewer pixels for slower machines.
- **Landscape options:**
  - *Bloom:* pause or resume the monolith's floating while sharing a tab.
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
| 3D models | [Blender](https://www.blender.org/) 5.3 for Nocturne's city, Starsector's cockpit hull, Redline's car body and wing, Delirium's [coast and skyline](references/delirium/Coast.blend), and Dead Air's room and its light |
| Billboard lettering | A small cut of [Noto Sans CJK JP](https://github.com/notofonts/noto-cjk), © Adobe, under the [SIL Open Font License 1.1](https://openfontlicense.org) |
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

While the dev server runs, a development-only audio lab is at `/audio-lab.html`. It plays generated test signals through the analysis and shows its values, including an experimental estimate of whether a voice is singing. The lab is not part of the production build. `/neon-city.html` shows Nocturne alone, with a generated test song and buttons for your own file or a shared tab. The browser checks use it.

## Project layout

```
src/
  App.tsx          application shell, toolbar and source controls
  audio/           tab capture, local files, frequency bands, onsets, music context, song structure
  engine/          shared canvas, camera tilt, quality and performance
  components/      toolbar, player, status and settings UI
  scenes/
    bloom/  neon-city/ (Nocturne)  lavender-day/ (Lavender Peaks)  crimson-horizon/  starsector/  redline/  delirium/  dead-air/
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

