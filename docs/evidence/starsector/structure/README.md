# Starsector song structure verification — 2026-12-13

`node scripts/verify-starsector-structure.ts <scratch-dir>` built a throwaway copy of the app that exposes the flight state, then ran the production file adapter and analysis in headless Brave at 1440×900 with Standard quality. The source was the generated 62 s BR9 song used for Bloom: intro 0–14 s, a riser build 14–30 s, a kick-and-bass drop at 30 s, a breakdown from 46 s. Times are from the start of playback and include a little page and polling latency.

| Event | Time |
| --- | ---: |
| Build starts the charge | 24.1 s |
| Charge held at its cap (0.90) | until the drop |
| Drop detected | 30.13 s |
| Ignition | 30.13 s (same frame) |
| Tunnel | 32.00 s |
| Arrival | Vesper |

These are from the repeat run after the launch fix below. All five checks passed: no jump in the intro, the build charges, the charge holds short of full until the drop, the drop launches the jump, and the ship arrives at Vesper. Compare [held charge](held-29s.png), [the drop](drop-31s.png), [the tunnel](tunnel-34s.png) and [arrival](arrival-40s.png). The full timeline is in [capture.json](capture.json).

After owner testing, the drive readout no longer snaps to full when a drop arrives part way through a charge. In the repeat run the charge climbed from 0.90 to full during ignition by at most 0.009 per 100 ms sample. The no-build case, where the snap was largest, is covered by the unit test, not this song.

This is one generated song with a clean build and drop. Real songs, a silent gap before a drop, and native GPU timing were not checked. Thresholds are unchanged from Bloom's calibration.
