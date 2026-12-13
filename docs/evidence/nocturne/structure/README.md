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

## Atmosphere-only drop — 2026-12-13

The owner found that the drop lit the panels up completely at the peak of a song. Every light, window, panel and bridge section was pushed 80% of the way to full, flattening the alley's pattern. A softer 35% even lift (not committed) still felt out of place, so the owner chose an atmosphere-only drop. The neon fixtures no longer change at a drop and keep following the music. The gate and street glow blooms, the blue depth light rises, and the fog clears past its resting distance over about half a second, then settles back as the surge fades.

In the rerun all five checks passed, with the old "lights surge" check replaced by "glow blooms and fog clears". The build was unchanged (fog 74.0 → 62.3 m, window 0.07 → 0.25). The surge started at 30.13 s and peaked at 0.92. The gate glow went from 0.24 to 0.54, and the fog went from 61.7 m to 79.3 m by 31.5 s and eased back to 74.6 m by 36 s. The main magenta sign now only follows the bass (0.14 → 0.33 at the drop, against 0.81 before). [Before (left, 80% lift) and after (right) at 31 s](drop-flood-comparison.jpg). The other screenshots and the capture are from this rerun.
