# Glacialis • SS02 review • 2026-12-13

## Generated audio in the production build

Playwright Chromium 159.0.8154.6 on Linux with software WebGL. Low, 848×530, device scale 1. The local player received a temporary 90-second, 44.1 kHz mono WAV. Three stretches of generated 125 BPM pulses at 2–15, 28–42 and 56–70 seconds drove three jumps. Playwright observed the drawn navigation labels and flight phases. The route went from Aurelia through Vesper and Glacialis, then returned to Aurelia. Playback stayed active.

- [Glacialis arrival](route-G.png) shows the ice field between the second and third jumps.
- [Bass](route-ice.png) shows a 94 Hz tone illuminating the ice and drive core.
- [Treble](route-tails.png) shows the bright trails during a 6.75 kHz tone.

The camera and shards move between samples. The local player partially covers the right meter at this width. Chromium reported screenshot readback stalls and the existing Three.Clock warning. No page or shader errors.

## Framing checks

Standard on [desktop](base.png), [portrait](portrait.png) and [wide](wide.png). A temporary development-only Playwright override held the destination and flight clock for composition review. Portrait and wide used reduced motion. The production route check above used the unmodified build.

The controller tests check the slow three-stop route, jumps at 30, 60 and 120 Hz, independent frequency responses, stable geometry and reduced motion. Owner review with a permitted song, hardware frame rate and native latency remain open.
