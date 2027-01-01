# Verification

Run only the checks that match the changed code. Report each one as `passed`, `failed`, `not run` or `manual pending`, with the command or what was seen. Mocks never prove real tab capture, sound, looks or hardware speed. Use generated or permitted audio only. Older sections and their results are in Git at `4319ecb`.

## Always

```sh
npm run typecheck
npm run lint
npm test
npm run build
git diff --check
```

- `node --test tests/<name>.test.ts` runs one test file.
- After changing documents, run `node scripts/check-doc-links.ts`. It checks local links in README.md, AGENTS.md and `docs/`, but not web addresses or heading links.
- `npm run fixture -- --long` writes a 45-second generated WAV and prints its path.

| Area | Automated | By a person, in a real browser |
|---|---|---|
| Audio values | generated tones, ranges, Nyquist, silence, limits | live bands follow known tones |
| Tab capture | rejection, missing audio, ended, late streams, repeated release | picker, sharing sound, denial, browser stop, source keeps playing |
| Local audio | states, cleanup, playback | one sound, pause, end, switching, unsupported file |
| Privacy | read the code and network requests for uploads or recording | capture indicator clears, tracks stop, no media traffic |
| Scenes | build, browser checks, console errors, flash estimate | composition, motion, response to real music |
| Performance | file sizes, frame timing, GPU time | real hardware, settings and responsiveness |

Record manual results in [PROGRESS.md](PROGRESS.md) with system, browser, source and outcome. Never record captured audio or video. Take screenshots of ECHO only, with no private tab content. Do not pass a gate while required evidence is missing, unless the owner approves a smaller scope.

## Manual audio gate

1. Open ECHO on localhost or HTTPS, and a permitted test tone or music page in another Chrome tab. Start the sound.
2. Share that tab with a click and enable its audio. The source stays audible, there is no echo, and the scene responds.
3. Pause or mute the source: the scene settles and the tab stays connected. Resume. Stop sharing from the browser: the controls reset and the tracks end. Reconnect, then disconnect in ECHO. Try cancelling, sharing without audio, and retrying. Check that no media is sent or stored.
4. Open a local file. Play, pause, let it end and switch sources. There must be no leftover stream and no doubled sound.

Report what happened and ask the owner to sign off.

## Visual gate

- Compare with the art direction at an agreed size, such as 1440 × 900, and record the size. Check wide and portrait windows, resizing, and reduced motion.
- Check focal point, depth, palette, restraint, seams in repeating motion, and behaviour in silence.
- Change landscapes, quality and fullscreen while a file plays. The sound must continue.
- Check with the keyboard alone. After Cancel sharing, focus returns to Share a tab. After disconnecting a file, it returns to Open audio file.
- Screen readers, touch and real devices are manual checks. See [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).
- Only the owner approves the look, and how it feels with real music.

## Performance procedure

1. Run `npm run build`, then `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`.
2. Measure with audio disconnected, then with the generated 45-second file playing.
3. Keep the page visible. Allow 5 seconds of warm-up, then sample for 30 seconds. Do not pause, resize, hide the page or change settings.
4. Record browser, system, CPU and GPU, viewport, quality, actual pixel ratio, duration and result.

Compare only runs with the same size, source and settings. A frame rate capped at the display's rate is not GPU time. Label headless and software-rendered results as such. They do not replace a check on real hardware. The app has no performance panel, so use the browser's tools or the timing scripts below.

## Flash limits

Flashing is estimated frame by frame against WCAG 2.3.1 by `src/dev/neonCity/flashMeter.ts`. More than three flashes in a second over 25% of any 10° view fails, for general and for red flashes. Run a scene's flash check after changing its bright, fast or finely detailed parts. The estimate does not replace watching the scene.

## Browser scripts

These use headless Brave. Build first, unless the script does it. Those that read `ECHO_BROWSER` accept another browser. A script describes what it checks in its own opening lines. Many write screenshots and results into `docs/evidence/`, so look at `git status` afterwards and keep only what is needed.

### Interface

Unit tests: `landscapeCards`, `controlPalette`, `audioFeedback`, `sceneHelp`, `sceneOrder`, `localFile`, `time`, `autoHide`, `quality`.

| Script | Checks |
|---|---|
| `verify-landscape-cards.ts` | eight cards, pictures loaded only on opening, keyboard, five window sizes |
| `verify-control-colours.ts` | control colours for seven landscapes, not Dead Air; fade and reduced motion |
| `verify-quick-actions.ts` | the toolbar, Options and short windows, with four landscapes |
| `verify-status-message.ts` | short status, full messages and closing them |
| `verify-file-player.ts` | time, seeking, play and volume for a local file |
| `verify-auto-hide.ts` | controls fade after 3 seconds and return |

To refresh the card pictures, build, run `node scripts/capture-landscape-cards.ts [landscape ...]`, then build again.

### Audio

Unit tests: `signal`, `features`, `sixBands`, `flux`, `audioEnergy`, `onsets`, `context`, `musicAnalysis`, `musicFeatures`, `songMemory`, `audioHealth`, `tabCapture`, `localFile`, `voiceDetector`, and the audio lab's `audioLabSources`, `audioDiagnostics`, `adaptiveRange` and `review`.

- `node scripts/verify-audio-lab.ts` runs the lab with generated sounds.
- `node scripts/verify-voice-lab.ts` plays eight generated voice fixtures through the lab. It checks that the estimate is high for the sung line and low for pad, drums, piano and trap beat, that mono never enables the centre cue, and that no voice code ships in the build.

Voice targets were set before measuring. A missed target is recorded as a test `todo`, not tuned away. Real songs and stereo sources need a listening check.

### Single-frame dropouts

Run `node --test tests/multisample.test.ts`, then after a build `node scripts/verify-dropouts.ts [standard|low|high] [landscape ...]`. It reads about 300 frames per landscape at rest and fails if tiles vanish for one frame. Run it after changing `LandscapeCanvas`, `multisample.ts` or a scene's render passes.

`ECHO_ANGLE=vulkan` switches the graphics backend and `ECHO_DIST` points at another build. The fault depends on the GPU, driver and timing, so one clean run does not rule it out. Redline ignores changes of up to three tiles, because its roadside really changes that much in a frame.

### Nocturne: the neon city

`node scripts/verify-neon-city.ts <mode> <output-dir>`. Unit test: `neonCity`.

| Mode | Checks |
|---|---|
| `shots` | stills at five sizes, motion, mouse, reduced motion |
| `life` | resizing, lost graphics context, memory after reloads |
| `music` | a generated song: hits, build and drops show, and the flash estimate (about a minute; `music-live` and `music-flash` run one half) |
| `app` | the real app: choosing Nocturne, Options, quality, a song, switching, narrow windows, reduced motion, a failed download (about a minute) |
| `dragon` | the flight: flash estimate, stills, GPU time, a live take-off, a missing model (about a minute) |
| `speed` | 60 FPS and GPU time limits (about 30 seconds) |

Run `speed` and `dragon` with nothing else using the graphics card. The GPU limits are the last figures of the old alley scene on the owner's machine: 3.61 ms Standard, 3.15 Low and 3.98 High at 1600 × 900, and 4.74 Standard at 1920 × 1080. On other hardware they mean little.

After changing a billboard ad, run `node scripts/compare-neon-ads.ts <output-dir>`. It needs python3 with Pillow and numpy. It draws each ad beside the approved demo's, and fails if one moves less at rest. Look at the sheets too: random stars and mountains make the numbers only a guide, and the live ads are in Japanese while the demo's are not.

### Delirium and Crimson Horizon

`node scripts/verify-delirium-planet.ts <mode> <output-dir>` and `node scripts/verify-crimson-valley.ts <mode> <output-dir>`. Each mounts the real scene in a temporary copy and steps through a generated song.

| Mode | Checks |
|---|---|
| `shots` | stills through the song at five sizes and settings, and reduced motion |
| `flash` | the flash estimate (about a minute) |
| `speed` | GPU time against an earlier commit, `--base <ref>`, in turns (under a minute; run it alone) |
| `life` | resizing, lost graphics context, reopening |
| `video` | writes a video; needs ffmpeg |

- Run `flash` after changing Delirium's wave or foam, or Crimson's rock colours. Fine detail moving past flashes easily. For Crimson, `--base none` skips the comparison.
- After changing a shape in Crimson's `ground.ts`, rebuild the slabs with `scripts/crimson-slabs.ts`. A test fails if they do not match.
- Unit tests start with `delirium` and `crimson`.

### Bloom

Unit tests start with `bloom`. Each script below builds a temporary copy that exposes Bloom's music state and plays a generated song.

- `node scripts/verify-bloom-song-shape.ts <scratch-dir>`: build, one storm at the drop, loud section, breakdown and rest, also on Low and with reduced motion ([results](evidence/bloom/song-shape/README.md)).
- `node scripts/verify-bloom-level-bars.ts <scratch-dir>`: the seam as a level bar and the rising crystals ([results](evidence/bloom/level-bars/README.md)).
- `node scripts/verify-bloom-bass-flash.ts <scratch-dir> <before|after>`: brightness at and between bass hits ([results](evidence/bloom/bass-flash/README.md)).
- `node scripts/verify-bloom-br9.ts <scratch-dir>`: song structure and night mood ([results](evidence/bloom/rebuild/br9/README.md)).
- `node scripts/verify-bloom-br8.ts <scratch-dir>`: only its mouse parallax checks still describe Bloom. Its seam and mid-hit checks were superseded by BR9.
- `node scripts/measure-bloom-br7.ts <scratch-dir> <output-json>`: GPU time for each part of the scene.

`verify-bloom-br1.ts` to `br7.ts` are composition captures from the rebuild. Some checks may expect values from before later changes, so read a failure before trusting it.

Scripts named `verify-bloom-bl*`, `assess-bloom-*`, `calibrate-bloom-*`, `generate-bloom-*`, and `verify-bloom-` followed by `camera`, `final-*`, `musical-video`, `optics`, `perceptibility*`, `playback-controls`, `reflection-cleanup` or `water*`, check Bloom before its rebuild and no longer apply.

### Starsector

Unit tests start with `starsector`.

- `node scripts/verify-starsector-cockpit.ts <scratch-dir> <before|after>` captures the cockpit at a frozen moment: `before` forces the version built in code, `after` is the working tree. Portrait must match in both.
- `node scripts/verify-starsector-structure.ts <scratch-dir>` checks builds, drops and jumps with a generated song.

### Lavender Peaks

Run `node --test tests/lavenderDay*.test.ts`. For stills, start the development server and run `node scripts/shot-lavender-day.ts <output-dir> '<poses as JSON>'`. It reads `ECHO_SIZE`, `ECHO_QUALITY`, `ECHO_URL` and `ECHO_REDUCED`. There is no flash or GPU script for this scene.

### Starsector, fifth place (test page only)

`starsector-stage.html` is a development page that lays the real cockpit over a picture. Render a picture in background Blender, then capture it. Each step takes about a minute.

```sh
blender -b --factory-startup --python scripts/starsector-stage-ocean.py -- ocean.png 1920 160
node scripts/shot-starsector-stage.ts <output-dir> ocean=ocean.png@.25,1.05,.72
```

`starsector-stage-remnant.py` (light `.3,1,.55`) and `starsector-stages.py` (the Shell, light `.7,.9,1.2`, 128 samples) work the same way. The last three numbers are the light the place throws on the cockpit.

`scripts/film-starsector-stage.ts` draws the jump into the Shell live, frame by frame: `film OUT.mp4 [FROM TO]`, `stills OUT_DIR SECOND...` (with graphics time) or `flashes FROM TO`. The song lasts 30 seconds and the ship arrives at about 20. Each takes under a minute.

### Redline and Dead Air

These have unit tests only: files starting with `redline`, plus `deadAir` and `noSleep`. Look at the scenes, and use the dropout check.

## Scripts that need an update

These describe an earlier version of the app and stop on something that has changed. Their subjects still matter, so check them by hand or repair the script first. This list comes from reading the scripts on 2026-12-28, not from running them.

| Script | Subject | Why it stops |
|---|---|---|
| `verify-app01.ts` | audio faults and recovery | reads a deleted evidence file |
| `verify-app02.ts` | switching sources and landscapes | expects old Lavender Peaks help text |
| `verify-app03.ts`, `measure-app03.ts` | loading on demand, lost graphics context | expect the old landscape files and names |
| `verify-app04.ts` | background tabs, reduced motion, phones | waits for the old Nocturne |
| `verify-options-panel.ts` | the Options panel | looks for a removed Nocturne lighting menu; the panel measurements before it still run |
