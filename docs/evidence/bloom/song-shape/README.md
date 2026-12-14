# Bloom song shape verification — 2026-12-13

`node scripts/verify-bloom-song-shape.ts <scratch-dir>` built a throwaway copy of the app that exposes Bloom's music state. It then ran the production file adapter and analysis in headless Brave at 1440×900 with the generated 62 s BR9 song: intro 0–14 s, a riser build 14–30 s, a kick-and-bass drop at 30 s, a breakdown from 46 s, then silence. The song ran once at Standard, then up to the drop at Low, then again under reduced motion. Times are from the start of playback and include a little page and polling latency. Aurora brightness is `auroraFactor`, the multiplier on the calm aurora and its light, and it includes the existing bass and bass-flash responses.

| Measure | Intro (10 s) | Late build (29.3 s) | Drop (30.6 s) | Drop (31.5 s) | Loud (42 s) | Breakdown (52 s) | After (74 s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Build | 0.00 | 0.81 | 0.50 | 0.21 | 0.02 | 0.00 | 0.00 |
| Charge | 0.00 | 0.75 | 0.64 | 0.29 | 0.02 | 0.00 | 0.00 |
| Storm | 0.00 | 0.00 | 0.83 | 0.67 | 0.01 | 0.00 | 0.00 |
| Loud-section energy | 0.02 | 0.14 | 0.17 | 0.32 | 0.97 | 0.62 | 0.00 |
| Curtain reach | 1.01 | 1.43 | 2.05 | 1.81 | 1.41 | 1.25 | 1.00 |
| Aurora brightness | 1.11 | 1.52 | 2.43 | 2.30 | 2.02 | 1.56 | 1.00 |
| Seam halo | 0.00 | 0.60 | 1.00 | 0.90 | 0.03 | 0.00 | 0.00 |

The one drop was found at 30.11 s. The storm peaked at 0.84 at 30.52 s, and the river surge launched at strength 0.99. At Low the drop came at 30.12 s with the same 0.84 storm. Under reduced motion the drop was still found (30.15 s) and the build still charged the light (0.81), but the storm, surge and curtain stretch stayed at exactly 0 and 1, while the loud section still reached 0.96 energy.

All ten checks passed: a quiet intro, the build charging, one storm at the drop, the storm well past the build, a brighter and taller aurora in the loud section, a calmer breakdown, everything settling after the song, Low quality, reduced motion, and no errors. Shader compile failures are logged rather than thrown, so console errors count as failures.

The same harness captured the committed code (before this change) at the same moments. Mean luminance of the sky (top 330 px), the land (the next 230 px), and mean saturation of both:

| Frame | Sky before → after | Land before → after | Saturation before → after |
| --- | ---: | ---: | ---: |
| Intro 10 s | 0.385 → 0.386 | 0.341 → 0.341 | 0.211 → 0.211 |
| Late build 29.3 s | 0.333 → 0.411 | 0.326 → 0.422 | 0.246 → 0.247 |
| Drop 30.6 s | 0.353 → 0.563 | 0.341 → 0.545 | 0.238 → 0.374 |
| Drop 31.5 s | 0.352 → 0.510 | 0.343 → 0.482 | 0.254 → 0.352 |
| Loud 42 s | 0.379 → 0.445 | 0.331 → 0.330 | 0.251 → 0.273 |
| Breakdown 52 s | 0.347 → 0.397 | 0.297 → 0.314 | 0.236 → 0.239 |
| After 74 s | 0.360 → 0.380 | 0.319 → 0.322 | 0.223 → 0.225 |
| Low, drop 31 s | 0.339 → 0.521 | 0.342 → 0.503 | 0.239 → 0.329 |

The build is brighter on average, although the sky behind the curtains darkens: the climbing mist is pale. After the song every value is back to rest; the small sky difference at 74 s is the curtains' position, because their clock ran faster during the song.

A separate throwaway run rendered idle Bloom under reduced motion, where every pose is held still, from the committed code and from this change. At Standard and at Low the two frames had 0 differing pixels.

The first full run found a stacking problem. A kick landed during the storm's peak, the bass flash multiplied onto the storm's light, and the land reached 0.64 mean luminance with the left-hand snow nearly white. The flash and the storm now both add to the land as it was before either, and total aurora brightness is capped at 2.5. The tables and screenshots are from the run after that fix.

Compare [before and after](compare.jpg), and the frames: [intro](intro-10s.png), [late build](build-29s.png), [the storm rising](drop-30_6s.png), [the storm](drop-31_5s.png), [loud section](loud-42s.png), [breakdown](breakdown-52s.png), [after](after-74s.png) and [the storm at Low](low-drop-31s.png). The full timeline is in [capture.json](capture.json).

This is one generated song in headless rendering. Real songs, owner art review, the storm's comfort on a real display, the speed of the aurora's motion (stills cannot show it) and native GPU performance are unverified.
