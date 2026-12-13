# Nocturne atmosphere review · 2026-12-13

## Visual checks

Playwright Chromium on Linux with SwiftShader. The controls were hidden for composition review. No page or shader errors were observed. The existing Three.Clock deprecation and pixel readback warnings appeared.

- [Standard at rest](idle.jpg) and [Standard with a build](build.jpg) at 1152×720 show the steam, low mist and wet reflections.
- [High during an express crossing](high.jpg) at 1152×720 shows warm headlamp illumination in the rain and a bass ripple in the foreground.
- [Low portrait with reduced motion](portrait.jpg) at 390×844 shows the still plumes. Two PNG frames taken a second apart had zero differing pixels.

The build and crossing previews held synthetic channel levels, grid inputs and splash positions in a temporary browser route. They demonstrate the drawing and framing. They do not measure song timing.

## Generated playback

Used the deterministic BR9 song from `scripts/verify-nocturne-structure.ts` in the local file player. Logged frame times, drop count, train state, tower lighting and accepted impacts for the first 39–40 seconds via temporary Playwright routes. No diagnostic hooks ship with the app.

With final drawing disabled, the update loop ran at 60 Hz. The build peaked at 0.859. The single drop at 30.109 s triggered an express that cleared at 34.108 s. The first floors reached blackout at 30.275, 30.492 and 30.708 s. Eight bass impacts were accepted.

With drawing enabled at Low, 288×180, the software renderer missed the timing target both before and after the atmosphere pass. The baseline ran at 6.28 fps and reported drops at 31.05 and 37.08 s. The revised scene ran at 6.29 fps and reported drops at 31.47 and 37.53 s. Each dispatched one train. The revised crossing took 6.39 s. At this frame rate elapsed time exceeds the existing per-frame caps on music and motion updates. No timing or audio code was retuned in this pass.

Native GPU performance, real-song timing and motion comfort still need owner review.
