# Decision log

Older entries name documents and evidence that were deleted on 2026-12-28. They remain in Git at `4319ecb`.

| ID | Decision | Why / status |
|---|---|---|
| D01 | Universal visualizer, not music streaming/player replacement | Owner approved pivot; supported consent-based inputs only. |
| D02 | Hybrid 2.5D/3D, one scene first | Reduce modeling, iteration and token cost. Approved direction. |
| D03 | Bloom: reflective lake, sparse ambient surrealism, halo example only | Owner approved direction; distinct future scenes. |
| D04 | Separate audio analysis and scene behavior | Shared signals without scene-coupled capture; proposed technical contract. |
| D05 | Validate real tab capture before installing 3D dependencies | Highest risk first; mandatory gate in handoff. |
| D06 | Vite/React/TS POC; no backend, streaming SDK or AI | Lightweight feasibility test; proposed stack, exact versions TBD. |
| D07 | Modular docs, four repo skills, Context7 + Playwright initially | Owner learning goal; selective loading and verification. |
| D08 | Explicit approval at task and feasibility gates | Prevent scope drift and long unbounded agent sessions. |

| D09 | 2026-11-16: npm + official create-vite 9.3.4 react-ts template for P01; retain template Oxlint and enable strict TS | Approved P01 scope; use template tooling rather than introduce a separate lint stack. Installed versions recorded in PROGRESS and lockfile; later dependencies remain deferred. |

| D10 | 2026-11-16: P02a owns capture lifecycle only; use Node built-in tests and generated local tone fixture | No analyser/output graph until P02b. Request generation guards stop late streams; any audio/video track ending tears down the whole capture. Mock evidence remains separate from real picker and audible playback acceptance. |

| D11 | 2026-11-16: P02b uses FFT 2048, peak linear band amplitude above -80 dB, normalized against 0.1 and clamped; elapsed-time smoothing | Predictable narrow-tone tests without band-width dilution; visual tuning, not loudness. Stable signal/buffers and imperative spectrum, 5 Hz UI; separate capture/analysis lifecycle and no analyser destination. README records band boundaries and constants. |

| D12 | 2026-11-16: P02c creates one fresh audio element/object URL per selection, one reusable media-source node for Play/Pause/replay, and one analyser output route for local audio | Prevent duplicate playback and invalid repeated node attachment. Selection does not autoplay; source switch/disconnect revokes URLs and closes graph. Existing tab capture stays analysis-only. Local isPlaying reflects playback state, while tab activity uses a signal threshold. |

| D13 | 2026-11-16: owner approved G1 and P03a after tab/local manual passes on Arch Linux / Brave 1.98.63 | Enables static 3D work; records actual reference browser rather than inferring a separate Chrome test. No permission for later milestones. |
| D14 | 2026-11-16: P03a uses procedural shapes, an orthographic camera, demand rendering, capped DPR and a static analytic reflection | Keeps authored composition and readable reflection without model/image dependencies, postprocessing or reflection render targets. Visual approval pending; motion and audio mappings deferred. |

| D15 | 2026-11-16: P03b uses bounded sinusoidal halo drift and slow lake phase motion; reduced preference freezes current scene with demand rendering | Preserves composition and shared halo/reflection offsets, avoids new effects/dependencies, caps resumed frame deltas, and keeps frame data in refs/uniforms. Audio remains deferred to P04. |

| D16 | 2026-11-16: increase P03b halo drift range/speed and lake ripple visibility after owner found the original motion nearly imperceptible | Bounded adjustment within approved ambient-motion task; fixed camera/composition and static reduced-motion behavior retained. Original change approved, tuned motion review pending. |

| D17 | 2026-11-16: P04 passes stable AudioSignal to Bloom, uses bounded scene-only gain/smoothing, and one Reactivity control | Makes permitted fixture levels visible while leaving audio normalization/volume and capture lifecycle independent. Reduced mode permits only slow glow and thus uses continuous rendering; zero Reactivity preserves ambient exactly. No new scene effects/dependencies. |

| D18 | 2026-11-16: bounded P04 bass correction after weak-response feedback: faster bass envelopes, stronger scale/ripple mapping and soft-knee visual gain | Generated 30–200 Hz detection passed. Original scene curve clipped at ~0.39 and successive slow envelopes weakened hit timing; revised mapping keeps dynamics and shorter release separates hits. Capture/output graph unchanged; owner native-source retest pending. |

| D19 | 2026-11-16: P04 quiet/loud contrast uses a linear-magnitude soft knee (gain 12 bass / 6 other), with halo scale up to 1.20 | Owner requested clearer quiet/loud separation. Removes square-root lifting of low levels, retains ordinary bass visibility and expands loud-hit headroom. Generated-level contrast test passed; owner source review pending. Sample/update rate and audio volume unchanged. |

| D20 | 2026-11-16: owner requested higher sample rate; request 96 kHz analysis and expose actual context rate, FFT size and unsupported-rate fallback | FFT 4096 at 96k preserves prior bass resolution/window length; source/capture rate is not forced higher. Generated browser tests passed native 96k, 48k-stream resampling and simulated unsupported fallback. Owner Brave playback/performance retest pending. |

| D21 | 2026-11-16: P05 evaluates unchanged visuals using manual 5 s warm-up / 30 s frame-cadence runs and environment metadata; invalidate changed/hidden scenarios | Distinguishes software automation from owner GPU results and avoids frame-delta clipping in metrics. Code/Electron owner results are retained under their actual environment; direct Brave result and G2 approval remain pending. No new dependencies or quality mode. |

| D22 | 2026-11-16: focused P05 halo correction after shared-tab feedback: bass-only size, tangential mid drift, one bass envelope and stronger quiet/loud contrast | Removes non-bass apparent expansion and second bass smoothing. Generated quiet/loud pulse fixture supports a native timing comparison. Capture graph remains unchanged; native sync is not claimed fixed before owner retest. |

| D23 | 2026-11-16: owner approved bounded feature refinement after ECHO/GLASS audit: integrated spectral power, fixed per-band sensitivities, independent fast/slow/transient/atmosphere signals, direct scene mappings | Audit found double-smoothed mids/treble and single-bin peak aggregation. Preserve adapters, 96 kHz/FFT window, graph, artistic bounds and one Reactivity control. No beat classifier, extra analyser, AudioWorklet, dependency or landscape redesign. Native/manual acceptance pending. |

| D24 | 2026-11-16: owner approved parallel positive spectral flux, distinct spatial mappings and isolated visual debug after separation audit | Retain accepted energy/atmosphere, graph, adapters, FFT/rate and cutoffs. Use bin-first L2 positive differences with independent references and leaky accumulation; compare L1 in tests. Combined accents take max rather than sum. Bass owns size, mids fragment translation/local rotation, treble selected emission. Debug affects rendering and invalidates non-default benchmarks. No beat classifier, dependency, rolling AGC or media persistence. Automated checks passed; owner perceptual acceptance pending. |

| D25 | 2026-11-16: owner approved M01 source-and-controls interface | Present tab/file selection and playback status in a responsive bar below Bloom; group Disconnect, local-only playback/volume and Reactivity. Collapse optional diagnostics/debug/performance together. Lift ordinary settings to App; preserve adapters and all audio/motion processing. No dependency, landscape redesign, fullscreen or graphics-quality feature. Keyboard and headless functional checks passed; owner interface/native review pending. |

| D26 | 2026-11-16: owner approved M02 native Fullscreen API controls for Bloom plus the audio bar | Use the existing experience container; sync state from fullscreenchange rather than optimistic clicks. Keep native Escape behavior, usable keyboard focus, unavailable/rejection feedback and short-screen scrolling. Diagnostics stay outside and require exit. Invalidate active benchmarks on transitions. No audio/motion changes or dependencies. Real headless enter/exit and playback continuity passed; owner subsequently confirmed native Escape/audible continuity with "it works". M02 accepted. |

| D27 | 2026-11-16: owner approved M03 Standard/Low graphics-quality control | Preserve default DPR range 1..1.5; Low fixes render DPR at 0.75 to reduce pixels even on 1× displays. Keep Canvas/audio alive, all geometry/motion/shaders unchanged, and setting in memory. Include preset plus actual DPR in results and invalidate changed runs. Browser resolution/continuity/fullscreen checks and real software result metadata passed; owner confirmed normal/fullscreen switching and audio continuity with "it works". M03 accepted. No adaptive quality, persistence, dependency or hardware FPS claim. |

| D28 | 2026-11-16: owner approved M04 bounded accessibility/release-readiness review | Fresh locked install and committed build passed in an isolated archive of 130a99e. Fix only reproduced Cancel/Disconnect focus loss and stale Diagnostics page title; preserve audio/motion/adapters. Record software-browser evidence separately from native owner acceptance and unverified screen-reader/platform coverage. Recommend limited desktop-preview deployment planning, with no hosting/deployment performed or authorized. Owner M04 review pending. |

| D29 | 2026-11-16: owner approved revised M05 portfolio interface: full-viewport Bloom, only ECHO and scene name outside one compact chooser, no developer access | Bloom summary toggles a native disclosure; all audio, settings and fullscreen controls stay inside, with internal scrolling, keyboard/outside dismissal and focus restoration. Remove public diagnostics/debug/benchmarks and runtime probe imports; retain historical utilities/tests unmounted rather than rewrite the engine. Preserve accepted default response, geometry, privacy and adapters. Software browser checks passed; owner visually accepted the layout ("looks great, exactly what i wanted"). Native release checks remain separate. No publishing or dependency. |
| D30 | 2026-11-16: owner approved a bounded halo-versus-camera bass motion experiment | Compare baseline, halo and camera using one damped response to rising bass, with 1.5° halo and 0.25° camera limits. Select the variant at Vite startup, without public controls; preserve audio processing and reduced-motion behavior. Halo reflection follows the halo rotation. Automated checks passed; rendered motion and owner aesthetic acceptance remain pending. |
| D31 | 2026-11-16: owner requested stronger bass tilt, simultaneous halo and camera motion, and player controls | Raise limits to 5° halo / 1° camera, make `both` the default comparison, and place local Play/Pause/Replay plus volume on the scene after file selection. Shared-tab playback stays at its source; chooser still owns source and scene settings. Automated checks passed; browser motion and player-flow acceptance remain pending. |
| D32 | 2026-11-16: owner approved Lavender Peaks as the first new landscape, initially a static selectable preview | Preserve Bloom as default and its audio mapping. Use the owner-added misty mountain JPEG for composition only, with procedural shapes and no runtime asset or unverified licensing. Keep audio controllers mounted across scene switches; preview status and inactive Reactivity state set clear expectations. Other references and reactive behavior await separate tasks. |

## Open decisions

2026-11-16: owner requested removal of mouse-driven movement. Remove pointer tracking and transforms; retain the larger halo and existing ambient/audio motion. This supersedes the earlier mouse-interaction choice.

2026-11-16: owner requested a much more pronounced bass back-and-forth. Increase halo rotation limit to 24° and use a separate spring with damping 8/s; retain the camera’s original 16/s spring to avoid also amplifying camera rebound. Synthetic motion checks passed; perceptual acceptance pending.

2026-11-16: owner requested stronger halo bass tilt after the larger-prop refinement. Raise its limit from 5° to 12° while retaining spring timing and existing camera/mouse response. Visual acceptance pending.

2026-11-16: owner requested a larger prop and mouse interaction. Increase halo base scale to 1.25, raise its center, widen narrow-screen framing and keep the analytic reflection aligned. Use a bounded mouse pull/roll with smooth return, independent of audio Reactivity and suppressed by reduced motion. No new dependency or audio behavior. Automated checks passed; visual acceptance pending.






2026-11-16 earlier owner direction: stop iterative audio/motion tuning and move forward. Retain implemented separation work, defer remaining chopped-motion feedback as a known limitation, and do not implement the proposed additional motion pass. The later explicit approval of D30 supersedes this only for the bounded comparison; it does not fabricate perceptual acceptance or a production-readiness result.
Exact reflection technique, asset source, browser/OS coverage beyond reference Chrome, final UI, production framework, precise frequency normalization and performance targets after measurement. Do not treat open decisions as blockers before their relevant tasks. Record new decisions with ID/date, alternatives, rationale, status and affected docs; do not silently rewrite earlier choices.

## D33 — Lavender Peaks depth motion — 2026-11-16

Owner approved continuous sideways drift with front/treble, middle/midrange and back/bass. Use the existing fast energy bands to drive rightward speed, with 120/300 ms acceleration/deceleration and periodic geometry for endless travel. Speed, rather than position, follows energy so sustained sound keeps layers travelling. Freeze in place for zero Reactivity/reduced motion. Owner musical/visual acceptance remains pending; no new analysis, effect or dependency.

2026-11-16: owner requested faster Lavender Peaks mountain travel. Double all three speed limits to back/middle/front 0.5/0.8/1.2 world units/s, preserving relative speeds and acceleration/deceleration. Perceptual review pending.

## D34 — six bands for six mountains — 2026-11-16

Owner approved assigning one independent frequency band to each ridge, low to high from back to front. Extend the stable AudioSignal with six independently normalized energy values using the existing FFT, preserving Bloom's original features. Keep faster travel limits as two ridges each at 0.5/0.8/1.2 world units/s. Fixed per-band sensitivity is provisional, with a modest presence/air boost. This is frequency separation, not instrument separation; FFT leakage near boundaries remains possible.

2026-11-16: fix owner-reported flat terrain during travel by filling sparse intervals with periodic lower peaks. Seam continuity alone was insufficient: each repeating section must retain broad mountain variation across its full width. Existing hero peaks, motion and six-band mapping retained.

## D35 — shared camera roll, Lavender Peaks opt-out — 2026-11-16

Owner requested universal camera tilt, then explicitly removed it from Lavender Peaks before the task finished. Introduce a shared LandscapeCanvas with default-on camera roll for Bloom/future landscapes and a scene opt-out. Lavender Peaks sets that opt-out. Move generic spring math to engine, preserve Bloom's original camera response and halo spring, and reset shared roll on disable/unmount. No visitor setting or audio change.

2026-11-16: owner clarified that the original large mountain pattern must repeat, rather than transition into added small hills. Remove the continuation-hill generator and shorten the repeat from 40 to 24 world units, covering the authored peaks without a long filler interval. Keep independent ridge motion and periodic joins. This supersedes the earlier filler decision.

2026-11-16: owner requested a faint fixed sun hidden behind Lavender Peaks’ first large mountain. Draw it procedurally within the existing sky shader so opaque ridge depth provides occlusion. No texture, glow postprocessing or new audio mapping is needed.

2026-11-16: owner requested slower distant Lavender Peaks layers. Replace paired speed caps with six distinct increasing limits from background to foreground: 0.15/0.25/0.45/0.65/0.9/1.2 world units/s. Preserve independent audio energy, smoothing and foreground maximum.

## D36 — Crimson Horizon composition preview — 2026-11-16

Owner selected the dark sun valley reference, named it Crimson Horizon and approved static artwork first with shared tilt retained. Add original procedural sun/terrain/facets, four depth layers, a black/pink/crimson palette and an in-memory chooser entry. Reference rights remain unverified, so its JPEG is not used at runtime. Scene-specific animation/audio mapping waits for owner composition review. Existing audio source/controllers remain in App across scene switches.

## D37 — full 3D Crimson Horizon and gentle mouse viewpoint — 2026-11-16

Owner requested 3D terrain and mouse-following camera, selected a gentle viewpoint shift with smooth return, and asked to match the dark sun valley reference. Replace C01's flat silhouette/facet layers with solid procedural triangulated terrain and a spherical sun; use a perspective camera and bounded local pointer response. Preserve shared bass roll by updating the base camera before the shared effect. Camera configuration becomes an optional LandscapeCanvas capability, keeping other scenes' defaults. No new dependency, texture, source integration or scene-specific audio mapping.

2026-11-16: owner requested Lavender Peaks sun pulsation on bass. Add a bounded shader uniform driven by existing bass energy/accent features and scene-only 40/220 ms smoothing. Scale size and local contrast without moving the sun or adding global exposure flashes. Honor Reactivity and reduced motion; retain terrain depth masking.

## D38 — quieter terrain and stronger sun hierarchy — 2026-11-16

Owner found Crimson Horizon's jagged floor flat and distracting. Replace fine terrain serrations/per-face color variation with broad ridges/folds and smooth vertex normals, keeping the solid 3D geometry. Suppress low-ground accents, reveal raised mountain volume with cool fill, and enlarge the sun ~16% in radius. Preserve pointer and bass camera effects. This revises the initial faceted art treatment based on owner feedback.

## D39 — ridged 3D art composition before audio — 2026-11-16

Owner rejected both the smooth terrain appearance and a proposed 2.5D replacement. Approved full 3D with ridged multifractal noise, asymmetric wide-valley shaping and custom near-black/crimson directional material. Keep mouse perspective movement; opt Crimson out of bass tilt during the art gate. Use original deterministic CPU noise (four octaves, separate bank seeds 3157/9283) and shader ridge-mask attributes without dependencies. One finite terrain region is sufficient for the existing bounded camera; continuous travel/chunks are deferred. The static composition is subject to owner reference approval, not an automated aesthetics gate.

## D40 — music-driven endless Crimson Horizon — 2026-11-16

Owner explicitly requested and approved forward travel, band-count sun brightness, more visible terrain and a nightshade sky. This advances beyond D39's static restriction while preserving the true 3D reference target; it does not imply C03 aesthetic approval. Use four worker-generated world-sampled chunks with matching normals/masks and local rendering rebases. Bound the pool, dispose retired geometry and stop safely when generation is late. No new dependency or media processing.

Separate music energy (speed) from active-band count (sun), using existing six bands with hysteresis. Stop immediately on pause/stale input, ease out connected silence, preserve mouse movement while idle, and keep the sun at a fixed horizon distance. Reactivity scales travel/brightness; reduced motion freezes the camera with slower brightness changes. Reentry resets travel. Brighter charcoal and blue-purple nightshade improve readability while retaining selective crimson highlights.

## D41 — visible idle sun and wider travel range — 2026-11-16

Owner found the stopped sun invisible and requested greater slow/fast speed separation. Retain 5.5% of the full sun color at idle, independent of audio activity, while preserving the existing brightness response. Replace the linear 0.5–4 speed range with 0.2 + 7.8 × RMS-energy^1.7 (scaled by Reactivity). Quiet passages remain slow while strong full-spectrum passages can reach 8 world units/s. Existing smoothing, stop behavior and streamed-terrain safety limit remain.

## D42 — shared Lavender Peaks mountain motion — 2026-11-16

Owner removed the individual sound-layer assignments, requesting all mountains move together while preserving speed hierarchy. Use existing overall music intensity for every ridge; keep far-to-near speed limits 0.15/0.25/0.45/0.65/0.9/1.2 and shared acceleration/release timing. Preserve terrain looping, level camera and bass sun pulse. Keep six-band audio analysis for Crimson Horizon; remove only Lavender's per-mountain mapping.

## D43 — shared high/low-frequency Lavender speed — 2026-11-16

Owner requested speed follow whether the song plays high or low. Interpret high notes as faster and low notes as slower, preserving shared motion and depth hierarchy. Use the power-weighted balance of existing normalized six-band levels to scale shared intensity between 25% and 100%. This provides a bounded spectral-brightness approximation without pitch detection, new analysis, or separate mountain mappings. Keep existing smoothing, maximum speeds, silence/freeze behavior and bass sun pulse.

## D44 — Crimson sun pulse on strong bass — 2026-11-16

Interpret the owner's “high bass” as strong bass hits. Reuse broad fast bass to gate existing transient/flux accents, with 40/220 ms pulse smoothing. Add bounded sun/glow scale and brightness modulation independently of the active-band-count brightness. Keep idle visibility and forward travel unchanged; reduced motion/zero Reactivity disable the pulse. No new audio analysis, artificial beat oscillator or dependency.

## D45 — faster Crimson travel — 2026-11-16

Owner requested increased movement speed after the Crimson sun refinement. Double forward travel across the energy curve (0.4–16 world units/s at full Reactivity), preserving the energy exponent, easing, stop/freeze behavior and streamed-terrain safety. Sun pulse and other landscapes remain unchanged.

## D46 — partial Lavender sun at initial load — 2026-11-16

Owner requested a smaller first large mountain so the sun starts partially revealed. Reduce that peak's amplitude from 4.8 to 3.7, keeping width, base, sun and all other terrain unchanged. Original repeating pattern carries the same revised peak on subsequent loops.

## D47 — brighter Crimson terrain independent of playback — 2026-11-16

Owner found Crimson too dark after previous tuning. Lift linear terrain base from (0.0065,0.0085,0.014) to (0.02,0.022,0.034), strengthen stepped directional shading, add normal-based cool sky fill, and raise idle crest strength from 55% to 75% of its full level. Change terrain material only, preserving sky/sun behavior, geometry, motion and other landscapes.

## D48 — correct gray terrain wash — 2026-11-16

Owner rejected D47's gray appearance. Replace its cool base/fill with burgundy-tinted dark terrain and warm directional shading; increase selected crimson highlight strength. Retain readability through hue/contrast while preserving nightshade sky and sun. Only terrain shader colors change.

## Nocturne N01 — 2026-11-16

Use the existing LandscapeCanvas perspective option with cameraTilt disabled and demand rendering for the stationary blockout. Procedural box geometry and neutral rough materials establish proportions without dependencies. Owner selected dim neutral review fill; colored fixtures, reflections, atmosphere and audio mappings wait for their own phases. Shared audio controllers remain in App; disable only Nocturne’s Reactivity input and preserve its stored value.

## Nocturne pointer camera — 2026-11-16

Owner approved matching Crimson's mouse camera. Reuse its existing pure cameraMotion helper without changing Crimson; keep Nocturne geometry/framing/Z and audio behavior intact. Use continuous rendering for eased movement, reset target on leave/blur and center under reduced motion. This supersedes the N01 demand-rendering/fixed-pointer choice.

## Nocturne subtle parallax — 2026-11-16

Owner rejected the full Crimson world-space range as too strong. Nearby alley walls amplify perceived motion; multiply only Nocturne's final displacement by 0.25 while retaining the existing smoothing helper and view target.

## Nocturne N02 static detail — 2026-11-16

Batch repeated box details into six instanced finish groups with explicit bounds after matrix updates, per Three r186 documentation. Model door recesses with projecting jambs around inset leaves rather than boolean cuts or a new dependency. Use non-emissive fixture/glass surfaces for this gate; reserve lighting assignments and manual isolation for N03. Pipes/cables use low-segment cylinder/tube geometry; no texture/image assets.

## Nocturne N03 — 2026-11-16

Owner approved independent manual lighting before reflections/audio. Split instanced emitter finishes into magenta, cyan and violet, sharing each level with two corresponding bounded point lights. Keep all lights mounted at zero intensity when disabled to avoid shader light-count recompilation while adjusting controls. Use the existing renderer/materials without dependencies; no bloom needed for this lighting gate. Store manual levels in App for scene-switch retention, expose controls only inside Nocturne's chooser, default all-on. Lighting exposed a panel/vent overlap; relocated/shortened the six small panels within this phase.

## Nocturne N04 shared planar reflection — 2026-11-17

Owner approved N04. Use the installed Three r186 Reflector addon: unlike Bloom’s authored halo approximation, the planar target captures Nocturne’s many active emitters, architecture and camera without per-source reflection authoring. Use one target for all procedural wet patches; cap resolution by quality, disable target MSAA, and dispose resources on unmount. This costs an additional scene render and is not a hardware-performance claim.

Prefer a small wet-surface sample filter, distance Fog and a gate-local additive halo over a new full-screen postprocessing pipeline/dependency. During manual review, gate/haze follow the active color levels so isolated group captures remain color-isolated and all-off has no residual colored illumination. Their eventual overall-intensity audio mapping remains N05. Preserve subtle pointer movement and all earlier scenes.

## Nocturne industrial wall finish — 2026-11-17

Owner rejected the uniform fully rough building material as clay-like and approved a focused surface pass. Generate deterministic procedural color and packed bump/roughness maps for metal and concrete (four shared 512×512 RGBA textures total). Map box UVs to world metres to avoid stretching seams on tall buildings. Native standard materials supply local highlights without shader injection, external assets or dependencies; dispose shared maps on scene exit. Building masses retain their existing positions/sizes, and lighting/reflection/camera behavior stays as approved.

## Nocturne N05 — existing audio contract and manual comparison — 2026-11-17

Owner approved N05 after the industrial material correction. Keep the existing analyser ranges and features; add scene-local bounded level/accent mapping and independently smoothed lights. Use updatedAt/isPlaying to release stale/stopped input. Audio becomes the default mode; keep manual values and mode in App across scene switches. Bind renderer targets once and mutate them before the reflected render, following Fiber v9.8.2 negative-priority useFrame guidance. Do not update React state per frame.

Full 1440×810 headless software rendering exceeded the 250 ms stale window (~342 ms signal age observed), suppressing a live generated bass input. Verified the actual analyser-to-emissive path instead at 720×405 Low, without loosening the stale guard or changing the audio engine. N06 must evaluate target hardware/frame cadence and whether an adjusted freshness strategy is needed for very slow devices; current browser functional evidence is not desktop-performance evidence.

## Nocturne attack flashes — 2026-11-17

Owner rejected gradual group lighting. Replace normal-mode brightness envelopes with bounded onset-triggered, fixed-peak flashes (110/90/70 ms) and sharp cutoff. Reuse existing per-band fast/transient/flux values, with a short retrigger interval and hysteresis to avoid repeated flicker from a held accent. Preserve independent smooth atmosphere and a gradual reduced-motion alternative. The scene-local response owns flash timers outside React state; renderer/reflection wiring and audio processing are unchanged.

## Nocturne flash pacing and silent readability — 2026-11-17

Owner found flashes too fast and silence too dark. Lengthen holds and enforce a 650 ms per-group retrigger interval; discard skipped attacks instead of delaying them to the end of the interval. Raise the existing neutral fill lights for idle readability without introducing permanent colored emission or altering the audio engine. Preserve the immediate flash shape and industrial surface treatment.

## Nocturne quick smooth lighting — 2026-11-17

Owner clarified the intended response: smooth illumination with a quicker onset than the first integration. Replace the flash state machine with the original continuous level/accent mapping at faster 25/35/20 ms attack constants and 180/220/140 ms release constants. Preserve reduced motion, smooth overall atmosphere, manual isolation and the brighter idle fill. Tests compare first-frame output against the original envelopes while requiring an intermediate value below full brightness and sustained illumination without timer cutoff.

## Nocturne N06 verification — 2026-11-17

Retain the accepted implementation: automated integration and NVIDIA-accelerated headless cadence checks passed without source changes, including zero stale frames on measured hardware playback. Keep software SwiftShader evidence and compositor-paused native-window trials separate from valid GPU measurements; do not relax freshness guards to accommodate those test environments. Owner/native release checks remain explicit in NOCTURNE_N06.md. No speculative rendering optimization or public diagnostic mode is justified by these results.

## MI01 separate synthetic audio lab — 2026-11-17

Owner selected a separate development entry and synthetic fixtures only, then approved the MI01 implementation plan. Keep App/public diagnostics removed as previously decided; do not restore a debug query mode. Vite's default production entry excludes audio-lab.html; DEV guards eliminate the optional analysis observer and its numeric helper. The observer uses separate reusable diagnostic storage, cannot expose buffers/nodes, and never changes AudioSignal or legacy calculations. Live fixtures use the existing local-file adapter; offline cadence replay calls existing feature functions and has a parity check against live orchestration.

Use native offline analyser readings with recorded quantized audio times to compare a common timeline at 30/60/120 updates/s. RMS/dBFS is a measurement proxy, not perceptual loudness. Threshold excursions are diagnostic observations, not new onset events. Keep fixture gain, playback volume, spectral magnitude and normalized visual values distinct. Numeric exports contain synthetic aggregate results only; no media/FFT/history exports or live-source inspection. Record baseline anomalies without correcting normalization, flux, scenes or frequency boundaries. Owner acceptance and separately approved MI02/MI03 tolerances precede algorithm changes; see MI01_BASELINE.md.

## MI01 live tab diagnostic follow-up — 2026-11-18

Owner explicitly requested tab capture inside the development lab and approved its bounded plan. This supersedes MI01's initial synthetic-only **input** decision for live tab measurements; synthetic baseline generation/export stays unchanged. Reuse existing adapters behind a small lab-only source coordinator. Keep one active source, native picker activation, pending cancellation/late-stream release, track-ended cleanup and pagehide disposal. Never route captured sound to a second destination. Add Resume analysis for suspended tab contexts; fixture volume/pause do not control the shared source.

Live RMS/features and a bounded numeric graph may be displayed transiently; do not persist/export captured media or live measurements, inspect video, collect source titles/URLs or include live diagnostics in synthetic reports. Disable exports while tab capture is pending/active and guard handlers. Automation uses generated audio and a mocked capture API; no claim that it verifies native permissions, audible playback or musical response. Owner manual review remains separate. Preserve existing MI01 work, audio algorithms and all scene behavior; MI02 still needs its own approved plan.

## MI02a fixed development energy candidates — 2026-11-18

Owner approved ±1 dB steady calibration, monotonic −36…−6 peak dBFS response, ≥0.15 separation from −12 to −6 dBFS, exact clean-silence zero, noise ≤0.005, finite/reset/source/privacy behaviour. Keep these targets fixed while measuring. Compensate AnalyserNode's specified Blackman mean-square (0.3046) and one-sided 1/N-scaled FFT power to estimate stationary band RMS. Sum integrated power without dividing by band width or bin count; retain the actual ranges. Do not mistake full-tone RMS for each partial region at a boundary. The dev estimator reads finite bins without inheriting the legacy −80 dB floor; production retains its existing formula/floor.

Compare linear min(1,rms/0.5) and soft rms/(0.5+rms), both with a fixed reference chosen before measurements. No AGC, band boost or speculative gate. A numeric result is a scene-independent candidate, not a new production feature contract or default. Linear meets the approved synthetic targets; the soft knee's minimum contrast 0.149779 fails 0.15 and remains marked FAIL without post-result retuning. Its marginal failure and browser variability are evidence for review, not grounds to round into a pass. Leave production normalization, onset/flux, capture adapters, scene mappings and automatic defaults unchanged. See MI02A_ENERGY.md for reproducibility, limits and the required owner checkpoint.

## MI02a owner checkpoint — 2026-11-18

Owner feedback “looks like it passed” after testing accepts the lab-comparison checkpoint for continuation. Retain linear as the candidate without changing production; keep the soft-knee contrast failure visible and the original thresholds unchanged. No specific native/audio/music/hardware evidence was supplied, and no full MI02 or feature-quality gate is inferred. Scope remaining range/noise/adaptation evaluation separately before onset work; avoid introducing AGC or a gate merely because it appears in the roadmap.

## MI02b bounded shared-gain experiment — 2026-11-18

Owner approved lab-only fixed versus adaptive comparison and safeguards before implementation. Use one shared 1…2× gain, reset/start at unity, hold 2 s, then 5 s gain-rise/300 ms reduction time constants. Below −50 dBFS measured time-domain RMS, desired gain returns to unity without gating the signal. The measured broadband tracker uses 300 ms attack/5 s release and desired target RMS 0.25; these defaults were stated in code/commentary before results. Use elapsed analysis time and existing source/inactivity/discontinuity resets; never alter audio playback, AudioSignal or per-scene mappings.

The range matrix meets its approved safeguards, including no additional clipping after the 1 s loud-step grace. Record the allowed early clipping (up to 0.449887 s), hit-related gain movement (0.053004×) and history-dependent quiet boost rather than treating guardrail pass as a reason to enable AGC. Retain fixed linear as the recommended candidate; no new noise gate or production adaptive default is justified by this experiment. Silence/noise checks wait until the known previous FFT window plus one render quantum clears; full-section means still retain transition tails. Preserve MI02a thresholds and its soft-knee rejection. MI02B_RANGE.md has evidence and the required owner checkpoint before MI03.

## MI02b owner checkpoint — 2026-11-18

Owner feedback “it passed” accepts the range/noise lab checkpoint for continuation. Fixed linear remains the preferred candidate; adaptive scaling stays an experiment with the measured early saturation/gain movement, and soft knee retains its failed contrast result. No production mapping/default changes or broader musical/hardware claims follow. Plan MI03 event-quality criteria separately before implementation, preserving legacy energy/accent behavior and existing adapters.

## Crimson-first animation refinement direction — 2026-11-18

Owner chose expressive/controlled expansion, Crimson Horizon as pilot, subtle terrain deformation, and musical/playback transitions rather than landscape-switching transitions, then requested the staged plan's implementation. Record the direction in ANIMATION_REFINEMENT.md: preserve current valley/palette/camera/streaming; first refine movement/local shaders, review, then consider coherent bank displacement capped initially at 0.08 world units with continuous seams/rebasing/normals/bounds. Sun/glow start with existing 8%/12% scale caps. Fixed energy remains the preferred candidate; new events/context must pass feature-quality review before they drive scenes. Do not revert Lavender's accepted shared travel or Nocturne's smooth lights/static architecture.

The first concrete deliverable is the MI03 detector scope and quantitative event criteria, recorded in MI03_PLAN.md. Current flux/transient are continuous envelopes; the baseline includes a release-induced bass flux response, so an event detector needs its own release/leakage/reset tests. Follow the roadmap's explicit pre-implementation numerical-criteria approval checkpoint. Proposed detector constants are engineering hypotheses, not measured or owner-accepted MI03 behavior. No event/scene implementation or production default was changed at this documentation checkpoint.

## MI03 initial implementation and failed quality gate — 2026-11-18

Owner authorized the bounded MI03 detector/criteria with “go ahead” after clarifying they elaborate the existing roadmap. Keep events lab-only alongside unmodified AudioSignal/legacy features. Use the approved per-bin novelty, robust prior history, peak confirmation, RMS/rise/share/fall guards, spacing/hysteresis and proportional strength; record peak/emission clocks separately and never backdate to labels. DEV-only seek/seeked handling resets diagnostics, waits for the old FFT window to clear and primes without changing legacy playback/adapters. Event/history buffers are bounded and live data is not exported.

The first complete run detects every labeled core attack but emits 29 extra mid events near bass-burst releases. Numerical FAIL is retained despite clean timing, strength, silence and stress results. Do not retune thresholds, drop failing phases/rates, hide errors in aggregate accuracy, or continue to MI04/scene migration. MI03_RESULTS.md identifies candidate-vs-confirmation release attribution and proposes one separately approved correction using confirmation fall and the band's low share of peak energy. No fix or new phase is self-authorized.
## MI03 confirmation release attribution — 2026-11-18

Owner approved the focused correction after the initial 29-extra failure. Use the already-awaited confirmation's existing falling-energy test plus saved peak band-power share below the existing 5% bound. No extra lookahead, parameter retuning, criterion waiver or backend change. The unchanged core matrix now passes; preserve initial and corrected evidence separately. Native diagnostic unequal mixtures confirm weak attacks under a declining dominant source can still be missed; core PASS does not mean universal musical accuracy or authorize MI04/production/scene promotion. See MI03_CORRECTION.md for measured results and review checkpoint.

## MI03 lab checkpoint accepted — 2026-11-18

Owner's “looks good” accepts the corrected lab checkpoint for continuation while retaining the failed initial baseline and unequal-mixture limitations. No specific test conditions were supplied; do not infer further native/song/hardware validation. Next is a bounded MI04 plan; implementation and later feature/scene gates remain separate.

## MI04 context proposal — 2026-11-20

Resume at planning after accepted MI03. Propose reusing the existing lab RMS/FFT/events for slow intensity, power-centroid brightness and a four-second accepted-event strength rate. Keep fixed calibration and MI03 unchanged; activity inherits missed-event limitations. Explicit numerical defaults/criteria in MI04_PLAN.md await approval, not implicit production adoption. Preserve original roadmap/G1 and scene gates; no new backend/dependency or scene-specific context logic.

## MI04 initial context and failed cadence gate — 2026-11-20

Owner approved the lab context scope/defaults/criteria. Implement them unchanged on existing energy/FFT/events, with fixed-capacity timestamped event storage and source-independent lifecycle. Native intensity/brightness and independent context math pass; retain 30 failed activity cadence comparisons rather than relaxing 0.05 or changing activity to ignore strengths. Expanded frequency transitions reveal missed onsets and other cases reveal differing strengths, despite MI03's original core/stress remaining green. Propose one separately approved DEV attack-window follow-up, initially 40 ms, qualifying contribution/strength at observed band-RMS maximum; retain numeric/latency gates and measure added emission delay. No automatic correction, production promotion, G1 or scene migration. See MI04_RESULTS.md.
## MI04 approved 40 ms onset observation — 2026-11-20

Owner approved the bounded onset-window follow-up. Pre-change generated candidate traces confirmed early sampled strength and falling-global-energy rejection of a rising new band; coarse peak lookback also loses the pre-attack minimum. Retain the existing 50 ms minimum at the start of rising novelty, observe maximum band RMS through 40 ms after the detected peak, and qualify falling energy against contribution at that maximum. Preserve immutable records/observed peak time and use actual later emission; no backdating. Chronologically emit different bands that mature on the same jittered tick using fixed-size selection. All prior numeric thresholds/references/quality targets remain fixed; added decision delay must stay within 150 ms. Synthetic gates now pass, with weak overlapping-attack misses still explicit. No automatic production/G1/scene promotion; see MI04_WINDOW_RESULTS.md for evidence and owner checkpoint.
## G1 review preparation proposal — 2026-11-20

Prepare a compact same-input comparison and explicit local review-file path before owner G1 testing. Existing generated fixtures/shared tabs and scattered 5 Hz panels do not alone provide a practical same-song local/tab review or precise visual event timing. Proposed neutral indicators follow actual emission clocks; presentation changes must never alter source/gain/DSP or replay old events. Reuse production adapters through the DEV coordinator, extend live export locking to review files, and keep actual music/native permission review entirely with the owner. G1_PLAN.md awaits implementation approval; synthetic PASS is not owner musical acceptance. No scene preview or MI05 promotion.
## G1 approved review interface and live-file separation — 2026-11-20

Owner authorized G1 preparation. Reuse production adapters through a distinct DEV `file` mode so real local review audio cannot be mistaken for a generated fixture in export controls. Selection waits for explicit Play, resume retains one element/node and late capture cannot replace a newer file. Comparison presentation is independent of gain/source/DSP; consume event identity continuously, show a fixed 200 ms marker from actual emission, and never replay hidden events. Reduced motion retains counts without brief markers. Keep changing diagnostic text below the stable review chart. Generated automation verifies mechanics and unchanged quality; all six owner G1 judgments remain pending in G1_REVIEW.md. No new scene mappings or production promotion.
## G1 completed for reviewed conditions — 2026-11-21

Owner completed the six directed review rows and reported candidate markers aligned, soft/strong differentiation useful and response much better than legacy. The final local/tab check is owner-reported, without exact material/browser/gain/device metadata; do not promote it into agent-observed capture or hardware evidence. Accept G1 for the bounded pilot-planning decision, retaining the known weak overlapping-attack limitation and synthetic evidence. Next is MI05's stable-contract/Crimson proposal, not automatic production or all-scene migration. No DSP retuning was needed during owner review.
## MI05 stable reader and Crimson proposal — 2026-11-21

After G1, propose a small versioned read-only numeric contract published by a DEV bridge from the existing validated snapshot, without duplicating or relocating DSP algorithms. One consumer cursor per scene preserves event identity; mode/mount/session changes cannot replay retained attacks. Propose a single mounted Crimson A/B preview sharing source/context/worker/distance, minimal target/integration seams and uniform-driven first-pass appearance. Keep public Legacy behavior, authored geometry/camera/palette/stream and all other worlds; no vertex pass or default rollout. MI05_PLAN.md records proposed artistic values and 10% matched p95 overhead criterion for owner approval, not measured acceptance.
## MI05 stronger sun expansion proposal — 2026-11-21

Owner requested a larger sun response during plan review. Revise proposed candidate scale maxima to 15% sun /20% glow, keeping strength proportionality, the proposed 25 ms/220 ms scene envelope and existing color/alpha bounds. These are initial defaults for the stronger expansion request, not measured aesthetic acceptance. Preserve Legacy's accepted 8%/12% behavior; full MI05 implementation remains separately gated by plan approval.
## MI05 owner-defined sun/glow caps — 2026-11-21

Owner explicitly specifies 50% sun growth and retention of older glow expansion. Use 1.5× maximum authored sun scale and restore the original 12% glow scale cap for the candidate, superseding the intermediate 15%/20% defaults. Strength proportionality and existing color/alpha bounds remain. Legacy stays at 8%/12%; this parameter revision does not independently authorize all MI05 implementation or production promotion.

## 2026-11-21 — MI05 reader and first-pass Crimson comparison

Owner approved the revised MI05 plan with “lets move.” Keep validated DSP in the existing DEV observer and publish its scalar controls through a shared versioned readonly reader; source adapters and public audio behavior remain unchanged. A/B owns one Canvas/worker/journey, blends targets for 0.5 s and consumes hidden event heads. Onset pulse state is bounded and strength-proportional; a 34 ms peak interval after the 25 ms eased rise avoids cadence-dependent peak loss before 220 ms decay. Existing shader materials gain bounded uniform controls, without new geometry/passes.

Preserve existing uncommitted source changes: current Legacy sun scale cap was already 40%, although the proposal cited historical 8%. Retain that 40%/12% baseline; implement Candidate at owner-requested 50%/12%. Correct documentation rather than reverting owner work. Generated-only test harness may inspect actual mesh/uniform/resource state; it cannot attach to lab/private input and stays outside production. Stop for owner musical/artistic review before vertex deformation or migration.

## 2026-11-21 — owner accepts and applies Crimson Candidate

Owner said “passed, implement candidate,” authorizing public rollout of the reviewed response. Promote the validated fixed-energy/onset/context code unchanged into shared audio modules and retain DEV re-exports so lab matrices keep exercising the same algorithms. Feed a minimal production publisher from the existing analyser tick rather than enabling the diagnostic observer/time-domain probes in the public app. Preserve legacy AudioSignal and other-world mappings; Crimson alone consumes the new reader. Use existing stop/seek lifecycle to reset/prime event state. This explicitly supersedes the earlier Legacy-only public boundary, without authorizing vertex deformation, other scene migration or deployment.

## 2026-11-21 — bounded Crimson vertex pass

Owner approved terrain-shader deformation with “go ahead.” Keep a strict 0.08-unit vertical field on selected banks, zero in the central corridor and distant/high skyline, and preserve the accepted sun/camera/audio/worker behavior. Use two slow logical-coordinate waves with bounded per-chunk origins and integer phase harmonics to avoid seams/rebase/wrap jumps. Compute the full analytical displacement gradient and transform normals with its inverse-transpose Jacobian, including all spatial mask derivatives; avoid per-frame normal/position uploads. Recompute/pad bounds once per chunk. Reduced motion/zero gain suppress deformation; stale/inactive input releases it. Preserve the later existing uncommitted sun scale edit rather than restoring older documented caps. Generated-only comparison overrides and GPU transform-feedback probes live solely in the DEV fixture harness.

## 2026-11-21 — owner approves stronger terrain visibility

Owner reported barely visible motion, then approved the concrete0.32 maximum/0.7 drive-exponent proposal with “yes.” Initial0.08 cap gave only0.008–0.024-unit targets at drive0.1–0.3 before spatial fades. Increase only the scene's amplitude/drive curve, preserving masks, normals, phase/timing, protected composition, sun/camera and audio calculations. Apply the curve before Reactivity so gain stays linear; unscale the already gain-weighted mid accent when building normalized drive. Bounds use the shared new cap; retain old0.08 evidence separately. No next milestone or visual acceptance implied by implementation approval.

## 2026-11-21 — replace vertex deformation with independent mid contour lighting

Owner explicitly reverted terrain deformation and selected low-mid gradual contours/high-mid brief streaks. Remove the entire deformation/normal/bounds path rather than retaining a hidden geometry modifier. Reuse existing250–800/800–2500 fixed controls; do not relabel/change frequencies or retune the audio engine. A scene-local high-mid rise qualifier, independent of broad onset events/bass/overall context, creates brief lighting heads without sustained retrigger. Remove sun-activity scaling from Candidate contour emission and composite self-light after haze so bass cannot gate it. Keep low/high lighting independent, source/reset/motion semantics, bounded logical coordinates and existing renderer passes. Preserve historical vertex evidence but mark it reverted. Owner visual review remains separate.

## 2026-11-21 — VM02 visual refinement, awaiting review

Owner requests a clearer resting/sustained/transient hierarchy while preserving accepted geometry, MI, sun and camera. Reduce the resting outline, restrict active light mainly to selected primary contours, use analytic narrow halos and distinguish a warm bright head from a one-sided fading crimson trail. Keep existing high-mid qualification but make visual emission controls linear and lengthen local travel/release to950 ms so movement registers. No bloom/postpass/new geometry. Stationary-camera control/recording is isolated to the generated DEV fixture, not production behavior. Test actual generated PCM via unchanged analysis, numerical pixel brightness/coverage and head movement; share an annotated video-only MP4. Keep VM02 IMPLEMENTED — AWAITING REVIEW and VM03 untouched despite passing automation.

## 2026-11-21 — activity-driven Crimson sun halo

Owner explicitly requests “make the sun glow according to activity,” then resumes with “continue.” Use existing `MusicFeatures.context.activity` (recent onset strength/density), not overall intensity or a new analyser. Only the halo's continuous emission changes: gain-scaled activity with120 ms rise/450 ms fall,≥1.5 s in reduced motion, zero-gain clear/stale release and preserved idle alpha. Keep the existing bass pulse overlay, halo width/scale, sun-body shader/size response, camera, terrain and independent contour lights. Legacy comparison retains its previous sun-energy halo. This narrowly authorizes a halo adjustment despite the earlier VM02 sun-preservation boundary; it neither completes the broader VM01 plan nor authorizes VM03. Preserve the owner's pending sun-scale edit exactly.

2026-11-21 — VM03 uses one procedural surface channel and four reusable low-onset wave slots, with chunk-relative logical coordinates and strength-scaled heads/tails. Existing fixed bass energy supplies only restrained sustained glow. This preserves authored terrain and shared DSP without extra passes or dependencies. Oldest wave replacement bounds dense passages; further channels await owner review.

2026-11-21 — VM01 separates fixed-bass sustained body expansion (15% cap) from validated low-onset corona. Reuse existing halo plane, preserve activity glow, replace Candidate diffuse bass pulse with localized ring. Optional subbass distortion deferred; no new rendering resources or shared DSP changes.

2026-11-21 — Owner-approved VM01 compromise adds5% onset breathing to15% sustained sun expansion (20% total cap), using the existing low envelope. Corona follows combined body radius and dims by up to20% during expansion; no new detector or rendering resource.

2026-11-21 — VM04 weights the existing broad high onset envelope with fixed presence/air balance. Presence lights sparse distant authored contours; air fades analytic sky specks and sun-edge shimmer. Reuse current materials (seven calls/geometries), quality-scale speck selection, avoid new particle simulation or extra detector. Shared-event spectral gating is approximate and documented; no MI changes.

2026-11-21 — Owner extended testing requests more reachable Crimson sun/travel maximums. Apply scene-local saturation at.35 calibrated energy, preserve original caps/gain/envelopes and shared audio interpretation. Deliberately trade upper-range distinction for reachable visual peaks; body/corona and other mappings stay intact.

2026-11-21 — Owner requests more visible VM04 details. Increase glint halo coverage/brightness, air speck size/brightness and edge shimmer; extend only the upper accent envelope. Lower speck density to1%/0.45% after inspecting the enlarged preview, preserving sparse accents and all accepted sun/travel/MI behavior.

2026-11-22 — VM05 uses two bounded scene-local slow-context values (density and valid brightness-weighted warmth),2/4s transitions or4/6s reduced. Reuse existing haze and shader sky/far fade, keeping foreground/emissive effects and sun shader intact. No fog plane or extra pass; keep shared MI/context unmodified.

2026-11-22 — VM06 is verification-only: preserve owner-approved effects and add combined production soak/checklist instead of speculative choreography changes. Separate generated/browser API evidence from owner full-song/native/device acceptance. Final gate stays open until required observations exist.

2026-11-22 — Owner closes original mapping roadmap and selects bounded VP00–VP05 polish workflow. VP00 protects clean6281d27 baseline using generated PCM, current DEV stationary override, source hashes and timestamped screenshots; production sources unchanged. Reject canvas video exports with missing scene elements rather than treating numeric/browser success as visual recording fidelity. Screenshot sequence fulfills VP00 option; do not infer musical synchronization or native evidence. Stop for each owner review; resume phrase is “Continue Crimson polish.”

2026-11-22 — VP01 broadens the existing ground shader event into a finite curved front, starts72 units ahead and retains approaching light through4.2s lifetime. Keep same pool/cursor and dark channel; no extra ripple system or event. Composited-browser screenshots provide reliable short motion proofs after VP00 canvas-readback artifacts. Compare local bright coverage, not whole-ground mean; preserve real-device performance limits.

2026-11-22 — Owner authorizes expanding current VP01 scope to sun/travel responsiveness. Shape validated low events only at the scene boundary with monotone1.2s/(s+.2), reused by independent sun/ground consumers. Body uses fixed-bass .35 scene saturation; travel cap24 at .25 energy. Preserve shared MI, route, original20% expansion cap and lifecycle. This is explicit owner feedback tuning, not automatic progression into VP04 or tempo inference.

2026-11-22 — VP02 boosts only scene-local high-mid rise presentation with monotone soft knee,1.25s readable travel and a brighter head/shorter dimmer trail. Keep existing qualifier, phase/selection, low-mid and rest behavior rather than adding detectors or full mountain outlines. Reuse current geometry/shader resources; owner reviews moving and fixed composited proofs.

2026-11-22 — VP03 separates near/mid/far using existing bank materials, depth haze and horizon tint: local cool middle fill, muted far violet and horizon-localized slow context. Keep near floor/sun pixels protected, unchanged reactive emissions/controllers, no global exposure or new fog system. Save fixed before/after plus same-source moving screenshots; owner judges composition.

2026-11-22 — VP04 verifies balance before changing approved curves. Ordered quiet/strong body/attack, finite low accent versus traveling wave and distinct mixed-input maxima support keeping current sun/ground/ridge/upper/atmosphere settings. Add tests/evidence without speculative tuning. Owner still judges musical coherence, clipping and hierarchy; do not reopen completed mappings.

2026-11-22 — Owner chooses constant Crimson walking over musical travel. Use fixed24 units/second independently of energy/gain/source/profile; retain reduced-motion/terrain-loading holds and delta safety. Keep musical interpretation exclusively in visual response, preserve route and shared DSP. Remove obsolete travel energy curve and update in-app copy; this supersedes prior silence/zero camera-stop behavior only.

2026-11-22 — VP05 retains accepted visuals and fixes measured rolling terrain GPU buffer growth. Own BufferGeometry/attributes together and explicitly dispose the primitive so R3F child detachment cannot hide buffers from Three cleanup. Final120s production resource trace is flat. Reconstruct VP00 from6281d27 with unchanged generated fixture/current DEV capture adapter and fixed camera; disclose timestamp/cadence limits rather than claiming original footage or soundtrack synchronization. Final owner gate remains open.

2026-11-22 — Owner “aproved” closes VP05 final artistic gate and the Crimson polish roadmap. Retain existing evidence and stop further effects/tuning unless specifically requested. Owner acceptance does not turn unreported native/device checks into verified results or authorize commit/deployment.

2026-11-22 — Owner approves a bounded post-polish star visibility follow-up. Keep existing sky shader/sparse star coordinates and air-event signal; widen Gaussian stars slightly, raise reactive emission and add faint static resting emission. Resting stars are intentionally independent of audio/zero Reactivity, while the musical accent still follows existing suppression. Preserve approved Crimson roadmap closure and other mappings.

2026-11-22 — Organize documentation by role: stable core guides/authoritative roadmaps at docs root, topic reports under reports/, immutable topic/milestone evidence under evidence/, and old chronological progress under history/. Keep current PROGRESS.md short and link the archive. Preserve captured JSON metadata rather than rewriting historical payloads. Add an offline local Markdown target check for future moves.

2026-11-22 — Nocturne's existing fixture groups stay on the accepted legacy `AudioSignal` response. Add only the new left cyan panel on the parallel validated Music Intelligence reader: high-mid six-band energy for sustained light, broad-mid onset events qualified by a bounded scene-local high-mid rise history for accents. Keep an independent material, point light and manual level. This avoids treating broad-mid events or overall song intensity as proof of a high-mid panel attack, without changing Music Intelligence or redesigning accepted groups.

2026-11-22 — The left cyan composition review replaces the first horizontal high-wall bar with one vertical 1.75 m diffuser at left `z=-7.3`, shorter/narrower than the right magenta fixture. A dark recess and existing frame finish set it into the wall; a single lower, shorter-range shadowless point light yields visible wall and wet-floor spill. Keep all other lighting, camera and neutral idle fill as approved. Preserve matched original/on/off browser captures and wait for owner visual review before any additional fixture.

2026-11-22 — Owner visually approves the one left cyan fixture. Generated-audio browser review confirms high-mid sustained response, band isolation, fade and an event accent, but the measured peak event addition (.071 over .335 sustained tail) appears subtle. Preserve the current mapping while reporting evidence and a narrowly scoped accent-only tuning option; no production response change or new fixture is authorized by the review itself.

2026-11-22 — Owner approves NT01 design and bounded NT02 migration. Require MI reader for Nocturne scene lighting, omit AudioSignal from disabled-tilt canvas invocation, and use MI for Nocturne activity feedback while adapters own source state. Use calibrated energy sustain and discrete onset accents rather than translating MI into fake legacy envelopes. Preserve cyan visual coefficients and fix frame/suppressed-event bookkeeping; keep shared DSP and other scene sources byte-identical. NT03 consolidation and NT04 owner parity review remain separate gates.

2026-11-22 — Owner “procced” authorizes NT03 after NT02. Use a single scene visual state and one borrowed MI read; retain broad/panel algorithms as frame-based subcontrollers for exact coefficient/output parity. Expose distinct named output objects without splitting approved material batches yet. Derive reflection source values from final fixtures and move Manual/Audio atmosphere weighting into state. Keep rendering as final-value delivery; NT04 owns full migration approval.

2026-11-22 — Owner authorizes NT04 verification after NT03. Preserve all source and compare Manual appearance against pre-migration e627ff8 rather than forcing old soft-knee brightness onto calibrated MI. Built-production lifecycle and actual reduced-motion generated-audio checks pass; retain exact Manual pixel matches and document dimmer audio-driven broad groups/haze for owner migration approval. NT05 remains gated; no production tuning in NT04.

2026-11-22 — Owner “proceed” accepts NT04 migration contrast and authorizes NT05. Split only original magenta material batches (one main, five secondary, two bridge); preserve all authored transforms and lights. Separate bounded bass/subBass bodies from a fresh low-event focal pulse, carry an old pulse tail through weaker retriggers, keep secondary glow weaker/slower and leave bridge at NT04 until NT07. Use existing MI unchanged; no cyan accent tuning or other artistic phase is inferred.

2026-11-22 — Owner “proceed” after NT05 authorizes NT06. Keep the approved high-mid panel unchanged; separate original cyan windows from six small panels. Use slow, low-amplitude mixed-mid window sustain and quicker low-mid detail sustain with locally qualified existing mid events. Preserve every transform and existing spill light; add one material batch only. Do not infer per-instrument events or introduce overall-intensity coupling. NT07 and final grouped lighting acceptance remain separate.


2026-11-22 — Owner “proceed” after NT06 authorizes NT07. Segment only the two existing bridge diffusers into contiguous thirds; choose existing low events for rhythmic direction rather than a guessed tempo or sustained-energy scanner. Use one920ms sweep and1.04s cooldown, dropping dense overlapping events so one readable sweep completes. Suppress this motion under reduced motion; retain uniform Manual. Reuse the bridge point with mean section brightness. Six bounded material batches are simpler than a custom instancing shader; measure whole-frame draws across reflection/main passes, not just the renderer's auto-reset last-pass counter. Owner music/device/grouped lighting review remains separate.


2026-11-22 — Owner “proceed” after NT07 authorizes NT08. Keep violet geometry/colors and both existing point lights; separate strips by side so high events accent one local group instead of the entire alley. Use presence/air sustain and qualified existing high events, alternating only accepted attacks. One240 ms envelope and400 ms cooldown prevent overlap and bound each bank to≤1.25 accepted attacks/s; owner comfort acceptance remains separate. Reduced motion suppresses accents. Browser inspection caught an initial far-spill name mismatch; corrected binding and rerun evidence now require exactly one point per bank. Stop for grouped NT05–NT08 lighting review before NT09.


2026-11-22 — Owner “proceed” after NT08 authorizes NT09. Keep existing wet-floor shader, material maps and lighting: matched final-output diagnostics with atmosphere frozen show credible local reflection and spill, including stronger magenta/cyan pavement color at higher levels. Do not add a second audio gain, synthetic floor streak or extra light where the actual reflected scene already supplies the response. Record bridge mirror images outside the fixed viewport and weak distant violet as framing/resolution limits. Verification-only phase; all89 source files unchanged. NT10 and owner environment/music/device review remain separate.


2026-11-22 — Owner “proceed” after NT09 authorizes NT10. Use validated context rather than another trend/section detector: cap distant illumination at.65, gate activity-driven depth by intensity, and guard centroid-derived tint with brightnessValid/finite values. Keep fog near17 and limit far66–74, preserving near contrast. Multi-second local response compounds upstream context smoothing deliberately; reduced motion is slower. Retain exact Manual appearance and existing palette/fog baseline without new material/pass/light. Do not tune fixtures or infer song-section labels; NT11 owns later coordination.


2026-11-22 — Owner “proceed” after NT10 authorizes NT11 coordination review. The generated intro/bass/mid/dense/breakdown/return arrangement shows distinct existing roles, restrained secondary/window levels and bounded localized violet/bridge overlap. Retain mappings rather than add speculative cross-group dimming or a global limiter that would couple the approved cyan fixture to other lights. No new energy history or unsupported section detection. No production changes; owner NT11 artistic/grouped environment approval remains required before NT12.


2026-11-22 — Owner “proceed” after NT11 authorizes NT12, with “continue” resuming the same matrix. Keep the three evidence layers distinct: ideal feature contract for exact guards, synthetic spectra for unchanged MI routing/calibration, and real browser-generated PCM for FFT leakage and final delivery. Use450 Hz for low-mid qualification because1 kHz is high-mid. Do not retune DSP or add thresholds to hide expected FFT leakage or previous-band decay; all intended criteria pass. NT13 remains live owner-authorized music review, without persisting captured media.


2026-11-22 — NT13 owner confirms bass timing but finds the corridor too dim versus Manual. Trace the gap to full Manual outputs versus restrained Audio levels. Prepare a bounded local spill-only preview before changing production: main point1.5×, windows/details2× capped at original full intensities, preserving emitters/approved cyan/other points/atmosphere/Manual. No global exposure or DSP change. Choice and live re-review remain pending.


2026-11-22 — Owner “do the lift” approves the matched NT13 spill proposal. Implement only the normalized final point-spill output in visualState.ts, with caps at original full intensities and Manual bypass. Preserve the approved cyan light and all emitter/timing/controller/atmosphere behavior exactly; tests separate point delivery from emission. Rebuild the local preview and repeat generated/owner listening checks. No additional broad brightness or DSP adjustment is inferred.

## 2026-11-22 — NT13-R0 evidence policy and phase boundary

Owner approved R0 of the refinement roadmap and chose generated captures plus live owner review. Record generated sources/scenes only; owner music remains live/text-only. This revises the roadmap's real-song recording method without waiving final musical/artistic review. R0 preserves all90 production source files and the existing spill lift; it diagnoses low delivered levels and environmental readability under matched exposure. No R1 tuning or NT14 continuation is authorized by the baseline's automated success. Preserve separate owner checkpoints for each refinement phase.

## 2026-11-22 — NT13-R1 restrained fill and final response curve

Owner “proceed” following R0 authorizes R1. Use a small scene-local cool ambient contribution for static visibility, separately from fixture energy, plus `2x/(1+x)` on Audio final fixture levels. This preserves existing MI/controller roles/timing, exact zero/full output and Manual controls while lifting modest signals. Ambient fill intentionally affects Manual surfaces as well; exposure and authored materials remain unchanged. The prior spill gains remain in effect. A generic final calibration does not replace band-specific response with global intensity. Real-song calibration/legibility remain unverified until owner live/text review; stop before R2 rather than treating generated success as artistic approval.

## 2026-11-22 — NT13-R2 instanced event choreography

Owner “proceed” after R1 authorizes R2 only. Reuse current fixture geometry/instancing with one per-instance emission float rather than split meshes or add traveling point lights. Secondary magenta follows low-onset echoes; windows/details use locally qualified broad mid events; bridge changes to high onsets to give treble a narrow spatial role. Existing controller sustain, approved panel, main magenta, R1 fill/calibration and MI stay unchanged. Cooldowns prevent queues/restarts and reduced motion suppresses travel. Point spill follows existing group means and cannot physically travel per fixture; reflect actual source emission. Retain the Low Manual-on reference discrepancy explicitly instead of claiming blanket pixel identity or expanding into a renderer fix. R2's musical readability requires owner review before R3.

## 2026-11-22 — NT13-R3 restrained environmental participation

Owner “its looking greats, lets keep going” supplies positive R2 visual feedback and authorizes R3. Reuse9 existing structural ribs for scaled real bridge accents, enhance only bright pixels of the real wet reflection and add one local unshadowed far-depth point driven by existing slow context. Preserve the approved fixtures, R1 resting fill, R2 choreography, camera and analysis. A small haze coefficient lift supports depth. Accept the explicit7→8 point cost for motivated wall/gate illumination rather than add new geometry/passes or global exposure. Real-song/device approval is still outstanding; R4 requires separate continuation.

## 2026-11-23 — NT13-R4 preserve approved appearance; measure selected hardware

Owner authorizes R4, selects this Linux/GTX1660 SUPER as target and reports native minimize/restore and fullscreen Escape both work. Preserve all91 production sources: no reproducible signal/delivery issue justifies visual tuning. Use generated spectrum/lifecycle inputs, explicit temporary reader simulations and source-scheduled benchmark validation. Retain failed harness attempts rather than relabel them; assess completed matrix data separately from passing replacement UI checks. Forced headless CDP freeze did not resume rAF and stays unverified; actual hidden-tab/native-owner checks are the applicable passing evidence. Establish30s target frame/GPU observations without inventing a hard budget or claiming isolated Low-quality speedup. R5/final real-song approval and NT14 remain separate.

## 2026-11-23 — NT13-R5 matched-source comparison, owner-only artistic decision

Owner “proceed” after R4 authorizes fresh final comparisons, not automatic NT13 approval. Align separate Noctune/Crimson recordings by measured generated-source time and use one generated soundtrack; preserve Noctune fixed pose and Crimson authored travel, labeling that confound. Same exposure/viewport/quality does not equalize scene-specific material/light semantics. Preserve all91 production sources and the approved appearance. Review the five roadmap criteria with evidence, but leave quiet legibility, perceptual clarity and expressive parity to the owner. Existing generated-capture plus live/text-only owner-song policy persists; never capture private music or infer all listening cases from prior bass/appearance/native-window notes. No new tuning or NT14 without the required decision/continuation.

## 2026-11-23 — NT13/R5 owner approval recorded

Owner replies “Approve all five visual criteria” and “all worked” to the explicit current-build question listing all five listening cases. Accept these text observations as the required owner artistic/music decision under the approved privacy-preserving review policy; do not demand track names/audio or infer additional technical measurements. Close R5/NT13. Preserve all91 production sources and comparison evidence. Stop at the phase boundary: NT14 is next after continuation, and artistic approval is not commit/push authorization.

## 2026-11-23 — Owner skips NT14 and NT15

Honor the explicit direction “we skip nt 14 and 15.” Record both roadmap phases as skipped, not successful verification or completed closeout. Preserve NT13/R5 approval, current code, existing evidence and documented limitations. No additional implementation, benchmark, handoff package, commit or push is implied. No further Noctune phase is queued.

## 2026-11-23 — Direct landscape/audio actions; smaller Options scope

Implement the owner's explicit UI request across all landscapes. Move existing source/landscape controls to a persistent bottom toolbar; keep status/quality/disconnect/Nocturne preview under Options. Replace per-scene ECHO labels with landscape names. Remove Reactivity/fullscreen controls from the public host and retain full-default1 scene response rather than change audio mappings. Keep local volume, reduced motion, native capture prompts and source continuity. This is separate work from NT14/NT15, which remain skipped. No new dependency, global desktop change or commit authorization.

## 2026-11-23 — Public controls visually approved

Owner says “looks good” after reviewing the updated interface. Record the UI task as approved; preserve current implementation. No further change, commit or push is authorized by this feedback.


## Lavender Peaks LP01 execution choices — 2026-11-23

Owner explicitly selects continuous gentle drift rather than retaining audio-dependent travel, and the attached three-panel storyboard plus written description rather than waiting for an animated orb reference. Preserve six authored profiles and approved UI; do not restore a public speed/Reactivity/fullscreen control. Begin with fixed silhouettes and independent band shading. Exact far-to-near air/presence/highMids/lowMids/bass/subBass mapping and initial scene constants are proposed in the authoritative Lavender roadmap for approval before LP02, not claimed as an existing contract.

Retain the established generated-capture + owner live/text-only listening evidence policy: no owner media recording or inspection. LP01 is an audit with documentation and temporary-copy probes only. Shared Music Intelligence, other scenes and existing uncommitted work remain untouched. Visual approvals after LP04/LP07 and LP09 closeout are still mandatory; no commit/push authorized.


## Lavender Peaks LP02 approval and scope — 2026-11-23

Owner “proceed” after LP01 accepts the documented mapping and authorizes the MI migration. Implement six-band scalar response/lifecycle foundations and the approved autonomous drift now, while retaining existing sun shader and ridge gradients. LP03 makes the independent ridge responses visible; do not introduce corona/contour illumination early. No existing MI engine change is needed. Read the borrowed view once/frame, copy bounded scalars, qualify broad events with own-band rises, seed sequence on session/re-entry, and clear musical events on invalid/disabled/reduced input.

Keep live scalar sampling in reduced motion to avoid stale demand-rendered response. This has a rendering-duty cost versus prior reduced-mode demand rendering; record it for LP08 rather than claiming identical power/performance. Source hashes preserve the other88existing source files and prior UI work. Live real-song observations remain pending, not approved by “proceed.” Stop at LP02 review; no commit/push.


## Lavender Peaks LP03 — shading before deformation (2026-11-23)

Owner “proceed” after LP02 authorizes independent six-ridge visual behavior. Keep authored profiles fixed, as selected in the migration plan. Vary only existing materials: softer high-frequency distant response, more expressive middle slopes, slower weighted foreground. Separate sustain from brief qualified-event tint patches; reserve travelling contours for LP06 and the small corona for LP04. Existing drift, sun, camera, palette, quality/UI and other landscapes remain unchanged.

Use local periodic color fields rather than vertex displacement, tile-local discontinuities or shared global-intensity flashes. Band-specific attack/release settings now belong with the corresponding visual weights. Use a source-time held-state ablation to compare the original LP02 gradient against LP03 under identical geometry/sun/input; this is a renderer comparison, not a recording of owner audio or a native-device performance certificate. Retain actual failure evidence separately, and require console/pixel checks before accepting generated browser captures.


## Lavender Peaks LP04 — small corona candidate (2026-11-23)

Owner “proceed” after LP03 authorizes LP04 only. Extend the existing sky shader rather than adding another renderer/effect stack. Keep the sun core fixed and replace its interim rigid bass pulse with small irregular strand deformation and local accents. Hard outer radius1.35×sun radius; three translucent ivory/rose strands, no particles, orange wireframe or full-screen exposure change. Existing six ridge shading, geometry, drift, camera and UI are untouched.

Separate autonomous rest, sustained envelope/detail and qualified-event accents. Low mids alone retain only intrinsic rest. Accent sensitivity is a bounded scene-local2.5 multiplier, preserving shared MI extraction unchanged. Reduced motion freezes strand shape; zero Reactivity preserves faint autonomous rest. Use generated recordings and text-only owner listening; no private media capture. Stop after LP04 for explicit owner approval of corona scale/motion before LP05 illumination, as required by the roadmap. No commit/push.


## Lavender Peaks LP04 approval / LP05 scope — 2026-11-23

Owner “aproved” after the review and next-phase explanation approves the corona scale/motion; “continue” confirms LP05. Treat that visual gate as approved, without claiming real-song/native/device checks occurred. Add only local sky/slopes/mist and delayed glints; keep the approved corona module/settings, profiles, six-band response, camera, drift, UI and other landscapes intact. No LP06 travelling strokes yet, no commit/push.

Use one tiny immutable profile texture rather than approximate edge distances, vertex deformation, six new overlay meshes or per-fragment Gaussian terrain reconstruction. This adds one4632byte texture but preserves silhouette geometry/draw count and gives exact sampled contour attachment through scrolling. Reference Three r186 DataTexture defaults/docs via Context7; nearest/manual interpolation avoids float-linear capability assumptions. Exclude the approved emitter footprint from sky tint. Share one bounded source for all environmental color masks, and limit the2nearest layers to their existing independent band treatment. Record actual GPU cost as pending LP08 rather than inferring it from draw count.


## Lavender Peaks LP06 scope and trace budget — 2026-11-23

Owner “proceed” after LP05 authorizes travelling contour highlights only. Use the existing narrow-band qualification result, not rising brightness or a new audio detector, to spawn traces. Keep a global3slot pool, one/ridge, no unbounded event queues. Prefer sparse readable movement: consume busy/full-pool events without restarts, stagger simultaneous starts, and preserve strength ordering within a bounded scene-local opacity calibration. Different bands retain stable recipients/directions; no instrument/beat claims.

Reuse the immutable terrain profile texture and existing materials to preserve geometry, camera and draw count. Bind heads/tails in periodic local coordinates so they move with terrain, while the LP05 sun field remains in world coordinates. Retain approved corona/environmental lighting and all other scenes. Generated PCM demonstrates real integrated motion; held-state path/seam replays independently test optical continuity. Owner real-song/coherence and final hardware checks remain pending; stop at LP06 before LP07. No commit/push authorized.


## Lavender corona readability refinement — 2026-11-23

Owner “yes parove” explicitly approves the current/proposed comparison after reporting that the corona felt small and its music response was hard to perceive. Apply only the demonstrated scene-local shape changes: strand radius1.15×, sustained wave3×, local accent displacement1.8×, amplitude cap.22 and hard footprint1.65×fixed core. Preserve MI, signal qualification/timing, intrinsic rest, reduced-motion behavior, opacity/palette and remaining scene. Existing sky exclusion follows the updated emitter footprint automatically; no new light source or environmental response algorithm. No LP07 authorization inferred.


## Lavender independent sun pulse — 2026-11-23

Owner explicitly supersedes the fixed-core behavior while preserving the approved corona. Restore the original disk/haze visual equations,20/80 body/attack weighting and40ms/220ms smoothing. Use existing MI low-band targets and qualified accents; do not restore legacy AudioSignal reads. Keep unscaled radial distance for corona drawing, its existing settings/state and LP05 lighting source. This permits the disk to pulse independently without scaling the whole emitter/corona. No next-phase authorization inferred.


## Lavender LP07 slow atmosphere and hierarchy — 2026-11-23

Owner continuation authorizes LP07 only. Preserve corona and restored sun pulse, own-band ridge responses and existing delayed local lighting. Copy slow context during the existing MI read, then use2/4s density/warmth envelopes (4/6s reduced) for restrained sky/valley/depth color modulation. Existing geometry and profile texture suffice; avoid particles, new draw calls, random motion or context driving attacks. Keep the3slot staggered trace pool and apply at most25% context-dependent opacity restraint for dense passages. Context warmth requires valid brightness; gain0/session clears and stale releases. Protect emitter pixels from broad sky treatment. Generated cases validate behavior; acoustic/electronic real-song feel requires owner text review before the LP07 gate can close.


## Lavender LP08 / LP09 skipped by owner — 2026-11-23

Owner explicitly requests skipping LP08 and LP09. Retain current implementation and historical evidence; mark these phases skipped rather than verified/completed. Do not infer LP07 listening/visual approval or final real-music/performance acceptance. No new phase or implementation is authorized by the skip; await the next task.


## Lavender organic bass corona — 2026-11-23

Owner approves the focused implementation plan after requesting visible noise-driven silhouette deformation. Keep the existing1.65×core footprint, pastel2D strands, mountain occlusion and environmental light. Latest stable-core instruction supersedes restored disk expansion; owner selects retaining only its gentle bass brightness/haze pulse. Shared MI and all other landscapes remain unchanged; LP08/LP09 stay skipped.

Replace regular bass harmonics with deterministic angular/time-periodic quintic value noise,2octaves and3distinct strand scales/phases. Use existing gain-scaled bass/sub-bass targets rather than cascaded slow ridge envelopes:65/35 blend divided by.45,80ms/450ms smoothing, amplitude.018+.202×drive capped.22. Preserve high-mid/upper detail; keep smooth radial bounds outside core and within existing footprint. Qualified low notices spawn3bounded650ms travelling lobes, deduplicated by session/sequence and scaled against actual observed onset strengths using.22reference. No new audio detector or event interpretation. Same envelope/lobe activity feeds existing illumination.

Record generated actual-MI distributions and equal-opacity polar contour measurements; brightness/mean-radius changes alone cannot pass silhouette acceptance. Compare identical headless fixed-scene frame timing, distinguish CPU submission from GPU execution/native performance, and stop for owner visual review without committing.


## Lavender gentle sun size pulse alongside organic corona — 2026-11-23

Owner requests a little sun pulsation after the organic-corona implementation. Permit disk/haze size1+.08sunPulse, preserving existing MI pulse/brightness timing. This supersedes the fixed-core restriction only. Keep unscaled distance for corona; no changes to its noise/accents/footprint or shared illumination. No new phase or commit authorized.


## Lavender stronger sun pulse — 2026-11-23

Owner finds the.08radius pulse barely visible and requests more. Raise only the independent sun/haze size coefficient to.24 (3×modulation). Preserve the MI sunPulse mapping/timing, brightness and unscaled corona coordinates; no corona/engine/other-landscape changes.


## Bloom BL02 3D terrain / orthographic composition — 2026-11-23

Owner selects orthographic framing and approves BL02 only. Build two static closed indexed mountain banks from authored silhouette cross-sections, smooth normals, matte vertex colors, existing lights and depth fog. Disable Bloom camera tilt now for the level composition gate, while retaining all existing halo/lake/audio behavior until later phases. No shared-engine changes or new dependencies/assets/render passes.

Keep actual shore slopes rather than visible closure walls; complete foreground descent behind the current lake plane so the lake remains broad.64×15/32×7cell grids include closures within5000/1500terrain triangle budgets. Dispose replaced/unmounted geometry explicitly. Technical checks do not approve aesthetics; stop at BL02. The new monolith concept is specified by the roadmap's written direction; available old reference board is not an exact new-scene target.


## Bloom BL02 ridge / shoreline refinement — 2026-11-23

Owner approves the proposed first refinement: natural ridge structure and softer shoreline endings. Keep projection, lights/materials/fog, hero, lake and audio unchanged. Replace straight profile joins with monotone cubic interpolation; add broad offset spurs and gentle static depth warp for connected shoulders/saddles. Separate a shallow submerged toe from the buried closure so visible mountains descend to the lake rather than ending as cliffs. Preserve the same closed topology/quality budgets and keep BL03 unstarted.


## Bloom BL02 depth / rock / portrait refinement — 2026-11-23

Owner clarifies continuation means remaining mountain refinements, not BL03. Separate cool distant/darker middle/near color bands within the existing palette, and bake broad face variation/selected convex crest tint into existing vertex colors. Keep rough nonmetallic material, lighting/fog and all renderer resources unchanged. Bring connected inner shoulders into the existing portrait frustum using shared world-space geometry, without aspect-specific mountains or camera changes. Maintain the open shoreline from the prior refinement. No hero/lake/audio/other-landscape changes or phase advancement.


## Bloom BL02 stronger range composition — 2026-11-23

Owner requests further mountain improvement after the detail pass. Strengthen range hierarchy with offset middle/near crests overlapping the far skyline, diagonal drainage depressions and restrained cavity/face contrast. Keep the existing closed topology, camera, lights/fog, halo, lake and audio. Make this a visible structural refinement rather than adding surface noise or new objects. Preserve prior evidence; stop for mountain visual review without starting BL03.


## Bloom BL03 static monolith / reflection transition — 2026-11-23

Owner “proceed” approves the presented BL03 plan. Replace eight torus fragments with one solid graphite/basalt-like rectangular slab (1.2×3.6×.5 at.6/2.25, yaw−.22), narrow rose seam and dark inset border. No optional fragments. Keep mountains/camera/lights/palette and no new reflection pass. Hero stays at the authored hover; old bass scaling, fragment motion and ring reflection are retired. Existing legacy sky/water response remains until BL06; no MI migration now.

A single authored pose supplies projected body/front/side/seam bounds to the existing water shader. Reflection compresses mirrored height by.82, adds gentle horizontal breakup/attenuation and subtle contact ripples. No full-scene capture or physical planar reflection; verify alignment and absence of the old circular ghost. Stop for BL03 visual review before BL04.


## Bloom BL03 luminous beam refinement — 2026-11-23

Owner says the seam reads as a stripe and requests a light beam. Replace the dark rectangular seam border with a localized soft additive glow and feather the bright central core/endpoints. Keep emission confined to the existing monolith surface; increase the matching lake seam glow, with no full-frame bloom, extra lights or phase advancement. Static hero and all surrounding scene/audio systems stay unchanged.


## Bloom BL03 visual approval / BL04 planning — 2026-11-23

Owner explicitly approves the monolith/beam/reflection with “alright looks good to me” and requests continuation. Record BL03 visual acceptance only; no inference of native/permitted-song verification. Plan BL04 autonomous auroras and shared ambient light next, following the existing per-phase approval workflow.


## Bloom BL04 autonomous aurora illumination — 2026-11-23

Owner “aproved” approves the concrete BL04 plan:2soft shader curtains,1at Low, slow autonomous movement and coordinated color/light across terrain, haze, monolith and lake. Integrate folds into existing sky/water passes rather than adding transparent full-screen meshes or volumetrics. Reuse the existing directional light and fog with restrained shared modulation; keep monolith/beam/geometry/camera/audio unchanged. No trails or MI linkage until later phases. Reduced motion freezes aurora phase/hue/illumination.

## 2026-11-23 — bounded post-BL04 BL03 stone correction

Owner approves reopening the monolith only against the newly supplied Resonant Monolith concept. Use a closed chamfered cross-section with an actual seam groove, deterministic procedural stone shading and two static asymmetric fragments. Retain the existing standard directional-light/fog path, adding restrained stone-only side fill and shared aurora-tinted material illumination rather than changing the global key or mountains. Update only the hero/fragment analytic lake image. Geometry stays stationary; no audio mapping, BL05, global bloom, render target or dependency. Current source/reflection comparisons—not the older acceptance—are the next owner visual gate.

## 2026-11-23 — BL05 terrain-attached downhill ribbons

Owner approves two autonomous trails at Standard and one at Low, before BL06 music linkage. Sample the actual indexed terrain triangles rather than the smoother height function: otherwise Low ribbons can float above or disappear into its coarser surface. Reuse both generated bank geometries unchanged and batch the ribbons into one draw. Static topology, a bounded scene-local shader clock, staggered accents and derivative antialiasing provide direction without dynamic buffers or full-scene bloom. Preserve depth testing to allow terrain/lake occlusion. Reduced motion freezes phase; do not add public diagnostic controls or audio inputs.

## 2026-11-23 — BL06 Music Intelligence migration and explicit material controls

Owner approves replacing Bloom's legacy signal input with the existing borrowed feature reader. Keep all calibrated analysis/capture behavior unchanged. One scene-local controller owns bounded energy/rise histories, event watermark/session/freshness guards, independent musical envelopes and autonomous clocks; meshes never read features individually. Tune from generated production-MI calibration, using a fixed monotonic knee rather than adaptive song normalization. Preserve the two approved trail lanes and add separate high-band fine highlights, not more geometry. Drive reflected hero bounds/core from final pose/light values, and use spatial low-cost lake effects rather than a render target.

Browser pixel checks exposed a stale implicit stone/core uniform binding despite valid scalar core output. The stone now owns explicit seam/aurora uniforms updated through its material ref, with regression identity tests and screenshot brightness evidence. Default trail opacity is capped at .95, altering only five resting core pixels outside the corrected stone area; approved character and all terrain/sky/camera remain. Old compatibility helpers/debug source remain unreferenced by Bloom runtime, avoiding unnecessary shared-camera/test rewrites. BL07 choreography awaits its own approval.

## 2026-11-23 — BL07 independent environmental evolution and monolith inertia

Owner approves a bounded choreography refinement. Keep the accepted seam calibration and intrinsic clocks, geometry/materials/camera and MI engine untouched. Slow the environmental context envelope, then place an exact critically damped motion step after the existing lift/yaw targets. This lets the sky lead a build and the monolith follow/settle without adding scaling, oscillatory spring overshoot or a physics dependency. Preserve all existing pose bounds and update the same final-pose reflection. Separate the two musical trail speed gains while retaining their idle speed.

Low rings previously latched the maximum strength across successive events until timeout. Merge compatible low sub-band strength only within one event, then use that event's fresh strength/age; quiet hits cannot inherit old loudness. Validate with the same production-MI generated sequence replayed against preserved BL06 code, plus actual generated audio/source lifecycle. Test-phase labels never imply musical-section detection. Do not approve aesthetics or native/real-song gates from numeric replay alone.

## 2026-11-23 — consolidated BL07 supersedes intensity-driven lift

Owner explicitly requests complete refinement and chooses a shared-tab-only manual floating control. Local source lifecycle is authoritative; silent playing media keeps floating, while pause/disconnect selects smooth descent. Do not infer source transport from MI amplitude or legacy AudioSignal. Preserve continuous phase/velocity across state changes. Add fine-pointer orbit only inside Bloom and keep backdrop horizon fixed; project final optical anchors into the existing lake shader rather than adding an unmeasured full-scene reflector. Fine-pointer capability is explicitly emulated only for automated camera evidence because headless reports no hover hardware; owner native feel remains a gate.

## 2026-11-23 — close BL07 code/optical evidence gaps without claiming native acceptance

Owner reposts the consolidated request after completion was overstated. Add the missing qualified independent stone impulses and replace bounding-box reflection silhouettes with the exact shared source triangle buffers. This adds four lightweight draws, not an unmeasured full-scene reflection technique. Validate the GPU silhouettes against CPU triangle rasterization across all nine pointer positions with1px antialias tolerance; keep wet/lighting diagnostics out of production. Record native pointer/shared-tab/real-song and owner approval as open section10 gates, even when implementation/controlled checks pass. No BL08 or automatic commit.

## 2026-11-23 — BL07 perceptibility follows delivered pixels, not only control activity

The owner's follow-up identifies visual weakness despite working controller values. Preserve source/MI/lifecycle/geometry and tune scene-local scale, contrast and route placement. Direct material-owned aurora excess uses the same final color/strength as sky/lake but only lights exposed mountain/stone faces; do not raise global ambient or change the shared engine. Keep body/detail pulse classification within the existing bounded slots. Compare identical inputs/camera/pose and isolate final surface controls to prove actual pixels respond. Enlarged low rings taper before the existing3s event cap to avoid a visible cutoff. All automated/annotated evidence supports owner review; it cannot approve aesthetics, native controls or actual-song listening. No BL08 or commit/push.

## 2026-11-23 — BL08 preserves approved visuals when audit finds no necessary correction

Owner approves the visual direction and authorizes BL08. Responsive/quality/resource checks support keeping the current production scene. Existing Low mode supplies lower geometry, one aurora layer and reduced DPR; do not add another fallback or tune accepted materials without evidence of need. Record shader/GPU/driver-memory/native measurements as unmeasured instead of deriving them from vsync cadence and CPU buffer sizes. Separate the installed R3F-created Clock deprecation from WebGL errors; dependency migration would affect the shared host and is outside this Bloom pass. Carry native/real-song gates forward; BL09 still requires owner authorization.

## 2026-11-23 — owner skips Bloom BL09

Owner explicitly skips the proposed final cross-landscape musical acceptance phase. Preserve the approved BL08/Bloom baseline and stop; do not re-request the skipped gate or claim its tests passed. Existing evidence limitations remain factual. This instruction does not authorize further production changes, commit or push.

## 2026-11-23 — APP01 separates audio ownership, processing health and musical activity

Owner approves the application audit roadmap. Implement only its first reviewable phase: typed analysis-start results plus independent processing health, propagated to existing adapters and a visible shell status/recovery area. A received track is insufficient to declare successful analysis. Preserve all approved scene files, musical calculations and the boolean element-attachment API used by development diagnostics. UI status uses the existing low-rate timer; musical features stay outside React state. Error reasons survive teardown in the owning source publication. Context-specific recovery actions do not trigger permissions automatically, and synthetic fault checks are never labeled native capture verification. Stop for APP01 review; broader layout, transactional switching, startup, compatibility and documentation reorganization remain later phases.

## 2026-11-24 — owner-approved orthographic tilt enables physical Bloom water

A horizontal lake is edge-on under Bloom's original level orthographic view. Owner approved a3°downward neutral pitch after isolated framing/grid comparisons; retain projection/zoom/pointer bounds and shift distance/fog/backdrop bookkeeping only inside Bloom. Replace the flat card with GPU-displaced geometry; concentrate mesh density around the existing small ripple packet instead of uniformly oversampling a360unit foreground. Use the installed orthographic-compatible Reflector for one capped mean-plane capture, then coherent normal distortion/aurora environment shading. Measured whole-scene GPU p95 stays below4.9ms on the target GTX1660SUPER headless samples; this supports the bounded pass here, not a universal performance claim. Other generators/materials/MI remain byte-identical. Physical depth now occludes submerged foreground bank geometry; disclose this for owner visual acceptance rather than changing mountains or pretending composition pixels are identical. No next phase or commit without authorization.

## 2026-11-26 — APP02 keeps the working source until a replacement succeeds

Analysis owns one input, and preparing it closes the previous context, so a playing file cannot keep running behind the tab picker. Instead of a new multi-input analysis design, App releases the file, remembers it and its position, and reloads it (paused, same position) if sharing is cancelled, denied or fails. Cancel restores immediately because ECHO cannot close the native picker. Opening a file while a source is active first probes it with a throwaway element; the current tab or file keeps running unless the browser can open the new file. A per-request token stops a slow earlier request from undoing a later one. Failures use a role=alert region; routine status stays polite. When large text leaves too little room above the controls, Options pins to the top like the existing short-window rule. Scene files changed only in their fallback strings.

## 2026-11-26 — APP03 loads secondary landscapes on demand and reports context loss from the shared host

Bloom (first view) stays in the main bundle; the other three load as chunks, preloaded at idle only after the first real frame (the page is idle during canvas setup, so plain idle scheduling fetched them before Bloom drew). Unloaded choices keep the current landscape on screen; latest choice wins. Context loss is reported by `LandscapeCanvas` into a change-only store, so no scene file or per-frame React state is involved; Restart remounts the landscape by key. A deliberate analysis reset after >250ms main-thread gaps remains and is recorded, not changed.

## 2026-11-26 — APP04 qualifies Chromium automatically and leaves other engines to owner checks

Owner chose "approve without download", so Firefox/WebKit were not installed; their rows stay MANUAL in the support matrix rather than being inferred from Chromium. Only one production change: the unsupported-sharing message now distinguishes an insecure page from a browser with no tab sharing (phones), instead of telling phone users to use localhost/HTTPS. The video-only (Firefox/Safari-style) message is left unchanged until a real browser confirms the behaviour. A forced page freeze pauses media by browser policy; the app reports it accurately and Play recovers, so no lifecycle code was added.

## 2026-11-26 — Bloom is rebuilt from the Resonant Monolith reference

Owner asked to scrap the previous Bloom and start over from the reference, visuals first. The scene is rebuilt on the unchanged shared app and `BloomScene` contract; old code, tests and docs remain in git history only. Layout is defined in screen fractions measured from the reference and converted for a fixed, slightly upward-pitched perspective camera with a fixed vertical field of view, so the monolith keeps its reference proportion of screen height at every aspect ratio. The reference is never loaded at runtime.

## 2026-11-26 — Bloom ranges are full 3D terrain held under their approved crest line

Owner chose full 3D (over painted 2.5D cards or a hybrid) for real light, snow, reflections and possible later camera motion. Each range is a height-map band in which every point stays below the camera's line of sight to its column's crest, so the approved BR1 silhouette is guaranteed and tested while ridges add relief underneath. Custom shaders must end with three.js's colour-space conversion; mist is placed relative to each range's crest because nearer ranges hide the lower slopes of the ones behind.

## 2026-11-26 — Bloom sky is a direction-based dome sharing aurora state with the ranges

The sky and aurora are computed from the world view direction (mirrored below the horizon), so BR5 reflections can render a correct mirrored sky without another pass. Curtain placement uses the reference's 16:9 screen fractions. Aurora phases and brightness live in one module-level uniform set shared by the sky and range materials, because only one Bloom exists at a time and React's lint rules forbid per-frame mutation of render-created values. Phases wrap per curtain, so motion loops seamlessly; reduced motion holds a fixed pose.

## 2026-11-26 — Bloom rivers are painted by the mountain shader, not separate meshes

Planned ribbon meshes on single ranges were mostly hidden: flat ribbons were cut by the sloping terrain, and each range shows only a thin strip above the next. The mountain shader instead maps each fragment's world position to the reference's screen fractions with the fixed camera and adds glow near the river paths. Rivers then flow across ranges with natural occlusion and reflect correctly in the BR5 pass. Trade-off: they follow screen paths rather than individual valleys, and all terrain fragments pay the path-distance cost.

## 2026-11-26 — Bloom framing adapts on narrow screens; GPU timers are the performance measure

Narrow screens widen the field of view just enough to keep half the reference width visible, and raise the horizon only as far as the view widens; landscape shapes keep the approved framing exactly. This is safe because sky, aurora, rivers and reflections are world-locked through the fixed reference mapping. Frame-capped and uncapped headless timings proved meaningless for cost; GPU time is measured with EXT_disjoint_timer_query_webgl2 in a throwaway build. Optimisations must show no visible change (pixel comparison) and are not credited with savings smaller than run-to-run variation.

## 2026-11-26 — Bloom's music response is light-only; parallax is the only movement

Owner chose light responses plus mouse parallax, with no music-driven motion of the monolith, crystals or camera; mountains and water geometry stay still (planar reflection needs flat water). One controller reads the analysis once per frame and feeds shared uniforms; hits must be fresh, same-session and new, and mid hits are routed by which mid band rose more. Idle keeps the approved pose; playback raises the monolith 3%. Parallax needs a real mouse (fine pointer with hover and mouse pointer events) and motion allowed.

## 2026-11-26 — Bloom's lake looks up its reflection per pixel on a subdivided plane

Owner reported the reflection splitting along a line and shifting sideways on an NVIDIA GTX 1660 (Brave, Hyprland), also with music off, the mouse still, on Low, under X11 and with ANGLE on Vulkan. Throwaway builds isolated it: a plain mirror still split, removing the reflection removed it, and a frozen frame kept it, so it came from Bloom's reflection pass, not the display. The cause: the lake was two huge triangles reaching behind the camera, and the projective lookup interpolated across GPU-clipped triangles was imprecise. The lookup is now computed in the fragment shader from the local position, and the plane is 96×48 cells. The owner confirmed the test build no longer splits. Headless Brave never reproduced it, so the owner's machine is the check.

## 2026-11-26 — Bloom reads song structure, judged against the song itself

The owner compared Bloom with their Monolith Lake sketch and chose: keep the fixed camera; add song structure; darken toward a night mood as the song builds; take the warm bass slit and the aurora hue shift. A structure layer (`structure.ts`) reads section loudness, builds and drops. Levels from the shared analysis vary a lot between songs: the generated test song's drop only lifted the kneed bass from 0.23 to 0.4. So loudness is measured against the loudest section so far (with an absolute floor), and a drop is a sharp bass jump close to the song's loudest bass so far, at least 1.25 times its recent level. The averages start at the first audible level; after a drop the section average catches up quickly and builds are ignored, so the new section isn't read as another rise. Idle stays the approved look. The seam now follows the bass, re-routing BR8's high-mid mapping. Thresholds still need checking against real songs.

## 2026-11-26 — Nocturne glow is added over the approved frame, not through a bloom chain

NT16 adds glow, streaked wet-floor reflections and haze to Nocturne (owner-chosen review items 1, 2 and 4). A standard RenderPass → bloom → OutputPass chain would move tone mapping to the end of the frame and change the untonemapped neon fixtures and the approved resting view. Instead the frame renders exactly as before; a second small render draws only the light sources (others black, for occlusion), three.js's bloom blurs it, and the blur is added on top. The blur favours its tightest sizes, so the architecture stays black, as on the reference board. Glow, floor streaks and haze all follow levels Nocturne already computes and are skipped while every light is off. Idle stays pixel-identical and costs no extra GPU time.

## 2026-11-27 — Nocturne's skyline is static, unfogged and fitted to the sky strip above the bridge

NT17 adds distant towers (roadmap item 1). From the fixed camera the sky shows only in a narrow strip above the bridge, so the towers are staggered there with gaps for a faint glow to show them as silhouettes; a first draft with wide, solid towers filled the strip and read as nothing. They stand past the fog's far end (74 m) and inside the 100 m far plane, so they are drawn without fog in authored dim colours rather than moving the fog or the camera. The skyline is static and is not a glow source, so it adds no music mapping and no per-frame work; idle changes only in that strip. The longer violet strips, angled accents and bridge tubes join the existing light groups, so the NT13 treble and bridge responses drive them unchanged.

## 2026-11-27 — Nocturne's cyan windows glow brighter without more spill, and the gate never goes dark

NT18 (owner-approved change to NT13 choices). Cyan was underused because the window grids peak around 30% while magenta reaches full. Raising only the windows' own emission in Audio (2×, capped at 0.7, below where the untonemapped cyan clips) restores the cyan/magenta balance without changing their spill, timing or bands, so the walls don't wash cyan and NT13's spill calibration stands. Black window panes stop the magenta spill tinting them. The resting view gets a focal point from a constant gate floor in the gate's usual colour, in every mode (owner's choice, so Manual "All off" also keeps it). The floor sits in the atmosphere state, so the existing halo, floor beam, glow and streak passes all follow it; the cost is that those passes now run at idle (about +0.3–0.55 ms headless). After owner review, the first uncapped version was rejected: near panes clipped to flat slabs and their glow filled the mullions. Capping below clipping and lowering the windows' NT16 glow to 60% keeps the pane grid; the measured cyan area gain shrinks accordingly (an 80% glow clipped again).

## 2026-11-27 — Nocturne's rain is lit by the scene's lights in its own shader, not by three.js lighting

NT19 adds light rain. One instanced mesh of thin quads falls on the GPU from a time uniform, so the CPU does no per-streak work. Each streak sums the current colour and intensity of the seven spill lights and the gate with three.js's point-light falloff, so rain shows only near lit fixtures, as on the reference board, and follows the lights rather than adding a music mapping. The rain is on its own layer seen only by the main camera, which keeps it out of the wet-floor reflection, and the glow pass hides it like the haze, so it adds no passes. It is hidden with reduced motion.

## 2026-11-27 — Nocturne's puddle ripples reuse the magenta response's accepted bass hits

NT20 adds ripples without a new music mapping. A ring starts only on a bass hit that the main magenta response has already accepted, so it is gated exactly like the approved bass pulse (freshness, Reactivity, Manual, reduced motion) and lands with it. Two findings shaped it. Weak bass-line onsets also pass that gate and crowded the kicks' rings out of the small pool, so rings need at least 35% of full strength. The floor beyond about 15 m is seen too flat for a ring to read, so rings start only on the near reflections of the wall fixtures, where they visibly bend the streaks. The floor shader skips the ring loop when none is active.

## 2026-11-27 — Nocturne's steam is lit like the rain and freezes with reduced motion

NT21 adds three slow plumes at existing vents, each beside a different fixture, so they take its colour. They use the rain's approach (their own shader summing the spill lights and gate), so the light-gathering code moved into a shared `sceneLights.ts` rather than being copied. The noise lattice repeats every 64 cells and the upward scroll wraps on that period, so long sessions stay precise without a seam. The owner chose to freeze the plumes with reduced motion: slow steam held still isn't motion, and the scene keeps its atmosphere.

## 2026-11-27 — Nocturne's neon flicker: one strip, accepted treble hits, a soft fixed pattern

NT22 makes one minor strip (far-left violet, owner's choice) stutter like failing neon. Group materials can only change together, so that strip got its own material that follows its group exactly, times a flicker factor. A stutter starts only on a treble hit the violet response already accepted, so it is gated like the approved treble response. To stay well clear of strobing, it is a fixed pattern of three eased dips over 0.35 s that never drops below 20%, at most three dips a second, at least 10 s apart, on a thin strip. The minimum hit strength is a quarter of full: the generated song's accepted hits never reached the planned half.

## 2026-11-27 — Nocturne lifecycle checks use a real tab switch, not a forced freeze

NT23 found that the debug protocol's forced page freeze leaves a headless page hidden after "resume", with no animation frames at all, and pauses the audio element, so it can't show whether a scene resumes. The review switches to another tab and back instead, which hides and re-shows the page as a real background tab does. The scene resumed at 60 fps with its effects. Instrumentation lives in a throwaway copy of the build, so the production sources stay untouched. Frame metrics count callbacks that share a frame timestamp as one frame.

## 2026-11-27 — Crimson shaders guard pow() inputs and dither the sky

The dotted lines on Crimson's valley floor were NaN pixels: `pow()` of an interpolated feature that can dip just below zero. Both uses are now clamped, and a unit test requires every `pow()` in the terrain shader to take a guarded input. The sky's dark gradient banded in 8-bit output, so it uses three.js's built-in dithering (which needs the `<common>` chunk for `rand()`). Both fixes leave the approved look unchanged apart from the defects.

## 2026-11-27 — Crimson's sun is a clear focal point at rest

The owner chose a brighter idle sun (20% of full, from C04's 5.5%) plus a dark-red sky halo and a hot magenta glow on the far slopes at the sun's base, after reviewing the scene against its reference. Both glows follow the existing sun activity, so the music mapping is unchanged. The valley-base glow is applied after the terrain's fade into the night sky, because the slopes around the sun's base are about 100 m away, where that fade would hide it; it is masked to far terrain so the foreground stays dark.

## 2026-11-27 — Crimson's crimson edges come from a backlit rim, not hairlines

The reference's crimson ridge edges were faint in the scene: the public music style draws the crest lines at about 12% at rest, and they are one-pixel hairlines. Rather than brightening hairlines (which break up), a backlit rim term lights mountain surfaces turning edge-on to the camera while facing the sun behind the ranges. It follows the surface shape, so the edges are continuous and smooth. It is limited to the mountains, steady at rest, and applied after the night fade so distant outlines keep their rims. The music-driven contour lights stay on top unchanged.

## 2026-11-27 — Crimson's terrain is darker than its sky; the rims carry readability

The owner chose a moderate darkening (option a) after the steady rims and sun glow were added. Only the terrain's base shading is scaled (valley floor and foreground most, mountains less), leaving the rims, glows, music lights, haze and the far fade into the sky as they were. This reverses part of the 2026-11-16 readability lift: readability now comes from the crimson rims rather than broad fill, closer to the reference. The nightshade sky stays, so the mountains read as dark silhouettes against it.

## 2026-11-27 — Crimson's sun sits behind a camera-following far ridge

The flat cut under Crimson's sun came from the far valley floor. The terrain streams past while the sun stays 88 m ahead, so terrain can't hold permanent peaks in front of it. A separate ridge strip 75 m ahead travels with the camera like the sun. Its profile is defined where it appears against the disc and projected onto its own plane, so coverage (owner option b: 25.1% of the visible disc, top half clear) is measured and tested. Its ends tuck behind the side mountains so it reads as part of the far range, and it carries the same crimson rim and sun-base glow as the terrain.

## 2026-11-27 — Crimson's foreground gets leading lines from its folds, not taller dunes

The approved quiet-valley rule keeps the floor under 1 m, so the empty foreground is solved with shape and light rather than height. The existing folds became broader and are stretched along the valley, so their crests converge on the sun in perspective. Each crest is drawn as a thin antialiased crimson line using the fold value's screen-space width; the mountains' edge-on backlight was tried first, but on a floor seen from above it gave a broad sheen. Because the folds come from noise, the lines come and go along the journey.

## 2026-11-27 — Crimson's layers come from a darker near range, measured by distance band

The owner chose pronounced mountain layers (near about 13, middle about 18, far about 23). A throwaway build painting mountain pixels by distance band, at the deterministic reduced-motion camera, gave per-band measurements. They showed the far ranges already lifted by the night fade and only the near layer missing, so the near mountains are darkened (easing out between 20 and 40 m) instead of adding haze to the far ones. The gradient is smooth with distance; distinct layers come from ridges overlapping at different distances, which avoids stepped tone lines across single slopes.

## 2026-11-27 — Crimson's sun-cut ridge is removed

The camera-following ridge in front of the sun (see "Crimson's sun sits behind a camera-following far ridge") is withdrawn at the owner's request. At 75 m it moved with the sun in front of visibly moving terrain, which read as stuck to the globe. Pushing it and the sun beyond the terrain fixed the motion, but the owner preferred no ridge, with the sun at its original 88 m. Lesson for camera-following elements: they need to sit beyond everything visible that moves, and they need checking in motion, not only in still frames.

## 2026-11-27 — Crimson's far valley waves become one swell at the sun's base

The stacked bands under the sun were the music-driven valley waves: launched far ahead, they are thin slivers while the floor is seen edge-on, and several stack in dense passages. The waves now fade in with distance, and each launch briefly swells the existing sun-base glow, so the bass still reads at the horizon as one soft pulse (owner option b). Launches are unchanged, so the music mapping is the same. Measurement showed the waves never visibly reached the near floor even before, so their travelling fronts are now only briefly visible mid-distance. Making them roll visibly toward the camera would be separate tuning.

## 2026-11-27 — Lavender's layers separate with horizontal mist at each foot

The reference separates its ranges with pale mist at the foot of each layer. Lavender's ridges were flat tones meeting with hard edges, and its only valley mist was music-driven and faint. A steady mist now rises from each ridge's own base line and fades upward, stronger on farther ridges and absent on the front one, with the nearer ridges hiding what lies below their outlines. Measuring from the nearer ridge's outline was tried first; on the steep, jagged flanks it drew vertical columns. Sky and ridges dither, as in Crimson, so the pastel gradients and the mist don't band.

## 2026-11-27 — Lavender's crests carry a tree-line fringe on the authored outline

The reference's ridges end in a fine, irregular fringe of trees, and Lavender's ended in smooth, faceted lines. The fringe is a separate, pure function added on top of `ridgeHeight`, not a change to the authored peaks. That keeps the approved silhouettes, the sun clearance and the outline used by the illumination and traces as they were. It's hashed per slot and periodic with the terrain tile, so it's steady and seamless. It's finer on farther ridges, for aerial perspective.

## 2026-11-27 — Lavender's front layers lighten; its warm light widens

The reference keeps even its nearest ranges pale and spreads a soft peach light across the low sky. Lavender's front ridge was much darker than the rest (a step of 38 in brightness against about 10 between the others), and its warmth stayed near the centre. The three nearest ridges were lightened by less the farther they are, keeping the front ridge the strongest silhouette, as the art direction asks. The front ridge's upper colour was held clearly darker than ridge 5's, because their crests carry no mist to separate them. The sky glow and the mist's warm tint now share one `WARM_LIGHT` setting, so the haze picks up the same warmth as the sky across the whole width.

## 2026-11-27 — Lavender's sun glow softens at rest only; grain is static

The reference's sun light fades out with no ring, and Lavender's resting corona strands drew a thin ring. Softening them at all times would change the approved music response, and a first version that restored the crisp strands only gradually failed the corona onset assessment. So the extra width and dimming apply at rest and are cleared at about a quarter of full activity, and the approved music-time values stay. The owner chose static, screen-fixed grain over changing grain: it adds no motion or flicker and needs nothing for reduced motion. The ridges slide under it when they travel, which at this faintness isn't yet checked in motion.

## 2026-11-27 — Nocturne detail stays in existing batches and follows existing light

The owner approved more detail on the existing industrial assets. Small hardware is concentrated in the first three facade bays, and the bridge/curb detail leaves the central view open. All 531 added boxes use the existing non-emitting steel/frame/recess/asphalt batches; emitter transforms and music mappings stay intact. Two small shared maps add hardware wear without new lights or imported assets. A first map darkened the scene too much, so its base was lifted to retain the accepted wall readability. Resource disposal and repeated scene/quality switches were checked; native performance and owner appearance remain separate review items.

2026-11-27 correction: owner identified lost upper cyan panel faces after the asset-detail pass. Reverting shared hardware material maps restores them in a fresh render, while preserving the additional geometry. Keep original steel/frame/downpipe materials; the previous map decision is superseded. Transform equality alone did not establish visual preservation.

## 2026-11-28 — Tests and scripts are TypeScript run directly by Node

The app was TypeScript, but its 69 test files and 155 scripts were plain `.mjs`, so nothing type-checked them. No document chose plain JavaScript; it avoided a test dependency. The owner chose to convert them. Node 24 strips types itself, so they stay dependency-free: `npm test` runs `node --test tests/*.test.ts`, and a third project, `tsconfig.tools.json`, adds them to `typecheck` and `build`. This is Stage A: it allows untyped parameters (`noImplicitAny: false`) and is otherwise strict. With that setting TypeScript types empty arrays as `never[]`, so collector arrays and report objects are annotated `any[]` / `Record<string, any>`, and test stand-ins for browser and analysis objects are cast at their boundary. Stage B, typing every parameter (about 2,900 more errors), is a separate owner decision. Archived scripts under `docs/evidence/**` stay `.mjs`, and past docs keep their original file names.

## 2026-11-28 — Tests are fully strict; browser scripts stay at Stage A

Turning on `noImplicitAny` for both folders gave 2,887 errors: 203 in tests and 2,684 in scripts. The tests call the app's own typed code, so they got real types: option types for fixtures, typed helper signatures, `as const` keys, and inferred collector arrays. In the scripts, most parameters act on untyped JSON read back from the browser, so full strict there would mostly have meant writing `any`. The owner chose strict tests only. `tsconfig.tools.json` became `tsconfig.scripts.json` (Stage A settings) and `tsconfig.tests.json` (extends it with `noImplicitAny` and Vite's types). `scripts/nocturne-response-matrix.ts` is imported by a test, so it is checked strictly and typed with the scene's own target types. 45 explicit `any` remain in tests: mutable stand-ins for the readonly feature view, fake browser objects and a few small fixtures.

## 2026-11-28 — Bloom seam and crystals become level bars

Owner request. While music plays, the monolith's seam fills from the bottom with the overall level and has a peak cap; the left crystal rises with the bass and the right with the highs. The owner accepted the defaults: the seam follows the overall level rather than only the bass, which tends to swing between empty and full, and at rest (paused, stale, Reactivity 0) the seam is fully lit and the crystals sit still, so the approved calm scene is unchanged. The overall level weights the loudest band at 60%, because a plain six-band average left a loud beat at about a quarter of the bar. This replaces the BR9 "seam throbs with the bass" brightness as the seam's main response; the bass warmth and hit flash stay. Reduced motion keeps slow bars, no cap and a third of the crystal travel.

## 2026-11-28 — Bass hits flash aurora light over the whole landscape; rivers react strongly

Owner request: the whole landscape should light up on bass hits, not only snow and mist, and the rivers ("those lines") barely visibly reacted. Each fresh bass hit now lifts every range surface with a short aurora-tinted flash (~0.3 s), and briefly lifts the curtains and their light by up to 40%. The rivers follow the louder mid band at double sensitivity with faster envelopes, up to +250% brightness and a 2× halo, and flash with bass hits. Measured: the plain mid average read ~0.2 on strong chords and detected kicks ~0.35, which is why both sensitivities are doubled rather than only the limits raised. Off at rest, on mid hits, at Reactivity 0 and under reduced motion.

## 2026-11-28 — Lavender sun centred and doubled

Owner request ("make the sun bigger and centralize it"), 2× chosen. The sun's centre was repeated in 7 shader and script places; it now comes from one `SUN` definition in `corona.ts`. Size scales the disc, haze and corona radius and, in the shader, every strand displacement, so the corona's movement keeps its proportions (the music-driven terms are fixed shader coefficients, so scaling only the settings' amplitudes halved the relative movement). Line widths stay the same so the strands stay crisp. The cast light reaches only 1.4× wider, to keep the ridges from washing out. The corona check's assessor now reads the sun geometry from the scene instead of hard-coded pixels.

## 2026-12-12 — Bloom mountain relief and treble light

The owner left the choice of Bloom improvement open. The broad snow bands obscured the slopes and the ranges crowded together beneath the monolith. Redistributing the mesh samples across the skyline gave the summits more definition within the existing triangle budgets. Each range now has its own mist elevation so the valleys can fill while the summits stay clear. The mountains share the crystals’ smoothed treble response. This lets high frequencies pick out exposed ledges without another onset detector or moving the terrain. The existing bass flash and river timing stay intact.

## 2026-12-12 — Nocturne crossing depth and musical windows

The reference shows a second vertical run of windows beyond the bridge. Three gridded windows above the gate now share the final three steps of the existing cyan midrange sequence, so Manual, silence and reduced motion use the same controls as the side windows. Cool backlight follows the existing slow depth light. The gate keeps its emission and timing, while thicker bars, less bloom and a softer rise in the stacked haze keep the opening readable at full light. The first draft’s overly bright blue pavement reflection prompted the switch to attenuating the new haze in linear light.

## 2026-12-12 — Nocturne music contrast

Reserve brightness for impacts by scaling the main magenta sustain independently of its accent and capping steady cyan panes at 0.50 within the existing 0.70 peak. Keep the bridge and violet cooldowns and the original flicker trigger strength. Feed stronger local light to the existing rain and metal shading, and let the actual fixtures drive pavement reflections. Mix slowly smoothed activity with intensity for alley depth so dense sections can brighten without a full-scene flash. Manual controls bypass the new audio balance.

## 2026-12-12 — Restore Nocturne panel visibility

The owner reported missing panels after the contrast pass. Restore the full steady window range (about 0.61), brighten the recessed magenta faces independently of their surroundings and retain the faster impact decay. Reuse existing instance light buffers when the layout effect runs again because the lighting driver holds references to them.

## 2026-12-12 — Nocturne attack alignment

A confirmed onset already carries both observation and publication timestamps. Count the elapsed observation time toward the visual attack up to its peak, so delayed confirmation cannot consume the whole flash. Respond immediately to bass energy while waiting for confirmation. Remove the extra wait on recessed panels and use the existing bridge step of 120 ms for simultaneous sweeps. Keep the previous retrigger limits and use only actual detected events to start a sweep. No tempo prediction or shared audio changes.

## 2026-12-12 — Nocturne existing mesh refinement

The owner clarified that detail belongs on the existing elements. Retain the alley layout and separate the shaped metal cases from their current emissive faces. Share one mesh per repeated profile and batch the pipe fittings and bridge rails with their parent elements. Near vents and shutters use folded cross sections. Distant blades and slats retain the simpler geometry. No changes to the light envelopes, camera or audio pipeline.

## 2026-12-13 — Starsector SS01

The owner chose a first-person interceptor, a projected canopy display and a voyage that continues on quiet music. Review the two-region loop between Aurelia and Vesper before adding Glacialis or The Abyss. Use a single batched cockpit mesh, procedural skies and projected star trails. The HUD draws independently of render resolution so fine markings remain legible in Low.

Keep flight inference in the scene. Repeated low or mid attacks with sustained activity qualify a groove even at steady volume. A sustained energy jump relative to the passage can charge faster. A single hit can light the cockpit without initiating a jump. Complete each jump with one destination change and a recovery period. The shared analyzer, capture and playback code stay unchanged.

## 2026-12-13 — Starsector SS01 response revision

The owner approved a projected drive core and an outward wave for each confirmed low hit. Start the core on measured bass energy and use the event to launch the wave. Give each instrument three adjacent measured bands with fast attacks and short releases. Retain slower atmospheric lighting. The reference showed a receding planet and growing star trails. Start showing the buildup during groove confirmation, expand the tunnel from the flight path and vary travel with the live music. This supersedes the original fixed charge durations. The destination order and audio analyzer stay unchanged.

## 2026-12-13 — Starsector SS02 Glacialis

Extend the SS01 loop to Aurelia → Vesper → Glacialis → Aurelia. The same destination weights drive gradual arrivals and cockpit light. Five distant procedural comets sit behind one batch of spinning ice prisms. Standard draws 104 fragments and Low draws 56, preserving the largest forms. Fade the ice away from the navigation reticle and drive core. Reuse fast high-band energy and high hits for the tails, and the drive core response and sub-bass for ice light. Flight timing and shared music analysis stay unchanged.

## 2026-12-13 — Starsector SS03 and landscape visibility

A sustained groove could hold the tunnel indefinitely. Keep the music-driven buildup, allow release after two seconds of full flight and force exit at four seconds. Give the destination 20 seconds without a new charge after the exit clears. Qualify the next jump from cruise. Keep bass waves and instruments live throughout. Remove the projected sphere above the center console at the owner's request. The aiming marks, speed arcs and charge indicator remain.

The Abyss follows Glacialis and returns to Aurelia. A stylized shader projects a hot foreground disc and wraps its far side around the dark center. Bass brightens the gas while smoothed intensity changes the apparent bending of the stars. The effect is artistic. The quiet route retains its 90 seconds of audible playback per destination.

## 2026-12-13 — Starsector busy passages

The owner requested fewer jumps. A steady kick could satisfy the old activity test and volume peaks could bypass rhythm altogether. Require three seconds of sustained activity with six distinct attacks in a rolling 1.65 seconds and at least two onset bands in the last second. Group hits within 80 ms for density while preserving individual instrument responses. Rising volume can accelerate an established charge. Losing the pattern for more than 0.6 seconds cancels charging.

## 2026-12-13 — Cockpit meter alignment

The panel rails diverge toward the outside. Use the rail positions at each bar corner to set the full-scale shape and shorten it in the shader. This keeps the same clearance across both screens without changing audio sensitivity.

## 2026-12-13 — Starsector navigation map

Use the existing HUD canvas at console depth. Cruise position follows route time. Charging illuminates the remaining path and ignition starts accelerated travel, so cancellation never reverses the marker. The ship reaches the destination by the earliest tunnel exit. Reduced motion suppresses arrival enlargement. At widths up to 740 px or heights below 500 px, use the upper right to avoid the audio controls.

## 2026-12-13 — Song structure becomes a shared module

The owner wants builds and drops to drive scenes beyond Bloom, starting with Starsector. Bloom's `structure.ts` moved unchanged to `src/audio/music/structure.ts` so any scene can create its own instance. It stays a pure function of kneed band levels rather than joining `MusicFeaturesV1`: each scene already reads levels at its own sensitivity, and publishing structure centrally would need one shared calibration that has not been checked against real songs. The ARCHITECTURE rule against beat detection was narrowed to tempo tracking and track classification, because seconds-scale structure was already approved for Bloom. Thresholds are still tuned only on generated songs.

## 2026-12-13 — Starsector charges on builds and jumps on drops

The owner wants builds and drops to drive the jump. Starsector feeds its own copy of the shared structure layer with the same kneed six-band levels Bloom was calibrated on. A rising build shows from its start in the cruise pickup and starts a charge at build 0.45. While the build stays above 0.3, the charge cannot cancel on a sparse rhythm and holds at 0.9, so a busy build no longer spends the jump before the drop. A drop launches ignition from cruise or charge. Ignition now grows the warp and the charge from their current values over its 1.6 s, so a drop without a build has no jump cut. The first version set the charge to full at launch; the owner saw the drive readout, ring, route line and lamps snap from a low value to 100%. The groove detector stays as the fallback for music without clear drops. Drops during recovery, the tunnel or the final dissolve are ignored, which keeps the 2–4 s tunnel and the 20 s pause. Known limit: true silence before a drop restarts the structure warm-up, so that drop falls back to the groove path.

## 2026-12-13 — Starsector shows song structure as "Subspace Resonance"

The owner asked for a cockpit display of the song structure under a scientific-sounding name, and chose the glass HUD at the upper left and the name Subspace Resonance. FIELD is section loudness, PRESSURE the build-up, RUPTURE a drop marker, over the last 60 s. The trace samples the flight's structure copy every 100 ms into fixed buffers in `resonance.ts`, so it is independent of frame rate and allocates nothing per frame, and it clears on a new source. It is drawn on the existing HUD canvas with the HUD's parallax. Hidden at widths up to 740 px or heights below 500 px (the route map occupies the glass there) and under reduced motion, where structure is not read. The Options help does not name the mapping.

## 2026-12-13 — Nocturne reacts to builds and drops

Step 4 of the song-structure plan; the owner chose Nocturne first. Nocturne feeds its own copy of the shared structure layer the same kneed six-band levels as Bloom and Starsector, unchanged thresholds. A build closes the fog's far plane by up to 14 m, lifts the gate and street glow and the depth light, quickens the rain by up to 80% and brightens the cyan windows' steady emission (below the existing emission cap). The owner approved brightening the windows instead of the proposed faster sequencing, because the sequence step is shared with the bridge sweep from earlier timing review. A drop surges every group's level 80% of the way to full with a ~0.1 s eased attack, following the structure's 2.6 s decay, at most once per 6 s cooldown, keeping each group's existing ceilings; reflections and spill follow the levels. The rain now runs on its own accumulated clock so its speed can change without drops jumping. Manual and Reactivity 0 are untouched; reduced motion keeps the slow build response with no surge. All prior Nocturne tests pass unchanged.

## 2026-12-13 — Starsector flight between jumps

Keep slalom separate from the jump detector. Use recent attack spacing, section strength, activity and the shared build and drop envelopes to accelerate the approach. A loud section with strong repeated accents can continue the run when quieter subdivisions are missed. Leave room for the destination to show through as the music settles. Advance the bank and the alternating close rocks from one travel coordinate. Both quality levels keep the six close passes, with fewer distant rocks on Low.

Reuse confirmed low onsets for the console and celestial response. Allow four overlapping wave fronts so one kick does not erase its predecessor. The planet, nursery star, lead comet and black hole each change apparent size and emit their own colored ripples. Fade the effects as the tunnel takes over and disable slalom and pulses in reduced motion.

## 2026-12-13 — Steady forward travel in Starsector

The owner selected a stable viewpoint. Keep manual mouse look and let musical activity control the speed of smaller debris and length of radial star trails. Remove automatic banking, alternating close passes and the blue console wave. Preserve low-onset timing for the main celestial objects and tunnel.

## 2026-12-13 — Celestial pulse rollback

Remove kick-driven celestial scaling and circular ripples together. Keep the softer lighting levels, instrument response and tunnel wake while the owner considers a new bass treatment.

## 2026-12-13 — Starsector trail surge

Scale star speed, length and count continuously with section strength, builds and drops. The owner selected a 60% FIELD threshold with release below 50%. Ease toward three times the current count at full reactivity. Integrate travel separately to preserve the existing jump and route timing. Use one fixed buffer with up to 4,800 quads on Standard and 2,400 on Low. Soften trails near the flight axis and during warp.

## 2026-12-13 — Reduce trail density

Lower Standard base and variable counts to 400 and 660. Low keeps half the Standard count. Preserve speed, length and the 60% surge with release below 50%.

## 2026-12-13 — Asteroid entrances and environmental depth

Admit individual rocks at the far plane based on distance traveled. Only newly arriving rocks depend on surge strength. Keep existing rocks moving until they pass, with cleanup on warp or interruption. Use the same approach distance for each region's depth layers and reset it on arrival. Distant stars shift less than nearby moons, comets and gas. Preserve the steady cockpit and approved musical response.

## 2026-12-13 — Interceptor cockpit depth

Connect the existing interceptor silhouettes at different depths in the same mesh. This keeps the canopy opening and instrument layout while allowing the beveled housings and switch caps to catch light from each region. Derive facet normals after aspect correction. Project the desktop route overlay at the depth of its glass so it stays seated during mouse movement. Keep the compact route clear of the audio controls and preserve the existing reduced-motion behavior.

## 2026-12-13 — Crimson Horizon reacts to builds and drops

Step 4 of the song-structure plan, second scene; the owner approved the proposal. Crimson feeds its own copy of the shared structure layer the same kneed six-band levels as the other scenes, with unchanged thresholds. A build adds up to 0.5 to the mountain rims' strength and 0.25 to the valley-floor fold lines, adds up to 0.35 to the haze density and 0.4 to its warmth, and widens the sun halo. A drop launches one valley wave at 1.4 times the drop strength, larger than any bass wave (at most 1). It reuses the existing wave pool and lifetime, and swells the sun's base no more than a full bass hit. A drop also flares the halo and corona with a ~0.1 s eased attack that follows the structure's 2.6 s decay. Walking speed stays fixed at 24 units/s per the 2026-11-22 decision. Reactivity 0 and the developer Legacy profile are untouched. Reduced motion keeps the slow build response with no wave or flare. The song state lives in its own scene ref, so a hot reload remounts it rather than keeping an older shape.

## 2026-12-13 — Song structure opening window

The Crimson browser check found a false build in a steady intro. The shared layer seeded its averages from the first audible frame, and with no analyser smoothing that frame can hold mostly silence, so the seed landed low and the opening read as a rise. Which frame came first depended on timing, so Nocturne's run had passed by chance. For the first second of audible music, every average (energy, short, section, highs and the drop references) now follows the level with a 0.15 s time constant before taking its usual timing. Builds cannot start before 4 s and drops before 8 s, so nothing is lost. Thresholds are unchanged. This applies to every consumer: Bloom, Starsector, Nocturne and Crimson Horizon.

## 2026-12-13 — Starsector's drop opens the tunnel

Owner review of the structure run found the held charge already showing most of the hyperdrive (warp 0.62 at the 90% hold), so the drop added little. While a build holds the charge (build at or above the 0.3 hold level), the warp now eases toward 0.28 × charge^1.4 instead of 0.72 × charge^1.4. Star trails still lengthen with the charge, and the tunnel's core starts to open. Ignition grows the warp from its current value rather than from the curve, so neither path can jump. A groove charge without a build keeps the original curve, because it launches at full charge rather than waiting for a drop. Charge timings, the DRIVE readout and the jump sequence are unchanged. The Subspace Resonance FIELD trace is drawn thicker over a dark outline so it stays legible over the blue tunnel and the Vesper nebula.

## 2026-12-13 — Nocturne's drop lives in the air

The owner found that the drop lit the panels up completely at the peak of a song. A softer even lift (0.35 instead of 0.8 toward full) still felt out of place. The even lift was the problem: every fixture changed together, unrelated to the music. Offered a pattern-preserving lift, an atmosphere-only drop or no drop effect, the owner chose the atmosphere-only drop. The drop no longer touches any neon fixture, window, panel or bridge section. It adds up to 0.35 to the gate and street glow and 0.2 to the depth light, whose cap rises by the same amount. It also moves the fog's far plane out by up to 14 m, on its own envelope with a 0.5 s attack, so the fog clears past its resting distance instead of popping. Timing, the build response and Manual are unchanged.

## 2026-12-13 — Starsector's trail surge needs a maintained FIELD peak

The owner saw brief FIELD spikes fire the trail surge (the "dash") for moments at a time. The surge now starts only after FIELD has stayed at or above 60% for 2 s. It still releases below 50%, and the level and speed response to FIELD is unchanged. The spikes come from the shared structure layer: any silent gap, however brief, restarts it and re-seeds its averages from the next frame, so chopped or gated intros make FIELD jump. This was true before the opening-window fix, which makes the jumps slightly faster. That layer is unchanged here and is proposed as a separate fix.

## 2026-12-13 — Brief silence pauses the song structure

Any silent frame used to restart the shared structure layer. In a chopped or gated intro the next frame, often part-silent, then re-seeded the averages, so FIELD jumped up to 0.58 in one frame, and the 8 s drop warm-up restarted. A drop right after a dramatic pause was never detected. Silence shorter than 1.5 s while music is live now pauses the structure. Averages, warm-up, section and build hold, and only the drop envelope keeps fading. Longer silence and input that is not live (paused, stale, Reactivity 0) still settle and restart as before. This applies to Bloom, Starsector, Nocturne and Crimson Horizon. It narrows the earlier known limitation to silences of 1.5 s or more.

## 2026-12-13 — Bloom's song structure drives the aurora itself

Bloom's first structure response darkened the scene toward night, thickened the fog and sent a swell and a ring burst at a drop. The owner found that almost nothing changed and asked for something bold. Measured on the generated song, a late build read darker than the intro, and the drop's sky swell sat behind the mountains. The aurora, Bloom's hero, did not answer the structure at all. It now does, as light only, so the 2026-11-26 rule (no music-driven movement of the monolith, crystals, camera, mountains or water) holds.

A build's charge quickens the aurora's drift up to 3× and stretches its curtains by up to 50%, and darkens the sky behind them by up to 40%. It also lifts the build mist up the slopes, speeds and brightens the rivers, and gathers a halo round the seam. Loud sections get their own slow envelope, which is held back during a build so the drop keeps its payoff. A drop sets off a storm that swells over about 0.15 s, not as a strobe, then follows the drop's 2.6 s decay. The curtains flare, grow and drift up to 6× faster, the sky round them takes their colour, the land catches their light, and a surge runs down every river. Curtains reach at most half the screen height, because stretched further the tall right-hand curtains became flat walls of colour. The sky rolls highlights off with their hue kept, instead of clipping them to white. Total aurora brightness is capped at 2.5. The bass flash and the storm both add to the land as it was before either, after a kick during the storm turned the snow nearly white. Reduced motion keeps the slow charge and loud-section brightening as light only: no storm, surge or stretched curtains. At rest every new response is off, and idle frames match the committed code pixel for pixel.

## 2026-12-13 — Bloom's seam is off at rest

The owner asked for the beam in the middle (the monolith's seam) to be off when the landscape loads. This replaces the 2026-11-28 rule that the seam is fully lit at rest. At rest (loading, paused, stale, Reactivity 0) the seam is now an empty level bar, a faint carved groove at 12% of its light, and its reflection in the lake goes with it. While music plays it fills with the overall level as before, and when the music stops it drains back to off over about 0.6 s. The bass warmth, hit flash and song-shape halo are unchanged and still zero at rest.

## 2026-12-13 — Nocturne railway and reactor slice

Widen the existing facade layout for a single elevated track. Use the existing drop count for one dispatch per event and defer scheduled trains during builds. Discard calls while the track is occupied or recovering so a train cannot replay a missed drop. Preserve independent neon channels. Route the first accepted ripple to the foreground and use the same hit for spray and steam.

Keep the selected High preset when switching landscapes. Use Standard rendering for landscapes without a dedicated High profile. This keeps their existing visual budgets and lets Nocturne raise its rain, reflection and steam quality in place.

## 2026-12-13 — Nocturne interconnected megastructures

The owner chose linked towers to replace the N3-01 reactor. Open the skyline above the railway so both bridges remain visible during a crossing. Reuse the magenta bass, cyan midrange and violet treble channels from left to right. Let up to four overlapping waves travel along the conduits so a new kick can arrive before the previous wave reaches the far tower.

Limit the rolling blackout and recovery to the towers and conduits. Keep the beacons, street and train independent so the viewer can follow a crossing through a drop. Reduced motion retains the slow build lighting and suppresses the waves and blackout.

## 2026-12-13 — Nocturne city scale

The first linked towers occupied the same depth range as the factories. Their large panes and short walkways made the train look nearly as tall as the landmark. Place the towers beyond the street fog and use smaller window banks, foreground rooftops, cable stays and receding bridges to show scale. Keep the central crown in frame and let the right tower extend above it. Narrow the city on portrait screens to keep all three frequency channels visible while preserving the street and railway proportions.

## 2026-12-13 — Nocturne rain and atmosphere

Keep the approved city framing. Light rain and steam with the nearby shop lights and the moving headlamp as well as the existing fixtures and gate. Redistribute the existing streaks toward the camera and shade their endpoints. Use the existing planar reflection for broken neon and small rain impacts. Keep the stronger bass rings distinct. Reuse the vent noise for a slower bank of mist behind the railway. Reduced motion freezes both vapour layers and hides falling rain and moving rain rings.

## 2026-12-13 — Nocturne city activity

Keep ambient motion on the district clock so the neighbourhood stays active during quiet music. Let the existing shop and bass levels modulate the two signs. Limit electrical faults to the red sign, with a short dip below normal brightness and a small shower of sparks. Freeze the projection, fan and air traffic with reduced motion and suppress faults entirely. Keep the aircraft behind the towers so the gaps frame their passes.

## 2026-12-13 — Nocturne musical choreography

Use the street's perspective to show the direction of a build and its release. Share one bass pulse clock across the bridges, curb strips and tower floors so they stay together. Require both onset activity and section energy for the groove. Compare current energy to the preceding section to release the chase promptly when activity lingers after a fall. This also keeps steady quiet music from constantly triggering a breakdown. Reduced motion retains slow changes in colour and build level and suppresses the drop wave and rhythmic chases.

## 2026-12-13 — Starsector jumps only on a drop at the hype

The owner found hypertravel too frequent and sometimes early, and asked that only 80% of the hype trigger it. Three paths used to launch a jump: about 3 s of a busy groove (in any section) followed by a full charge, a build-up that faded before its drop and then finished charging, and any detected drop, including a bass entrance at low FIELD. Now only a drop launches, and only when FIELD (section loudness) is at 80% or more at the drop or within 3 s after it. FIELD lags a new section, so in the generated song it was 0.69 at the drop and reached 0.8 half a second later. Grooves and builds still charge the drive but hold at 90% with the tunnel mostly closed. The owner accepted that songs without a sharp drop no longer jump; the route still advances every 90 s. The route now also advances during a charge, so a long groove cannot hold the ship in place. Early drops (first ~20 s) bring FIELD up more slowly and may not reach 80% within the window.

## 2026-12-13 — Nocturne railway signals

The owner wants rain and smoke to read as weather. Keep precipitation at a constant pace, let only passing trains bend the steam and ease the indirect light on both effects over 850 ms. A paired railway signal gives the existing accepted bass onset a fixed origin and a visible direction. Its 240 ms sweep starts at the centre on the attack frame. Builds progressively fill the same housings in amber. Keep the groove, drop and skyline mappings and leave the shared audio analysis unchanged.

## 2026-12-13 — Grooves no longer charge Starsector's drive

Once only a drop at the hype could jump, a busy groove still filled the DRIVE gauge and then sat at 90%, through a whole chorus when FIELD stayed high and no drop came. The owner chose to stop grooves charging rather than release on FIELD or a timer. Only a build-up charges the drive, and the charge lets go once the build falls below its hold level, whatever the rhythm is doing. The gauge rising therefore always means a build, which may end in a drop. Rhythm still drives debris, trails, speed and how long the tunnel holds. This replaces the groove part of the 2026-12-13 rule above.

## 2026-12-13 — Nocturne sleeping giants

The owner chose section-scale movement for the megastructures. Separate scattered permanent rooms, window banks, vertical shafts, facade outlines and bridge lights in the existing batches. Let the street and railway keep the individual hits. A drop holds the towers awake for five seconds unless the music breaks down. A sustained groove can take over or wake them independently, with separate thresholds for entry and release. Use a 2.4 s rise, a 5.5 s retreat and a 12 s bridge cycle so the architecture stays legible through busy passages. Verse and outro are approximated from sustained section energy and silence.

## 2026-12-13 — Nocturne street placement

Treat the raised pavement and railway deck as the two endpoints for a steep industrial service stair. Keep the NOVA blade overhead to clear the approach. Turn the vending cabinet into the shop return and use muted product lights so it reads as part of the storefront and leaves the curb clear.

## 2026-12-13 — Redline first drive

Keep the vehicle near the origin. Measure travel in metres and express the bending roadway and recycled scenery in a frame tangent to the road at the car. The 5 km route closes on full cycles of the bends, suspension and wheels. The preview uses repeated 500 m roadside scenery with instanced grass and batched infrastructure. Keep the paint in App state so it survives a landscape switch within the session. The owner chose a steady Golden Plains review before developing music-driven speed or adding other regions.

## 2026-12-14 — Redline driving dynamics

Use the shared slow intensity envelope for speed so isolated hits have little influence. Keep 55 km/h as the quiet cruise and try 155 km/h as the upper limit for owner review. Limit acceleration to 5 m/s² and coasting deceleration to 4 m/s². Integrate speed once for the wheels and landscape. Let acceleration pitch the body and speed widen the chase view by moving the camera back up to 42 cm with the approved lens unchanged. Wind turbines run on elapsed time to keep the wind independent of the throttle. Reserve beat and section choreography for later.

## 2026-12-14 — Redline route regions

Keep the original 5 km loop and place Golden Plains across the seam. Repeat small roadside details every 500 m while landmarks use full-loop positions in the same draw. Terrain samples the region at its own road coordinate so the next landscape comes into view ahead of the car. Sky colours and ridges follow the car through 220 m blends. Low removes the outer pine stand to preserve the foreground silhouettes. The lake uses procedural highlights to suggest reflected sunset light.

## 2026-12-14 — Redline composition and highway detail

The owner approved the scenery and wanted more of it visible. Move the chase camera back and up to reveal the road ahead while preserving the lens, horizon, physical car dimensions and speed response. Use the bend direction to place chevrons in the existing roadside batch. Fade small road details with their projected size to limit shimmer.

## 2026-12-14 — Redline musical lighting

The owner asked for greater emphasis on the scenery after RL04. Reduce the desktop and portrait width targets to 18% and 35%. Put rhythmic movement on the highway edges, treble highlights in the landscape and the longer song changes in the sunset. Reuse the existing song structure detector, keep the camera free of beat motion and disable the added lighting in reduced motion.

## 2026-12-14 — Redline Full Throttle

Use actual speed for both effects so the existing acceleration and coasting limits smooth the response and reduced motion retracts the wing. Try a 100–138 km/h deployment range and introduce trails from 120 to 155 km/h. Batch the Blender mesh into the existing car geometry to share its paint and shading. Draw the four fading trails on one transparent plane attached to the chassis.

## 2026-12-14 — Redline road stability and drop response

Half-metre shoulder cuts reversed contrast nearly every frame at 55 km/h and 60 Hz. Use a continuous worn strip, screen-space fine grain and speed-filtered paint edges. Keep the musical edge reflections.

Trigger turbo once per detected drop, independently of sustained speed. Try a 90 ms attack, 1.4 s hold from ignition and two-second release. Double available acceleration from 5 to 10 m/s² at peak boost within the 155 km/h limit. Let speed maintain the wing and trails as boost fades. Reserve the exhaust glow for turbo so a drop remains visible even at the speed limit.

## 2026-12-14 — Hold Redline turbo through the drop

The fixed release could end a boost during a sustained drop. Let a detected drop start turbo and renew a 1.4 s hold while smoothed bass and energy reach 55% and 65% of their respective peaks in that drop. Brief gaps can use the remaining hold. Silence cannot renew it. Let the boost ease out on a breakdown and cancel quickly on stale playback. A new launch still requires a new drop.

## 2026-12-14 — Separate drop launch from sustained speed

Keep the initial 1.4 s turbo burst, then fade the extra acceleration, exhaust glow and tail light trails together. Sustained energy renews the speed target and keeps the wing up. Speed alone no longer produces trails. Require the speed hold to end before another drop can relaunch the burst.

## 2026-12-14 — Preserve ordinary drops and fade on long runs

The owner chose 12 seconds of continuous action. Restore the full drop response and the speed-driven trails above 120 km/h. Fade turbo and trails from 12 to 14 seconds while maintaining the speed target and wing. Count brief musical gaps within the same run. A fresh drop after the hold ends starts a new run.

## 2026-12-14 — Redline car refinement

Keep the wedge, wing and chase framing. Model the rear shoulders, lip, recessed lamp lenses, exhaust tips, diffuser and wheel components as reusable parts in Blender. Export millimetre coordinates with the existing paint swatches and assemble the mirrored parts locally. Batch fixed details with the shell. Each wheel uses a single mesh and keeps its existing axle and rolling radius. Use a moving sunset reflection in the paint shader and keep the lamps aligned with the trail origins.

## 2026-12-14 — Redline weathered asphalt

Anchor tyre wear, paint scuffs and staggered repairs to the road, with a 5 km repeat. Keep fine aggregate in screen space and filter the intermediate grain by speed and pixel footprint to limit shimmer. Preserve the continuous shoulder and musical reflections.

## 2026-12-14 — Redline road stability

Keep the travelling bass reflection. With audio off, the road coordinates jumped sideways on the wide landscape triangles. Use a 16 m centre strip for the road and two wide outer strips for the fields. Lengthen moving aggregate along the road and fade the fastest detail with speed while retaining fine static grit.

## 2026-12-14 — Nocturne crossing models from Blender

Build static structure in Blender and keep anything that reacts to music in code. Bake only ambient occlusion, since the lights change with the music, and export plain GLB with no Draco or meshopt. The generator fits the steel around the code-driven emitters. A browser check confirms they keep their pre-NB01 matrices. The old boxes stay as the fallback while the model loads or if it fails. Leaving the scene disposes the GPU copies and keeps the parsed file in the loader cache.

## 2026-12-14 — Redline roadside vegetation

Concentrate six-triangle clumps near the highway and shorten the grass by the shoulder. Recycle the field 32 times per loop, fading distant stems into the terrain before they wrap. Generate the same root positions for both quality presets and omit a subset on Low. Use the turbine angle for wind so acceleration cannot speed up the gusts and reduced motion freezes the field.

## 2026-12-14 — Redline grass depth and terrain

Use ten triangles per grass clump for curved blades, crossing silhouettes and a raised base. Recycle at 100 m and vary orientation to keep the field within 140,000 Standard and 75,200 Low triangles. In the canyon, carve the existing outlines and use the same random sequence to preserve later landmarks. Keep nearby sandstone in the scenery mesh and distant alpine ranges in the sky shader. Offset the ridges at different rates and frame the sunset through a lower central valley.

## 2026-12-14 — Redline lake reflections

Reuse the ground shader and mirror the view direction into the sunset. Approximate each reflected sail with a tapered silhouette projected from the boat's existing anchor and mast height. Keep broad swells tied to the lake and animate small ripples in reflected sky coordinates using the turbine clock. This keeps the highlights readable at speed and freezes the water in reduced motion without another rendering pass.

## 2026-12-14 — Redline atmospheric lighting and clouds

Use the same regional mist colour for the hills, ground and roadside objects. Let the haze thin with height so distant peaks and turbine blades stay distinct. In the sky shader, compare cloud density with a sample toward the sun to light the edges. Vary the rays with cloud cover and the existing build and drop signal. This puts the strongest musical changes outside the sun's disc and keeps the effect in the existing rendering passes.

## 2026-12-14 — Redline car lighting

Derive the visible surface angle from the deformed car so the clear coat follows the suspension and wing. Reflect a simplified sky, horizon and regional ground palette using the sunset direction from the sky shader. A slight curvature across upward-facing panels narrows the roof highlight. Project shadows and red spill directly onto the existing pavement using the wheel and lens mounts from the car. This keeps the response local to Redline with no extra scene render or new audio input.

## 2026-12-14 — Redline speed and musical accents

Sample the rendered frame along the direction of travel at the sides of the viewport. Keep the central 38% sharp. Blur follows speed above 85 km/h while the radial stretch follows the existing turbo envelope. The extra draw and framebuffer copy are skipped when both effects are inactive. Drive the small camera offset from acceleration and distance so the vibration follows the route and stops when acceleration ends.

The owner moved bass from the road to the sky. Use low onsets for a soft pulse in the sky and clouds, and midrange onsets for the travelling road-edge light. The midrange is a proxy for accents such as snare hits. Keep separate timing so the strip's 280 ms interval never suppresses a bass hit.

## 2026-12-14 — Redline landscape response

The owner could see the road sweep but had trouble seeing the other accents. Keep the midrange sweep and give the surrounding landscape independent responses to sustained band energy. Start the sky pulse at confirmation so detector latency no longer consumes part of its decay. Brighten the cloud edges and extend the rays while holding the disc steady. Give sub-bass a slower horizon glow. Use low mids to move light along the field and ridge contours, high mids to light blades and reflectors, and fast treble accents to pick out grass tips and water crests. These ranges overlap the broad onset channels, so a single sound can drive several surfaces.

## 2026-12-14 — Redline sunbeams on bass hits

Use a separate 115 ms exponential decay for sunbeam length and brightness. Sustained bass can keep the clouds lit while the rays recede between kicks.

## 2026-12-14 — Redline sun geometry

Position a 3D sphere 620 metres ahead of the chase camera along the existing sunset direction. Scale the mesh on the same bass envelope as the rays. Use its surface normals for the sunset gradient and share foreground cloud and ridge calculations with the sky so the mountains still obscure the lower edge. The existing lake shader reflects the changing angular size without rendering another scene.

## 2026-12-14 — Redline sun intensity

The strongest beams blended into a white patch in the owner's canyon preview. Reduce the bass contribution to beam brightness and reach and cap sphere expansion at 15%. Keep the timing and resting scene intact.

## 2026-12-14 — Redline bass hits change sun size only

The owner removed the brightness reaction. Keep the low onset envelope for sphere scale and reflected size. Leave the ambient rays, build and drop lighting, and separate sub-bass horizon glow in place.

## 2026-12-14 — Redline follows Crimson Horizon's sun timing

The owner found Redline's repeated jumps too frequent. Match Crimson Horizon's production response with a 180 ms rise and 650 ms release for sustained bass. Reuse its onset envelope and take the strongest overlapping low accent. Preserve Crimson's three-to-one balance between sustained bass and attacks, scaled to Redline's existing 15% expansion limit. No new brightness response or change to hit detection.

## 2026-12-14 — Nocturne right-side street from Blender

Apply the NB01 approach to the stairs, freight door and NOVA mounting. New steel stays inside the old boxes' footprints so clearances near the lights hold. Nocturne's Blender scripts share helpers, and one loader serves each model file. Light parity now compares every lamp instance, emissive mesh and point light with the previous run, so no hand-made light list is needed.

## 2026-12-14 — Nocturne left-side street from Blender

Apply the NB02 approach to the ORBIT shop and the vending cabinet. Keep the roller curtain shallow, because ORBIT blends additively over it and deeper slats caught the shop light in bands. Each street pilot is a build script on one shared publish step, with one verifier that takes the pilot name.

## 2026-12-14 — Nocturne street end and cables from Blender

Apply the NB03 approach to the end wall, gate, shaft and cables. At 57 m behind fog, only outlines against the glowing gate and haze read, so the detail goes there: gate rails, the lintel and hood, window framing and hanging cables. Far parts get no chamfers and a 512 px AO map. The cables export as a second, unbaked piece, because thin tubes waste a baked map. New spans hang where their low middle crosses the dark bands between the shaft windows, so the cyan panes stay visible.

## 2026-12-14 — Nocturne mid-street ground floor from Blender

Model repeating wall fixtures as a few unit meshes, placed as linked copies that share one AO map, and merge them into one draw call on load. Shared AO is approximate for copies away from the baked spot, which does not show at 17–50 m through fog. A left-hand copy is the right-hand unit turned half a turn, not mirrored, so faces keep their winding when merged. Turning also mirrors each unit's offsets along the street, so check lights on both walls. The units keep the old parts' on-screen depth, which the stretched street group had made 1.8 times their drawn depth.

## 2026-12-14 — Starsector cockpit hull from Blender

Rebuild only the cockpit's unlit hull in Blender, from the same calls the code airframe makes, and keep every light, meter, screen and the glass in code, drawn in the same mesh and shader. The model is exported in unstretched frame space so the existing shader still fits it to the screen width; small round details survive the stretch from 4:3 to 21:9. Contact shading is baked into vertex colours (no texture), on edges split to 0.15 screen half-heights, with 512 samples and two neighbour-averaging passes. Without the shading the chamfers are barely visible. Portrait keeps the code airframe and never downloads the file, which also serves as the fallback while loading or on failure.

## 2026-12-14 — Crimson's stars follow the song's peaks

The owner tried a fuller night sky (layered stars, a galactic band, sunset strata) and withdrew it in favour of the existing sparse pink stars, made three times as many and tied to the song: they brighten with the build and flare with the drop, from the song-structure values that already drive the rims, haze and sun halo. The sky stays the plain nightshade gradient, so the sun and the crimson rims remain the focus. Four small original constellations form among the stars at the same peaks, drawing their lines in order and retracting as the music settles; they are fixed figures in the sky shader rather than links between the random grid stars, which would need a neighbour search per pixel and would look like a grid.

## 2026-12-14 — Crimson's constellations draw one line per beat

Following the song structure (build and drop) made the constellations creep out at an even pace and barely appear on songs without a clear build and drop, so they did not read as in sync. Each low-band onset now draws the next line; the 16 lines span four bars, a complete sky holds one bar and starts over, a drop completes it, and silence fades it. Low onsets are the kick and bass hits the sun pulse already uses; close double triggers count once.

## 2026-12-14 — Voice estimate from the existing spectrum, lab only

Estimate "a singing voice is leading" in code from the analyser spectrum already computed, with no separation model, backend or new dependency (D06). Combine weak cues (syllable-rate level modulation, pitch movement, vowel-like harmonic shape, centre panning when stereo) gated by harmonic clarity, and expose a melody envelope for a future lip flap. Keep it in the DEV lab until the owner has heard it on real songs; no production contract or scene change. Generated fixtures showed a solo voice separates clearly from pad, drums, piano and a plain saw lead, while a low voice under a mono band bed mostly loses the pitch track. That miss is recorded, not tuned away.

## 2026-12-14 — Voice estimate searches the vocal band and measures peaks against valleys

On a trap song the 808 and hi-hats took the pitch track and the rap went unseen. The rap also failed alone: at 100–130 Hz, harmonics a few bins apart were averaged into each other. The detector now looks only at harmonics in 250 Hz–5 kHz, measures peaks against their nearest valleys, counts formant peaks (bounded) instead of summing rises, and holds clarity across syllable gaps. The rap target (≥ 0.4) and the band target (≥ 0.45) are still missed and stay recorded. The pad rose to its limit and is reported as a regression rather than tuned away.

## 2026-12-15 — Lavender Peaks redesign reference

The owner chose [C · Windflower Ridge](../references/lavender-peaks/c-windflower-ridge.png) as the composition for the redesign. The meadow slopes up to the pines on the right, leaving a clear view through the misty valley toward the low sun left of centre. The generated painting is a visual reference only. The existing Lavender Peaks scene stays in place during design review.

## 2026-12-15 — Windflower Ridge static art study

Keep the approved blockout as a comparison and save the dawn pass separately. Painting light into the geometry lets the owner judge the snow, mist and meadow together from the fixed camera. The dense Blender meshes and painted lighting serve this still only. The choice of real-time geometry and how to animate the weather remains open.

## 2026-12-15 — Windflower Ridge ambient motion study

For the standalone Blender preview, keep the camera, sun and mountain geometry fixed. Vary the bend and delay of each plant around a shared travelling gust so the meadow moves together without the stems sliding. Use depth to separate the drifting mist across overlapping slopes. The eight-second loop is for review. It leaves the app's timing and audio mapping open.

## 2026-12-15 — Windflower Ridge replaces the Lavender Peaks renderer

The owner chose to keep one Lavender Peaks entry and retain its corona and sun pulse. Bake the fixed camera's painted sky, valley and foreground separately. Exclude the sun from the bake so its original music response can animate the disc and corona behind the terrain. Seven simplified ranges carry the mist and four instanced plant species move around their original roots. The former scrolling ridges and their light traces stay out of the live scene. The previous renderer remains in Git at `a27b989`.

## 2026-12-16 — Windflower Ridge responds to music in ECHO

The Blender motion study left the musical mapping open. The owner chose bass-driven gusts, midrange mist and treble pollen for the live scene. Keep the fixed dawn composition, existing sun and corona, and continuous ambient breeze. Use the six bands already read by Lavender Peaks. A delayed bend carries the gust across the meadow while the roots stay fixed. Mist builds and clears more slowly than the plants move. A curved response makes quiet high notes visible without letting loud ones push the pollen too far.

Standard uses the existing 170 pollen points. Low shows up to 64 during treble and keeps the resting scene clear. Reduced motion suppresses all three additions. The standalone Blender study stays independent of audio.

The owner also requested subtle mouse depth. The sun and sky keep the original framing. Shift each plant and pollen grain by its depth, keeping each stem and its roots together. Move the painted mountains as one distant layer because they share a single texture. Ease back to center on pointer leave or blur. Ignore touch and disable parallax with reduced motion.

## 2026-12-16 — Submit the meadow after the final draw

Use one nonblocking WebGL flush on the final pollen layer in Lavender Peaks. Testing showed that placement matters. Flushing before the first plant draw made the dropout worse, while flushing after the last layer kept the foreground visible. Disabling multisample antialiasing also avoided the failure in short checks but left jagged edges on fine stems. Keep the shared renderer settings intact. If the scene draw order changes, recheck that the callback runs last on both quality settings.

## 2026-12-16 — Stronger music response for Lavender Peaks

The previous trailing bend smoothed away the beat at the far end of the meadow. Keep nine samples of the gust strength at 50 ms intervals and interpolate by plant position. The stems rotate around their roots, preserving the ambient pose when the music falls silent. Give midrange mist a slower rise than pollen and let both settle between phrases. These changes are local to Lavender Peaks so the sun, camera and other scenes retain their existing behavior.

## 2026-12-16 — Lavender Peaks night direction

The owner chose night to replace dawn in the single **Lavender Peaks** entry. There will be no time-of-day selector. Keep the mountain layers readable in rich indigo and violet, with warm golden pollen above the lavender. Clouds conceal a large, detailed moon with a soft halo. On a musical drop, the clouds part and silver light reaches across the valley into the meadow. Reserve the full reveal for the drop so individual kicks can still drive gusts without repeatedly uncovering the moon.

## 2026-12-16 — Lavender Peaks moon reveal

Draw the moon and cloud banks procedurally behind the existing ridges. The approved paintings stay in references. Build-up lights the clouds with no opening. A reveal uses the shared song detector, which needs eight seconds of audible music to establish a baseline. A single strong kick can cross its threshold, so Lavender Peaks also checks for continuing or returning bass between 0.25 and 1 second after detection. This trades a short delay for fewer false reveals and may miss a brief drop. Hold the opening for 3.4 seconds and let the valley and meadow follow in sequence. Pausing cancels the hold and eases the light down. Reduced motion keeps the clouds closed.

## 2026-12-16 — Lavender Peaks landscape and flower lighting

Give the low end to the landscape. Sub-bass adds violet to distant ridges and bass brings out silver on snow and slopes. Both leave room for the stronger moonlight on a drop. Move the 400 ms meadow wave from bass to low mids and let the same wave light the lavender. High mids brighten and bend clusters, while treble catches scattered tips and lifts pollen. As in Redline, these cues follow frequency ranges. Multiple instruments can share a range. Keep the shared audio analysis, moon trigger and camera unchanged.

## 2026-12-16 — Reserve reactive landscape lighting for the visible moon

The owner clarified that the landscape should illuminate only when the moon appears. Keep the build-up glow in the clouds. Use the existing opening to fade valley and meadow lighting to zero as the disc disappears. Flower motion and mist still follow the music in darkness. Leave the moon trigger and timing alone.

## 2026-12-16 — Hold the Lavender Peaks moon through the musical phrase

The owner found the repeated fades distracting. Start a 15-second timer when the bass confirms a drop. A new confirmed drop renews the timer. Keep the moon through short rests tolerated by the song detector. After the hold, ease the clouds closed over five seconds. Pause, sustained silence and source changes retain their separate release or reset behavior.

## 2026-12-16 — Enchanted Lavender

The owner selected [concept B](../references/lavender-peaks/night/concepts/b-enchanted-lavender.png) for the moonlit view. The foreground lavender is the focal point. Patches of violet and rose light follow the slope, with a few warm fireflies among the flowers. Mist separates the dark ridges. A smaller moon and faint aurora leave the meadow prominent. The existing moon timing and lighting rules still apply.

## 2026-12-16 — Enchanted Lavender live rendering

The owner chose live review in ECHO using the Blender study. Keep the Lavender Peaks selector and its existing music response. Export the painted sky, valley and ground separately so clouds can cover the moon while the meadow moves independently. Share the flower geometry within each species and keep each plant’s original position and color. The study’s amber fireflies take over the treble lift previously used for pollen. Ambient drift continues under cloud cover.

## 2026-12-16 — Independent motion in Lavender Peaks

The owner wanted more movement after the moon reveal. Give the clouds, valley mist, flowers and fireflies different periods so the whole scene no longer repeats every eight seconds. Let the existing midrange response gradually change the aurora’s pace. Keep the moon fixed and use depth for restrained camera drift. Reduced motion holds the ambient pose. No new audio signals or changes to the drop detector.

## 2026-12-16 — Lavender highlights follow the sun pulse

The owner felt the moonlit meadow lit up too often and lost the rhythm. Use the Crimson and Redline sun pulse for every moonlit highlight in Lavender Peaks: 75% smoothed bass body and 25% low-hit attack, with the same rise and fall times. The valley snow and petal edges follow this pulse. Treble sparkle, high-mid groups and low-mid waves still move the flowers and fireflies but no longer light them. Sub-bass distance glow, moon timing and ambient motion are unchanged.

## 2026-12-17 — Sustained motion after the Lavender Peaks reveal

The owner found the valley too still once the clouds parted. Use the existing opening, musical intensity and bass body to vary the speed of each layer continuously. Let the camera ease forward more slowly, with the meadow moving farther than the ridges and the moon anchored. Give low hits room in the existing 400 ms meadow wave even when the low mids are strong. Keep the light pulse and shared audio analysis unchanged so a stronger sense of movement adds no extra flashes.

## 2026-12-17 — Lavender Peaks moon halo

The owner could barely see the painted halo and chose to make it the focus of the second pass. Keep the lunar disc and cloud reveal intact. Give the surrounding glow a silver inner edge, a softer lavender falloff and a smoothed bass response. Only a confirmed drop launches a broad wave from the moon through the ridges and mist to the flowers. Individual kicks expand the halo without restarting that wave. The first pass's motion and shared audio analysis stay unchanged.

## 2026-12-17 — Motion within the Lavender Peaks moon

The owner found the disc too static and approved subtle expansion, a changing corona and passing clouds. Allow up to 8% expansion on the existing halo response, preserving the centre and orientation. Use the sky’s animation phases for the silver wisps and thin cloud so both pause with reduced motion. Keep the painted crater pattern and the previous drop timing.

## 2026-12-24 — Dead Air gives every programme its own way out of the screen

The owner approved five more programmes, custom drops and new channel changes, then added music shows, a drifting-rocks game and a news reporter, and had the concert, the band and an abstract liquid programme removed. There are now thirteen.

The kaleidoscope changes at every pixel, so it is a shader drawn into the same 640 × 480 picture. The other twelve stay on canvas. The room can't tell the difference, so its light, reflection and drops work the same way for both.

A drop used to throw every programme at the wall in the same way. Each now leaves in a way that suits it, chosen by a number in the room shader. That shader already uses all 16 textures a phone may allow, so the effects reuse the picture and add none. A drop always moves to a loud programme.

The owner asked for a header that tells people this is a TV channel. The set draws it over the picture, as a real one does, so it stays out of the room light and the drops.

Every programme is drawn once while the landscape loads. Without that, some first appearances in a song caused a visible hitch.

The first cat was built from separate parts, and the owner said it looked chopped. The new one is melted into a single skin with the tail growing out of the body.

## 2026-12-24 — Dead Air plays programmes drawn live from the song

The owner asked for the room to be cleared and the television to be the focus, so the pile of dead sets was removed and the camera moved closer. The board, one recorder, a few cables and the cat stay for scale and to catch the light.

Programmes are drawn each frame on a 640 × 480 canvas from layers painted once. Canvas drawing suits lettering, characters and flat graphics better than a shader, and one picture then feeds the tube, the room light, the floor and the drop. The room's four lights are averaged from that picture on the graphics card, so nothing is read back.

An instrument keeps the same kind of job on every channel, so changing channel never changes what the bass means. Channels change on a bass hit, and loud and calm parts have their own programmes. The picture leaves the screen on drops only, at most every 14 seconds, because the owner found repeated bursts in Starsector annoying.

The floor reflection is drawn nearer than a true mirror would put it. From this eye height a true reflection falls almost entirely below the view.

## 2026-12-24 — Dead Air is rendered ahead in Blender and lit live

The television is the only light in the room that changes, and light adds up. The room is therefore rendered once for each quarter of the screen, once for the street light and once for the small lamps. The scene multiplies each by the live colour of its light and adds them. That gives true bounce light for any picture at the cost of a few texture reads.

The owner asked for real 3D, so those renders are projected back onto the same room as geometry. Two smaller renders from the left and right fill in what the middle one could not see. The view looks through a window fixed at the screen, which keeps the television still while everything else shifts. The eye has to stay between the side renders, so this is a room to look into, not walk through.

Static moves but keeps an even brightness, so the room never flickers. The commercial and cartoon are drawn in code with their own lettering, so they look the same on every machine and can be animated later.

## 2026-12-24 — Bloom keeps only the monolith's hover

This replaces the entry below. The owner removed the rising water and the monolith's climb, plunge and spring. The stone keeps its up-and-down hover, which goes higher, lower and faster as the song gets bigger. They then asked for it to stay smooth, so it is a single sine wave and its size and speed are eased twice; a second, quicker wave was tried and dropped.

## 2026-12-24 — Bloom's water and monolith move with the song's peaks

Superseded the same day by the entry above.

This revises the 2026-11-26 choice of a light-only music response, at the owner's request. The lake stays flat because its planar reflection needs it, so the water is separate strands above it.

The owner limited rising water to hype and drops. Hype starts on a drop or at 80% section loudness, the level Starsector's jump uses, and holds for at least 4 s after a drop because loudness lags. That reading averages over about 9 s, so waiting for it alone left the water rising about 4 s after a loud part ended. The hype therefore also ends when the last few seconds fall below 72% of the section's level.

The monolith's plunge stops just above the lake and its climb keeps the top in view on a 16:9 screen.

## 2026-12-24 — Delirium highlight balance and reflection cost (D10)

Let each window keep its resting colour. Soften the extra light above that colour or 70% per channel, whichever is higher. This keeps the buildings distinct when the three bands overlap and avoids dimming a window when another band rises. Keep the arc's bass-driven width and reduce the surrounding light during sustained music.

Both wet sand and water already sample a blurred mirror. Halve the mirror dimensions and sample one mip level finer to keep the blur similar. The main view keeps its resolution and the mirror still updates every frame, so moving lights stay in time. The smaller target trades some detail in individual reflected windows for fewer pixels to shade.

## 2026-12-24 — Starsector's route map is a tilted ring that turns to the current place

On the flat ring the current place moved to a different side after every jump, and the place names were not shown with their markers. The owner chose the tilted ring from a mock-up. Turning the ring keeps the current place at the front left and the next one to its right, so the ship always flies left to right.

The map only reads the flight state and eases towards it. The swing runs during the tunnel, while nothing outside gives away the arrival. The flight phase word is gone because the lane, the names and the ship now show it.

## 2026-12-24 — Crimson Horizon's constellations advance on beats, not every bass hit

V05 meant four beats to draw a figure and four to hold it, but counted every low hit, so bass notes between the kicks doubled the pace. Keep the hits as the clock and require 0.36 s between lines. That separates kicks from offbeat bass at common dance tempos without estimating a tempo. Above about 166 bpm it takes every second beat.

## 2026-12-24 — Crimson Horizon's near slopes get rock layers

The owner approved rock texture on the near mountains, darker closest slopes and floor lines that fade near the veins. Draw the rock in the existing terrain shader, so the shape, triangle count and streaming stay the same. The first version used even ledges with soft shadows and looked like stacked scales, with contour rings on flatter tops. Beds now dip across the valley, vary in thickness, have thin cracks and lips, and show on steep faces only. Noise along the valley repeats after a whole number of cells per turn of the valley phase, which keeps it continuous across terrain chunks. Beds only a few pixels thick fade to their average so they don't shimmer.

The fold lines added on 2026-11-27 led the eye to the sun before the valley had veins. Since V04 the veins do that, so the lines stay at 35% strength beyond 6 to 8.5 units from the centre only.

## 2026-12-24 — Crimson Horizon's sun follows loud sections

The owner approved holding the sun about 45% open in loud sections and keeping the landscape darker during builds. This changes the 2026-12-17 rule that only builds and drops open the eclipse.

The shared section reading compares a song with itself, so a quiet song eventually counts as loud. The hold therefore also needs an overall level between 0.17 and 0.26, taken from the 2.5 s average so a breakdown closes the sun promptly. The light in the sky and valley is now separate from the sun's opening. A build gives them at most 15% and takes away the loud section's light. Dimming by 70% was tried first, but the rising level in an already loud song cancelled most of it. The drop's sweep starts from the light the valley had just before it, not a fixed 65%.

## 2026-12-24 — A bass hit must stand out from recent ones

Browsers deliver audio in chunks, so the detector often reads the same audio twice and sees no change. Between kicks its median threshold then falls to the noise floor. A faint wobble in a kick's tail passes as a hit, and the 0.12 s spacing rule blocks the real kick that follows. The lost kicks traced were 25 to 40 times stronger than the wobble.

Require a low-band peak to reach 20% of the strongest one in the last second. In simulated audio with three chunk sizes, missed kicks were 9.4% with no limit, 5.9% at 5%, 2.5% at 10% and 0.1% at 20%. The limit is relative, so quiet songs work the same way. Leave the mid and high bands alone to keep hi-hats and other soft detail.

Starsector keeps its own check on the measured bass. The two cannot double up, because its strikes have a minimum gap.

## 2026-12-24 — One reading of the song, and volume after the analysis

The owner approved both after a review of the audio engine.

**Volume.** A media element's own volume applies before Web Audio receives it, so the slider also scaled the analysis. The element now stays at 0.5, the old default that every landscape was tuned with, and a gain node after the analyser sets the heard volume. iOS ignores an element's volume, so the output gain is worked out from the value read back. The audio lab opts out because it uses the slider to choose the measured level.

**Song.** Each landscape ran its own copy of the structure detector from the moment it opened. The shared analysis now runs one too and publishes it as `song`, and a landscape copies it when it starts or restarts its own. Replacing the seven copies outright was considered. Keeping them preserves how each landscape treats Reactivity, manual mode and reduced motion, and the detector costs almost nothing. The current drop's envelope is left out of the copy, so opening a landscape never fires a drop that has already landed.

## 2026-12-24 — Subspace Resonance shrinks and leaves in silence

The owner approved a smaller panel because it covered part of Aurelia's planet even when empty. It stays on the glass, as chosen on 2026-12-13. The right dashboard screen was considered, but it already shows the treble meter. The gap above the planet is the one spot at the upper left that stays clear at every window shape checked. Two seconds of silence come before the fade, so a short gap in a song doesn't make it blink.

## 2026-12-24 — Vesper and Glacialis get rare sights too

The owner approved the star and the comet under the freighter's and wreck's rules. This changes the entry below: every place can now have one, and Vesper's first comes on the second lap.

The star stays lit until the ship leaves, because a new star that went out again would read as a flash. The wait for the next sight starts once it has settled. It always sits in a dark fold: over bright gas it burned out to a white blob, most of all on phones. The comet that breaks is the one in open sky left of centre. The lower right one was tried first, but its pieces disappeared behind the canopy.

## 2026-12-24 — Rare sights in Starsector ignore the beat

The owner approved a freighter at Aurelia and a wreck at The Abyss, just after asking for the repeating star bursts to go. Music therefore only decides when one may start. The limits per visit and between events keep them rare, and nothing flashes or repeats. Which visits have one follows a fixed spread instead of chance, so the first lap always shows both and tests can check it.

Both are drawn inside the existing sky shader, in their planet's own coordinates. They stay in place against the planet as the view moves, and the tunnel covers them like the rest of the sky. The wreck is measured along its spiral as it falls, so it stretches into a curved thread without extra geometry.

## 2026-12-24 — Drops leave Starsector's stars alone

The owner asked for the star bursts to go. Drops are detected whenever strong bass returns, so a push on the trails repeats through many songs and reads as a glitch. This removes the trail push added earlier the same day and the older, smaller drop response in trail flow and debris. Only sustained loudness, builds and rhythm move the stars now.

## 2026-12-24 — Starsector jumps in the colours of its destinations

The blue and magenta tunnel looked the same on every leg, and the 2 s dissolve hid the arrival. The tunnel now takes two colours from each end of the leg. The change finishes 1.7 s into the tunnel, before the earliest exit, so the colours never switch at the arrival itself.

Keep the flight's own warp easing gently, because the drive readout and the no-jump-cut limit depend on it. Only the drawn tunnel follows a faster curve. The walls tear away in uneven streaks with no bright rim, since the owner removed expanding rings.

The route map returns to the console on small screens, which replaces the upper-right position from 2026-12-13. The audio controls that used to cover the console now fade out during playback. Tall phones have a centre screen narrower than the place names, so there the names go below a smaller route.

## 2026-12-24 — Starsector drop hit and bass strikes

The jump waits for FIELD to reach 80%, which takes about a second after a drop. The owner set that rule, so keep it and make the drop itself visible at once. The hit scales with the drop, so a bare bass entrance gets less than a drop out of a build. The jump opens in 0.85 s, the shortest that stays inside the existing limit against jump cuts.

The bass reactions replace the pulses and rings the owner removed on 2026-12-13. Each is a short light at one place, so nothing changes size. Hits are at least 0.34 s apart, which keeps flashes under three a second for photosensitive viewers. Reduced motion turns them off.

In a steady generated beat the shared onset detector skipped about a third of the kicks. Every landscape depends on its tuning, so Starsector also watches the measured bass for a sharp rise instead of changing the detector.

## 2026-12-24 — Lavender Peaks light without a drop

All moonlight used to wait for a confirmed drop, so calm songs left the valley dark. The owner approved a soft light that follows the overall level through the closed clouds. It is capped at 36% so the drop stays the big moment, and it changes over about two seconds so it never flashes. Open-sky light takes over from it without a dip. It has its own uniform because the moon must not follow the music's level.

A build now widens a glow behind the clouds. The bright rim along the parting line waits until the clouds open, because on closed clouds it looked like lightning.

The stars and moon are painted into the same image as the aurora, so warping the aurora stretched the stars. The shader now finds stars by their shape, removes them from the moving layer and draws them back at fixed positions. The moon is recoloured from the same image. Neither needs a new asset, and the painted sky stays the only source.

## 2026-12-24 — Nocturne's station, figure and signs

The owner approved replacing the cool gate with a warm station entrance, adding a figure, and making the LAIN and BIDU signs follow the music. This supersedes NT18's cool gate colour. The station has its own colour and level, so the fog and street keep their cool mix. Its level is fitted to what songs reach (about 0.08 in silence, 0.23 when loud, 0.55 on a drop); a straight mapping left it almost constant. It ignores fog, which would turn the amber grey. Rain and steam reuse the gate's slot for it instead of taking another light.

LAIN's letters dim a little between bass hits so the lit letter stands out, and return to the usual glow when hits stop. A sweep always finishes before another starts. BIDU's extra spin is added to the resting orbit, so the sign is unchanged without music.

## 2026-12-24 — Antialias in our own buffer, not the browser's

Single frames were missing whole meshes in every landscape except Starsector on the GTX 1660 SUPER with ANGLE on OpenGL: Bloom's ranges, Delirium's headland, Nocturne's shutter. Under reduced motion the scene draws once, so a bad frame stayed on screen. Vulkan was unaffected. Dropouts stopped with canvas antialiasing off, and also with the same 4× antialiasing done in our own framebuffer, so the fault lies in the browser's multisampled canvas on this driver. The exact driver or browser cause is unknown.

`src/engine/multisample.ts` redirects the default framebuffer to a 4× RGBA8 buffer and resolves it after each frame. Redirecting at the WebGL level keeps colours, blending and every scene's own passes unchanged. A three.js render target would have changed tone mapping and colour conversion for the custom shaders.

This replaces the Lavender Peaks flush from 2026-12-16. A flush after every frame only made dropouts rarer: Bloom still had 70 in 479 frames under readback. `finish()` and `preserveDrawingBuffer` did not cure it either.

Follow-up the same day: WebGL can't copy from a multisampled buffer, which turned Redline's blurred sides black. `copyTexSubImage2D` now resolves to the canvas and copies from there. The fix sits in this module rather than in Redline so any scene can copy the canvas. It costs one extra resolve per copy, and only Redline at speed makes one.

## 2026-12-24 — Dusk falls over a long song in Redline

The owner approved the sun sinking into dusk during long songs, with headlights and the first stars. It runs on a clock of music played, because the length of a shared tab's song is unknown. Silence starts a new evening, and endless mixes return to sunset after about nine minutes so they don't stay dark. The light follows the clock with a 5 s lag, so nothing jumps when a song changes. Dusk stops short of night: the sun's top edge stays visible, since it is Redline's main bass response.

## 2026-12-24 — Redline's car reacts to kicks

The owner approved a suspension dip and a short exhaust flame, with the sun staying the main bass response and no flashing. The dip is a damped spring solved exactly, so it looks the same at any frame rate and overlapping kicks add no jitter. Flames are small, stay at the pipes and keep 0.3 s apart so rolling bass can't make them flicker.

## 2026-12-24 — Delirium bioluminescence and meteor reflections (D09 revision)

The owner liked the meteor shower and chose B and C to replace the circular bass ripples. Keep the existing motion of the sky, waves and wash. Use bass to brighten the foam from violet to electric blue and treble to pick out small points that move with it. Leave a faint violet fringe in silence.

The mirror’s blur softens distant meteors. Reinforce each one with a narrow reflection at the same horizontal angle, using its live position and brightness. Let the existing surface tilt and grain break the reflected light into fragments. This keeps the shower and its reflections together without extra geometry or a second animation clock.

## 2026-12-24 — Delirium ocean ripples and highlights (D09)

Place expanding ripples at four fixed points beneath the city and sunset. Fresh low onsets launch them at least 400 ms apart. Each lasts 1.6 seconds, so the next hit can reuse a slot after its wave fades. Using the onset timestamp keeps the radius independent of frame rate. Existing waves can finish on pause. A new source, zero reactivity or reduced motion clears them.

Bend the surface normals and catch light on the leading crest. The trough behind it gives the ripple contrast against the pink reflection. The existing treble response picks out steep facets using the same water texture samples. Fade both effects in the shallows so the original shore geometry, runup, foam and wet sand keep their timing.

## 2026-12-24 — Delirium cloud and horizon lighting (D08)

Keep cloud drift independent of the music. The bass warms the horizon above the pink reflection, mids light the sunward edges of the cloud bank and treble gives the high wisps a violet tint. Smooth the three bands over 420–850 ms on the way up and 960–1,500 ms on the way down so short hits leave room for the city, arc and streaks.

Use the cloud shader’s existing density, height and light estimates to shape the highlights in both views. The first pass lost saturation when mids and treble rose together. Concentrating midrange light on the brightest folds preserves the pink and violet shadows. Reduced motion and zero reactivity restore the original palette.

## 2026-12-24 — Delirium falling sky streaks (D07)

Keep the original sky at rest. Fresh treble hits launch individual trails with at least 160 ms between launches. Use the same six-band weighting and shared structure detector as Bloom and Redline. A build adds up to four trails per second and raises brightness. Each new drop requests eleven trails staggered over half a second. The detector needs eight seconds of audible music to warm up, and the timing depends on how strongly the bass rises.

Reuse sixteen slots and project the same positions in the sky and mirror before drawing clouds. No extra render pass or audio analysis. On pause, let visible trails finish and cancel queued launches. A new source, zero reactivity or reduced motion clears the sky immediately.

## 2026-12-24 — Delirium bass adjustment (D06)

The owner found the arc’s bass response weak. Give it a separate 40 ms attack and keep its 280 ms release. Increase the bass-driven change in width by 50% at equal pulse strength. The two light layers use exponential falloff, so scale the increase in reciprocal falloff to keep the resting profile and avoid clipping strong hits. Leave the city response and sustained halo unchanged.

## 2026-12-24 — Delirium neon arc (D06)

Keep the arc centred behind the clouds. Widen its bright core with the waterfront’s existing bass response so their timing agrees. Drive the wider violet halo with overall energy, using a 0.95 s attack and 1.35 s release to soften individual hits. Both views share the same values. Silence lets the light fade, while reduced motion or zero reactivity restores the original arc immediately.

## 2026-12-24 — Delirium city lights and reflections (D05)

Read the shared low, mid and high energies once per frame before rendering the mirror. Give each band a separate part of the harbour so changes in the music remain distinguishable at a distance. The waterfront responds to bass, window clusters to mids and the tower edges and crowns to treble. Use the same building and window seeds in both views. Camera, clouds, palms and waves keep their ambient timing.

Fade on silence, stale input and pause. Clear the previous response when fresh input from a new session arrives. Zero reactivity and reduced motion restore the original city lighting immediately, including on the last frame before rendering goes idle.

## 2026-12-21 — Remove the pre-Windflower Lavender renderer and unused utility components

The owner approved deleting code that nothing in the app reaches. This reverses the earlier choice to keep the historical fullscreen, performance and signal-diagnostic components in source. Removed the ten modules of the scrolling-ridge Lavender renderer that Windflower Ridge replaced, along with their nine tests and eighteen LP01–LP07, corona and sun-pulse scripts. Those scripts could no longer run against the current scene. `verify-lavender-steady-moon.ts`, `capture-lavender-sun.ts` and the Blender scripts stay because they work with Windflower. Everything removed remains in Git at `9a4b371`.

## 2026-12-21 — Delirium ocean and shoreline (D04)

Keep the same mesh budget and concentrate more vertices near the beach. Interpolate the vertical gap between the two surfaces on their shared grid so the foam follows the rendered waterline on both quality levels. Near shore, the water flattens into a sheet. Foam on the incoming crest travels inland while the foam at the edge follows the water back out.

Estimate which sand is still wet by sampling the same wave function 0.75 and 1.5 seconds earlier. This keeps the wet strip deterministic at any frame rate and lets reduced motion reproduce the same still without storing a history texture. Reuse the mirror for view-dependent reflections and soften the reflected lights vertically.

## 2026-12-21 — Delirium volumetric clouds (D03)

Move the four existing levels of cloud detail through the repeating 3D texture at slightly different speeds. The wisps overtake the larger clouds and their edges evolve without extra texture reads. Wrap each offset on the CPU before converting it to a shader float to preserve precision during long sessions.

Use the same offsets for the sky and its reflection on each frame. Reduced motion sets all offsets to zero to preserve the original composition. The clouds move independently of music.

## 2026-12-21 — Delirium palm wind (D02)

The owner approved ambient wind in the palms. Keep both trees in the existing Blender mesh. Export the `_WIND` point attribute with custom attributes enabled. Its sign identifies the tree, its first component's magnitude identifies the trunk or frond, and its other two components locate the vertex along the stem and across a leaflet. The smaller palm follows the taller one by 0.83 seconds. Reduced motion uses the original mesh pose.

The moving crowns change the reflected scene even after the mouse stops. Refresh the mirror on each rendered frame with the same wind time as the main view. Keep the D01 camera matrices cached when the view settles.

## 2026-12-21 — Delirium mouse camera (D01)

The owner approved gentle mouse parallax. Translate the level camera by up to 1.55 units sideways and 0.32 vertically. This keeps the horizon steady while nearby stones travel farther across the screen than the towers. Shorten the sideways range in narrow views. Ease back to the original position on pointer exit, cancellation or window blur. Reduced motion clears the target and velocity immediately. Refresh the mirrored view during camera movement and reuse it when the camera settles.

## 2026-12-21 — Delirium in perspective

The owner approved a full 3D rebuild before music mapping. Render the harbour and Blender coast directly in one perspective scene. Keep the level camera fixed and shift the lens to preserve the sky above the towers. Reframe the harbour and headland on narrow views. The second camera angle is a verification view only.

The beach and water share a grid. Vertex displacement moves the waves, and the depth between water and sand controls foam. A mirrored camera renders the fixed scenery when the view changes or WebGL recovers. Low uses fewer vertices and a smaller reflection. A sky sphere carries the luminous ring and stars, with clouds drawn by sampling a 3D density field along each viewing ray. The original Neon Shores painting remains in the repository as a reference.

## 2026-12-21 — Delirium ambient water

The owner approved the Crystal Skies composition under its current name, Delirium, and the first water animation. The skyline stays fixed. Cache its render between viewport changes and rebuild it after WebGL restoration. Drive the reflected light and surface ripples together. Measure the foam from the same painted edge on the water and sand meshes so it can cross the boundary smoothly. Reduced motion uses the approved still and renders on demand. Music response waits for a separate review.

## 2026-12-18 — Crystal Skies static preview

The owner chose synthwave direction A with a more prominent city across the bay. Use the generated Neon Shores artwork for the shore, water, palms and sky, with a separate Blender skyline. Rendering the skyline once per requested frame lets the water reflect the same buildings and keeps the spires visible when the view narrows. Keep the preview on key 7 so existing shortcuts stay put. Motion and music response await visual review.

## 2026-12-18 — Low hover above Crimson Horizon

The owner approved the final visual review (V08). Keep the low hover as the Crimson Horizon baseline.

The owner chose the middle preview, raising the centre from 6 to 11. Keep the disc clear of the pass even at the bottom of the drift and maximum bass expansion. Tie the slow motion to logical travel so terrain rebasing never resets it. Keep the halo on the same sightline and make room for the corona by lifting and vertically compressing only the figures projected near the centre.

## 2026-12-18 — Crimson Horizon ridge and mist lighting (V07)

The first pass lit a broad strip of mist across the valley walls. Give the ridges and mist different falloff from the base of the eclipse. Sun-facing crests catch a grazing rose light farther out. Squaring the same falloff for mist confines its glow to the hollows near the pass. Both use the existing build and drop lighting and fade out before the foreground. No extra draw pass or change to musical timing.

## 2026-12-18 — Crimson Horizon embers (V06)

Use one depth-tested point cloud for the valley so the banks can hide sparks. Reuse the high-hit envelope that already lights the sky. A generated attack reached only 0.106, so a soft curve lifts it to about 0.397 while retaining the peak and linear reactivity. Only the embers use this curve. The mask around the eclipse left little space on a phone. Bring the nearest paths lower and closer on tall screens. Keep the upper sky clear for the constellations.

## 2026-12-17 — Crimson Horizon constellations (V05)

The four completed figures formed a horizontal row above the eclipse. Give each its own turn. Use four low onsets to trace the stars and four more to hold them, keeping CS01's audible cues. This approximates a phrase without assuming a tempo or adding beat tracking. A drop completes only the active figure. Let the previous figure scatter for 1.15 seconds while the next starts. Anchor the grains to the arcs and use the existing moving cloud field for occlusion. On narrow views, move the figures inward and raise low stars clear of the corona.

## 2026-12-17 — Crimson Horizon valley floor (V04)

Keep the dense Blender mesh as an editable study. Recreate the profile in the existing terrain shader so the floor can stream continuously and share one branching path with the light. The full 29 cm cut hid the veins at the camera's low angle. Use 66% of that relief up close, falling to 10% from 7 to 21 units ahead. Fade the detail out between 24 and 44 units to protect the distant pass. A 0.75 m grid within six units of the center keeps the bank positions and fits 19,968 triangles per chunk under the 20,000 limit. Musical pulses illuminate the edges without moving the rock.

## 2026-12-17 — Crimson Horizon mist between ridges (V03)

Use the existing terrain shader and slow atmosphere signals. The mist fades in from 15 to 49 units away, with its height tied to the continuous valley coordinate and the secondary ridge field. Keep it off the valley floor and apply it before the musical contour lights. A peak at full haze can still hide the clouds when its chunk loads. Taper the far terrain below the pass from 90 to 108 units ahead, inside the stream's 112-unit safety margin.

## 2026-12-17 — Crimson Horizon mountain shading (V02)

Keep the 1 m grid within six units of the center so the valley floor and horizon retain their shape. Use 0.4 m spacing out to 20 units on each bank, then widen the spacing gradually. This gives 152 × 64 cells and 19,456 triangles per chunk, within the existing 20,000 limit. The worker samples two extra rows at each end so height filtering and slope normals agree at chunk boundaries. Continuous directional light on the banks replaces the three brightness bands there. The softer light over the crests follows the existing drop front.

## 2026-12-17 — Crimson Horizon pass and corona (V01)

The owner requested a fix for the moving cut across the sun and a different corona response. Retain a shallow sunset silhouette. Between 32 and 64 units ahead, blend the central terrain into a camera-relative saddle that rolls below the sphere even at full bass. Keep the authored foreground, outer ranges and logical coordinates for waves and contours. The disc still expands on bass. Measure streamer length from its moving rim in fixed units and let short arcs brighten along their curves. This replaces the pointed expanding loops while preserving the plasma surface and timing.

## 2026-12-17 — Crimson Horizon from eclipse to plasma

The owner chose Dark Eclipse for calm passages and Living Plasma for drops, then approved lighting the full landscape with that transition. Drive the sun, sky and terrain from the existing build and drop signals. Leave room during builds for the drop to fill the disc. Carry the extra light from the pass to the foreground over 1.8 seconds, keeping the build light ahead of it. Preserve the terrain, camera, bass response and beat constellations. Reduced motion holds the solar pattern still and allows slow build changes only. The concept images are references. The scene renders the effect procedurally.

## 2026-12-17 — Crimson Horizon valley and afterglow

The owner approved a second pass after the recording review. Keep the existing bass attacks and wave timing. Concentrate each travelling highlight along branching veins on the authored floor so the space between them stays dark. Use a separate terrain response with a 0.85 s attack and 4 s release so the ridges can retain light when the sun closes. A build alone cannot trigger it. Pause accelerates the fade and reduced motion suppresses the afterglow. The cloud edges, granular plasma and changing prominence shapes share the existing solar phase. Camera speed, palette, terrain, beat constellations and audio analysis stay unchanged.

## 2026-12-17 — Picture cards replace the landscape menu (UI12)

The owner asked for the cards to be the main selector. This reverses UI11's choice to keep the menu. The picker button between ‹ and › names the current landscape, so nothing is lost at a glance; ‹ ›, ← / → and keys 1–6 remain the quick keyboard routes. The cards stay in the page while closed so check scripts can choose a landscape by clicking `.landscape-card[data-scene=…]` without opening the panel; pictures still load only on first opening. On short screens under 600 px wide the grid icon hides while a panel is open, so the longest name keeps its room.

## 2026-12-17 — Landscape cards beside the menu (UI11)

The owner approved picture cards for choosing a landscape. They are added beside the existing menu rather than replacing it: about eighty check scripts select landscapes through `#scene-select`, and the menu stays the quickest keyboard route. The pictures are captured from the running app so they match the landscapes, and are fetched only when the cards are first opened. The cards button comes before Options in the page so keyboard order matches what is on screen; check scripts name Options explicitly instead of taking the first `details`.

## 2026-12-17 — Control colours follow the landscape (UI10)

The owner approved per-landscape control colours. Each set has the same twelve roles so only colour changes, never layout. Bloom keeps the original palette, which came from it. Contrast minimums are enforced by a test rather than by eye: 4.5 : 1 for text, 3 : 1 for accents and edges. The landscape on screen sets the colours, not the one still loading. The landscape loading message and the scenes keep their own colours.

## 2026-12-17 — Problem messages can be closed (UI09)

The owner approved a close button on problem messages. This relaxes APP01's rule that a problem stays visible: it stays until it is fixed or closed. Analysis faults while a source is connected cannot be closed, because the landscape has silently stopped responding. A closed message also drops its recovery button, since the same action stays on the player, Share or Open, and is not announced again. It is forgotten when the source state changes, following the switch notices since UI02.

## 2026-12-17 — Options at the right edge on short screens (UI08)

The owner approved moving open Options to the right edge on screens 420 px tall or less, in place of the file player, rather than keeping it on the left and moving the controls right. The controls stay where they always are and only wrap; the player can hide because Options already holds its playback controls, as on portrait phones. The large-text case on tall screens keeps its top-pinned panel.

## 2026-12-17 — Quieter status message (UI07)

The owner approved shrinking the always-visible status. This narrows APP01's visible status area: normal states show a dot and one word, and nothing is shown with no source, because the Share and Open buttons already say what to do. APP01's core requirement is kept: every error, recovery action and source-switch message still shows in full without opening Options. The form is chosen from the source and analysis state, never from the message text. The full sentence stays in the page, visually hidden, so screen readers and the buttons' description are unchanged.

## 2026-12-17 — Steady Lavender Peaks moon (LP-M1)

The owner asked for the moon to stop pulsating. This reverses the bass expansion from "Motion within the Lavender Peaks moon" and the kick-driven halo from "Lavender Peaks moon halo". Bass no longer changes the disc size or the glow, rim, haze and wisp reach; the moon looks as it did at rest before. The drop wave, cloud and wisp motion, the silver edge and the ridge and petal response to bass stay. The unused part of the halo uniform is kept and set to 0 rather than reshaping the uniform.

## 2026-12-17 — Options reaction lists fold away (UI06)

The owner approved replacing each landscape's help paragraph with a short "trigger → effect" list, which now holds the help text. Measured with every list open, the panel was 25–50% taller than with the paragraphs, so the owner chose to fold the list behind its heading rather than keep it taller or widen the panel. It is closed by default and keeps its state across landscapes for the session. The heading holds a disclosure button so it stays a heading for screen readers.

## 2026-12-17 — Auto-hide controls (UI01)

The owner approved hiding the controls while music plays so they do not compete with the scenes. Use 3 s without input and wake on any mouse movement, even though moving the mouse to look around also brings them back; a bottom-only reveal zone was considered and rejected as harder to discover. Hide only by opacity and pointer events, so the controls stay focusable and in the accessibility tree. Touch sends its mouse events and click after the controls reappear, so the hook discards those from the revealing tap when they land on a control. Hover and keyboard focus keep them visible, but focus left by a mouse click does not. Fullscreen keeps hiding the menu completely.

## 2026-12-24 — Transmission in the Void

The owner chose the Void and the spelling BIDU ELETRONICS. A centered CRT and its reflection are the only focal points. The camera stays fixed. For the first composition review a single local image keeps the case, screen and reflected light aligned across aspect ratios. The snow and light in this preview are baked into the image. A working broadcast needs a separate screen and lighting pass.

## 2026-12-24 — Transmission separates the 3D set from the 2D picture

The owner approved perspective, gentle drift and mouse parallax with all TV content kept in 2D. Model the cabinet and glass separately from a flat signal plane. Use the existing artwork for the markings and static so the center view stays familiar. A second camera mirrors the set across the floor, allowing the reflection to move with the viewpoint. Portrait framing leaves a little extra room for the rear corners.

## 2026-12-24 — Transmission · CRT static

The 2D picture uses procedural snow with a shared time value set before the mirror pass. This keeps the picture and reflection on the same field. Reduced motion uses the original still artwork, preserving the existing centered view and picker thumbnail.

## 2026-12-24 — Transmission · Light from the 2D picture

The flat picture alone feeds a small 128 × 96 light texture before the reflection and main view render. The cabinet samples nearby color. The floor samples the lower screen and blends toward a wider average with distance. Sampling blurred levels keeps fine snow from flashing across the room and avoids reading pixels back to the CPU. The mirror still supplies the distinct reflected image. No audio signal or channel-specific color drives the light.

## 2026-12-25 — Transmission · Four 2D channels

Use the existing music analysis to animate each picture. Fixed eight-second slots make the four designs repeatable for review. The timer counts active signal so a quiet passage can return to static without skipping a channel. Only inactive playback rewinds it, since analysis can start a new session after a long frame. Timing cuts to musical phrases remains a separate task.

Test Signal, the Moon Milk commercial and Vector share one 640 × 480 drawing canvas. Liquid runs directly in the CRT shader. The picture feeds the existing screen light and mirror before the main view renders. Reduced motion keeps the original still screen.

## 2026-12-25 — Transmission · Cut timing

The approved music timing pass supersedes the fixed eight-second slots. A rest followed by new sound suggests a phrase opening. Comparing normalized band shares lets a sustained change in the mix qualify even at constant volume. Shared build and drop signals take priority over ordinary accents. Minimum holds preserve readability and an upper limit keeps ambient tracks moving. The scene uses the existing read-only features with no tempo grid, instrument classifier or change to audio analysis.

## 2026-12-25 — Transmission · CRT transitions

Distort the incoming flat picture inside the existing CRT shader. This keeps the fixed glass, the reflected view and the light from the tube consistent without adding a previous-frame texture. A single monotonic timestamp drives all three passes. Reserve the horizontal collapse for drops so the ordinary cuts stay lighter.

A temporary instrumented build playing the synthetic fixture showed a mix change about 185 ms before drop confirmation. If that happens while the picture is still tuning, the drop takes over the effect without advancing the channel again. This preserves the existing cut sequence and minimum holds.

## 2026-12-25 — Transmission · After Hours

Keep the first film channel on the shared 2D canvas. Paint the buildings and skyline once on first use. Draw the car and sign each frame before reflecting the upper picture into the street. The silhouette, lamp, rain and ripples then go over that reflection. This keeps the road in sync with the car without a second scene or a video asset. The camera, channel selection rules and CRT transitions stay unchanged.

## 2026-12-25 — Retire Transmission

The owner scrapped the TV landscape. Remove it from the active project and keep the seven earlier landscapes in their original order. The last complete version of Transmission and its previews remains available in commit `d2ab63f`.

## 2026-12-25 — Dead Air is the television landscape

The owner compared Dead Air with Transmission and preferred Dead Air. It joins the picker as the eighth landscape, after Delirium, so the first seven keep their order and number keys. Transmission stays retired.

## 2026-12-25 — Wax Museum character animation trial

Keep the silhouettes and music cues that distinguish each programme. On channel 06 the DJ still wears turquoise, orange and yellow, with six moving bars in the glasses. Shoulders lead the head on a kick so the bounce reads through the small CRT. The left wrist and record share one angular offset during a scratch. The right hand points during builds, drops and the last four beats of an energetic sixteen. Channel changes clear pending gestures so hits from another show cannot trigger a scratch on return. This trial leaves the room, other programmes and shared audio analysis alone.

## 2026-12-25 — No Sleep TV gives each rhythm a visible place

Channel 02 keeps the warehouse, DJ silhouette, crowd, speaker stacks and 16-beat rotation of level bars, diamonds and smiley. Loudness alone made the lights move together. The existing low, mid and high hit signals now drive separate gestures at the speakers and crowd, laser fans and truss respectively. Each crowd pose stores its hand positions so the glow sticks follow the dancers. Beams pass behind the DJ to keep the outline clear on the small screen. No change to the shared analyser, programme schedule or room lighting.

## 2026-12-27 — Cloud whale uses volumetric clouds

The owner compared two live cloud seas on their own machine and chose A, the raymarched volume, over the layered one. Both met the GPU limits on the GTX 1660 SUPER, so the choice rests on appearance. The cloud whale is still a trial. Lavender Peaks keeps its night scene in the picker until the owner decides otherwise.

## 2026-12-27 — Scrap the cloud whale rework

The owner tried the live cloud whale and didn't like it. Remove the stills, the cloud test and the preview, and keep the night scene in Lavender Peaks. This also ends the choice of volumetric clouds above. The full version remains on the local branch `cloud-whale` at `e416271`.

## 2026-12-27 — Neon City computes its windows and lighting instead of baking them

The Blender city is exported as plain geometry, and the windows, haze, sky, glow and wet roof are calculated in the browser from the concept's own formulas. Every window and sign can then follow the music on its own in NC02, edges stay sharp at any size, and the download is 1.4 MB. Baked light would match the concept's reflections more closely, but it would need a picture for each light group and couldn't react as freely.

The scene draws its own final picture, because the glow needs light values brighter than the screen can show. Bright values are compressed before antialiasing, otherwise neon edges look jagged.

## 2026-12-27 — Neon City gives each sound one job

One small state (`src/scenes/neon-city/music.ts`) reads the shared analysis and the shaders draw from it, with no change to the analysis itself. Kicks, snares, hats and melody each own separate lights, so the city shows the arrangement and doesn't just get brighter. While music plays, LAIN and the tower edges wait darker than at rest, because their glow is otherwise too close to full brightness for a hit to show.

The mid band also reports melody notes and kick clicks. Only hits at least half as strong as the strongest recent one change a billboard. On the test song that kept all 17 checked snares and ignored the rest.

## 2026-12-27 — Neon City draws its billboards live

The first version showed the ads as saved pictures, which lost the demo's animation. Each board now has its own small canvas, drawn about 30 times a second with the demo's own shapes, and keeps its old picture only while the next one slides over it. Video files would add downloads and couldn't follow the music.

The canvases are uploaded without a colour space, and the shader converts the colours. Marked as sRGB, the same uploads raised the city's GPU median from about 1.8 ms to 8 ms. Without the mark it is about 2.8 ms.

## 2026-12-27 — Delirium rework direction

The owner likes the idea that the water shows a planet the sky doesn't, until the drop reveals it. Keep the bay, arc, palms, palette and meteors. No flamingos. Lavender Peaks already parts its clouds for the moon, so here the planet shows through them. Agree on stills and a clip before building anything live.

After seeing the stills, the owner chose the original's flatter arc over the more curved one, for a sense of immense scale, and asked for a bolder drop.

## 2026-12-27 — The city replaces Nocturne's alley

The owner approved the switch. The landscape keeps its name, its place in the picker and key 1, but it is a new scene (`src/scenes/neon-city/`), so nothing of the alley's lighting code carries over. The manual lighting mode goes with it, because its sliders named alley lights and the city has no matching groups. The view no longer follows the mouse: the city model leaves out every surface that can't be seen from the roof.

The owner then approved deleting the alley's code, models, tests and scripts (142 files) rather than keeping them unused, as with the older Lavender renderer. They remain in Git at `c4856e9`, and their evidence stays in `docs/evidence/nocturne/`.

## 2026-12-27 — Nocturne's dragon is glass and neon in flight

The preview's solid scales flashed too much as they rushed past. Softer shading brought a solid dragon to about 20%. The owner then asked for neon, which is brighter and needed its own fix: only details that cross the body flicker, so those fade with speed and closeness, and the tubes along the body stay lit. Removing the crest also passed, but the dragon then looked like a cable, so the crest cools to crimson instead.

The flying dragon is a separate file from the city, so the city appears first and still works if the dragon fails to load.

## 2026-12-27 — Delirium's planet goes live without a storm

The owner skipped the clip and chose to build the planet, tide and wave directly in Delirium, without the large storm from the second stills and without a separate page.

Many songs cut the bass before a drop and show no build-up in the analysis, as Nocturne's dragon found. So a stretch without bass also draws the tide out, and a song without drops still gets a slow visit from the planet. Waves are kept rare so they stay special.

## 2026-12-27 — Crimson Horizon's ground breaks apart, straight in the app

The owner approved the clip and skipped the separate development page. The landscape keeps its name, card and key 4, but its valley, sky and drawing steps are new.

- **Light enough to run live:** the clip's rock had far too many triangles. The floor now repeats every 134.4 m, so 91 slabs broken once in Blender cover any journey. They draw together, and the rock's fine detail comes from a baked stone texture and precomputed noise.
- **Whole until it breaks:** each slab has an exact shape for closed ground and a broken one for when its sides show. The outlines differ by up to 1.4 m at the deepest notches. Stills of the ground closing showed no visible change.
- **Songs without a drop:** a long loud section opens the ground slowly for up to a minute, as with Delirium's planet.
- **Rare on purpose:** the owner tried it and said the ground exploded too often. Drops can be detected every 6 s, and each one opened it. It now rests for 60 s after closing, or 30 s when a clear build leads to the drop.
- **Reduced motion** keeps the ground whole and the flight still. Only the sun warms, over several seconds.

The owner then approved deleting the old valley's code, tests and scripts, as with Nocturne's alley. They remain in Git at `53ec472`. The music code in `musicPilot.ts` stays because Lavender Peaks and Redline use it.

## 2026-12-27 — Lavender Peaks becomes a pale daytime landscape

The owner is remaking Lavender Peaks around the petals that become an aurora, and chose to keep it pale the whole time: "it's its theme now, the mountains, the sun, all will stay". Dusk falling on the drop was offered and refused. The aurora is therefore a curtain of coloured petals and cloth instead of light. The night scene stays in the app until a live version is approved to replace it.

The owner rejected the rounded hills of the first daytime stills and chose a mix of the three concept pictures, led by Sunlit Pass. A rocky snow mountain stands on the right, opposite the sun, and a sea of clouds replaces the hills. The mountain gives the petals something to climb, so their path to the curtain reads as one line.

## 2026-12-28 — Lavender Peaks by day goes straight into the app

The owner stopped the 20-second clip because it took too long and asked to build the landscape in the live app. It replaces the night scene there without a separate preview.

- **Painted and real:** sky, mountain and clouds are painted layers exported from the Blender scene. The lavender near the viewer is real geometry over a painted slope. The Blender version had about 6.5 million vertices, far too many for a browser.
- **Petals on the graphics card:** every petal's place is calculated from a few numbers per frame, so 16,000 of them cost no work in JavaScript.
- **Fading instead of raining:** only a quarter of the petals come down with the curtain. With all of them, about half of the measured view flickered more than three times a second.
- **Old scene deleted:** the owner asked to delete the night scene later the same day. Its code, models, tests and scripts remain in Git at `f68263b`; its evidence stays in `docs/evidence/lavender-peaks/`.
- **Always something in the air:** the owner found it too still with a real song. The curtain stays rare, so the ordinary parts of a song got their own movement, which grows with loudness. It has its own values (`air` in `frame.ts`), so reduced motion can keep all of it still.
- **Petals never stand still:** the owner found the flight to the curtain weird. A single stream that stopped on arrival looked like a hose filling a shelf. Loose strands, and petals that keep rising in the silk, replace it.
- **Glow on the mountain and in the clouds:** the owner could barely see it on the lavender, which is already pale and busy. The snow is the largest quiet surface, and light climbing it shows that a drop is coming, along the way the petals then take.

## 2026-12-28 — Docs describe only what exists now

The owner found much of the docs folder irrelevant and approved shrinking it. Evidence of removed landscape versions, old checks of the controls and audio, step-by-step versions of today's landscapes, finished roadmaps and old reports are deleted. They remain in Git at `4319ecb`. Earlier entries here that say evidence "stays" describe the rule before this date.

- **This log stays whole:** it is the only record of why things are the way they are.
- **Blender sources stay in the evidence folder:** Nocturne's city and dragon and the daytime Lavender Peaks are exported from scripts there.
- **The alley concept pictures stay:** the owner set them aside for a future landscape.

## 2026-12-28 — Starsector stays simple, with the blue drive

The owner saw stills and a clip of flying inside the places and scrapped the idea, to keep the landscape simpler. The owner also asked for the drive's original blue, which replaces the destination colours of 2026-12-24. The exact earlier colours are back, including the magenta side of the tunnel. The faster opening and the clean arrival from that day stay, because the request was about colour only.

## 2026-12-28 — Asteroids show Starsector's speed, not star trails

The owner found that the star trails polluted the screen. They had asked for them to simulate speed in high-hype moments, and chose asteroids plus a few long streaks at the window's edges instead. This replaces the trail surge of 2026-12-13 and its later density changes.

- **Loudness, not beats:** both follow how loud the section is, plus a little from a build-up. Fast rhythms no longer drive the asteroids, because the owner finds that too many elements already react to the music.
- **The 2 s hold stays:** the full rush and the streaks keep the old surge's rule (above 60% for 2 s, until below 50%), so brief FIELD spikes don't set them off.
- **Clear centre:** asteroids and streaks keep toward the edges, so the place ahead stays visible.
- **Nothing added to the place ahead:** it already approaches faster at loud moments.

## 2027-01-01 — The Shell is Starsector's fifth place

The owner asked for a new place on the route, chose the Shell from three stills, and approved building it after a clip.

- **White star:** the first idea had a green star. The owner pointed out that green stars do not exist.
- **Made to look enormous:** the first clip showed the whole Shell, and the owner saw a ball floating in space. It now runs out of the window, with detail too small to count, haze over distance and a small planet in front.
- **Two reactions only:** bass hits and loud sections, because the owner finds that too many elements already react to music. No rare sight there for now.
- **Strikes only where they can be seen:** in the clip, most of the plates that could light up were below the window, behind the console. Now only plates in view do, with a separate choice for upright screens.
- **It sways instead of turning:** in the clip it turned slowly for as long as the page stayed open, so after about an hour its opening would have faced away.
- **Rare sights spread again:** with five places, the old order of visits nearly repeated every lap. Vesper would have waited four laps for its first sight. A different step keeps them even, and no place now waits more than one visit between two.
