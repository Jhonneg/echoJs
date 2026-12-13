# Starsector SS03 verification — 2026-12-13

## Continuous music

Playwright ran the production build in Linux Chromium 159.0.8154.6 with software WebGL, DPR 1, Low quality at 848×530. The local file player received a generated mono WAV at 44.1 kHz with a 330 Hz pad and 160 ms attacks at 94, 460 and 5400 Hz every 480 ms (125 BPM) after the first second. The beat continued through all four jumps. The test timed phase changes from the dashboard text draws without changing the flight state.

| Destination | Full tunnel | Recovery before cruise |
| --- | ---: | ---: |
| Vesper | 4.02 s | 20.07 s |
| Glacialis | 4.00 s | 20.04 s |
| The Abyss | 4.01 s | 20.01 s |
| Aurelia | 4.00 s | Run ended during recovery |

The times exclude charge, 1.6 s ignition and 2 s exit. Frame scheduling accounts for small differences from the controller settings. Compare [arrival at The Abyss](route-T.png), [eight seconds later](route-still-abyss.png) and [return to Aurelia](route-A.png). The file player remained active and partly covered the right instrument on this small viewport.

The full loop started before the final change that restricts groove and peak timers to cruise. A repeat on the final build measured 4.04 s in the tunnel to Vesper, 20.01 s in recovery and 3.02 s of cruise before charging again. The controller regression test runs continuous 180 BPM input at 30, 60 and 120 Hz and checks that recovery cannot preload a launch.

## Composition

For a repeatable comparison, a temporary Playwright intercept held The Abyss and selected flight inputs in the development build. The renderer used Standard quality. Compare [baseline](base.png), [bass pulse](bass.png) and [high intensity](lensing.png) at the same camera position, 1152×720. The gas brightens around the shadow and the central flight marks remain visible. The floating sphere has been removed. Also checked reduced motion at [390×844](portrait.png) and [1440×620](wide.png).

The held views only check composition. Generated playback and software rendering leave real-song timing, owner art review, native GPU performance and device latency unverified. Existing Three.Clock deprecation and software readback warnings were observed.
