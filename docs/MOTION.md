# Motion & reactivity — Bloom

Current prop refinement (2026-11-16, owner visual review pending): base halo size is 125%, with a raised center and matching approximate reflection. Mouse-driven movement was removed at the owner’s request. Ambient drift and the pronounced bass-driven tilt remain.

Three layers: (1) ambient motion independent of playback, (2) real-time response to audio, (3) slow atmospheric evolution from a sustained energy envelope. Do not make the entire scene jump on every beat.

| Signal | Primary | Secondary |
|---|---|---|
| Bass (~20–250 Hz) | Lake ripples | Halo gentle scale/emission pulse |
| Midrange (~250–4000 Hz) | Relative halo fragment drift | Emissive intensity |
| Treble (~4000–20000 Hz, capped at Nyquist) | Sparse particle shimmer | Surface highlights |
| Sustained level | Atmospheric glow | Subtle tint/temperature |
| Silence/disconnect/pause | Decay reactive effects | Ambient motion continues |

These frequency bands are initial tuning values, not fixed perceptual standards; no implied instrument/vocal recognition. Signal normalized to 0..1; per-frame properties lerp/damp with delta; use fast attack and slower release for reactive motion, longer envelope for atmosphere. Proposed starting constants: attack ~100 ms, release ~300 ms, atmospheric envelope ~1–3 s; tune by listening. Reactivity control scales reactive amplitude, not audio volume. At zero intensity ambient remains. Clamp scale, emission and exposure; no strobing, aggressive camera shake, rapid flashes or sudden large color changes. Respect reduced-motion preference: limit drift and reactive movement, retain gentle static/low-motion presentation.

Dormant, awake and radiant are conceptual points on a continuous spectrum, not mandatory discrete state machines. Test silence, low/mid/high bands separately with permitted fixtures, then actual music. Do not equate simulated signals with real audio validation. Future scenes choose their own mapping using the shared signal contract.

## Historical P04/P05 mapping (before feature refinement)

The scene consumes the stable AudioSignal, never capture APIs. Visual response targets use `gain * clamp(signal) / (1 + (gain - 1) * clamp(signal)) * Reactivity`, gain 12 for bass and 6 for other responses; this gain does not change audio volume or analysis normalization. Bass response now uses the analyser 25/90 ms envelope directly, with contrast exponent 1.5 applied to the gain-12 soft-knee value; there is no second scene bass temporal filter; other scene bands use 100 ms attack / 300 ms release; atmospheric glow uses 1.5 s attack / 2 s release, after the analyser's own smoothing. Frame delta is capped for pause/background recovery.

- Bass: halo scale 1..1.20, distortion multiplier 1..3.5, ripple contribution 0.16..0.54.
- Midrange: tangential fragment displacement 0..0.12 world units; body emissive intensity gains up to 0.65. Halo/reflection size is controlled only by bass.
- Treble: reflection/highlight contribution rises smoothly, without adding particles.
- Sustained intensity: adds up to 0.55 body emission plus a restrained horizon/lake glow; no exposure or camera changes.

Reactivity zero resets reactive response exactly; ambient remains. Silence/disconnect releases naturally. Reduced motion freezes drift/water phase and removes reactive geometric/highlight changes, retaining only slow glow. Continuous rendering supports that glow; no frame-rate data enters React state. The initial P04 bounds were accepted as passable; subsequent P05 shared-tab sync/contrast correction passed owner native pulse retest, not instrument recognition or calibrated loudness.

P04 bass correction followed owner feedback that response was weak. The soft knee removes the previous scene clipping at ~0.39 normalized input; quicker bass envelopes and stronger geometric/water mapping improve short-hit visibility. Owner later accepted the tuned result as passable; detailed per-source results remain unreported.

Quiet/loud contrast correction: removed square-root lifting, which emphasized low levels. Linear-magnitude soft-knee targets keep quieter inputs subdued; the wider halo bound preserves ordinary bass visibility and leaves more room for loud hits. Sample rate, analysis normalization, fast bass timing and audible volume are unchanged.

P05 correction: midrange radial drift previously made non-bass content look like a size pulse; tangential drift removes that confound. Bass follows the existing analysis envelope directly and uses `pow(12*b/(1+11*b), 1.5) * Reactivity`, with b clamped to 0..1. This expands quiet/loud contrast; it does not detect beats, classify instruments or compensate unknown native capture latency. Owner confirmed native shared-tab pulse timing/contrast looked right on 2026-11-16; this is perceptual validation, not a numeric latency measurement.

## Current approved feature refinement — 2026-11-16

The audio layer now owns all response envelopes. Raw band magnitudes and normalization are specified in ARCHITECTURE. The following initial per-band constants live in `src/audio/features.ts`:

| Feature | Bass attack/release | Mid attack/release | Treble attack/release |
|---|---|---|---|
| Fast energy | 5 / 80 ms | 8 / 100 ms | 3 / 60 ms |
| Slow baseline | 250 / 800 ms | 250 / 800 ms | 250 / 800 ms |
| Transient accent | 3 / 80 ms | 3 / 70 ms | 2 / 50 ms |

Transient target uses positive difference d = max(0, fast - slow), emphasized as `2*d/(1+d)`. A held tone keeps fast/slow energy and loses its transient accent. This is energy-change emphasis, not kick recognition, tempo prediction or beat tracking. Atmosphere uses combined band magnitude, fixed sensitivity 3 / reference 0.1, and a single 1 s attack / 2 s release envelope.

Bloom maps features directly, with no second interpolation stage: bass response = 20% fast + 80% transient; mids = 25% fast + 75% transient; treble = 10% fast + 90% transient; glow = atmosphere. The global Reactivity slider scales reactive amplitudes only. Existing movement/material bounds, fixed camera, palette, tangential mid drift and reflection alignment are retained. Ambient phases remain independent of sound. Reduced motion freezes ambient phases and suppresses reactive geometry/highlights while retaining slow glow.

The current FFT window is still ~42.7 ms at 96k/4096. This refinement does not remove native capture delay or guarantee GLASS-like event recognition. Owner accepted the feature refinement after reporting "Response and switching look right" on 2026-11-16; earlier P05 performance measurements still apply only to their original build.

Feature envelopes use actual elapsed audio-update time. The renderer caps only ambient phase advancement after stalls; reactive envelopes are no longer additionally slowed by that scene delta cap. Feature updates remain frame-cadence limited, with timing exposed for diagnosis.

## Approved band-separation refinement — 2026-11-16 (manual acceptance pending)

Default accent = `max(energy transient, flux)` per band, preserving the accepted energy response without adding duplicate attacks. Original fast/accent weights remain bass 20/80%, mid 25/75%, treble 10/90%. Debug compares energy-only and flux-only accents; the modest fast-energy contribution remains in both. Atmosphere is unchanged.

- Bass retains global halo scale 1..1.20 and existing water response.
- Mids displace fragments tangentially with alternating direction and authored weights (0.6/0.8/1), bounded at 0.12 world units, plus local midpoint rotation up to ±0.045 radians (~2.6°). Different fragment motions share a common mid envelope; no separate instruments are identified. Mids no longer brighten every body.
- Treble adds up to 0.65 body emission only to fragments 0/3/6, retaining existing water highlights. No exposure changes, flash triggers or extra geometry. Slow glow still affects all bodies.
- Reduced motion suppresses reactive geometry/highlights and freezes ambient phase, retaining only slow glow. Reactivity zero removes all reactive amplitude.

A collapsed panel below Bloom isolates All/Bass/Mids/Treble in the scene bridge, optionally suppresses ambient motion/glow, and supplies a 120 ms exponential synthetic visual pulse without touching audio features. Synthetic mode is labeled in the scene; diagnostics continue unchanged. Reset restores defaults. Non-default visual debug invalidates performance runs; reset before benchmarking. These tools establish visual isolation, not source separation or native capture latency.

## Bass motion comparison — 2026-11-16 (manual acceptance pending)

An internal Vite build setting compares `off`, `halo`, `camera`, and `both` (default) without adding visitor motion controls. Rising bass response gives a damped rotational impulse, followed by a brief opposite swing and decay; held bass does not create a continuous shake. The halo variant adds at most ±24° to its authored rotation and rotates the approximate reflection mask with it. The camera variant rolls the entire composition by at most ±1°. `both` drives separate halo and camera springs from the same bass rise in the same scene, with camera roll opposite the halo's world rotation so both move in the same screen direction. Halo damping is 8/s versus the camera’s existing 16/s, retaining a more visible opposite swing while keeping camera timing unchanged. Reduced motion and zero Reactivity reset this added motion. Audio features, existing bass scale/ripples, and mid/treble mapping are unchanged. Owner comparison with permitted music is pending.

## Lavender Peaks L02 — sideways depth groups

The owner approved continuous rightward travel: back two ridges follow fast bass energy, middle two follow fast midrange, front two follow fast treble. Maximum speeds at full energy/Reactivity are 0.5, 0.8 and 1.2 world units/s respectively (doubled at owner request after the first L02 preview). Speed approaches the target with 120 ms acceleration and 300 ms deceleration; silence stops at the current offset. Delta is capped at 50 ms after stalls. Speed integration uses elapsed time; offsets wrap over periodic 40-unit terrain. No beat detection, camera movement, lighting or ambient motion is added.

Reactivity scales travel speed. Zero Reactivity and reduced motion stop it immediately without resetting position. Each scene mount starts at the original position. Periodic ridge heights/detail and geometry spanning beyond the viewport hide offset wrapping. Owner review with permitted music remains required.

## Lavender Peaks L03 — one band per mountain

Supersedes L02's paired mappings. From farthest to nearest: sub-bass (20–80 Hz), bass (80–250), low mids (250–800), high mids (800–2500), presence (2500–6000), air (6000–20000). Each ridge consumes only its own `sixBands` energy. Maximum speeds are 0.5/0.5/0.8/0.8/1.2/1.2 world units/s, retaining the faster L02 limits. Rightward travel, 120/300 ms speed smoothing, periodic terrain and freeze-in-place for zero Reactivity/reduced motion remain. The scene now has six motion states and transforms; no extra terrain or effect is added. Review with permitted music remains pending.

Terrain continuity fix (2026-11-16): owner found flat shelves as authored peaks scrolled away. Every 40-unit period now includes eight varied lower continuation peaks, smoothly combined with the authored profile. This preserves mountain contours throughout travel; fine serrations alone do not count as terrain variation. Motion and audio mappings remain unchanged.

Shared camera roll refinement (2026-11-16): camera spring and ±1° bass roll now belong to LandscapeCanvas, enabled by default for Bloom and future landscapes using that host. Lavender Peaks explicitly disables camera tilt following the owner's correction, so its camera stays level while its six ridges travel. The camera uses the original Bloom 20% fast + 80% max(transient, flux) bass mapping, existing 16/s damping and reset-on-disable behavior; Bloom's halo retains its independent 8/s spring. The Vite camera comparison variants apply through the shared host.

Authored-pattern repeat correction (2026-11-16): supersedes the continuation-hill fill above. Owner wants the recognizable initial mountain sequence to return indefinitely. Repeat the authored six ridge profiles over a tighter 24-unit period, removing the separate generated filler hills. Both geometry sampling and motion offset wrapping use that period. Each ridge loops independently according to its own audio energy; different band histories need not restore the entire composition simultaneously. Palette, six mappings, speed limits and level camera remain unchanged.

Lavender Peaks sun (2026-11-16): a fixed faint disc is drawn in the sky shader behind all six ridges. It has no independent animation or audio response; the far mountain’s existing sub-bass travel reveals it. Terrain looping covers it again naturally.

Depth-speed refinement (2026-11-16): owner requested slower distant layers. Speed limits now rise strictly from back to front: 0.15/0.25/0.45/0.65/0.9/1.2 world units/s. Each layer still responds independently to its own band; this is the depth ordering at equal energy, not a guarantee of observed ordering when band energies differ.

## Crimson Horizon C01 — composition preview

The sun, sky, terrain and crimson highlights are static. LandscapeCanvas provides the existing shared bass-driven ±1° roll; Reactivity scales that shared response. Zero Reactivity/reduced motion reset the camera and leave the static composition. No scrolling terrain or scene-specific music response is introduced in C01.

## Crimson Horizon C02 — mouse viewpoint in a 3D valley

Owner approved gentle viewpoint shift rather than orbit/exploration, retaining the reference's graphic dark/crimson look. Camera starts at (0, 5.5, 20), looks toward (0, 3.2, −35) and follows normalized mouse position with maximum offsets ±1.6 horizontally and ±0.85 vertically. Use exponential 180 ms smoothing and a 50 ms resumed-frame delta cap. Leave/blur smoothly return the target to center; touch has no effect. Reduced motion centers the camera and removes pointer/bass movement. The existing ±1° shared bass roll is layered after the position/lookAt update; zero Reactivity removes bass roll while pointer movement remains. Terrain and sun have no new audio mappings.

Lavender Peaks bass-sun pulse (2026-11-16): owner requested the sun pulsate with bass. Use the existing broad bass features (20% fast energy + 80% max(transient, flux)), scaled by Reactivity, with a 40 ms attack and 220 ms release in the sky uniform. Pulse expands the disc/haze up to 20%, increases disc blend from 0.38 to at most 0.46 and haze strength from 0.055 to 0.075. Reduced motion and zero Reactivity immediately reset the pulse. The sun center stays fixed behind the terrain; mountain depth occlusion remains natural. This supersedes the earlier static-sun behavior; no audio processing change.

## Crimson Horizon C03 — visual gate before audio

Keep the perspective mouse camera and its ±1.6/±0.85 offsets, 180 ms smoothing, leave/blur return and reduced-motion behavior. Neutral viewpoint moves to (0,3.5,24), aimed at (0,4.2,−35) for a lower, wider composition. Crimson Horizon opts out of shared bass roll and disables its Reactivity control during visual review; other landscapes retain their current audio/motion behavior. Terrain, sun, haze and ridge shader contain no animation/audio response. Continuous forward travel is deferred; one stationary terrain region is used for approval.

## Crimson Horizon C04 — endless forward travel

C04 supersedes the C03 motion pause. The existing six normalized band levels drive two separate responses: their RMS energy sets forward speed (0.4–16 world units/s at full Reactivity while bands are active, with an energy exponent of 1.7 to separate quiet walking from fast travel), and their active count sets sun brightness (count/6). Bands activate at 0.12 and release below 0.08 after 150 ms, preventing threshold flicker. Speed eases with 350 ms attack/200 ms release; sun brightness uses 250 ms attack/800 ms release. Silence eases travel to rest; pause/end/disconnect or signal age above 250 ms stops travel immediately. No elapsed-time catch-up occurs.

The sun keeps its size and stays 88 units ahead of the forward camera position. Idle brightness is barely visible; no disc scale pulse or camera roll is added. Mouse offsets/return remain available while silent, independently of Reactivity. Zero Reactivity stops forward movement and dims the sun. Reduced motion freezes forward and pointer movement while allowing sun brightness to change over 1.5 s. Leaving/reentering the scene resets the journey; pause retains its distance. A delayed terrain chunk stops travel before exposed bounds and resumes when ready.

## Lavender Peaks — shared mountain response (2026-11-16)

Owner replaced the individual frequency mappings with one shared music response. Every mountain now consumes the existing overall `signal.intensity`, so all layers accelerate and decelerate together. Keep speed limits from back to front at 0.15/0.25/0.45/0.65/0.9/1.2 world units/s, preserving the depth hierarchy at every shared input level. Keep 120/300 ms smoothing, rightward 24-unit looping and freeze-in-place on zero Reactivity/reduced motion. This supersedes L03's frequency-to-ridge assignment and independent band histories. The separately requested bass-pulsing sun remains unchanged.

Lavender high/low speed refinement (2026-11-16): all mountains share a frequency-balance factor as well as overall intensity. Compute a power-weighted mean of the existing six normalized band indices (0 at sub-bass, 1 at air); scale shared intensity by 0.25 + 0.75 × balance. Low-frequency passages therefore travel at one-quarter the high-frequency speed at equal intensity. Mixed audio blends continuously, using existing 120/300 ms speed smoothing. This estimates spectral brightness, not musical pitch or note recognition. No band is assigned to an individual mountain; depth limits and bass sun remain unchanged. Silence/zero/reduced-motion behavior remains.

Crimson strong-bass sun pulse (2026-11-16): owner requested pulsation when strong bass plays. Use existing broad fast bass above 0.5, remapped to 0–1, multiplied by max(bass transient, bass flux) and Reactivity. Smooth with 40 ms attack/220 ms release. This produces an onset-driven expansion up to 8%, glow expansion up to 12%, disc brightness lift up to 20% and bounded glow lift; sustained bass settles without an artificial oscillation. Preserve active-band-count base brightness, fixed sun center/horizon distance and the faint idle disc. Pause/stale input releases pulse; zero Reactivity/reduced motion clears it immediately. This supersedes C04's constant-size restriction only for the requested bass pulse.

Crimson travel-speed increase (2026-11-16): owner requested faster movement. Double the full energy-speed curve to 0.4 + 15.6 × RMS-energy^1.7, up to 16 world units/s at full Reactivity. Preserve the slow/fast ratio, smoothing, loaded-terrain limit and all sun/pointer behavior.

## Nocturne — the neon city (2026-12-27)

| Music | Response |
| --- | --- |
| Kicks | Light runs up the tower edges and through LAIN letter by letter. Kicks closer than 0.3 s shine half as bright. Every other kick can send a glint along the dragon |
| Snares | One billboard slides to its next ad in 0.2 s, at most every 0.42 s, or 0.24 s in a build. Dead Air's ad changes channel at most every 0.3 s |
| Hats | The rooftop rings turn and single rooms and antenna lamps light, at most every 0.11 s |
| Melody | Lit floors rise and fall, one of six frequency bands per column |
| Build-up | Light climbs every tower and BIDU's ring speeds up |
| Drop | A ring of light rolls from the roof to the horizon in 4 s, and the ads play their own bursts. Now and then the dragon also flies |
| Louder sections | More windows stay lit |

Every hit takes 35 ms to reach full light, then fades. Mid-range hits count as snares only when they are at least half as strong as the strongest recent one.

**The dragon's flight** takes 9.6 s. If the song builds up clearly, a neon "!" replaces its Zs. On the drop it leaves in sparks, turns past BIDU, crosses behind the person, climbs past LAIN, circles behind its tower and winds back into the sign. Windows near it light up gold and red, kicks send glints along it, and the roof reflects it. It grows a little in the open and moves along waves that hang still in the air, like a snake. It is meant to be rare: a drop wakes it, and it then rests for at least 60 s, snoring through build-ups without the "!". A drop in the first 20 s is usually the beat coming in, so it only counts after a clear build-up. In a song without drops, a kick in a loud part wakes it after 100 s without a flight. Pausing for more than a moment starts the song's clock again. If the music stops, it still flies home. With reduced motion it stays asleep.

To keep flashing under the limit, whatever crosses its body fades while it rushes past close by: rings, scales and claws. The crest cools from gold to crimson. The long tubes slide along themselves, so they stay bright.

Without music the dragon breathes every 3.2 s, trains and aircraft pass, BIDU's ring turns, rain falls and most ads keep moving gently. Silence, pause and Reactivity 0 return the city to this state. Reduced motion shows one still picture without rain, takes no hits and ignores the mouse.

The mouse moves the camera up to 1.2 m sideways and 0.5 m up or down, easing over 0.3 s, while it keeps facing a point 60 m away. The roof and the person slide one way and the far towers and moon the other. Rain stays in place, so near drops pass faster. The view returns to the centre when the mouse leaves the window or the window loses focus. Touch does not move it, and Reactivity does not change it.

## Nocturne — mouse camera (2026-11-16)

> Retired 2026-12-27: this and the other older Nocturne sections describe the alley that Nocturne's city replaced. Its code remains in Git at `c4856e9`. See [Nocturne's city](#nocturne--the-neon-city-2026-12-27) for the current scene.

Reuse Crimson's existing pure view-motion helper: ±1.6 m horizontal and ±0.85 m vertical offsets, exponential 180 ms response and 50 ms delta cap. Start at (0,1.6,5), keep Z fixed, and look toward (0, 1.6 + tan(0.055) × 57, −52) to retain neutral framing. Leave/blur reset targets, touch is ignored, reduced motion immediately centers the view. No bass roll or forward travel; Reactivity remains disabled. Continuous rendering replaces N01 demand rendering to support smoothing.

Nocturne parallax reduction (2026-11-16): owner found the full Crimson offsets excessive in the narrow alley. Scale Nocturne camera displacement to 25% (±0.4 m horizontal, ±0.2125 m vertical), retaining the 180 ms smoothing, fixed forward position, neutral target and reduced-motion/return behavior. This supersedes the full-range Nocturne offsets above; Crimson stays unchanged.

## Nocturne N05 — audio-driven lighting (2026-11-17)

Audio mode is the default. Reuse broad fast bass/midrange/treble for magenta fixtures+bridge, cyan windows+panels and violet strips respectively. Remap each fast level above a 0.035 noise floor with exponent 1.35, blend 70% level with 30% max(transient, flux) while energy is present, then multiply by Reactivity. Keep the audio analyser ranges unchanged (20–250, 250–4000, 4000–20000 Hz). Independent attack/release times are 45/220, 65/280 and 35/180 ms. Existing slow atmosphere drives gate/haze through 250/800 ms smoothing (350 ms release when inactive).

Pause/end/disconnect, invalid timestamps or signal age above 250 ms target zero; values below 0.001 snap to zero only while decaying to zero. Cap integration delta at 50 ms, with no time catch-up. Zero Reactivity clears every audio response immediately. Reduced motion keeps the existing centered camera and uses 800/1100 ms group fades plus 1200/1500 ms atmosphere fades. These are lighting envelopes, with no geometry/camera travel or random flickering. Manual mode retains the previous exact color isolation levels, independent of audio/Reactivity; the Reactivity control is disabled in Manual.

## Nocturne N05 flash correction — 2026-11-17

Owner requested flashes instead of gradual illumination. This supersedes the normal-motion sustained/attack-release group response above. Each band detects an existing transient/flux accent ≥0.12 with fast energy >0.06; it flashes immediately to the Reactivity-scaled peak, holds for 110 ms magenta, 90 ms cyan or 70 ms violet, then cuts to zero. Use a 180 ms retrigger interval, rearm below accent 0.06, and allow a new positive accent jump ≥0.08 over a held background. Sustained energy/accents alone do not cause automatic flicker or leave fixtures lit. Holds use wall-clock time so slow frames do not stretch the flash.

Inactive/stale input and zero Reactivity clear pending normal-mode flashes. Overall gate/haze still use the existing slower atmosphere response. Reduced motion retains gradual 800/1100 ms group transitions; Manual preview retains exact levels. No random patterns, analyser/band changes, additional lights or geometry movement.

Nocturne slower-flash correction (2026-11-17): owner found the flashes too fast. Extend magenta/cyan/violet holds to 280/240/200 ms and the per-group retrigger interval to 650 ms (at most ~1.54 triggers/s per group). Keep immediate onset/sharp cutoff. Consume attacks skipped during the interval instead of queuing a late flash; subsequent attacks remain tied to input. This supersedes the 110/90/70 ms holds and 180 ms retrigger interval above. Manual, atmosphere, reduced motion and stop/stale/zero behavior remain unchanged.

## Nocturne faster smooth response — 2026-11-17

Owner clarified that lights should illuminate smoothly, faster than the first N05 version. Remove the flash holds, attack triggers and cooldowns entirely. Restore continuous independent level/accent targets with normal attack/release constants 25/180 ms magenta, 35/220 ms cyan and 20/140 ms violet. These attack constants are roughly 1.8× faster than the original 45/65/35 ms envelopes; they are exponential time constants, not total end-to-end latency. Sustained sound stays illuminated and silence/stop releases smoothly to zero. Keep overall atmosphere timing, reduced-motion fades, Manual mode, zero Reactivity and the brighter idle fill unchanged. This supersedes both flash revisions.

## Planned Music Intelligence refinement — 2026-11-18

Owner selected expressive/controlled refinement with Crimson as the future pilot, subtle terrain deformation and transitions within music/playback. [ANIMATION_REFINEMENT.md](ANIMATION_REFINEMENT.md) records the intended feature roles, two-pass Crimson approach, caps and preservation rules. This is a future direction after MI03/MI04 and feature-quality review; it does not replace the implemented response constants or authorize immediate scene changes. Onsets will be discrete, strength-qualified events with identity/timing; camera kicks, BPM claims, random flicker and scene-switch transition work are excluded. Existing scene-specific reduced-motion and zero-Reactivity behavior remains the baseline. The next deliverable/approval is [MI03_PLAN.md](reports/music-intelligence/MI03_PLAN.md).

## Crimson bounded vertex pass — 2026-11-21

Owner approved the second MI05 pass. Selected banks now have ≤0.08 world units vertical deformation, with sustained mid/overall energy and proportional mid accents (50/30/20 weighting), 140/600 ms amplitude response and slow context-driven phase (0.25–0.6 rad/s). Central corridor, near camera and distant/high skyline remain fixed through smooth spatial masks. Waves remain continuous across chunks/rebases/phase wrapping. Zero Reactivity/reduced motion clear amplitude/freeze phase; stale/inactive features freeze phase and release amplitude. Sun, camera, journey, audio interpretation and other landscapes remain unchanged. See MI05_VERTEX.md; owner visual/musical acceptance remains separate.

Crimson visibility adjustment (2026-11-21): owner approved raising the initial0.08 cap to0.32 and using a0.7 power on normalized50/30/20 mid/overall/accent drive, then applying Reactivity linearly. Masks,140/600 ms envelope, phase rates, normal handling and motion overrides remain unchanged. This supersedes only the earlier amplitude/linear-drive settings; sun/camera/audio/other worlds remain as accepted.

## Crimson contour lighting replaces deformation — 2026-11-21

Owner reverted all vertex motion. Current terrain positions/normals are authored. Existing lowMids250–800 drive gradual contour illumination (sqrt visual target,320/750 ms); highMids800–2500 rises create550 ms travelling contour highlights. Qualification and strength depend only on high-mid energy, not bass/overall/broad onset events; constant high mids do not continually retrigger. Zero/stale/pause/reset clear streaks, reduced motion suppresses travel and slows low-light response to1.5 s. Existing sun/camera/journey behavior preserved. See CRIMSON_CONTOURS.md for defaults and current evidence; earlier vertex sections are historical.

## VM02 refinement — IMPLEMENTED — AWAITING REVIEW — 2026-11-21

Current contour visuals supersede the earlier550 ms/power-shaped defaults: low-mid emission target is linear lowMids×Reactivity with existing320/750 ms response; high-mid local rise qualification is unchanged but strength is linear rise×Reactivity. A35 ms eased attack and smooth release through950 ms allow a bright head/short one-sided trail to visibly travel along selected logical contour coordinates. Rest stays barely burgundy; sustained light is soft crimson; strong heads are warmer/brighter. Restricted secondary contours and narrow halos avoid wireframe appearance. Geometry/MI/sun/camera and motion overrides unchanged; fixture-only stationary tests/recording are documented in VM02_REVIEW.md. No VM03.

Activity-driven sun halo (2026-11-21 owner request): Candidate continuous halo emission follows gain-scaled existing context.activity, with120/450 ms local rise/fall and≥1.5 s reduced-motion response. Idle alpha0.003, activity coefficient0.17, bass-pulse coefficient0.06 and Gaussian width/geometry remain unchanged. Zero Reactivity clears the activity drive; inactive/stale input releases it smoothly. Sun body/size, bass pulse geometry, camera and VM02 contours are preserved. Legacy comparison retains energy-driven halo behavior; no MI changes.

VM04 upper detail: presence/air weight existing high onset envelope into short distant glints, fading sparse sky specks and subtle edge shimmer. No permanent particle travel; reduced motion suppresses accents. Quality reduces speck density; sun/corona/valley/camera timing unchanged.

Crimson V06 (2026-12-18) adds short-lived embers over the valley. High hits light staggered rising paths tied to logical travel, so crossing the terrain origin keeps the motion continuous. The existing upper accent fades within 1.8 s. Zero gain, stale input and reduced motion clear the points. Standard draws up to 96 and Low uses the first 48 of the same set.

Crimson loud sections (2026-12-24): the sun holds up to 45% open while a section is loud (2 s up, 1 s down) and the sky and valley share that light. A full build removes it from the sky and valley, leaving at most 15%, while the sun opens to 65%. A drop lights everything. Reduced motion keeps the slow hold without the drop. Zero gain clears it.

Crimson constellations and embers (2026-12-24): lines advance at least 0.36 s apart, and every low hit still brightens the figure. One ember in eight passes at 62% of the usual distance and appears larger.

VM05 atmosphere: density combines slow intensity/activity; warmth uses valid brightness×intensity.2s rise/4s release (4/6s reduced), including existing haze. Context affects horizon color and distant depth before reactive emission, without onset flashes or sun/camera changes.

Owner-approved VP01 exception: Candidate body reaches15% expansion at fixed bass.35; low onset scene soft knee1.2s/(s+.2) supplies up to5% extra breath and ground-wave drive. Travel target24×gain×clamp(overall/.25)^1.2; route/easing/loaded bounds and silence/zero/reduced stop unchanged. No tempo detection or shared MI retuning.

VP02: high-mid contour rise uses scene curve1.15s/(s+.15),35ms eased attack,180ms initial peak and1.25s total travel/fade, shorter tail and brighter selected head. Low-mid320/750ms light and qualifier/rearm unchanged; no sustain retrigger or bass coupling.

VP03 adjusts only depth/material/horizon color distribution. Existing atmospheric2/4s easing (4/6s reduced), all hit envelopes and camera route/speed remain; near/mid/far separation adds no new motion.

Current Crimson walking override (owner2026-11-22): fixed24 units/second, independent of energy, profile, pause, silence, stale/disconnected source or Reactivity. No speed envelope or catch-up; keep existing50ms delta cap, logical distance/rebase/loaded-terrain guard. Reduced motion freezes travel and resuming uses the fixed speed without resetting distance. Prior Crimson audio-driven travel sections are historical; other worlds and all musical effect envelopes remain unchanged.

## Bloom BL06 — current mapping (supersedes legacy halo tables above)

Bloom now consumes calibrated MusicFeaturesV1 six-band energy/context/events, not legacy fast/flux envelopes. Preserve intrinsic aurora drift, gentle water and sparse downhill travel. Fixed sustained knee E/(E+.18) yields ~.19/.44/.70 for quiet/moderate/strong generated band energy. Sustained attack/release: low bands .4/.65s, remaining bands .12/.65s; reduced illumination .8/1.5s. Context intensity evolves at1.2/2s.

Low energy plus restrained context drives aurora illumination/expansion and slow bounded hero lift (≤.30 world units) and yaw (≤.08rad). High mids drive seam sustain and brief .22s qualified accents, including surrounding stone and matching lake glow. Rose/mint trail bodies follow low/high mids independently; presence/air add fine core highlights. Qualified local pulses use two fixed slots per lane, progress downhill at .45 path units/s and fade over1.2s. Low events create small bounded rings. Lake effects consume final scene outputs. No new objects or instrument/beat-grid claims.

An event must be fresh, unique within its session, compatible with its broad band and supported by at least .012 measured six-band rise near the actual attack time (±90ms). Onset strength uses a fixed .12 knee, weighted by rise/(rise+.04); do not normalize every event to1. Gain0 removes music response, source changes reset it, silence releases toward the approved luminous idle. Reduced motion holds authored hero pose and freezes clocks/impulses. Whole-scene musical choreography tuning remains BL07.

## Bloom BL07 — current choreography tuning

The fixed energy/onset calibration and seam sustain/attack mapping from BL06 are retained. Environmental context intensity now uses2.4s attack/3.8s release; brightness3/4s; activity.8/1.4s. These are scene envelopes over measured descriptors, not phrase/chorus recognition. Low-band aurora illumination can lead a build while longer environmental color/light follows smoothly.

Monolith lift/yaw targets keep the existing coefficients and bounds. An exact critically damped step follows those targets with.65s lift/.9s yaw tuning (omega=2/tuning), persistent velocity and small settling snap tolerance. No scale changes, overshoot beyond bounds or oscillatory beat-spinning. Gain0, new sessions and reduced motion clear velocities and return the authored pose. Trail musical speed gains are.035rose/.065mint above a shared.125cycles/s idle rate. Fresh low rings use that event's qualified amplitude instead of retaining a previous louder hit. Final pose/light still drives water. All other scene motion settings are preserved.

## Consolidated BL07 — current pose rules supersede musical lift above

Monolith rest center1.78 touches water−.02; playing target lifts.648 (18%height), continuous sinusoid±.108 (3%) with6s period and restrained yaw. Critically damped playback transitions approach98% over approximately4/5s ascent/descent. Quiet/stale musical features never stop base floating. Reduced motion smooths oscillation to zero while retaining transport transitions. Two fragments follow delayed suspension amounts with independent slower phases and orbital/rotational motion.

Pointer orbit bounds±2.5°yaw/±1.2°pitch, exponential.25s response; leave/blur returns neutral, reduced/coarse input disables interaction. Musical energy continues to drive independent aurora, low/high-mid trail bodies, presence/air secondary trails and high-mid beam. Base float ignores it. World position/reflection data update only through refs/uniforms.

## BL07 final perceptibility coefficients (2026-11-23)

Base monolith float/playback/parallax rules above remain unchanged. Fragment independent orbits now have±.14x/z,±.15vertical amplitude and±.38rad rotation with distinct1.05/1.45s phase denominators; delayed suspension/reduced gating and bounded .04mid-band impulses remain. Beam level is1+1.25high-mid sustain+1.9qualified high-mid accent, with active local stone spill. Mid-body and presence/air-detail pulses select separate route classes within existing slots; sustained band envelopes/event qualification remain unchanged. Low rings expand1.05ellipse units/s at horizontal aspect1.5, use.45/s exponential decay and a2.1–3s end taper. Intrinsic water animation and all other landscapes are preserved.

### Bloom physical lake (2026-11-24)

Post-BL08 water uses the existing reduced-aware628.3185s clock for four unequal GPU waves, continuous domain warp and small coherent C2 noise. Amplitudes.035/.018/.010/.006world yield measured ~.13world local peak-to-peak travel over6s; no uniform monolith motion or new musical detector. Existing qualified low ring age/strength now drive radial geometric/normal packets at1.575world units/s, width.45, max displacement coefficient.022, decay.45/s and2.1–3s terminal taper. Origin remains directly beneath the moving monolith on the world water plane. Reduced freezes the wave clock and suppresses impulses through the unchanged controller; existing playback float and pointer easing/gates are preserved. Approved neutral view is3°downward; no shared bass tilt.

## Bloom level bars (2026-11-28)

While playing, the seam's lit height = knee(0.6·max band + 0.4·mean of six bands) × Reactivity, rise 0.03 s, fall 0.25 s; above it the seam is a 12% groove. Peak cap holds 0.6 s, then falls 0.5/s. Bar mode eases in/out over 0.6 s; out of it the seam is fully lit. Crystals rise by up to 0.12 × monolith height: left with max(subBass, bass), right with max(presence, air), same envelopes, on top of their bob. Reduced motion: 0.8 s / 2.5 s envelopes, no cap, one third of the crystal travel.

## Bloom bass flash and rivers (2026-11-28)

Fresh low hit (not reduced, Reactivity > 0): kick = max(kick, min(1, 2·strength·Reactivity)), decaying with τ 0.3 s; flash follows kick with τ 0.04 s. Ranges: lit += (lit·0.9 + aurora·0.25)·flash·(0.75 + 0.25·max(n.y, 0)). Curtains and aurora light ×(1 + 0.4·flash). Rivers: level = knee(min(1, 2·max(lowMids, highMids)))·Reactivity, rise 0.15 s / fall 0.6 s; gain 1 + 2.5·level; halo width ×(1 + level), core ×(1 + 0.35·level); + 2·flash on the glow; mid-hit pulse ×3.5 (was 1.4), half-width 0.08 (was 0.06).

## Bloom monolith hover (2026-12-24)

One sine wave. Agitation = Reactivity × (0.2·sound + 0.8·energy + 0.6·charge + 0.8·storm), limited to 0–1 and eased twice (0.6 s each up; 1.2 s then 0.6 s down). Height = the calm ±0.06 units × (1 + 6·agitation), up to ±0.42. Speed = 1 + 2.4·agitation on the hover's own clock, so a full cycle goes from 9 s down to 2.6 s. The yaw sway and the 3% playback lift are unchanged. Silence, a paused float and Reactivity 0 keep the calm hover; reduced motion holds still.

## Crimson Horizon — the ground breaks apart (2026-12-27)

This replaces every older Crimson section in this file except the constant 24 m/s flight and the mouse movement. `story.ts` holds the timings.

| Music | What happens |
| --- | --- |
| Always | A straight flight at 24 m/s. The dark sun hovers by a quarter of a degree every 12 s |
| Bass | The sun swells by up to 20% and its rim brightens, as before |
| Low hits | Light runs along the cracks at 150 m/s towards the sun, and floating slabs dip as it passes. The constellations respond as before |
| Mids | Each hit lights the undersides of a third of the slabs, taking turns |
| Treble | Sparks rising off the ground flare |
| Build-up | The sky darkens, the cracks widen, and pebbles and then larger stones lift |
| Drop | Light races down the valley in about 1 s. The ground comes loose as it passes and the sun catches fire from its rim inward |
| Loud section | The ground stays open for at least 7 s after a drop |
| Quieter for 2.5 s, or 3 s without bass | The slabs sink back over about 5 s, the cracks cool and the sun goes dark |
| No drop | After 14 s of a loud section, and 35 s into the song, the ground opens slowly. It stays open up to 60 s, then rests at least 60 s |

Breaking the ground is meant to be rare. After it closes, a drop only opens it again after 60 s, or 30 s if a clear build led up to it. In the first 20 s a drop needs a clear build too. During the rest the sun still flares on drops, and builds only stir the ground a little. While the ground is open, more drops only keep it open, and light runs down the valley again at most every 30 s.

Pausing, silence and Reactivity 0 close the ground. In between, Reactivity scales how far everything opens.

Slabs on the flight path either stay low or hang at least 16 m up. The high ones only rise while they are at least 45 m ahead and only sink while at least 85 m ahead, so none crosses the view.

With reduced motion the flight stops, the ground stays whole and the mouse does nothing. Only the sun and its light follow the loudness, over several seconds.

## Lavender Peaks — the petals become a curtain (2026-12-28)

Replaces the night scene's responses. The rules live in `src/scenes/lavender-day/story.ts` and the petals' path in `petalsPath.ts`.

| Music | Landscape |
|---|---|
| Loudness | Up to 1,000 petals (480 at Low) ride the wind in loose ribbons, some past the sun. The clouds flow up to three times faster, and bands of wind roll over the lavender. Cloud shadows cross the mountain. In quiet music all of this goes on gently. |
| Kicks | A wave of wind crosses the lavender, at most every 0.42 s, and runs on through the clouds. The flying petals hop. The sun's halo, its beams and the curtain breathe. |
| Notes | A soft pink and gold glow inside the sea of clouds, at most every 0.15 s. Brighter sounds glow farther away. |
| Build-up | Warm light climbs the mountain from its foot to the summit, the sunbeams strengthen and the first petals lift. Stems lean back just before the drop. It also answers build-ups that cut the bass while the highs rise. |
| Big drop | A gust tears the petals loose. Three loose strands of them wind around each other over the clouds, reach the summit after about 3 s and open into a curtain over the sun by about 6 s. There they keep rising slowly through the silk, fade out and start again at its hem. |
| Song settles | The curtain hangs for 8 to 28 s, then fades and drifts down over 6 s. |
| Smaller drop | A gust and about 300 petals, at most every 6 s. |

- **Rare on purpose:** the big moment rests 60 s, or 30 s after a clear build-up. In the first 20 s of a song it needs a build-up.
- **Songs without a drop:** a long loud section brings a gentler version, after at least 35 s.
- **Always pale:** nothing turns to dusk. The curtain only tints the cloud tops and the snow.
- **Reduced motion:** the picture stays still. Only the light follows the song, over several seconds.

## Delirium — the planet in the water (2026-12-27)

The arc is the rim of a huge planet.

| Music | Response |
| --- | --- |
| Playing | The water shows a faint planet that the sky doesn't |
| Build-up, or 2.5 s without bass once the song has had some | The tide goes out and the wet sand shows the planet clearly |
| Drop | A glowing wave rolls in for 3.2 s while the planet appears in the sky and meteors shower down |
| Loud section | The planet stays |
| Quieter for 1.2 s | The planet fades back into the reflection, at the earliest 8 s after the drop |
| No drop | After 20 s of a loud section, and 45 s into the song, the planet rises slowly without a wave. It stays up to 45 s, then rests at least 45 s |

Waves come at most every 30 s, or every 60 s while a drop still holds the planet up. A drop in between still raises the planet or keeps it there. Pausing, silence and Reactivity 0 return the bay to rest. Reduced motion always shows the resting bay.

To keep flashing under the limit, the wave's fine foam varies between cyan and lilac of equal brightness, not between light and dark.

The arc, city, clouds, foam and meteors keep their earlier responses.

## Dead Air (2026-12-24)

| Music | On screen | In the room |
| --- | --- | --- |
| None for 1.7 s (0.4 s when paused) | Collapses to a line and a dot over 1.1 s, then static | Light falls, then returns as cold static |
| A song starts | Rolls and tunes in over 1.5 s | Takes the programme's colours |
| Bass and bass hits | The biggest thing in the programme (table below) | Light lifts by up to 30%, at most once every 0.34 s |
| Mids and mid hits | People, shapes and colours | — |
| Treble and treble hits | Small bright things | — |
| Build-up | Bands tear, snow rises, channels change every 3.6 s down to 0.9 s | — |
| Drop | Channel changes to a loud programme | The programme leaves the screen in its own way in 0.5 s and is back within 4.5 s, at most every 14 s |

| Programme | Bass | Mids | Treble | On a drop |
| --- | --- | --- | --- | --- |
| Commercial (Buy Buy Buy) | Can jumps | Sunburst turns, price pops | Bubbles | Thrown big over wall and floor |
| Rave (No Sleep TV) | Speaker rims punch, a jump crosses three rows in 90 ms, diamonds ripple | Laser fans alternate, the DJ leans and the smiley winks | Paired lights chase across the truss and glow sticks echo them | DJ raises an arm, confetti falls, lasers fan out of the glass |
| News (808 News) | Skyline and reporter bounce, headline changes every 12 hits | Reporter talks, eyebrows lift, searchlight brightens | Wind in the hair | Headlines run round the walls and floor |
| Arcade (Insert Coin) | Ship fires, ground glows | Invaders march and explode | Stars | Big blocks, and the ship takes off |
| Kaleidoscope (Eye Candy) | Pattern comes closer, centre brightens | Pattern folds, a ring passes on hits | Glass lights up | The mirrors go on across the room |
| DJ (Wax Museum) | Shoulders lead the nod, torso rocks on alternate beats, level ring bounces | Left hand and vinyl scratch together for 0.42 s on every fourth hit | Lens, ring and mixer bars | DJ points up, a record of light turns round the set |
| Shapes (Square Dance) | Disc swells, tiles turn | Tiles swap | Dots | One tile after another |
| Deep sea (The Deep End) | Jellyfish swim | Weed sways, light brightens | Plankton | The room is under water |
| Tunnel (No Exit) | Gates | Rails | Stars | Rings race outward |
| Rocks (Rock Music) | Ship fires, rocks swell | Engine burns | Stars, saucer lights | Lines fly past |
| Weather (Heavy Weather) | Storm | Pressure lines | Rain and lightning | Rain on the wall, rings on the floor |
| Cartoon (3 AM Club) | Moon | Scarf | Sparks on the wires | The sky opens sideways |
| Test card (Please Stand By) | Bars, sound line | Bars, two dials | Bars, two dials | Its bars run up the wall and out over the boards |

A header along the top names the channel. It opens tall on every change, shrinks to a strip after 3.5 seconds and stays. With reduced motion it is always the strip. Static has none.

The channel changes in one of four ways, in turn: static, rewind, smear and zoom, each at most 0.62 s. Build-ups always cut through static.

A programme stays 18 seconds and then waits for a bass hit, up to 23. A move between loud and calm parts can change it after 6 seconds. Reduced motion and Reactivity 0 leave the static and the channels as they are, with no response.
