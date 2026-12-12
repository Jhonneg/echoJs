# Bloom mountain relief and treble light

2026-12-12. Production builds in Playwright Chromium with SwiftShader on Linux. Reduced motion holds the same pose for these stills.

| View | Frames |
| --- | --- |
| Standard, 1440 × 900 | [Before](before.png) · [After](after.png) · [Isolated treble light](treble.png) |
| Standard, 1280 × 540 | [Wide](wide.png) |
| Standard, 390 × 844 | [Portrait](portrait.png) |
| Low, 960 × 600 | [Low](low.png) |

The skyline has more samples across each of the four back ranges. Fewer rows run down the slopes, many of which disappear behind nearer ranges. The triangle counts fell from 237,920 to 236,032 on Standard and from 59,480 to 59,008 on Low. The fragment shader adds two noise samples for the mist. GPU cost remains unmeasured.

## Music checks

- **Generated playback.** A temporary Playwright probe observed the range program’s `uSparkle` writes. A generated 48 kHz WAV went through the file player and analysis with normal motion at 320 × 200. It contained four seconds of 110 Hz, nine seconds of 18 tones spaced 410 Hz apart starting at 2.6 kHz, then six seconds of silence. The signal started at zero, reached 0.183 during the high tones and fell to 0.016 after the file ended. Software rendering was slow. An earlier run at 480 × 300 with another browser test running peaked at only 0.008. These checks establish delivery. Timing and calibration for songs remain unverified.
- **Isolated effect.** A separate browser probe set only the range program’s `uSparkle` to 0.18 at rest. Compared with the after frame, 14,209 pixels on the left (x 0–524, y 125–399) and 11,811 on the right (x 1000–1439, y 230–399) gained more than five levels of mean RGB out of 255. The largest channel gains were 37 on the left and 26 on the right. The top 120 rows, monolith face (x 661–750, y 90–559) and near shore (x 0–599, y 520–609) were identical. The lake also reflected the highlights.
- The probes ran only in the test browser. No private audio or tab sharing was used.

## Checks

`npm test` (69 files), `npm run lint`, `npm run typecheck`, `npm run build` and `git diff --check` passed. Two new tests check summit alignment and column order at both qualities, and the separation between ridges near the monolith. The first wide screenshot timed out under concurrent rendering and passed on retry with a longer timeout. The existing large bundle warning and Three.js Clock deprecation remain. Owner review, real music and native hardware performance are pending.
