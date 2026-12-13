# Starsector SS01 review • 2026-12-13

The first flight loops between Aurelia and Vesper. The selected region starts at Aurelia on each new scene mount. The proposed 90-second cruise counts audible playback. Silence preserves the position on the route. A jump advances one stop as the tunnel opens.

## Production preview

Playwright Chromium 159.0.8154.6, Linux, software WebGL, device scale 1. Standard [Aurelia at 1152×720](idle.png), [wide at 1440×620](wide.png) and [portrait at 390×844](portrait.png). Wide and portrait used reduced motion. The toolbar covers part of the lower instrumentation, especially on narrow screens.

Low at 848×530, using the local file player. The temporary 40-second mono WAV at 44.1 kHz used a quiet 330 Hz tone plus 160 ms bursts at 94, 460 and 5400 Hz, repeating at 125 BPM between seconds 2 and 20. Playwright observed dashboard text draws to time captures. The flight controller and music features ran unmodified.

| Stage | Time since charge | What to check |
| --- | ---: | --- |
| [Charge](charge.png) | 0.00 s | Amber ring and advancing canopy lights |
| [Ignition](ignition.png) | 2.02 s | Full charge and stretching stars |
| [Tunnel](tunnel.png) | 3.25 s | Forward motion and blue spill on the cockpit |
| [Exit](exit.png) | 15.35 s | Destination changes to Vesper |
| [Recovery](arrival.png) | 17.36 s | Violet clouds and returning cruise lights |

Times refer to the first observed stage labels, with screenshots taken later in each stage. The player remained in its playing state across Starsector → Bloom → Starsector. The old WebGL canvas detached and its context reported lost after unmount. Returning produced one WebGL canvas plus one transparent 2D HUD. Pause, mouse look and reduced-motion switching were exercised. No page or shader errors. Chromium reported readback stalls during screenshots and Three.Clock deprecation warnings.

## Remaining review

Use a permitted source to judge whether the charge and release match sustained grooves, whether quiet passages have enough motion and whether the cockpit stays readable at peak brightness. Native screen sharing, real-song feel, visual approval and hardware performance remain pending. No captured audio was used.
