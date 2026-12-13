# Nocturne song structure verification — 2026-12-13

`node scripts/verify-nocturne-structure.ts <scratch-dir>` built a throwaway copy of the app that exposes Nocturne's visual state, then ran the production file adapter and analysis in headless Brave at 1440×900 with Standard quality. The source was the generated 62 s BR9 song used for Bloom and Starsector: intro 0–14 s, a riser build 14–30 s, a kick-and-bass drop at 30 s, a breakdown from 46 s. Times are from the start of playback and include a little page and polling latency.

| Measure | Intro (12 s) | Late build (29.4 s) |
| --- | ---: | ---: |
| Build | 0.01 | 0.81 |
| Fog far plane | 73.9 m | 62.3 m |
| Nearest cyan window | 0.07 | 0.25 |

The drop surge started at 30.12 s and peaked at 0.92 at 30.32 s. The main magenta sign went from 0.14 to 0.81. All five checks passed: a quiet intro, the build closing the fog and brightening the windows, one surge at the drop, the lights surging, and the surge fading by 41 s.

Compare [intro](intro-12s.png), [late build](build-29s.png), [the drop](drop-31s.png) and [ten seconds later](after-41s.png). The full timeline is in [capture.json](capture.json).

This is one generated song in headless rendering. Real songs, owner art review, photosensitivity comfort on a real display and native GPU performance are unverified. Manual, Reactivity 0 and reduced motion are covered by unit tests, not this run.

Rerun 2026-12-13 after the shared structure layer's opening-window fix (averages follow the level quickly for the first second of music): all five checks passed again with nearly the same values (intro build 0.00, was 0.01, late build 0.81, fog 74.0 → 62.3 m, window 0.07 → 0.25, surge from 30.11 s peaking at 0.92). The screenshots and capture are from this rerun.
