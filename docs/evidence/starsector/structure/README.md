# Starsector song structure verification — 2026-12-13

`node scripts/verify-starsector-structure.ts <scratch-dir>` built a throwaway copy of the app that exposes the flight state, then ran the production file adapter and analysis in headless Brave at 1440×900 with Standard quality. The source was the generated 62 s BR9 song used for Bloom: intro 0–14 s, a riser build 14–30 s, a kick-and-bass drop at 30 s, a breakdown from 46 s. Times are from the start of playback and include a little page and polling latency.

| Event | Time |
| --- | ---: |
| Build starts the charge | 25.2 s |
| Charge held at its cap (0.90) | until the drop |
| Drop detected | 30.15 s |
| Ignition | 30.15 s (same frame) |
| Tunnel | 32.02 s |
| Arrival | Vesper |

These are from the final run, with the readout below. Across four runs the charge started at 24.1–25.2 s and the drop was detected at 30.09–30.15 s. All five checks passed: no jump in the intro, the build charges, the charge holds short of full until the drop, the drop launches the jump, and the ship arrives at Vesper. Compare [held charge](held-29s.png), [the drop](drop-31s.png), [the tunnel](tunnel-34s.png) and [arrival](arrival-40s.png). The full timeline is in [capture.json](capture.json).

After owner testing, the drive readout no longer snaps to full when a drop arrives part way through a charge. In the repeat run the charge climbed from 0.90 to full during ignition by at most 0.009 per 100 ms sample. The no-build case, where the snap was largest, is covered by the unit test, not this song.

This is one generated song with a clean build and drop. Real songs, a silent gap before a drop, and native GPU timing were not checked. Thresholds are unchanged from Bloom's calibration.

## Subspace Resonance readout

The cockpit's song-structure trace, added at the owner's request with a deliberately scientific name. FIELD (cyan) is section loudness, PRESSURE (gold) the build-up and RUPTURE (white) marks each drop, over the last 60 s. It is projected on the glass at the upper left. In the same run, compare [during the build](held-29s.png), [in the tunnel](tunnel-34s.png) and [after arrival](arrival-40s.png), where the rupture line sits at the drop and the field has risen with the louder section. Layout checked at [1152×720](resonance-1152x720.png) and [1920×1080](resonance-1920x1080.png). It is hidden at [390×844](resonance-390x844.png), where the route map moves to the glass, and under reduced motion, where structure is not read. A faint dark backing was added after the first run, where the traces were hard to read over the tunnel.

Rerun 2026-12-13 after the shared structure layer's opening-window fix (averages follow the level quickly for the first second of music): all five checks passed again. The charge started at 25.16 s, held at 0.90, the drop was detected and ignition began on the same frame at 30.16 s, and the ship arrived at Vesper. The screenshots and capture are from this rerun.

## Build warp and FIELD line — 2026-12-13

After the owner review, a build-up holding the charge for its drop now keeps the tunnel mostly closed. The warp reaches at most 0.28 at full charge, against 0.72 before; at the 90% hold it was 0.24 in this run, against 0.62 before. The drop then opens the tunnel from there through the existing 1.6 s ignition. A groove charge, which has no drop to wait for, keeps the old curve. In the rerun all five checks passed. The charge started at 25.14 s and held at 0.90, the drop and ignition came on the same frame at 30.14 s, the warp went from 0.25 to 1 by the tunnel at 32.00 s, and the ship arrived at Vesper.

[Build warp comparison](build-warp-comparison.jpg): top row before, bottom row after; left is the held charge at 29 s, right is ignition at 31 s. Before, the held charge already showed most of the tunnel. After, Aurelia stays in view with streaks and a small core, and the drop opens the tunnel.

[FIELD line comparison](field-line-comparison.jpg) at 1920×1080 after arrival at Vesper, before above and after below: the FIELD trace is drawn 2.2 px wide over a 4 px dark outline (was 1.4 px with no outline) and its fill is slightly stronger. PRESSURE and RUPTURE are unchanged. The other screenshots and the capture in this folder are from this rerun.

## Jumps only on a drop at the hype — 2026-12-13

At the owner's request a jump now needs a drop with FIELD at 80% or more, at the drop or within 3 s after it; grooves and builds only charge the drive. The `dropLaunches` check became `dropLaunchesAtHype`: ignition within 3.2 s of the drop with FIELD at 0.8 or more. In the rerun all five checks passed. The charge started at 25.10 s and held at 0.90, the drop came at 30.20 s with FIELD at 0.69, and ignition followed at 30.71 s as FIELD reached 0.82 (about half a second after the drop, against the same frame before). The tunnel opened at 32.29 s and the ship arrived at Vesper. The screenshots and capture in this folder are from this rerun; the two comparison images are from the earlier change.

Follow-up the same day: grooves no longer charge the drive; only a build-up does. Rerun with all five checks passing: the charge started at 25.16 s and held at 0.90, the drop came at 30.17 s with FIELD at 0.67, ignition followed at 30.67 s with FIELD at 0.81, the tunnel opened at 32.34 s and the ship arrived at Vesper. The screenshots and capture are from this rerun.
