


# ECHO

ECHO is a music visualizer that runs entirely in your browser. You play a song, and the whole window becomes a hand-crafted world that moves with it. A kick runs light up a city's towers, a melody glows inside the clouds, a build-up gathers tension, and the drop releases it across the whole scene.

There is nothing to sign up for and no server. Your audio is analysed on your own machine and is never recorded, uploaded or stored.

## Landscapes

There are eight landscapes, and all of them respond to music. The previews below show the real scenes reacting to generated music. They play without sound. Click one to get the full clip as an MP4 file (Bloom's and Dead Air's clips are silent).

| [![Nocturne, a short moving preview](docs/videos/nocturne.webp)](docs/evidence/nocturne/dragon-flight/live/dragon-flight.mp4) | [![Bloom, a short moving preview](docs/videos/bloom.webp)](docs/evidence/bloom/hover/hover.mp4) |
|---|---|
| **1. Nocturne.** A neon city in the rain, seen from a rooftop where someone waits under an umbrella. Kicks run light up the towers, snares change the billboards, and the melody moves whole floors of windows. On a drop a ring of light rolls out to the horizon. Once or twice in a song, the neon dragon on the tallest tower wakes, flies through the city and returns to its sign. | **2. Bloom.** A cracked monolith floats over a mirror-still lake, with snowy ranges and glowing rivers behind it. Bass fills the sky with green and pink aurora, and low hits ripple the lake. A build-up darkens the sky and lifts the mist, and the drop breaks into an aurora storm. The bigger the song gets, the higher, lower and faster the monolith hovers. |
| [![Lavender Peaks, a short moving preview](docs/videos/lavender-peaks.webp)](docs/videos/lavender-peaks.mp4) | [![Crimson Horizon, a short moving preview](docs/videos/crimson-horizon.webp)](docs/evidence/crimson-horizon/ground/live/valley.mp4) |
| **3. Lavender Peaks.** A pale morning above a sea of clouds. Petals ride the wind all song long, kicks send waves through the lavender and the clouds, and notes glow inside the clouds. In a build-up warm light climbs the mountain. On a big drop thousands of petals tear loose, stream up past the summit and open into a silk curtain above the sun. | **4. Crimson Horizon.** A flight through a dark valley towards an eclipsed sun that beats with the bass. Kicks send light along the cracks in the ground, and the stars trace constellations. On a big drop the sun catches fire and the ground breaks into huge slabs with molten undersides. You fly between them until the song calms down and they sink back. |
| [![Starsector, a short moving preview](docs/videos/starsector.webp)](docs/videos/starsector.mp4) | [![Redline, a short moving preview](docs/videos/redline.webp)](docs/videos/redline.mp4) |
| **5. Starsector.** The view from an interceptor's cockpit, flying between a ringed giant, a nebula, a field of crystals, a black hole and a vast unfinished shell built around a star. Loud sections send asteroids rushing past, and bass hits set off lightning and flares. A build-up charges the hyperdrive, and a big enough drop launches the jump. In calm music you may catch a rare sight, such as a comet or a passing freighter. | **6. Redline.** An endless sunset drive behind a wedge-shaped sports car, through golden plains, sandstone mesas, a lake causeway and a pine pass. The car speeds up with the music, bass expands the sun and kicks fire the exhausts. A drop brings turbo, a rear wing and taillight trails. Over a long song the sun sinks and the headlights come on. You can choose the paint. |
| [![Delirium, a short moving preview](docs/videos/delirium.webp)](docs/evidence/delirium/planet/live/planet.mp4) | [![Dead Air, a short moving preview](docs/videos/dead-air.webp)](docs/evidence/dead-air/shows/shows.mp4) |
| **7. Delirium.** A beach at dusk, across the bay from a glowing city. Bass pulses the neon arc in the sky and lights the foam, mids brighten the windows and treble hits drop meteors. The arc is the rim of a huge planet. In a build-up the tide goes out and the planet shows in the wet sand. On the drop a glowing wave rolls in and the planet fills the sky. | **8. Dead Air.** An old television in a dark room, with a cat watching. It shows static until a song starts, then tunes in to thirteen programmes that play along: a rave, a DJ, the news, arcade games, the deep sea and more. The channel changes with the song, and on a drop the programme spills out of the screen into the room. Click the television to change channel yourself. |

Pick a landscape from the toolbar, or press its number. You can switch while music plays without interrupting it. In the app, *Options* lists what each part of the music does in the current landscape.

Some drops are bright and fast, so take care if you are sensitive to flashing light.

## How it works

1. **Choose a source.** Either *Share a tab* (a browser tab that is playing music) or *Open audio file* (a file from your computer).
2. **ECHO listens.** The audio is split into frequency bands. ECHO also tracks overall energy, onsets (the moments a note or beat starts) and slower context such as how dense or bright the music is. Nothing leaves your browser.
3. **The landscape responds.** Each landscape maps those signals to light, motion, fog, colour and camera, so a quiet passage and a drop look clearly different.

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

Built and tested on Linux in **desktop Chrome and Brave**. Tab-audio sharing needs a Chromium-based desktop browser; other browsers may only support local files. A GPU with WebGL is required.

## Tech stack

| | |
|---|---|
| Language | [TypeScript](https://www.typescriptlang.org/) 7 |
| UI | [React](https://react.dev/) 19 |
| Graphics | [three.js](https://threejs.org/) with [React Three Fiber](https://r3f.docs.pmnd.rs/), plus custom GLSL shaders |
| Audio | Web Audio API for analysis, with local analysis code for bands, onsets, music context and song structure (build-ups and drops) |
| 3D models | [Blender](https://www.blender.org/) 5.3 for Nocturne's city and dragon, Lavender Peaks' sky, mountain, clouds and flowers, Crimson Horizon's broken ground, Starsector's cockpit hull, Redline's car body and wing, Delirium's [coast and skyline](references/delirium/Coast.blend), and Dead Air's room and its light |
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

The full download is about 2 GB, because the history still holds old review pictures and clips. Add `--depth 1` to `git clone` to get only the current files, about 300 MB.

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
docs/              vision, architecture, art direction, decisions, progress; videos/ holds the previews above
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

