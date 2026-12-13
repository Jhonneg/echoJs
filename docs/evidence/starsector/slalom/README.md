# Starsector flight between jumps — 2026-12-13

## Generated song through the file player

Playwright ran the development app in Linux headless Chromium with software WebGL, Low quality, 848×530. A temporary browser intercept exposed flight state for sampling. The file player and shared analysis used the 62-second synthetic song from `scripts/verify-starsector-structure.ts`. Sample times are relative to playback start. The run covered 56 seconds, through the return to cruise.

| Time | Observation |
| --- | --- |
| 0–14 s | No asteroid passes during the pad intro. |
| 22–27 s | [Asteroids entered the view](playback-25.png) as the build gained strength. The first sampled charge occurred at 25.58 s. |
| 30–36 s | Ignition at 30.10 s. Tunnel at 31.81 s. The field cleared. Recovery in Vesper at 35.82 s. |
| 36–46 s | [Kicks sent ripples from the nursery star](playback-40.png). The flight passed six large-rock positions, with bank angles from −8.4° to +6.1°. No new charge. |
| 51–55 s | [Open view during breakdown](playback-52.png). The slalom stopped and roll settled to less than half a degree. |

The initial browser run showed that counting only densely spaced attacks could miss the active section after the drop. It ended early when the browser closed. The repeat above includes the section and rhythm check. The controller tests also compare a loud and a soft passage with the same 120 BPM kick pattern.

## Visual checks

The [four-second silent preview](slalom.mp4) uses synthetic 120 BPM events and band levels in the flight controller during recovery. The scene was rendered frame by frame at 960×600 with playback controls hidden. It illustrates movement only. The timing observations above come from separate file playback.

For composition checks, a temporary Playwright intercept held the flight inputs on Standard quality. Compare [Aurelia](approach.png), [Vesper](left.png), [Glacialis](ice.png) and [The Abyss](abyss.png) at 1152×720 and [Vesper in portrait](portrait.png) at 390×844. The rocks pass behind the cockpit. The ripple center follows each region's main object.

Software rendering and generated inputs leave real-song synchronization, comfort during repeated turns and native GPU performance for owner review. The existing local player still overlaps the right meter at small sizes.
