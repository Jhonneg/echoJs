# N3-01 review — 2026-12-13

## Framing

Playwright Chromium, Linux, SwiftShader, 1152×720. The controls were hidden for composition checks. These are renders of the scene.

- [Standard at rest](rest.jpg) shows the static light balance, full bridge and foreground water.
- [High during a crossing](crossing.jpg) holds the train nose at x = 2.7 m, the splash at 190 ms and two concentric waves. Synthetic visual state holds the lights and reactor up for inspection. The timing check below ran separately.
- [Low in portrait](portrait.jpg) at 390×844 with reduced motion keeps the reactor and track centered. The narrow field of view crops the near storefronts.

## Generated music timing

Played the generated BR9 fixture from the Nocturne structure verification script through the local file player in Chromium. The ordinary software WebGL run stalled frequently enough to lose fresh analysis frames and missed the drop. For a separate controller check, a temporary Playwright route skipped the final drawing pass and exposed the district and visual state in memory. The source, player, analysis, song structure and frame updates ran normally. No such hooks ship with the app.

The build reached 0.85. At 30.24 seconds of analysis the drop count was one, the train was at −4.64 m and the puddle was active. At 30.77 seconds the nose was at 0.48 m. By 35.12 seconds it had cleared the street. The count remained one through 38 seconds.

This verifies the music path and the rendered scene separately. Combined real-time playback on native graphics, the 1080p performance target, motion comfort and owner acceptance remain open.
