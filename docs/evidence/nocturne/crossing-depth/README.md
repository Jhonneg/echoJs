# Nocturne crossing depth and musical windows

2026-12-12. Playwright Chromium on Linux with SwiftShader, using the local production build.

| View | Before | After |
|---|---|---|
| Idle, 1152 × 720 | [Idle](before-idle.png) | [Idle](after-idle.png) |
| Manual all on, 1152 × 720 | [All on](before-manual.png) | [All on](after-manual.png) |
| Manual all on, other sizes | | [Portrait](after-portrait.png) · [Low](after-low.png) |
| Generated local audio, Low at 640 × 400 | | [Midrange chords](chords.png) |

## Visual checks

The still comparisons used reduced motion. At full light, 1,442 of the 1,600 gate pixels at x 560–591 and y 373–422 previously had all three RGB channels at or above 250. That count fell to zero. The vertical bars are visible through the glow.

The upper cyan panels survived the change. The left region (x 410–449, y 106–184) had 2,291 cyan pixels before and 2,290 after. The right region (x 747–803, y 21–149) retained 4,594. These counts use red below 120, green above 180 and blue above 185.

The first draft left a blue patch in the wet road at idle. Attenuating the haze in linear light fixed it. The first return capture after a landscape switch caught a blank canvas during initialization. With time for the scene to draw, two Nocturne → Lavender Peaks → Nocturne cycles produced identical Low screenshots before and after each switch.

## Music checks

A temporary Playwright probe observed the window instance levels and the haze shader’s depth light during playback through the actual file player, with normal motion. The generated 48 kHz WAV had 14 seconds of pulsed 330, 440 and 660 Hz chords with 80 Hz and 5.7 kHz tones, then five seconds of silence. The player controls were hidden in the test browser for the small screenshot.

The window levels started at zero, reached 0.70 on each floor and returned to zero. The brightest bank progressed bottom → middle → top four times in the sampled updates. The haze input rose from zero to 0.114 and returned to zero. The software renderer can miss events, so this verifies order and delivery only. No private media was involved.

## Verification

All 69 test files, lint, type checking, production build and whitespace checks passed. New tests cover the window order, reduced motion, Manual and zero gain, plus the gate haze curve. The existing bundle-size and Three.js Clock warnings remain. Native GPU timing, real songs and owner review are pending.
