# Proof of concept evaluation

The first proof of concept was evaluated on 2026-11-16 and approved by the owner as P05. It tested the first Bloom scene, which has since been replaced. The full report, with later notes on M01 to M05, is in Git at `4319ecb`.

G2, the owner's formal go or no-go for production, was never recorded. The owner continued by approving new work one task at a time.

## What it showed

- Audio from a shared tab and from a local file can drive a scene entirely in the browser. The owner confirmed audible playback, switching between sources, no duplicate sound and no sharing left active after Disconnect, in Brave on Arch Linux.
- On the owner's Ryzen 5 5600G and GTX 1660 SUPER, that first Bloom ran at about 100 frames per second in Brave at 1497 × 755. This says nothing about today's landscapes.
- Automated checks did not settle how the music response feels. The owner first found the motion almost static, and it took several rounds of feedback to fix. Generated tones that pass a test are not proof of a good response.

Measurements of today's landscapes are in [PROGRESS.md](PROGRESS.md) and [evidence/](evidence/README.md).

## Limits that still apply

- **Frame rate is not GPU time.** A steady frame rate does not show how hard the graphics card works. Software rendering says nothing about real hardware. Name the browser, graphics card, size and quality with every figure.
- **Sample rate:** ECHO asks for 96 kHz analysis and uses the browser's default if that is not supported. The higher rate was the owner's choice. It cannot add detail that the source lacks.
- **Tab sharing:** a simulated share does not prove that the browser's picker or the sound works. That needs a person.
- **Delay:** the delay of a browser's tab capture is unknown, and ECHO does not correct for it.
- **Not measured in this evaluation:** power use when idle.

## Privacy

The review found no media recorder, upload, storage or logging of captured sound. Requests were only for the app's own files and the chosen local file. This remains a rule for all later work.

## Licenses

- React, React DOM, React Three Fiber and Three.js are under the MIT license. In the 2026-11-16 inventory the packages they bring in were MIT too, except `ieee754`, which is BSD-3-Clause.
- The Japanese signs use a small cut of Noto Sans CJK JP under the SIL Open Font License 1.1.
- **Open:** the repository has no LICENSE file, so the terms for ECHO's own code are not stated.
- Reference pictures are for planning only and are never loaded by the app. Their origins are in the [asset register](../references/bloom/ASSET_REGISTER.md).
