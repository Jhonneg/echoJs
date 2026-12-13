# Crimson Horizon song structure verification — 2026-12-13

`node scripts/verify-crimson-structure.ts <scratch-dir>` built a throwaway copy of the app that exposes Crimson's song shape, valley, journey and the uniforms the scene writes. It then ran the production file adapter and analysis in headless Brave at 1440×900 with Standard quality. The source was the generated 62 s BR9 song used for Bloom, Starsector and Nocturne: intro 0–14 s, a riser build 14–30 s, a kick-and-bass drop at 30 s, a breakdown from 46 s. Times are from the start of playback and include a little page and polling latency. Uniform values include the existing music responses as well as the song shape.

| Measure | Intro (12 s) | Late build (29.4 s) | Drop (31 s) | 41 s |
| --- | ---: | ---: | ---: | ---: |
| Build | 0.00 | 0.82 | 0.35 | 0.02 |
| Rim lift (`songRim`) | 0.00 | 0.82 | 0.70 | 0.03 |
| Sky haze density | 0.08 | 0.49 | 0.35 | 0.44 |
| Sky haze warmth | 0.01 | 0.44 | 0.25 | 0.06 |
| Halo glow activity | 0.06 | 0.61 | 0.89 | 0.96 |
| Corona | 0.03 | 0.08 | 0.71 | 0.15 |

The flare started at 30.18 s and peaked at 0.93 at 30.28 s. The drop wave launched on the same frame at strength 1.39; every earlier wave was an ordinary bass wave of at most 1. Forward travel stayed at 24 units/s throughout (measured 24.00). At 41 s the halo is still lit by the loud section's existing activity response, not by the flare, which had faded to 0.01.

All seven checks passed: a quiet intro, the build lighting the rims and haze, one flare at the drop, the drop wave at the drop, the sun flaring, the flare fading by 41 s, and unchanged walking speed.

The first run (commit 040a13b) failed the quiet-intro check: the build reached 0.33 by 11 s in the steady intro. A diagnostic rerun showed that the shared structure layer had seeded its section average at about 0.03 from the first audible frame, while the intro settles at about 0.15. The analyser uses no smoothing, so that frame can hold mostly silence. `src/audio/music/structure.ts` now lets every average follow the level quickly for the first second of music. The table and screenshots above are from the rerun after that fix.

Compare [intro](intro-12s.png), [late build](build-29s.png), [the drop wave under the sun](drop-31s.png) and [ten seconds later](after-41s.png). The full timeline is in [capture.json](capture.json).

This is one generated song in headless rendering. Real songs, owner art review, flare comfort on a real display and native GPU performance are unverified. Reactivity 0, the Legacy profile and reduced motion are covered by unit tests, not this run.
