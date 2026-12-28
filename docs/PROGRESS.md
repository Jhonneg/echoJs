# ECHO — current checkpoint

Owner workflow from 2026-12-17 onward — commit each completed task locally. Push only with separate explicit permission.

On 2026-12-24 the 39 unpushed commits were regrouped into 13 with identical final files, and the hashes in these docs were updated to match. For checks made before that, a hash names the commit that now holds the version that was tested. Several smaller commits may be folded into it, so its test count can differ from the one recorded.

On 2026-12-27 the 21 unpushed commits were regrouped into 5 the same way, with the same files and updated hashes. Later that day the next 16 became 6. On 2026-12-28 the next 9 became 3.

Unused files were also removed on 2026-12-27 with the owner's approval: the 20 raw `trace.json` recordings in `docs/evidence/nocturne/nt13-refinement` (592 MB; its pictures, videos and results stay), an unused Delirium picture (`neon-shores.webp`) and an unlinked Lavender Peaks concept picture. All can be recovered from commit `f68263b`.

## README · Brought up to date, with a moving preview of every landscape — 2026-12-28

The owner asked for the README to show the project as it is now, videos included. Every landscape now has a six-second preview in `docs/videos/`, linked to its full clip. [Lavender Peaks](videos/lavender-peaks.mp4) and [Redline](videos/redline.mp4) had no current clip, so both were recorded from the production build in headless Brave with a generated song, at a steady 60 fps. The other six previews are cut from existing clips.

- The two videos embedded before showed Nocturne's deleted alley and Crimson Horizon's old valley, so they were removed. They remain in the README's history.
- GitHub does not play MP4 files stored in a repository, only ones uploaded through its website. The previews are therefore animated WebP pictures.
- Checked: the previews play in Brave and all local documentation links work. Not checked: the page on GitHub, which needs a push.

## Lavender Peaks · Pale daytime remake, live in the app — AWAITING OWNER REVIEW — 2026-12-28

[Six moments in the app](evidence/lavender-peaks/sunlit-pass/live/moments.jpg) · [An ordinary stretch, livelier](evidence/lavender-peaks/sunlit-pass/live/between.jpg) · [What responds to what](MOTION.md#lavender-peaks--the-petals-become-a-curtain-2026-12-28) · [Stills it follows](evidence/lavender-peaks/sunlit-pass/README.md)

The owner said "build it in the live app". Lavender Peaks (key 3) now is the daytime landscape in `src/scenes/lavender-day/`. The controls' colours, help text, landscape card and README follow it. The owner stopped the fixed 20-second Blender clip before it finished. They had called its first version good, but that version failed the flash check.

**First review: "too still for most of it"** (owner, with a real song, 2026-12-28)

Little moved between the big moments. Petals now ride the wind all song long, bands of wind roll over the lavender, the sea of clouds flows and heaves with the kicks, and cloud shadows cross the mountain. Clouds now drift with the wind instead of against it. Kick waves, note lights and smaller drops are stronger. How often the curtain comes is unchanged.

- Generated 46-second song at 1280 × 720, compared with the first version: in an ordinary stretch the part of the picture that visibly changes within a quarter second went from 19% to 31%. In calm music it went from 17% to 21%.
- Flash estimate: 15.6% at Standard and 9.7% at Low, against a limit of 25%. The first version measured 4.4% on this song. The peak is the drop itself.
- 60 fps at 1920 × 1080 with no slow frame. Typecheck, lint, build and all tests pass (511). Reduced motion stays still.

**Then: "the aurora petals look weird, change how they move"** (owner, 2026-12-28)

All petals raced through one narrow hose with a hard hairpin turn, drawn out into lines, then stopped dead and clumped along the curtain's edge. Now three loose strands wind around each other on a wider, rounder path. They fly about a quarter slower, and each petal flutters on its own. In the curtain they keep rising through the silk like the rays of an aurora.

- Flash estimate on the same song: 14.8% at Standard and 14.4% at Low, against a limit of 25%. Still 60 fps at 1920 × 1080. Typecheck, lint, build and all tests pass (511).
- After those runs the clouds' swell on the right was reduced, because it could cover the trees. That was checked in still pictures only.

**Then: "looks much better", and move the glow off the ground, where it was barely visible** (owner, 2026-12-28)

[A build-up on the mountain](evidence/lavender-peaks/sunlit-pass/live/glow.jpg). In a build-up warm light now climbs the snowy mountain from foot to summit. Notes glow inside the sea of clouds. The lavender itself no longer lights up.

- Part of the cause was the music, not the place: the shared build-up reading stays near zero when a build-up cuts the bass while the highs climb. The light and the first petals now follow the highs too. When the big moment may come is unchanged, and so is the shared reading other landscapes use.
- Same generated song: flash estimate 14.8% at Standard and 15.3% at Low, against a limit of 25%. 60 fps at 1280 × 720. Typecheck, lint, build and all tests pass (512).
- Not checked with real songs, nor frame rate at 1920 × 1080 after this change.

**Fixed while putting it together**

- The curtain came down like heavy rain and flickered. Three in four petals now fade with the silk, and the rest drift down more slowly.
- The drop stalled for 83 ms the first time petals and silk were drawn. They are now prepared when the scene opens.

**Checks**

- Passed: typecheck, lint, build and the full test suite (510 pass, 0 fail). One known miss in the voice tests is recorded there and not required.
- Generated 46-second song in headless Brave on the GTX 1660 SUPER: petals left on the drop at 20 s, the curtain hung until the song settled, then came down. 60 fps at 1920 × 1080 at Standard and Low, with no slow frame at Standard after the stall fix.
- Flash estimate on that song at 1280 × 720: 5.5% at Standard and 7.6% at Low, against a limit of 25%. It is the project's own estimate, not a certified test.
- Viewed: Standard, Low, 390 × 844, 2560 × 1080 and reduced motion, which stays still apart from slow light.
- Not checked: real songs, tab capture, long sessions, weaker graphics cards, a smaller drop on screen, mouse movement, and the browser scripts written for the night scene.

**Known limits**

- On a phone held upright the sun is outside the picture; the mountain and the curtain are in it.
- Triangles: about 475,000 at Standard and 240,000 at Low. Downloads: about 1.7 MB.

**Night scene deleted** (owner: "delete the old night scene", 2026-12-28)

Removed `src/scenes/lavender-peaks/`, `public/models/windflower/`, five test files and six scripts that only served the night scene. They remain in Git at `f68263b`. The pictures, videos and Blender scenes in `docs/evidence/lavender-peaks/` stay.

- The song memory test now covers the daytime scene. The check that App passes the shared music data to Lavender Peaks, Bloom and Crimson Horizon moved to `tests/lavenderDayStory.test.ts`.
- The old petal-aurora concept clip can only be rendered again after restoring its files from Git.
- Checks: typecheck, lint, build and all tests pass (472; the night scene's own tests are gone). The known miss in the voice tests is unchanged. Documentation links all work. The production build was opened in headless Brave and Lavender Peaks looks as before. The day scene's Blender exports were not run again.

Next action is the owner's look at the moved glow with their own music.

## Lavender Peaks · Pale daytime remake, Sunlit Pass mix, two stills — NOW LIVE, SEE ABOVE — 2026-12-27

[Calm](evidence/lavender-peaks/sunlit-pass/calm.jpg) · [The petals as an aurora](evidence/lavender-peaks/sunlit-pass/aurora.jpg) · [Notes and source](evidence/lavender-peaks/sunlit-pass/README.md)

The owner approved redoing the two stills as a mix of the three concept pictures: the rocky snow mountain and sunbeams of Sunlit Pass, a sea of clouds in the valley, and the pink streaks and detailed lavender of Windflower Ridge. The petals now climb the mountain before they open into the curtain. The app is unchanged. Motion, music response and live performance are untested.

The owner then approved the clip and the live version above.

## Lavender Peaks · Pale daytime remake, two stills — HILLS REJECTED, REPLACED ABOVE — 2026-12-27

[Calm](evidence/lavender-peaks/pale-peaks/calm.jpg) · [The petals as an aurora](evidence/lavender-peaks/pale-peaks/aurora.jpg) · [Notes and source](evidence/lavender-peaks/pale-peaks/README.md)

The owner liked the petals becoming the aurora and decided the landscape stays pale the whole time, with the layered peaks and the sun of the original art. They approved these two stills, with a lavender field in front. The app is unchanged. Motion, music response and live performance are untested.

The owner rejected the rounded hills and pointed to the other concept pictures in the project.

## Lavender Peaks · The field becomes the aurora — IDEA LIKED, NOW SET BY DAY — 2026-12-27

[Clip, 14 s with sound](evidence/lavender-peaks/petal-aurora/clip.mp4) · [Six moments](evidence/lavender-peaks/petal-aurora/moments.jpg) · [Notes and source](evidence/lavender-peaks/petal-aurora/README.md)

The owner picked Lavender Peaks as the next rework and offered Blender. Light gathers in the lavender during the build-up. On the drop a gust tears the petals loose, and they cross the valley, circle the moon and become the aurora. The mountains, moon, field and fireflies stay.

This is a Blender clip with its timing set by hand. The app is unchanged. Live performance and real music are untested.

The owner liked the idea. The pale daytime version above replaces this night look.

## Crimson Horizon · The ground breaks apart, live in the app — AWAITING OWNER REVIEW — 2026-12-27

[Video, 17 s with sound](evidence/crimson-horizon/ground/live/valley.mp4) · [Through the song](evidence/crimson-horizon/ground/live/song.jpg) · [In the app, playing a file](evidence/crimson-horizon/ground/live/app.jpg) · [Sizes and quality settings](evidence/crimson-horizon/ground/live/sizes.jpg)

The owner approved the clip with "yes, build the live version straight into the app". Crimson Horizon now is that valley ([what responds to what](MOTION.md#crimson-horizon--the-ground-breaks-apart-2026-12-27)). The sun pulse, constellations, mouse movement, palette and 24 m/s straight flight carry over.

**Fixed while finishing it**

- **Slabs in the flight path:** slabs that hang above the path passed through the view if the ground opened or closed as they came near. They now wait until they have passed, and a test flies ten songs to check it.
- **Flashing:** the first live version reached 54% of a 10° view, against a limit of 25%. Rock close to the view is now dimmer and rosier. The test song reaches 18.2% for brightness and 17.0% for saturated red, and a harsh 174 bpm case 3.9% and 7.9% ([figures](evidence/crimson-horizon/ground/live/flash.json)).

**After the owner's first try:** "ground exploding too often". Every detected drop opened the ground, up to 29 times in four minutes in a simulation with a drop every 8 s. It now rests for 60 s after closing, or 30 s before a drop with a clear build, and opens 3 to 6 times in the same simulations ([rules](MOTION.md#crimson-horizon--the-ground-breaks-apart-2026-12-27)). Rechecked: tests, stills and flashing. The video shows the earlier timing, where a second drop reopened the ground at once. Not heard yet with the owner's music.

**GPU time on the GTX 1660 SUPER** is about twice the old valley's, with no late frames ([all sizes](evidence/crimson-horizon/ground/live/speed.json)):

| With the ground open | Before | Now |
| --- | --- | --- |
| 1600 × 900 Low | 0.94 ms | 2.23 ms |
| 1600 × 900 Standard | 1.54 ms | 3.76 ms |
| 1600 × 900 High | 1.54 ms | 3.84 ms |
| 1920 × 1080 Standard | 2.13 ms | 4.65 ms |

**Files:** the new scene is in `src/scenes/crimson-horizon/`, with the slabs and stone texture (2.7 MB) in `public/models/crimson-horizon/`. New: `scripts/crimson-slabs.ts` and `.py`, `scripts/verify-crimson-valley.ts` and `tests/crimsonGroundBreaks.test.ts`. Also changed: Options help, README, the picker picture and the audio lab's Crimson preview. The owner approved deleting the old valley's unused code: 4 modules, the comparison page, 21 scripts and 4 test files.

**Passed:** typecheck, lint, build, `npm test` (483 passed, plus the two known VC01 and VC01b misses), every mode of the new script, `verify-dropouts.ts` on Standard and Low, `verify-landscape-cards.ts`, and the production build playing the generated song (1,313 frames, none late, no page errors).

**Failed:** `verify-audio-lab.ts` stops on a typing error inside the script (line 130). The commit before this one fails the same way. The lab's Crimson preview was checked separately and opens and closes without errors.

**Not run:** the owner's own music, tab sharing, a normal browser window, real phones and a weaker graphics card.

Next action is the owner's review.

## Delirium · Blue gas giant — THIRD CONCEPT FOR REVIEW — 2026-12-27

Added [the blue gas giant still and prompt](evidence/delirium/planet/cloud-study/README.md#blue-gas-giant). Compared the rim, cloud colors and wave with the live frame at 8.5 seconds. The app is unchanged. This still leaves the timing of the reveal untested. Next step is owner review of the colors.

## Delirium · Gas giant — SECOND CONCEPT FOR REVIEW — 2026-12-27

Added [a gas giant still and prompt](evidence/delirium/planet/cloud-study/README.md#gas-giant--second-concept) at the owner's request. Compared the storm, belts and rim with the first concept and current frame. The live scene remains unchanged. Next step is owner review before any shader work or browser checks.

## Delirium · Planet cloud study — CONCEPT FOR REVIEW — 2026-12-27

[Current frame and concept](evidence/delirium/planet/cloud-study/README.md) compare the live video at 8.5 seconds with an AI-generated still. The planet keeps its shallow arc and gains finer cloud bands and violet shadows. The generator also redrew small details outside the planet.

Visually compared both stills. Only the comparison, images and this entry were added. The app is unchanged. Motion, performance and browser checks await a shader prototype. Next step is owner review of the planet before any implementation.

## Crimson Horizon · CH02 clip, the ground opens and closes — APPROVED BY OWNER — 2026-12-27

[Clip, 28 s with sound](evidence/crimson-horizon/ground/clip/clip.mp4) · [Six moments](evidence/crimson-horizon/ground/clip/moments.jpg)

The owner found the second still confusing and asked for the video, which approved CH02. The clip is one continuous forward flight at today's 24 m/s, driven by the app's own analysis of the generated test song. The song's quiet middle now leads back into its opening instead of a second drop.

**Changed after the owner's first look:** they did not want the sun splitting in two, so there is no moon any more. The dark sun catches fire from its rim inward and cools the same way. The first clip also left out today's sun pulse; it is back, using the app's own code. They then asked why the view swerved: the valley had gentle curves that the camera followed. The valley and the flight are now straight, as in today's version.

| Clip time | What happens |
| --- | --- |
| 0–7 s | Calm. The dark sun beats with the bass, and each kick sends light along the cracks towards it |
| 7–11 s | The sky darkens, cracks widen, pebbles lift, then larger stones |
| 11 s | The sun catches fire from its rim inward, light races down the valley and the pieces rise as it reaches them |
| 12–20 s | The view flies between the pieces. They dip on kicks, and mids light their undersides in three groups |
| 20–25 s | The pieces sink back, the cracks cool and the sun burns out to its dark disc |

- **No collisions:** pieces on the flight path stay low or pass well overhead. A check on every frame found none in the way.
- **Flashing:** at most 21.1% of a 10° view for brightness and 16.9% for saturated red, against a limit of 25% ([figures](evidence/crimson-horizon/ground/clip/flash.json)). The brightness peak is the molten undersides passing close on the right at 19 s; it was 14.2% with the curved flight. A stricter reading, with the 10° view fixed at 341 × 256 pixels, gives 32.9% for brightness and 23.5% for red. The live version should fade the undersides as they pass close, and be measured again.
- **Source:** [source.patch](evidence/crimson-horizon/ground/clip/source.patch) adds new files to a copy of `src`. The stone texture comes from the [CH01 source](evidence/crimson-horizon/ground/source.patch). The app is unchanged.

Not checked: real music, real-time speed, GPU time, Low quality, portrait, reduced motion. The clip was drawn frame by frame, so it says nothing about live speed. The live version needs much lighter pieces.

The owner approved the clip and asked for the live version, above.

## Crimson Horizon · CH01 stills, the ground breaks apart — REVIEWED BY OWNER — 2026-12-27

[Calm](evidence/crimson-horizon/ground/calm.jpg) · [After the drop](evidence/crimson-horizon/ground/drop.jpg) · [Today above, new calm below](evidence/crimson-horizon/ground/today-and-new.jpg)

The owner approved step 1 of [the plan](ROADMAP.md#crimson-horizon--the-sun-pulls-the-ground-apart). Both stills are drawn in the browser at 1600 × 900 from the same viewpoint, with today's sky, plasma and corona shaders.

- **Kept from the plan:** the wider, lower sun behind real peaks, darker and sharper mountains, veins that follow the lines the ground breaks along, and the moon moved aside to leave a thick crescent.
- **Added while making them:** the valley is about four times as wide, and the camera sits at 6 m instead of 3.5 m, or the floor could not be read. The drop also has light shafts, a soft glow and long shadows.
- **Blender:** the slabs' broken sides and the cracked stone texture are made in Blender from the exact outlines used at rest.

The sources are in [source.patch](evidence/crimson-horizon/ground/source.patch), all new files for a copy of `src` at `3d9262f`. It is concept code: two fixed poses. The app is unchanged.

Not checked: motion, music, flashing, GPU time, Low quality, portrait, reduced motion. The drop still has 1.76 million triangles, far too many for the live scene, so the slabs need simpler shapes with baked detail.

The owner then asked for the clip, above.

## Delirium · Planet in the water, live build-up and drop — APPROVED BY OWNER — 2026-12-27

[Video, 17 s with sound](evidence/delirium/planet/live/planet.mp4) · [Through the song](evidence/delirium/planet/live/song.jpg) · [In the app, playing a file](evidence/delirium/planet/live/app.jpg) · [Sizes and quality settings](evidence/delirium/planet/live/sizes.jpg)

The owner approved building this straight into Delirium, without a storm or a separate page. As a song builds, the tide goes out and the wet sand shows the planet. On the drop a glowing wave rolls in, the planet fills the sky and meteors shower down. It stays while the song is loud ([details and timings](MOTION.md#delirium--the-planet-in-the-water-2026-12-27)).

New files: `planet.ts` (when things happen) and `Spray.tsx` in `src/scenes/delirium/`, `tests/deliriumPlanet.test.ts` and `scripts/verify-delirium-planet.ts`. Changed: Delirium's scene, shaders, tide and environment, its water test, Options help, README and the picker picture.

**The flash fix:** the first wave's foam flashed over 55% of a 10° view, against a limit of 25%. The fine foam now changes colour instead of brightness, and the test song reaches 14.3% ([figures](evidence/delirium/planet/live/flash.json)).

**GPU time on the GTX 1660 SUPER:** within 0.06 ms of the version before, except while the wave rolls in ([all sizes](evidence/delirium/planet/live/speed.json)). No late frames.

| During the wave | Before | Now |
| --- | --- | --- |
| 1600 × 900 Low | 0.60 ms | 0.72 ms |
| 1600 × 900 Standard | 1.11 ms | 1.35 ms |
| 1600 × 900 High | 1.13 ms | 1.98 ms |
| 1920 × 1080 Standard | 1.98 ms | 2.29 ms |

Passed: typecheck, lint, build, `npm test` (493 passed, plus the two known VC01 and VC01b misses), every mode of the new script, `verify-dropouts.ts` on Standard and Low, `verify-landscape-cards.ts`, and a production build playing the generated song without page errors or a frame over 25 ms.

Not run by our checks: the owner's own music, tab sharing, a normal browser window and real phones.

The owner tried it on 2026-12-27 and approved it. Nothing further is planned for Delirium. Giving single instruments their own response in the planet and bay was suggested, but is not approved.

## Delirium · Planet in the water, second set of stills — REVIEWED BY OWNER — 2026-12-27

[Calm](evidence/delirium/planet/round-2/calm.jpg) · [Build](evidence/delirium/planet/round-2/build.jpg) · [Drop](evidence/delirium/planet/round-2/drop.jpg) · [Drop, first set above and second below](evidence/delirium/planet/round-2/drop-before-after.jpg)

The owner asked for a flatter arc, for a sense of immense scale, and a bolder drop.

- **Arc:** close to the original's sweep, in the sky and in the wet sand. The planet now runs off both sides of the screen.
- **Drop:** sharp bright bands, a large storm above the bay and thinner clouds in front of the planet.
- **Wave (our own note):** foam down its face, spray off the crest, an uneven top, and it fades out at the headland.

These are posed stills at 1600 × 900, rendered by Delirium's own scene with changed shaders. The app still shows today's Delirium. The changes are in [source.patch](evidence/delirium/planet/round-2/source.patch), made against `e7f0d50`. It is concept code: it fixes the scene to one of three poses.

Not checked: motion, music, GPU time, portrait, Low quality, reduced motion.

Next action is the owner's review. After that, a short clip of the build and drop with generated music. Neither the clip nor a live version is approved.

## Nocturne · NC04 the neon dragon flies in the app — BUILT, AWAITING OWNER REVIEW — 2026-12-27

[Video of the live scene, 15 s with sound](evidence/nocturne/dragon-flight/live/dragon-flight.mp4) · [The close pass](evidence/nocturne/dragon-flight/live/close-pass.jpg) · [Portrait](evidence/nocturne/dragon-flight/live/portrait.jpg) · [Flight measurements](evidence/nocturne/dragon-flight/live/dragon.json)

The owner approved the build with a fix for the flashing, then asked for a dragon made of neon. On a drop it now leaves its sign and flies the preview's route in 9.6 s ([details](MOTION.md#nocturne--the-neon-city-2026-12-27)). In the open it is dark glass with glowing tubes, and the city shows through it.

- **The flash fix:** whatever crosses the body fades while it rushes past close by. The crest cools from gold to crimson, and the long tubes along the body stay bright. At most 21.3% of a 10° view now flashes more than three times in a second, and 0.2% in saturated red. The limit is 25%; the preview reached 55% and 25.5%.
- The highest figure in any flash run is 22.5%, on the test song's second, harder drop.
- `dragon.glb` adds 1.2 MB and loads after the city. If it fails, the dragon stays asleep in its sign. Reduced motion never loads it.

Passed in headless Brave: `dragon` (flash count over the whole flight, GPU time of the close pass at five sizes, a live take-off without a late frame, a missing model), `app` on a production build, `shots`, `life`, `music-flash` and `music-live`. Also typecheck, lint, build and `npm test` (475 passed, plus the two known VC01 and VC01b misses).

**Failed: `speed`, the GPU time without music.** 1600 × 900 Standard read 4.1 to 4.6 ms against a limit of 3.61 ms, and the other sizes passed in some runs and failed in others. The version before the dragon, measured in turn with this one, also read 4.0 to 4.1 ms; it read 3.0 ms earlier the same day. The owner's own browser was busy during these runs, which probably explains it. Both versions cost about the same within that noise, and every size held 60 fps ([both versions](evidence/nocturne/dragon-flight/live/speed-before-after.json)). Run `speed` again on a quiet machine. The close pass stayed within its limits, but only just at 1920 × 1080 (4.64 of 4.74 ms).

Not run: the owner's own music, tab sharing, a normal browser window and real phones.

**Rarer flights, 2026-12-27.** The owner found the dragon flying too often. Any drop woke it, including bass that just comes back after a break, and it rested only 2 s. Now only a drop that ends a build-up wakes it, and it then rests at least 60 s ([details](MOTION.md#nocturne--the-neon-city-2026-12-27)). On three generated songs run through the real analysis, it went from 4 flights to 2 (club, 3 min), 5 to 2 (pop, 2 min) and 5 to 0 (breaks without build-ups). Drops after a build-up read 0.46 to 0.93 on the build measure and the others 0.00; the threshold is 0.35. Passed: typecheck, lint, `npm test` (475 passed, plus the two known misses), `dragon`, `app` and `music-flash`.

**The dragon stayed away, fixed 2026-12-27.** With that rule the owner tried two songs and never saw it. Many songs cut the bass before a drop, so their build-up reads 0 to 0.29 even though the drop itself is found. A build-up is no longer needed. Any drop wakes the dragon, at most once a minute; one in the first 20 s still needs a clear build-up; and a song without drops gets a flight after 100 s ([details](MOTION.md#nocturne--the-neon-city-2026-12-27)). On ten generated songs, 32 s to 4 min long and five of them shaped like radio pop, trap, rock, house and EDM, it flew once or twice in each. It also flew in a production build playing a file. Passed: typecheck, lint, build, `npm test`, `dragon`, `app` and `music-flash` (22.6% at most, limit 25%). Not tried: the owner's two songs.

**Japanese ads, 2026-12-27.** The owner asked for Japanese ads, for a neon Tokyo feel. All eight now have Japanese text, and most titles glow like neon ([all eight](evidence/nocturne/japanese-ads/ads.jpg), [in the city](evidence/nocturne/japanese-ads/city.jpg)). The picker and README pictures are new. A native speaker has not checked the wording.

| Ad | Text | Meaning |
| --- | --- | --- |
| BIDU Cola | ビドゥ コーラ, 120円 | Bidu Cola, 120 yen |
| Bloom, Starsector, Redline, Lavender Peaks | ブルーム, スターセクター, レッドライン, ラベンダーピークス | Their names by sound |
| Starsector | 次は ヴェスパー / アウレリア | Next: Vesper / Aurelia, as in a train announcement |
| Crimson Horizon | 紅の地平線 | Crimson horizon |
| Delirium | デリリウム, あなたがここにいてほしい | Delirium, wish you were here |
| Dead Air | デッドエア, 放送事故、毎晩生放送 | Dead Air: broadcast accidents, live every night |
| Dead Air's news | 猫「ノーコメント」 | Cat: "No comment" |

Passed: typecheck, lint, build, `npm test`, `shots`, `life`, `app` and `music-flash`. `speed` again went over its limit at 1600 × 900 Standard (4.15 ms) and High (4.17 ms), as it did before this change; see below. Not checked: what shows if the font fails to load.

**Japanese tower signs, 2026-12-27.** The owner then asked for the three tower signs in Japanese, and after seeing them asked for BIDU SOFTWORKS back. LAIN is now レイン, which also means "rain", and NOCTURNE is 夜想曲, the Japanese word for a nocturne. Only the sign lettering in `city.glb` changed. Its export script had stopped working because it looked for the deleted alley's figure; it now finds the figure's new place.

Passed on the final model: typecheck, lint, build, `npm test`, `shots`, `life`, `app`, `music-flash`, `dragon` and `speed`. On a quieter machine `speed` is within every limit again: 2.84 ms at 1600 × 900 Standard, 2.00 Low, 2.98 High and 3.54 at 1920 × 1080 ([timings](evidence/nocturne/japanese-ads/speed.json)). So the earlier misses came from other work on the computer.

Next action is the owner's review with their own music. No further Nocturne step is approved.

## Nocturne · NC04 dragon flight preview — APPROVED FOR BUILDING — 2026-12-27

[Video, 15 s with sound](evidence/nocturne/dragon-flight/dragon-flight.mp4) · [The close pass](evidence/nocturne/dragon-flight/close-pass.jpg) · [Changes to the city](evidence/nocturne/dragon-flight/source/flight.patch) · [Dragon export](evidence/nocturne/dragon-flight/source/export.py)

The owner approved a short preview, not the build. It was filmed frame by frame at 1280 × 720 in a scratch copy of the live city, to the generated test song. The app is unchanged.

As a build-up peaks, a neon "!" replaces the dragon's Zs. On the drop it leaves its sign in sparks, turns past BIDU, crosses behind the person with the umbrella, climbs past LAIN, circles behind its tower and winds back into the sign. The flight takes 9.6 s. Windows near it light up gold and red, and the wet roof reflects it. The flying dragon has about 86,000 triangles in 2.7 MB before compression.

**Must be fixed in a build:** it fails the flash limit. At 17.1 s, as the bright scales slide past, 55% of a 10° view flashes more than three times in a second; the limit is 25%. Saturated red reaches 25.5%. Dimming or smoothing the scale outlines while it flies fast is the first thing to try.

Not checked: GPU cost, portrait, Low quality, a second drop during a flight, a flight cut short by pause or seeking, and reduced motion, where the dragon should stay in its sign.

The owner then approved building it. See above.

## Nocturne · NC03 the city in the app — BUILT, AWAITING OWNER REVIEW — 2026-12-27

[Desktop](evidence/nocturne/neon-city/app/desktop.jpg) · [Options](evidence/nocturne/neon-city/app/options.jpg) · [Portrait with the menu](evidence/nocturne/neon-city/app/portrait.jpg) · [Measurements](evidence/nocturne/neon-city/app/app.json)

The owner approved replacing the alley with the city and asked for several agents. Choosing Nocturne in ECHO, or pressing 1, now shows the city.

- The manual lighting mode and its sliders are gone. They named alley lights.
- "How it reacts", the menu colours, the picker picture, the README and the guides now describe the city.
- The view first stopped following the mouse. The owner asked for it back the same day; see below.
- If the city failed to download, Restart kept failing until the page was reloaded, because the loader remembers errors. Nocturne now forgets a failed download. Dead Air, Delirium, Lavender Peaks and Starsector load their files the same way and may share the fault. That was not tested.

The owner then approved deleting the alley's 142 files: scene code, five models, 23 tests and 70 scripts, 4.1 MB. They remain in Git at `c4856e9`. `generate-nocturne-matrix-review.ts` stays, because Bloom checks use it.

Passed in a production build in headless Brave: choosing Nocturne by key and picker, Low, Standard and High, a generated song moving lights and billboards, switching through all eight landscapes while it played, a blocked download and Restart. Also typecheck, lint, build, `npm test` (471 passed, plus the two known VC01 and VC01b misses; the 136 fewer are the alley's), `life`, `shots` and `music-flash`, all rerun after the deletion. `music-live` passed before it.

GPU median without music is 3.0 ms at 1600 × 900 Standard, 2.0 ms Low, 3.0 ms High and 3.3 ms at 1920 × 1080 Standard, all at 60 fps ([timings](evidence/nocturne/neon-city/app/speed.json)). Each is below the alley's last figure.

**Mouse motion, added 2026-12-27 at the owner's request.** The camera moves up to 1.2 m sideways and 0.5 m up or down with the mouse, so the roof slides against the far towers ([details](MOTION.md#nocturne--the-neon-city-2026-12-27)). The rain now stays in place instead of moving with the camera. Passed: typecheck, lint, `npm test` (472 passed, plus the two known misses), and `shots` and `app` in headless Brave. They cover the view following the mouse and returning, reduced motion ignoring it, and the person staying clear of the desktop menu wherever the mouse is. Not run: `speed`, `life` and `music` after this change, and a real mouse in a normal window.

Known limits: on a phone held upright (390 × 844) the menu covers the person with the umbrella until it fades, 3 seconds into playback. With reduced motion, 0.15% of pixels changed over a second of music, probably the lit windows slowly following loudness.

Not run: the owner's own music, tab sharing, a normal browser window, real phones, speed while music plays.

The dragon's flight came next; see NC04 above.

## Delirium · Planet in the water, three stills — REVIEWED BY OWNER — 2026-12-27

[Calm](evidence/delirium/planet/calm.jpg) · [Build](evidence/delirium/planet/build.jpg) · [Drop](evidence/delirium/planet/drop.jpg)

The owner likes the rework concept, wants no flamingos and wants the original's meteors kept. The arc is the rim of a huge planet. The tide goes out during a build and the wet sand shows the planet. On the drop a glowing wave comes in and the planet appears in the sky.

These are posed stills at 1600 × 900, rendered by Delirium's own scene with changed shaders. Nothing moves or hears music yet, and the app still shows today's Delirium. The changes are in [source.patch](evidence/delirium/planet/source.patch), made against `c4856e9`. It is concept code: it fixes the scene to one of three poses.

Not checked: motion, music, GPU time, portrait, Low quality, reduced motion.

The owner reviewed the stills and paused the work here, to continue later. Two changes for the next round:

- **Flatter arc:** go back towards the original's flatter sweep, so the planet feels immense. The stills curve it too much. In the patch this is `centre` and `radius` in the sky shader: a larger radius with the centre lower.
- **Bolder drop:** the planet should be stronger and clearer when it appears. The wave also needs more foam and spray; that one is our own note, not the owner's.

Next action, when the owner returns to it: redo the drop still, and the other two with the flatter arc, for review. After that, a short clip of the build and drop with generated music. Neither the clip nor a live version is approved.

## Nocturne · NC02 live billboards — APPROVED BY CONTINUING TO NC03 — 2026-12-27

[Test song with sound](evidence/nocturne/neon-city/music/test-song.mp4) · [Every ad after a drop, demo left and live right](evidence/nocturne/neon-city/ads/demo-and-live.jpg) · [The city](evidence/nocturne/neon-city/ads/city.jpg)

The owner asked why the billboards didn't move as in the demo. They were saved pictures. All eight ads are now drawn live at about 30 frames a second, on the development page only. The app still shows today's Nocturne.

- **BIDU Cola:** the can rocks, its rays turn and a spark circles the ring.
- **Bloom:** the aurora drifts and the monolith floats.
- **Starsector:** stars drift. A drop makes the leap to the other planet, Vesper or Aurelia.
- **Dead Air:** the cat's tail swings, snares change the channel, and a drop sends out beams.
- **Crimson Horizon:** the sun and lava pulse on kicks. A drop pushes the eclipse aside and shows a spiral. Without music this ad is still, as in the demo.
- **Redline:** the road runs and the car bounces. It goes faster after a drop.
- **Lavender Peaks:** the ridges slide and rise with the melody.
- **Delirium:** a spark runs along the arc and windows light with the melody.

The owner also asked for the person with the umbrella to stand nearer the edge, because the menu hid them. They now stand at the railing against the city lights, 22.3 m away instead of 12.4 m. The open menu no longer covers them at 1600 × 900, 1280 × 720 or 390 × 844.

Files: new `adArt.ts` (the drawings) and `billboards.ts` in `src/scenes/neon-city/`, new `scripts/compare-neon-ads.ts`. Removed `ads.webp`, `ads-wide.webp`, `ads.ts` and the picture export in `scripts/nocturne-city.py`.

GPU median in headless Brave without music, city against today's Nocturne ([timings](evidence/nocturne/neon-city/ads/speed.json)):

| Size and quality | City | Today |
|---|---|---|
| 1600 × 900 Low | 2.4 ms | 3.2 ms |
| 1600 × 900 Standard | 2.8 ms | 3.6 ms |
| 1600 × 900 High | 3.1 ms | 4.0 ms |
| 1920 × 1080 Standard | 3.7 ms | 4.7 ms |

All runs held 60 fps. The models download is 1.3 MB.

Passed: typecheck, lint, build, `npm test` (607 passed, plus the two known VC01 and VC01b misses), `compare-neon-ads.ts`, and every mode of `verify-neon-city.ts`. Hits: 33 of 33 kicks, 17 of 17 snares, 34 of 34 hats. Two earlier runs showed 16 of 17 snares. Estimated flashing is unchanged, at most 9.2% of a 10° view against the 25% limit.

Star, mountain and ridge shapes differ from the demo because they are random. Letters use the viewer's own Arial-like and monospace fonts, so they can look slightly different on other systems.

Not run: the owner's own music, tab sharing, a normal browser window, phones, speed while music plays.

The owner then approved NC03. See above.

## Nocturne · NC02 city follows the music — BUILT, REVISED ABOVE — 2026-12-27

[Test song with sound](evidence/nocturne/neon-city/music/test-song.mp4) · [Groove](evidence/nocturne/neon-city/music/groove.jpg) · [Build](evidence/nocturne/neon-city/music/build.jpg) · [Drop](evidence/nocturne/neon-city/music/drop.jpg) · [Measurements](evidence/nocturne/neon-city/music/music.json)

The owner approved NC02 and asked for several agents to speed it up. `/neon-city.html` now has buttons for a generated test song, a file and tab sharing, with volume and Reactivity. The app still shows today's Nocturne.

What each sound does:

- Kicks light LAIN letter by letter and run up the tower edges. Every other kick sends a glint along the sleeping dragon.
- Snares hand one billboard to the next of eight ads. Boards change at most every 0.42 s, or 0.24 s in a build.
- Hats turn the rooftop rings and light single rooms and antenna lamps.
- The melody moves the lit floors, one frequency band per column.
- A build climbs every tower. A drop rolls a ring of light from the roof to the horizon.
- Silence, Stop and Reactivity 0 return the city to its resting look. Reduced motion shows the still city and takes no hits.

The owner saw aircraft lights over the dragon tower. Two of them flew in front of it. All four now fly behind the last tower, so buildings hide them.

Checked with generated audio in headless Brave: 33 of 33 kicks, 17 of 17 snares and 34 of 34 offbeat hats showed, typically about 95 ms after the sound. Both drops landed 0.3 to 0.6 s after they were written, each with one roll. Opening a file played it and moved the lights. Estimated flashing covers at most 9.2% of a 10° view against the WCAG limit of 25%, and almost no saturated red, including a harsh 174 bpm case. The passing train windows flicker faster than three times a second in a small area, as in NC01.

Speed is as in NC01: GPU median 3.2 ms at 1600 × 900 Standard and 4.0 ms at 1920 × 1080, against 4.8 and 4.9 ms for today's Nocturne, all at 60 fps ([timings](evidence/nocturne/neon-city/music/speed.json)). This was measured without music playing. The download is 1.5 MB.

Passed: typecheck, lint, build, `npm test` (605 passed, plus the two known VC01 and VC01b misses), and the `music`, `life` and `speed` modes of `verify-neon-city.ts`. The page's code is not in the production build.

Not run: the owner's own music, tab sharing (needs a real permission prompt), a normal browser window, phones. Mid-range hits are treated as snares when they are at least half as strong as the strongest recent one, which is tuned only on the test song. The ads were still pictures. See above.

## Nocturne · NC01 still city — APPROVED BY CONTINUING TO NC02 — 2026-12-27

[Concept and live side by side](evidence/nocturne/neon-city/side-by-side.jpg) · [Portrait](evidence/nocturne/neon-city/portrait.jpg) · [Ultrawide](evidence/nocturne/neon-city/wide.jpg) · [Low quality](evidence/nocturne/neon-city/low.jpg) · [Timings](evidence/nocturne/neon-city/speed.json)

The owner approved NC01. The city runs live at `/neon-city.html` on the dev server. The app still shows today's Nocturne, and its files are unchanged. The page has no music yet. On their own, the dragon breathes, trains and aircraft pass, BIDU's ring turns and rain falls. Reduced motion shows one still frame without rain.

Files: `src/scenes/neon-city/`, `src/dev/neonCity/`, `neon-city.html`, `public/models/nocturne-city/`, `scripts/nocturne-city.py` (rebuilds the model and billboard pictures from the concept's source), `scripts/verify-neon-city.ts`, `tests/neonCity.test.ts`.

GPU median on the GTX 1660 SUPER in headless Brave, city against today's Nocturne:

| Size and quality | City | Today |
|---|---|---|
| 1600 × 900 Low | 1.9 ms | 4.3 ms |
| 1600 × 900 Standard | 3.1 ms | 4.9 ms |
| 1600 × 900 High | 3.6 ms | 5.3 ms |
| 1920 × 1080 Standard | 4.0 ms | 5.0 ms |

The city's slowest 5% of frames took up to 7.2 ms, longer than today's 5.8 ms, at 1600 × 900 High, and its medians varied by up to 1.4 ms between runs. All runs held 60 fps. It makes 40 draw calls instead of 266 and downloads 1.4 MB of models and pictures instead of 3.2 MB.

Passed: typecheck, lint, build, `npm test` (594 passed, plus the two known VC01 and VC01b misses), `verify-neon-city.ts` in all three modes (five sizes and settings, motion, reduced motion, five resizes, a lost and restored graphics context, speed). The page's code is not in the production build, but `public/models/nocturne-city/` is copied into `dist/`, where nothing loads it.

Differences from the concept: which rooms are lit, softer and less orange reflections on the roof, a woman on the Dead Air screen instead of colour bars, and slightly noisier dragon scales at 1600 × 900. The billboards are still pictures. The model leaves out surfaces that can't be seen from the roof, so moving the camera more than 2.5 m needs a new export, and the dragon needs a denser one for NC04.

Not run: a normal browser window, other graphics cards, phones. Appearance is the owner's call.

The owner then approved NC02. See above.

## Nocturne · City with the dragon chosen — NC01 APPROVED — 2026-12-27

After seeing the city, the alley and the mix, the owner chose the [city with the dragon](evidence/nocturne/dragon/city-ads.mp4). The staged build plan is in [ROADMAP](ROADMAP.md#nocturne--neon-city). The owner then approved NC01 only. See above.

## Nocturne · City and alley mix — NOT CHOSEN — 2026-12-27

[Ten-second silent video](evidence/nocturne/mix/street-mix.mp4) · [Frame after the drop](evidence/nocturne/mix/street-mix.jpg) · [Blender source](evidence/nocturne/mix/source/street.py) · [Animation source](evidence/nocturne/mix/source/comp.py)

The owner really likes the city version and found the alley too focused on a nightclub, which they plan as its own future landscape. They asked for a mix, and the city version is the choice if they don't like it. The mix keeps the city and its music reactions and views it from a raised alley with no club in it. HOTEL lights on snares, wall tubes on kicks and string lights on hats. The umbrella figure, a cat and a neighbour in headphones watch. The alley loses power just before the drop.

The Lavender Peaks ad now shows its sun and misty ridges instead of the scrapped cloud whale. Concept video only, 1600 × 960 at 30 fps on the same invented beat. All 300 frames decoded and selected frames were inspected. About 23% of the picture changes sharply at the drop and at most 5% during the groove. The saved source ran from a clean copy at 480 px. Real music and live speed are untested. The app and the two earlier concepts are unchanged.

The owner chose the city version.

## Nocturne · Alley music preview — SET ASIDE FOR A FUTURE LANDSCAPE — 2026-12-27

[Ten-second silent video](evidence/nocturne/alley/alley-music.mp4) · [Frame after the drop](evidence/nocturne/alley/alley-music.jpg) · [Light layers](evidence/nocturne/alley/source/layers.py) · [Animation source](evidence/nocturne/alley/source/comp.py)

The owner asked for the alley in motion, to compare with the skyscraper version. It uses the same invented beat. Kicks run light down the sign and nudge the club door, hats chase the violet tubes, snares light the footbridge, and dancers move in the windows. The build lowers the door and dims the alley. On the drop the door flies open on a jumping crowd and beams sweep out.

Concept video only, 1600 × 960 at 30 fps including a caption strip. 26 light layers were rendered once in Blender 5.3.0 and animated afterwards. All 300 frames decoded and selected frames were inspected. About 21% of the picture changes sharply at the drop, and at most 5% during the groove. The saved source ran from a clean copy at 480 px. Real music and live speed are untested. The app and the skyscraper files are unchanged.

The owner has since set the club idea aside for a future landscape. See the mix above.

## Nocturne · Alley rework concept stills — SET ASIDE FOR A FUTURE LANDSCAPE — 2026-12-27

[Quiet](evidence/nocturne/alley/quiet.png) · [Groove](evidence/nocturne/alley/groove.png) · [Drop](evidence/nocturne/alley/drop.png) · [Blender source](evidence/nocturne/alley/source/alley.py)

While brainstorming, the owner asked for a second rework closer to the original alley. The skyscraper version stays as it is and may still become the final one. This one follows the Industrial Crossing board and adds a reason for the lights: the alley is behind a club called Nocturne, and the music comes from inside. Dancers show in the windows and the gate is the club's back door, which opens on the drop.

Three 1920 × 1080 Cycles stills from Blender 5.3.0, inspected at full size. Rain and glow were added afterwards. The fog is a true volume, so a live version needs a cheaper method. Motion, music response and live speed are untested. The app is unchanged.

The owner has since set the club idea aside for a future landscape. See the mix above.

## Nocturne · Billboards advertise ECHO's landscapes — OWNER REVIEW PENDING — 2026-12-27

[Ten-second silent video](evidence/nocturne/dragon/city-ads.mp4) · [Frame after the drop](evidence/nocturne/dragon/city-ads.jpg) · [Seven landscape ads and BIDU Cola](evidence/nocturne/dragon/ads.jpg) · [Ad source](evidence/nocturne/dragon/source/ads.py)

The owner liked the city music preview but found the billboard pictures random, and asked for references to other parts of the project. The boards now advertise the seven other landscapes, plus BIDU Cola from Dead Air. Each ad reacts like its landscape. The Lavender Peaks ad shows the cloud whale, a concept that has since been scrapped, so that ad needs a new picture if this version is built.

Only the boards changed, apart from a fix for speckled windows. `comp.py` now draws this version, so the earlier video can no longer be remade from the saved source. All 300 frames decoded and twelve were inspected. Still a concept on an invented beat, with live speed and real music untested. The app is unchanged.

Next action is the owner's review. A live version needs its own approved plan.

## Nocturne · City music preview — OWNER REVIEW PENDING — 2026-12-27

[Ten-second silent video](evidence/nocturne/dragon/city-music.mp4) · [Frame after the drop](evidence/nocturne/dragon/city-music.jpg) · [Blender source](evidence/nocturne/dragon/source/city_music.py) · [Animation source](evidence/nocturne/dragon/source/comp.py)

The owner found the dragon stills too focused on the dragon and asked how the panels and lights react. Here the city carries the music and the dragon stays asleep as one small sign. Kicks light LAIN and climb the tower edges, snares swap a billboard, hats run the rooftop rings and single windows, and the melody draws window bars. The build climbs floor by floor and the drop rolls outward tower by tower.

Concept video only, 1600 × 960 at 30 fps including a caption strip. It follows a fixed, invented beat. The light groups were rendered once in Blender 5.3.0 and animated afterwards, so it says nothing about live speed. Selected frames were inspected and the file decoded to 300 frames. No real music was used. The app and the current Nocturne are unchanged.

Next action is the owner's review of the reactions. A live version needs its own approved plan.

## Nocturne · Neon dragon concept stills — OWNER REVIEW PENDING — 2026-12-27

[Asleep in its sign](evidence/nocturne/dragon/asleep.png) · [Loose on the drop](evidence/nocturne/dragon/flight.png) · [Blender source](evidence/nocturne/dragon/source/city.py)

The owner asked how Nocturne could be remade, kept the neon skyscraper theme and asked for a visualization. A neon dragon sleeps in a sign on the tallest tower. On the drop it tears loose and flies through the city.

Stills only. The app and the current Nocturne are unchanged. Both are 1920 × 1080 Cycles renders from Blender 5.3.0, inspected at full size. Fog, glow and rain were added afterwards in `finish.py`. Motion, music response and live performance are untested.

Next action is the owner's review of the two stills. Building it live needs its own approved plan.

## Lavender Peaks · Cloud whale rework — SCRAPPED BY THE OWNER — 2026-12-27

The owner tried the live preview, didn't like it and scrapped the whole rework. The concept stills, the cloud test page and the preview are removed from the project. The full version, with its video, stills and timings, stays on the local branch `cloud-whale` at `e416271`. The night scene in the app was never changed.

Next action is to agree on a new direction with the owner before making anything.

## Dead Air · No Sleep TV music response — 2026-12-25

Channel 02 only. The crowd jumps in a wave from the stage, mid hits steer the laser fans, and paired lights and glow sticks follow the high hits. The level bars hold their peaks, diamonds ripple and the smiley winks. The existing booth, three crowd layers, confetti and laser spill remain. Timing and tests are in `raveMotion.ts` and `tests/noSleep.test.ts` (`89fb0ed`). Drawing changes are in `musicShows.ts` and the crowd helper in `people.ts`. Motion and decision notes updated (`1632d5e`).

Lint, typecheck, build, all 101 test files, 17 focused tests and whitespace checks passed. The existing chunk size warning remains. Checked jump timing at 30, 60 and 120 fps. Inspected all three wall graphics in headless Brave at 1280 × 720 with generated audio and no page errors. In Playwright at 390 × 844 with reduced motion, screenshots taken one second apart matched. Real songs, native capture and physical phone performance remain unverified. Awaiting owner review of channel 02.

[Watch the 16.5 s TV close-up](evidence/dead-air/no-sleep-tv/rave.mp4) or [see the room](evidence/dead-air/no-sleep-tv/room.jpg). Channel 02 was selected by hand before playback. The generated beat drove the live renderer through all three wall patterns, with its soundtrack aligned separately for the preview. Both streams decoded successfully and local links passed.

## Dead Air · New headlines on 808 News — 2026-12-25

At the owner's request the six headlines are now three: "Astra ran out of tokens again", "5 prompts and it's out" and "They're lucky Opus can't generate images". The last takes two lines so it stays readable. The ticker below them is unchanged. The lettering test in `tests/deadAir.test.ts` now covers the headlines.

Lint, typecheck, build and all tests passed, apart from the known misses VC01 and VC01b. They ran while another session had uncommitted No Sleep TV work in `musicShows.ts` and `people.ts`. All three headlines were viewed as drawn, and the first two on the television in headless Brave with a generated song, with no page exceptions or console errors. The saved evidence pictures still show the old headlines.

## Dead Air · Wax Museum animation trial — 2026-12-25

Channel 06 only (`0da6679`). The DJ now leans across the decks, nods after the shoulders, dips into a scratch and points above the crowd. The cap, hoodie, headphones, six lens bars, level ring, twin decks and ticker remain. 3 AM Club and its skyline bars are unchanged. Drawing and timing live in `waxDJ.ts` and `waxMotion.ts`, called by `musicShows.ts`. The motion table and decision log reflect this trial.

Lint, typecheck, production build, all 100 test files and the 14 focused tests in `tests/deadAir.test.ts` passed. The large chunk warning remains. The new tests cover scratch timing at 30, 60 and 120 fps, gesture timing, a zero time step and returning to the channel. Inspected the production build at 1280 × 720 in headless Brave with a generated beat. In Playwright at 390 × 844 the reduced-motion picture was identical one second apart.

[Watch the TV close-up](evidence/dead-air/wax-museum/dj.mp4) or [see the room](evidence/dead-air/wax-museum/room.jpg). The 6.79 s clip shows a manual selection followed by tune-in, a scratch and a raised hand. Its 163 frames and separately aligned synthetic soundtrack decoded successfully. Local link and whitespace checks passed. Real music, native capture and physical phone performance remain unverified. Awaiting owner feedback on the DJ before any other programme changes.

## Dead Air · Added as the eighth landscape — 2026-12-25

The owner compared the two television landscapes, preferred Dead Air and asked for it to be added. Merged branch `dead-air` into `main`. It is the last card in the picker and key 8. Only this log conflicted, and both histories are kept. The scene is unchanged from the version the owner tried with real music.

`verify-landscape-cards.ts` now expects eight landscapes.

Lint, typecheck, build and local links passed, with 582 tests passing plus the known misses VC01 and VC01b. The existing large bundle warning remains. In headless Brave with the production build, the picker check passed in all five layouts. Key 8 and the arrows reached Dead Air, a generated song tuned the set in, a click changed the channel and the end of the song switched it off. A three-second sample at 1440 × 810 ran at 60 fps with a longest frame of 16.8 ms, and there were no errors. It was also viewed at 390 × 844.

Real phones and other GPUs remain untested. No push. Next action is the owner's choice of what to do next on Dead Air.

## Dead Air · Thirteen channels, a header and a new cat — MERGED, LOOKED GOOD TO THE OWNER WITH REAL MUSIC — 2026-12-25

[Watch every channel](evidence/dead-air/shows/shows.mp4) · [All thirteen](evidence/dead-air/shows/shows.jpg) · [Their drops](evidence/dead-air/shows/drops.jpg) · [Phone](evidence/dead-air/shows/phone.jpg). The clip is silent, and a script picks the channels so that each one and its drop is shown. In use, the song picks them.

The owner approved five more programmes, custom drops and new channel changes. While it was being built the owner added music shows, a drifting-rocks game, a news reporter and a channel header, asked for a better cat, and had the concert, the liquid programme and the band removed.

- **Channels:** commercial, rave, news, arcade, stained glass, DJ, shapes, deep sea, tunnel, space rocks, weather, cartoon and test card. What each instrument does in each is in [MOTION.md](MOTION.md#dead-air-2026-12-24).
- **Drops:** every programme leaves the screen in its own way.
- **Changing channel:** rewind, smear and zoom join static.
- **Header:** the channel's number and name, large on a change and then a strip. In order: Buy Buy Buy, No Sleep TV, 808 News, Insert Coin, Eye Candy, Wax Museum, Square Dance, The Deep End, No Exit, Rock Music, Heavy Weather, 3 AM Club and Please Stand By.
- **Cat:** remodelled as one body with a proper tail and ears, and the room rendered again.

New `header.ts`, `glass.ts`, `paint.ts`, `people.ts`, `musicShows.ts` and `otherShows.ts`. No new dependency.

Typecheck, lint and build passed, with 582 tests passing plus the known misses VC01 and VC01b. The generated test song played through the app's file input in headless Brave on the GTX 1660 SUPER. At 1600 × 900 it held 60 fps on Standard and Low for the whole song, with a longest frame of 16.8 ms. Every channel and drop was viewed at 1600 × 900, some at 390 × 844, and a channel changed by click with reduced motion.

Flashing was counted for each programme with its drop as brightness reversals of 10% or more. No programme exceeded one flash a second over the picture or 0.5 over the room. At most 4.3% of the frame, in the commercial, was above three a second at once. This is a measurement of one generated song, not a certified photosensitivity test.

The owner tried it with real music on 2026-12-25 and said it looked good. Which songs, browser and audio source were used was not recorded. Real phones and other GPUs remain untested. `verify-landscape-cards.ts` still expects seven landscapes and was not run.

Next action is the owner's comparison with the other AI's version. The owner decided on 2026-12-25 not to merge until the other AI's version is finished and the two have been compared. The branch and the other version both add landscape 8, so merging both needs their shared lists combined.

## Dead Air · Plays along with the music — EXTENDED BY THE ENTRY ABOVE — 2026-12-24

[Watch a whole test song](evidence/dead-air/music/song.mp4) · [Frames](evidence/dead-air/music/frames.jpg) · [The drop](evidence/dead-air/music/drop.jpg) · [Phone](evidence/dead-air/music/phone.jpg). The clip is silent. The song is generated: intro, groove, build, drop, breakdown, second drop and end.

The owner approved the music response and, while it was being built, asked for a cleared room with the television as the focus.

- **Room:** rendered again with only the television, its board, one recorder, a few cables and the cat. The set fills much more of the screen.
- **On and off:** static in silence. A song tunes the set in; when it ends the picture collapses to a line, a dot and then static.
- **Programmes:** a commercial, moving shapes, a tunnel, a weather forecast, a cartoon and a test card, all driven live. The mapping is in [MOTION.md](MOTION.md#dead-air-2026-12-24).
- **Channels:** change with the song and on a bass hit, faster and with torn reception in a build-up. Clicking still works.
- **Drops:** the picture spreads over the wall and floor, then returns to the screen.
- **Light:** the live picture lights the room and shines in the floorboards.

New `signal.ts` and `programmes.ts`; `channels.ts` is gone. Changed the scene, its shaders, `App.tsx`, the help, the Blender room script and its renders and the tests. No new dependency.

Typecheck, lint and build passed, with 580 tests passing plus the known misses VC01 and VC01b. The test song went through the app's file input in headless Brave on the GTX 1660 SUPER. At 1600 × 900 it held 60 fps on Standard and Low for the whole song, with a longest frame of 16.8 ms; the tunnel was made slower after that run. Viewed at 1600 × 900, 2560 × 1080, 1440 × 900, 844 × 390, 820 × 1180 and 390 × 844, and as a still with reduced motion.

Flashing was counted from the recorded song as brightness reversals of 10% or more. The whole picture reached 1.5 flashes a second and the whole room 0.5. The tunnel first had 11% of the frame above three a second, so its rings and gates were slowed; afterwards at most 2.3% of the frame was above that at once. This is a measurement of one song, not a certified photosensitivity test.

Real songs, real shared tabs, the owner's normal browser window, real phones and other GPUs remain untested. `verify-landscape-cards.ts` still expects seven landscapes and was not run.

Next action is the owner's comparison, with a familiar song. The branch and the other version both add landscape 8, so merging both needs their shared lists combined.

## Dead Air · 3D room and first look — SUPERSEDED BY THE ENTRY ABOVE — 2026-12-24

[Watch the room move](evidence/dead-air/first-look/room.mp4) · [Static](evidence/dead-air/first-look/static.jpg) · [Commercial](evidence/dead-air/first-look/commercial.jpg) · [Cartoon](evidence/dead-air/first-look/cartoon.jpg) · [Phone](evidence/dead-air/first-look/phone.jpg). The clip is silent.

One working television in a dark room piled with dead ones, with cables, recorders, a plant and a cat watching. The owner asked for a separate landscape to compare with another AI's version, chose the name and a dark room over a grass field, then asked for a 3D room with some movement.

- **3D:** the whole room is real geometry. The view drifts slowly and follows the mouse, so near things slide past far ones while the set stays put. Dust floats in front of the screen.
- **Light:** the room is lit by whatever is on the screen, with each quarter of the picture lighting its own side.
- **Channels:** static, an invented commercial (BIDU Cola) and an invented cartoon. Clicking the television changes them. The commercial and the cartoon are still pictures; the static moves.
- **Not yet:** nothing follows music.

New `src/scenes/dead-air/`, `public/models/dead-air/`, `scripts/dead-air-room.py`, `scripts/dead-air-pack.py` and `tests/deadAir.test.ts`. Registered as landscape 8. No new dependency.

Typecheck, lint and build passed, with 574 tests passing plus the known misses VC01 and VC01b. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 on Standard and Low while the view moved, with a longest frame of 16.8 ms. One run that was also recording the clip had a single 50 ms frame. Viewed at 1600 × 900, 2560 × 1080, 1440 × 900, 844 × 390, 820 × 1180 and 390 × 844. With reduced motion two frames with the mouse in opposite corners were identical. The owner's normal browser window, real phones and other GPUs remain untested. `verify-landscape-cards.ts` still expects seven landscapes and was not run.

Next action is the owner's comparison. The branch and the other version both add landscape 8, so merging both needs their shared lists combined.

## Transmission removed at owner request — 2026-12-25

Removed the scene, its channels, picker card, palette, help, dedicated tests and previews. Restored seven landscapes and keyboard navigation in the app and README. The earlier Transmission entries below are historical. Their previews remain in Git at `d2ab63f:docs/evidence/transmission/`. Further channel work is cancelled.

Lint, typecheck, production build, all 99 test files, 2,045 local links and whitespace passed. The existing large bundle warning remains. Playwright confirmed seven cards at 1280 × 720, key 7 selected Delirium, key 8 had no effect and arrow navigation wrapped between Delirium and Nocturne. No audio changes. No pending Transmission tasks.

## Transmission · After Hours · Implemented, owner review pending — 2026-12-25

10 s preview with synthetic sound (`after-hours.mp4`) · Desktop (`after-hours.jpg`) · Portrait on Low (`after-hours-portrait.jpg`)

- Channel 05 follows Vector. Implementation in 9d518bf and rain refinement in a008950. Updated README, MOTION, DECISIONS and the asset register. No other channels were added.
- Production Brave on Linux showed the fifth picture during generated local playback, with the sedan crossing behind the figure, then returned to snow. No browser exceptions or console errors. The excerpt begins just before the channel change. Both streams decoded successfully at 10 s, with 240 frames at 1280 × 720 and the original synthetic fixture aligned offline.
- Playwright at 390 × 844 on Low used a 292 × 633 buffer. The noir channel was visible at 27 s. With reduced motion, two PNGs matched as playback continued to 30 s. Local Markdown links and whitespace passed. The existing bundle warning remains. Real music, native capture and hardware performance remain unverified.

Next action is owner review of After Hours before Channel 06, BIDU Shopping. No push.

## Transmission · After Hours · Rain visibility — 2026-12-25

Raised the contrast and width of both rain layers after the first 390 × 844 playback check. The nearer streaks are slightly longer. The figure stays legible on Low. At a fixed animation time, changing the high band from zero to one changed 18,508 pixels by over two red-channel levels on the 640 × 480 canvas, up from 14,060. Repeating the same inputs produced an identical picture. Lint, typecheck, production build, 17 focused checks and 101 test files passed again.

## Transmission · Channel 05 · After Hours — 2026-12-25

Owner approved the first new channel. Used WORKFLOW.md because the implement-phase skill is unavailable. Added afterHours.ts, wired the drawing into Television.tsx and broadcast.ts, updated Options and extended the rotation test through the new slot and back to Test Signal. A 2D street, a windblown coat, rain, a crossing sedan and its reflection share the existing CRT. Bass widens the lamplight, mids lift the hotel sign and highs light the rain. No timing, audio or 3D changes.

Lint, typecheck, build, 17 Transmission checks and all 101 test files passed. The local synthetic fixture reached After Hours at about 26 s and finished on static. A Playwright drawing check at fixed time confirmed independent band response and identical repeats. Next is checking rain visibility through the CRT and saving the preview.

## Transmission · CRT transitions · Implemented, owner review pending — 2026-12-25

35 s preview with synthetic sound (`crt-transitions.mp4`) · Tracking tear (`tracking.jpg`) · Horizontal collapse (`collapse.jpg`)

- Code and tests are in ccee3df. Updated README, MOTION, DECISIONS and the asset register. Production Brave on Linux showed the tracking tear around 12 s and the horizontal line on frames 440 and 441 around 18.3 s. The floor dimmed with the picture and picked up Vector again as it reopened. No console errors or browser exceptions. Both streams of the 1280 × 720, 24 fps preview decoded successfully. The synthetic track was aligned offline to approximate playback start.
- Playwright at 390 × 844 on Low used a 292 × 633 buffer. Liquid was visible at 8 s and two reduced-motion screenshots matched while playback continued to 10 s. Idle checks found no tile dropouts across 301 Standard and 300 Low frames. Local Markdown links and whitespace checks passed. The existing bundle warning remains.
- Next is owner review of the transitions with permitted music. Real-song feel, native capture and device performance are unverified. No push.

## Transmission · Music-timed CRT transitions — 2026-12-25

Owner approved the CRT pass. Used WORKFLOW.md because the implement-phase skill is unavailable. Updated broadcast.ts, Television.tsx, crt.ts and Options help. The flat picture tears and separates colors during a channel change. Drops add a horizontal collapse. No channel art, 3D geometry, cut order or analysis changes.

The initial synthetic playback showed a normal change on the bass entrance. A temporary copy of the build showed that the shared detector confirmed the drop about 185 ms after the mix changed. A fresh drop during tuning now strengthens the same transition without advancing twice. Added timing, cancellation and delayed-drop tests in transmissionBroadcast.test.ts. Lint, typecheck, build, 17 focused checks and all 101 test files passed. The corrected playback showed the line and recovery on Vector. Next is saving the review evidence.

## Transmission · Music timing · Implemented, owner review pending — 2026-12-25

35 s preview with synthetic audio (`music-cuts.mp4`)

- Code and tests are in 62fd0d2. Updated README, MOTION, DECISIONS and the asset register. No transition effects were added. Rests and band balance approximate phrase and instrumentation changes. The scene does not identify instruments.
- Lint, typecheck, build, 14 focused checks, all 101 test files, local links and whitespace passed. The existing bundle warning remains. Headless Brave ran the production build at 1280 × 720 with a locally synthesized fixture. No browser exceptions. At preview times 6.92 s, 12.00 s, 18.29 s and 26.33 s the picture changed to Liquid, Moon Milk, Vector and Test Signal. The second cut follows a half-second rest. The third follows the bass drop. Silence restored snow at 34.58 s.
- The preview pairs 840 rendered frames at 24 fps with the original generated WAV aligned to playback start. This shows approximate timing only. Both streams decoded successfully. Playwright at 390 × 844 showed Liquid at 0:07. Reduced motion kept two screenshots identical while playback advanced to 0:10. Real songs, native capture, device performance and owner review remain pending.

Next action is owner review of the cuts before a separate pass on CRT transitions. No push.

## Transmission · Music-timed channel changes — 2026-12-25

Owner approved timing cuts to the music. The implement-phase skill was unavailable, so this follows WORKFLOW.md. Updated broadcast.ts and Options help. The scene reads shared drops, build strength, new accents, rests and sustained changes in the relative balance of the three bands. A cue can change the picture between drawing ticks. The channel order and all artwork are unchanged. Shared analysis and audio code are unchanged.

The first restart test caught a historical accent advancing the channel after re-priming. The first fresh frame now sets the cue cursor. Fourteen focused tests, lint, typecheck and production build passed. These include a synthetic spectrum through the production analyzer and a channel change on the first published drop frame. Next is saving the playback evidence and final checks.

## Transmission · Four 2D channels · Implemented, owner review pending — 2026-12-25

Silent 37.5 s preview (`channels.mp4`) · Test Signal (`test-signal.jpg`) · Liquid (`liquid.jpg`) · Moon Milk (`moon-milk.jpg`) · Vector (`vector.jpg`) · Portrait (`channels-portrait.jpg`)

- Completed the approved channel pass in local steps ec0ebaf, 42eb3d2, 1555dfd, 53e5413 and acfa4d6. Updated README, MOTION, DECISIONS and the asset register. The existing camera, cabinet and audio detector are unchanged. Each channel runs for eight seconds of signal and follows three frequency bands. No instrument separation or phrase-based cuts.
- Lint, typecheck, production build, whitespace, local Markdown links and 101 test files passed. The detailed run had 577 passes, zero failures and the existing VC01 and VC01b voice TODOs. The existing large bundle warning remains.
- Headless Brave on Linux played the generated 45 s local WAV. The four pictures appeared at 2, 11, 19 and 30 s. Pausing returned the TV to snow. The 1280 × 720 preview contains 900 frames of ECHO at 24 fps without audio. No browser exceptions. Idle tile checks found zero dropouts across 301 Standard and 300 Low frames.
- Playwright at 390 × 844 showed the test card. With reduced motion enabled, two PNGs before and after mouse movement matched while playback advanced. Native capture, real music, device performance and owner visual acceptance remain unverified.

Next action is owner review of the channels before timing cuts to musical phrases. No push.

## Transmission · Channel 04 · Vector — 2026-12-25

Added a 2D trail of neon ellipses, stars and a scrolling perspective grid in vector.ts. Updated Television.tsx, broadcast.ts and Options. Pinned the order and eight-second interval in transmissionBroadcast.test.ts. Lint, typecheck, build, eight focused tests and all 101 test files passed. Headless Brave reached Vector at 30 s with the generated local file. Playwright confirmed a still, centered picture under reduced motion in portrait. Next is saving the review evidence.

## Transmission · Channel 03 · Commercial Break — 2026-12-25

Added the fictional Moon Milk spot in moonMilk.ts and connected it to the third slot in Television.tsx and broadcast.ts. Bass lifts the carton, mids move the arms and high frequencies brighten the scene with larger stars. Lint, production build and eight focused tests passed. Headless Brave showed Test Signal at 2 s, Liquid at 11 s and Moon Milk at 19 s with generated tones. Pausing restored static. Next is Vector.

## Transmission · Keep the channel clock through detector resets — 2026-12-24

A generated-tone run showed the third slot briefly and then restarted the first card. The detector may re-prime after a long frame. Clear old band values on session changes but only rewind on inactive playback. Added a restart regression test. All four broadcast tests and lint passed. No audio detector changes.

## Transmission · Channel 02 · Liquid — 2026-12-24

Added a 2D iridescent ink shader in liquid.ts. The second slot follows Test Signal after eight seconds of active signal. Bass changes the contour scale, mids shift color and treble catches highlights. Playwright with generated tones showed Liquid at 0:10, with colored spill and reflection. Removed line jitter from its slope calculation after inspecting that view. Lint, typecheck, build and seven focused tests passed. Next is Commercial Break.

## Transmission · Channel 01 · Test Signal — 2026-12-24

Owner approved four 2D channels and local commits per step. The earlier Transmission scene is checkpointed at 4571a02. Added the broadcast clock and BIDU TV test card, wired fresh band energy through App and the Transmission scene to the flat CRT, and kept static for silence. No audio code changed. Added broadcast tests and updated Options. The phase skill was unavailable, so this follows WORKFLOW.md.

Lint, typecheck, build and seven Transmission tests passed. Playwright with the generated long tones showed the card in the TV and its reflection. Next in this task is Liquid.

## Transmission · Screen-driven lighting — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

Desktop (`lighting.jpg`) · Portrait (`lighting-portrait.jpg`) · Split-color test only (`lighting-split.png`)

- Owner approved lighting. Added `screenLight.ts` and updated `TransmissionScene.tsx`, `Television.tsx` and `floor.ts` to sample one 2D picture for the bezel, trim and floor before drawing the mirror. The 3D model, camera, snow and audio are unchanged. Updated the picker card, Options help, README, asset register, motion and decision notes. Added a layer and framing check in `tests/transmission.test.ts`. Followed WORKFLOW.md because the project phase skill is unavailable.
- Lint, typecheck, build, all 100 test files, whitespace and 2,059 local links passed. The existing bundle warning remains. Playwright checked 1440 × 810 and 390 × 844. Two reduced-motion captures with different mouse positions matched byte for byte. Switching to Low at 1280 × 720 kept the generated tone player advancing from 0:01 to 0:03 with a 960 × 540 buffer. Headless Brave detected zero tile dropouts in 299 frames each on Standard and Low.
- A temporary copy of the build held the camera centered and supplied black, red, blue and split test pictures. With red on the left and blue on the right the floor patches outside the mirror changed from black to RGB (44,0,0) and (0,0,51). The left bezel changed from (9,21,30) to (59,21,30), the right from (9,19,26) to (9,19,51). Across 195 normal snow samples, mean green held between 49.6 and 50.7 on the left bezel and 40.0 and 40.8 on the left floor. Test colors do not ship. Real music, native capture and device performance were not tested.

Next action is owner review before the first 2D broadcast channels. Playback still shows static. No commit or push.

## Transmission · Animated 2D static and CRT effects — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

Silent 6.56 s preview (`static.mp4`) · Desktop (`static.jpg`) · Portrait (`static-portrait.jpg`)

- Owner approved proceeding with animated static and CRT effects. Added `src/scenes/transmission/crt.ts`, updated the picture material and reduced-motion wiring in `Television.tsx` and `TransmissionScene.tsx`, and updated Options help, README, MOTION and DECISIONS. The 3D model, camera, floor and audio code are unchanged. The picture stays on static during playback. Used WORKFLOW.md because the project phase skill is unavailable.
- Passed lint, typecheck, production build, all 100 test files, local Markdown links and whitespace checks. Existing bundle warning remains. Playwright checked 1440 × 810 and 390 × 844. Reduced-motion desktop screenshots before and after mouse movement were byte-identical. On Low the generated tone player advanced from 0:01 to 0:04 with a 960 × 540 buffer at 1280 × 720.
- Headless Brave production checks found no tile dropouts in 297 Standard and 270 Low frames. Over 194 samples on Standard, the mean green channel in a central screen patch ranged from 199 to 203 out of 255 and a reflection patch from 126 to 132. The silent clip was encoded from the generated browser frames. No native audio capture, real music or device performance review.

Next action is owner review of the static before the separate screen-driven lighting phase. No commit or push.

## Transmission · 3D Void and 2D TV picture — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

Silent camera motion (`orbit.mp4`) · Center (`front.jpg`) · Angle (`angle.jpg`) · Portrait (`portrait-3d.jpg`)

- Owner approved the 3D set and camera with all broadcast content in 2D. Replaced the flat preview in `src/scenes/transmission/` with a perspective scene, modeled TV, curved glass over a separate planar signal, and a rough floor with a live mirrored view. Original artwork supplies the front textures including the grille, light and still static. No broadcast animation or audio changes. Portrait framing widened slightly to clear the rear corners during motion.
- Updated the card, Options help, README, motion guide, decisions and asset register. Added `tests/transmission.test.ts` and restored the shared five-entry minimum for scene help. The project phase skill was unavailable, so this pass followed WORKFLOW.md.
- Typecheck, lint, build and 100 test files passed. Detailed run counted 572 passes and the two known voice TODOs VC01 and VC01b. Existing bundle warning remains. Tests check the flat picture, curved cover, camera at 30/60/120 Hz, reduced motion, and framing across four aspect ratios.
- Playwright checked 1440 × 810 and 390 × 844. With reduced motion, desktop screenshots matched byte for byte before and after mouse movement. Headless Brave found zero tile dropouts on Standard (297 frames) and Low (295 frames). The silent clip uses 84 browser screenshots over 8.16 s with scripted mouse movement. Its cadence is limited by screenshot capture. No real music, native capture or owner-device performance test.

Next action is owner review of this 3D pass before animated 2D static. No commit or push.

## Transmission · Void composition — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

Desktop at 1440 × 810 (`desktop.jpg`) · Portrait at 390 × 844 (`portrait.jpg`)

The owner chose the Void and BIDU ELETRONICS. Open Transmission with key 8 or the last landscape card. This first composition is a still, including the snow, LED and reflection. There is no animated signal, broadcast or music response yet. The project phase skill was unavailable, so this pass followed WORKFLOW.md.

Added the local WebP and responsive canvas in `src/scenes/transmission/`, the picker thumbnail, App loader, scene order, help, controls palette, shortcut hint and related tests. Updated README, DECISIONS and the asset register. No changes to audio.

Typecheck, lint, build, 2,047 local links, whitespace and 99 test files passed. Individual run with isolation disabled counted 569 passes and two known voice TODOs (VC01 and VC01b). Existing bundle warning remains. Playwright on localhost showed the antenna tips and reflection at both sizes, the 8 shortcut and card selection worked, and Low/Standard buffers measured 1080 × 608 and 1440 × 810 on desktop. The 45 s generated tone player's elapsed time advanced from 0:01 to 0:05 across a switch to Crimson Horizon and back. No console errors observed. Existing Three clock and WebGL readback warnings appeared. Native capture, audible output, real music and device performance were not checked.

Next action is owner review of the framing before the television detail phase. No push.

## Bloom · Water removed, monolith only hovers — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch a quiet part, build, drop and loud section](evidence/bloom/hover/hover.mp4) · [The hover's path over 20 s](evidence/bloom/hover/path.jpg) · [Frames](evidence/bloom/hover/frames.jpg). The clip is silent and scripted.

- **Removed:** the rising water, its rings on the lake, and the monolith's climb, plunge and spring.
- **Hover:** the same up-and-down hover goes higher, lower and faster as the song gets bigger. At its strongest it travels seven times as far as the calm hover, and a full cycle takes 2.6 s instead of 9 s.
- **Smooth:** the owner asked for this while it was being built. The hover is one sine wave, and its size and speed ease in, so a drop cannot jerk it.
- **Calm cases:** silence, a paused float and Reactivity 0 keep the calm hover. Reduced motion holds the stone still.

Deleted `risingWater.ts` and `bloomRisingWater.test.ts`. Updated `music.ts`, `monolith.ts`, `BloomScene.tsx`, the Bloom help, the README, `MOTION.md` and `bloomMusic.test.ts`. `water.ts` is back to its version before the water effect.

Checked in a copy of `2090142` with only these changes. Typecheck, lint and build passed, with 569 tests passing plus the known misses VC01 and VC01b. New tests at 30, 60 and 120 Hz cover range, speed, smoothness, clearance above the lake and the top staying in view at 16:9. The song-shape check (as three parallel parts) and the level-bar check passed, and the bass-flash script, which only reports measurements, ran without errors. Idle frames with reduced motion are pixel-identical to the version before the water on Standard and Low. Headless Brave at 1600 × 900 had a median frame of 16.7 ms on both, with one 34.3 ms frame in 20 s on Standard and a longest of 22.0 ms on Low.

Not run: the dropout check, because no drawing code was added. Real songs, the owner's normal browser window, phones and other GPUs remain untested.

Next action is owner review with a familiar song.

## All landscapes · Volume no longer dims the visuals, and landscapes share the song — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

- **Volume:** with an audio file, the slider now sets only what you hear. The visuals always get the song at the level the old 50% setting gave, so the default look is unchanged. At volume 0 they keep going. Shared tabs still follow the volume set on the site.
- **Shared song:** the audio engine now follows loud sections, build-ups and drops all the time. A landscape opened during a song starts from that, instead of learning the song again and missing drops for its first 8 s. The last drop is not replayed. Setting Reactivity to 0 and back no longer loses the song in Redline, Delirium and Lavender Peaks.
- **Unchanged:** a pause, a jump within the song or a new source still starts the song again, as before.

Measured in Starsector in headless Brave with a generated beat:

| Volume | Strongest bass hit before | Now |
| --- | ---: | ---: |
| 100% | 1.00 | 1.00 |
| 50% | 1.00 | 1.00 |
| 20% | 0.43 | 1.00 |
| 5% | 0.10 | 1.00 |

The heard level of a steady tone matched the previous build at every volume, within 0.1%. In a switch from Bloom to Starsector after about 9 s, Starsector knew 9.5 s of the song. The previous build knew 0.4 s.

Updated `analysis.ts`, `localFile.ts`, `musicFeatures.ts`, `music/analysis.ts` and `music/structure.ts` in `src/audio`, one line in each landscape's music code, and the audio lab's source setup, which keeps its volume slider as an input level. New `songMemory.test.ts` opens each of the seven landscapes during a song. No new dependency.

Typecheck, lint and build passed, with 575 tests passing plus the known misses VC01 and VC01b. The Starsector structure check and `verify-file-player.ts` passed. The audio lab's playback controls passed in a scratch copy of `verify-audio-lab.ts`. The script itself stops early: code it runs in the page has contained TypeScript since the conversion to TypeScript (`6f22745`). Its long measurement runs were therefore not repeated. Real songs, shared tabs, phones and the owner's normal browser window remain untested.

Next action is owner review: move the volume during a song, and switch landscapes in a loud section.

## Bloom · Water rises in the hype, monolith moves with the song — REMOVED AT THE OWNER'S REQUEST — 2026-12-24

Replaced by the hover-only version in the newer Bloom entry above.

[Watch a build, drop and hype](evidence/bloom/rising-water/drop-and-hype.mp4) · [Frames](evidence/bloom/rising-water/frames.jpg) · [Generated song frames](evidence/bloom/rising-water/song.jpg) · [Phone](evidence/bloom/rising-water/phone.jpg). The clip is silent and scripted.

The owner asked for water rising off the lake, rejected a first version made of large drops, then supplied a video reference and limited the effect to hype and drop moments. They also asked for a stronger hover that follows the song.

- **Water:** beaded strands lift off the whole lake, near and far, like rain in reverse. A drop throws them up. They keep rising while the section stays at its loudest, and bass hits jolt them. When the hype ends they fall back as rain. None rise in quiet parts or builds.
- **Lake:** the strands reflect in it, and small rings show where water leaves or lands. The surface stays flat.
- **Monolith:** it climbs through a build, plunges toward the lake on a drop and springs back. In loud sections it swings up to four times as far and twice as fast.
- **Calm cases:** reduced motion and Reactivity 0 have no water and keep the calm hover. Pausing the float keeps the hover calm too.

New `risingWater.ts` and `bloomRisingWater.test.ts`. Updated `music.ts`, `monolith.ts`, `water.ts`, `BloomScene.tsx`, the Bloom help, the README, `MOTION.md` and `bloomMusic.test.ts`. No new asset or dependency; the reference video is not stored or used by the app.

Checked in a copy of `af05d1b` with only these changes. Typecheck, lint and build passed, with 563 tests passing plus the known misses VC01 and VC01b. `verify-bloom-song-shape.ts` passed, run as three parallel parts. In its generated song no water rose before the drop at 30.2 s, about 400 strands filled the view through the loud section, and rising stopped 2.4 s after that section ended. The level-bar, bass-flash and Options panel checks passed too, and dropout checks were clean on Standard and Low. Idle frames with reduced motion are pixel-identical to the previous version on both. Headless Brave held 60 fps at 1600 × 900 on Standard and Low during the scripted drop, with a longest frame of 19.5 ms against 18.7 ms before the change, while other work shared the graphics card.

Not run: the older Bloom water and performance scripts. Real songs, the owner's normal browser window, real phones and other GPUs remain untested.

Next action is owner review with a familiar song that has a big drop.

## Starsector · Smaller Subspace Resonance panel — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Old above new, at full size](evidence/starsector/resonance/before-after.jpg) · [New panel in all four places](evidence/starsector/resonance/places.jpg). The traces in these pictures are made up to show every part.

- **Size:** 192 × 58 px instead of 304 × 91 at 1600 × 900, about 40% of the area. It still shows the last 60 s.
- **Place:** higher and slightly right, in the gap between the canopy and Aurelia's planet. It used to cover the planet's top left.
- **Labels:** FIELD, PRESSURE and RUPTURE carry the colour of their trace, so the separate colour dashes are gone.
- **Silence:** it fades out after 2 s without sound and returns with the music.

Updated `resonance.ts`, `hud.ts` and `starsector.test.ts`. What it measures, when jumps happen and the small-screen and reduced-motion rules are unchanged.

Checked in a copy of `af05d1b` with only these changes. Typecheck, lint and build passed, with 556 tests passing plus the known misses VC01 and VC01b, and the Starsector structure check passed all five rules. Headless Brave with a generated beat showed the panel while playing, gone 4.4 s after pausing and back after resuming. Viewed at 1600 × 900, 2560 × 1080, 1100 × 520, 1024 × 768 and 820 × 1180. Late in a visit the last label touches the planet's edge. Speed was not measured again. Real songs and the owner's normal browser window remain untested.

Next action is owner review with a familiar song.

## Starsector · New star and breaking comet — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the star](evidence/starsector/sightings/star.mp4) · [Watch the comet](evidence/starsector/sightings/comet.mp4) · [Star frames](evidence/starsector/sightings/star.jpg) · [Comet frames](evidence/starsector/sightings/comet.jpg) · [Phone](evidence/starsector/sightings/phone-star-comet.jpg). The clips are silent; both events started on their own 18 s into a quiet generated track.

- **Vesper:** gold light grows inside a dark fold of the nebula, then a new star shows through (11 s). It stays lit until the ship moves on. Wide screens have two possible folds; narrow ones use the middle fold.
- **Glacialis:** the small comet left of centre brightens, cracks and sheds three pieces with tails of their own, which drift apart and fade (13 s). The comet itself flies on.

They follow the freighter's and wreck's rules below, so every place now has a sight of its own. In a song that stays calm the first lap shows the freighter, the comet and the wreck, and the star comes on the second lap. About four visits in ten still have none.

Updated `sightings.ts`, `glacialis.ts`, `space.ts` and `starsectorSightings.test.ts`. No new asset or dependency.

Checked in a copy of `af05d1b` with only these changes. Typecheck, lint and build passed, with 555 tests passing plus the known misses VC01 and VC01b. The dropout checks were clean on Standard and Low; they watch the scene at rest, without an event. The Starsector structure check passed all five rules in the working copy.

Speed was measured in headless Brave at 1600 × 900 while other programs kept the GTX 1660 SUPER 64 to 77% busy. A first pass had late frames in three of four runs, up to 50 ms. In a second pass that alternated runs with and without an event, 11 of 12 event runs and all 12 plain runs held 60 fps with a longest frame of 16.8 ms. One star run on Low had 4 late frames, up to 50 ms, and its two repeats had none. Other load is the likely cause, but this was not repeated on an idle GPU. Real songs, the owner's normal browser window, real phones and other GPUs remain untested.

Next action is owner review with a quiet song.

## Starsector · Freighter and wreck — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the freighter](evidence/starsector/sightings/freighter.mp4) · [Watch the wreck](evidence/starsector/sightings/wreck.mp4) · [Freighter frames](evidence/starsector/sightings/freighter.jpg) · [Wreck frames](evidence/starsector/sightings/wreck.jpg) · [Phone](evidence/starsector/sightings/phone.jpg). The clips are silent; both events started on their own 18 s into a quiet generated track.

- **Aurelia:** a small cargo ship crosses in front of the planet and its rings, then shrinks to an engine light in the distance (14 s).
- **The Abyss:** a broken ship drifts round the black hole, heats up and stretches into a glowing thread that falls into the disc (16 s).

One can start after 4 s of calm music, 10 to 34 s into a visit: FIELD below 60%, no build-up, drop or jump, and no fast rhythm. At most one per visit, at least 90 s apart, and about four visits in ten have none. Once started it ignores the music, and a jump leaves it behind. Songs that stay loud never show one. Reduced motion shows none.

Added `sightings.ts` and `starsectorSightings.test.ts`. Updated `flight.ts`, `space.ts`, `abyss.ts` and `StarsectorScene.tsx`. No new asset or dependency.

Typecheck, lint and build passed, with 554 tests passing plus the known misses VC01 and VC01b. The Starsector structure check passed all five rules. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 during both events on Standard and on Low, with a longest frame of 16.8 ms. Dropout checks were clean on both. Real songs, the owner's normal browser window, real phones and other GPUs remain untested.

Next action is owner review with a quiet song. The star and comet above were approved and added afterwards.

## Delirium D10 · Highlight balance and smaller reflections — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the matched comparison with generated music](evidence/delirium/balance/comparison.mp4) · [Shower](evidence/delirium/balance/before-after.jpg) · [Skyline with every band at maximum](evidence/delirium/balance/skyline.jpg) · [Low portrait](evidence/delirium/balance/portrait.jpg). D10 is below the original, or on the right in portrait. The bass enters at 4 seconds.

Windows and rooflines stay distinct when the quay lights up. The arc has a softer halo, the clouds retain more pink and the blue glow follows the foam more closely. Meteor glows fade at the tip without a square edge. The bass pulse, shower timing, camera and wave motion are unchanged. Updated `DeliriumScene.tsx`, `shaders.ts` and `tide.ts`.

Replayed the same scene inputs from generated music against the version just before D10 and D10 in headless Playwright Chromium 159. At 13.12 s in the source, the 1600 × 900 skyline region (left 44%, 45–66.7% down) had 3,348 near-white pixels, down from 7,696 (all channels at least 245/255). Also checked 1890 × 810 and 390 × 844. The reflection uses 75% fewer pixels at 16:9. Fine reflected details vary slightly, especially on Low.

Both production builds averaged 60 fps on Standard and Low at 1600 × 900 on the GTX 1660 SUPER over 6 s with the shower. Longest frame interval was 16.8 ms. GPU time was not measured. On D10, headless Brave found no dropouts in 300 frames per quality. Low portrait with reduced motion was byte-identical before playback, during playback and after switching away and back.

Typecheck, lint and build passed. All 96 test files passed in the isolated D10 copy. The current checkout passed 551 tests with the known VC01 and VC01b voice cases still marked TODO. The existing bundle warning remains.

Next is owner review with real music in a normal browser. Physical phones and other GPUs remain untested.

## Starsector · Tilted route map — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the map through a jump](evidence/starsector/route-map/jump-close-up.mp4) · [Same jump, whole view](evidence/starsector/route-map/jump.mp4) · [Old left, new right](evidence/starsector/route-map/before-after.jpg) · [Phone](evidence/starsector/route-map/phone.jpg). The clips are silent and follow a scripted jump.

The owner approved the mock-up. The cockpit's centre screen now shows the four places as small models on a ring seen at an angle. The current place sits large at the front left, the next one to its right, and the ship flies the lane between them.

- **Names:** "AURELIA → VESPER" replaces the place name and flight phase (such as CRUISE).
- **Build-up:** the lane ahead and the next name turn gold as the drive charges.
- **Jump:** both take the destination's colour, then the ring swings round during the tunnel until the destination is at the front. After arrival the ship passes it and the next name appears.
- **Reduced motion:** the ring does not swing. It changes with the place outside.
- **Tall phones:** only the current and next places are drawn, with the names on two lines.

New `routeMap.ts` and `starsectorRouteMap.test.ts`. Updated `cockpit.ts`, `hud.ts`, `StarsectorScene.tsx`, the hyperdrive test and the picker picture. The flight and jump rules are unchanged. No new dependency.

Checked in a copy of `98703e2` with only these changes. Typecheck, lint and build passed, with 551 tests passing plus the known misses VC01 and VC01b. `verify-starsector-structure.ts` passed: a generated song with a build and a drop charged the drive, jumped and arrived at Vesper, with the map following. `verify-landscape-cards.ts` passed. Dropout checks were clean over 300 frames on Standard and 301 on Low. Headless Brave held 60 fps at 1600 × 900 on Standard with generated music, and on Low without music; the longest frame was 16.8 ms. Layout was tested on 13 screen shapes and viewed at five sizes.

`verify-starsector-cockpit.ts` was not run. Real songs, the owner's normal browser window, real phones and other GPUs remain untested.

Next action is owner review of the map through a jump with a familiar song.

## Crimson Horizon · Close embers, round stars, constellations on the beat — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch old above new while travelling](evidence/crimson/sparks/comparison.mp4) · [Old left, new right](evidence/crimson/sparks/before-after.jpg) · [Stars enlarged](evidence/crimson/sparks/stars-close-up.jpg) · [Portrait](evidence/crimson/sparks/portrait.jpg). The clip is silent and holds a treble accent, so the embers stay lit.

- **Embers:** one in eight now drifts past close by, larger, split evenly between the banks. The total stays at 96 on Standard and 48 on Low.
- **Stars:** round points across the whole sky, in the same places. They used to stretch into ovals towards the edges.
- **Constellations:** advance at most once every 0.36 s. Bass notes between two kicks still brighten the figure but no longer add a line.

A new figure now starts every eight beats at common tempos. Timed on generated beats through the real hit detector:

| Beat | Before | Now |
| --- | ---: | ---: |
| Ballad, 72 bpm | 12.0 s | 12.0 s |
| Rock, 110 bpm | 2.4 s | 4.8 s |
| House, 124 bpm | 2.0 s | 4.0 s |
| Rolling bass, 128 bpm | 2.2 s | 4.0 s |
| Trap, 140 bpm | 6.0 s | 8.0 s |
| Drum and bass, 174 bpm | 3.0 s | 6.0 s |

The bass fix of the same day was not the cause. The detector before it gave the same pace or slightly faster.

Updated `embers.ts`, `constellationBeats.ts`, `CrimsonHorizonScene.tsx`, the README and the ember and constellation tests. No new asset or dependency.

Checked in a copy of `af05d1b` with only these changes. Typecheck, lint and build passed, with 548 tests passing plus the known misses VC01 and VC01b. `verify-crimson-candidate.ts` passed. Dropout checks were clean over 301 frames on Standard and 300 on Low. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 on Standard and on Low with generated music, with a longest frame of 16.8 ms.

Real songs, the owner's normal browser window, phones and other GPUs remain untested.

Next action is owner review of today's three Crimson Horizon passes with familiar songs.

## Starsector · No more star bursts on drops — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

The owner found the repeated bursts of stars annoying. Every detected drop, including bass simply returning after a gap, sent out extra and longer star trails and sped the ship up, as often as every 6 seconds. Drops no longer affect the stars, debris or speed at all.

In a simulated song whose bass returns every 8 s, each return used to raise the trails from about 740 to 1,360 and the speed from 0.12 to 0.62. Now the trails stay within 70 of where they were and the speed does not move.

Kept: the brief light through the canopy on a drop, the jump and its rules, the trail surge in loud sections (FIELD at 60% for 2 s) and the faster stars in busy rhythms.

Updated `flight.ts`, `streaks.ts`, `StarsectorScene.tsx`, the Options help and two test files. Typecheck, lint, tests and build passed (known misses VC01 and VC01b remain), and a jump ran in headless Brave with no errors. Real songs remain untested.

Next action is owner review with the song that showed the bursts.

## Crimson Horizon · Rock on the near slopes, cleaner valley floor — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch old above new while travelling](evidence/crimson/rock/comparison.mp4) · [Drop, chorus and calm, old left and new right](evidence/crimson/rock/before-after.jpg) · [Portrait](evidence/crimson/rock/portrait.jpg). The clip is silent and holds the chorus light still.

- **Near mountains:** tilted rock layers with cracks, lit edges and fine grain replace the smooth slopes. They fade out by the middle distance.
- **Closest range:** takes less of the sun's light, so the ranges behind stand out. Crest rims and music lights keep their strength.
- **Valley floor:** the straight lines no longer cross the glowing veins. Faint traces remain along the sides.

Updated `material.ts` and `crimsonShaderSafety.test.ts`. The mountains' shape, triangle count (83,570), draw calls (7), sun, sky, camera and music response are unchanged. No new asset or dependency.

Checked in a copy of `98703e2` with only these changes, because Redline work was in progress. Typecheck, lint and build passed, with 545 tests passing plus the known misses VC01 and VC01b. `verify-crimson-candidate.ts` passed. Dropout checks were clean over 298 frames on Standard and 301 on Low. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 on Standard and on Low with generated music, with a longest frame of 16.8 ms. Across two terrain joins the largest change was within one level of the old version (32 and 9 of 255, 31 and 8 before). Frame-to-frame flicker on the left slope averaged 3.9 levels, 3.5 before.

The extra GPU cost was not measured. Uncapped runs varied too much to use. The owner's normal browser window, phones and other GPUs remain untested. A spur facing the camera can briefly show rounded, knot-like layers.

Next action is owner review.

## Starsector · "by jonee" removed — IMPLEMENTED — 2026-12-24

At the owner's request, the name no longer appears on the cockpit's route map. The landscape picker's Starsector picture was retaken without it. Updated `hud.ts` and `starsector.webp`. Redline's JONEE number plate is unchanged.

Typecheck, lint and build passed, with 544 tests passing plus the known misses VC01 and VC01b. The landscape picker check passed, and the cockpit looks the same otherwise in headless Brave at 1600 × 900.

## Crimson Horizon · Sun follows loud sections — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch old above new with generated audio](evidence/crimson/loud-sections/comparison.mp4) · [Build and chorus, old left and new right](evidence/crimson/loud-sections/before-after.jpg) · [Portrait](evidence/crimson/loud-sections/portrait.jpg) · [Reduced motion](evidence/crimson/loud-sections/reduced-motion.jpg). The drop comes about 12 seconds into the clip. The portrait and reduced-motion stills show build, drop and chorus.

The sun used to close back into an eclipse while the chorus was still playing, and never opened in songs without a drop.

- **Loud sections:** hold the sun up to 45% open and light the sky and valley with it. Quiet songs and breakdowns still return to the eclipse.
- **Build:** plasma curls around the sun as before, but the sky and valley stay dark (12% lit at the end of the test build, 51% before).
- **Drop:** opens the sun fully, as before. Its light now sweeps over a darker valley.

Updated `songShape.ts`, `material.ts`, `CrimsonHorizonScene.tsx`, the Options help, the README and `crimsonSongShape.test.ts`. The sun's design, palette, camera, travel speed and bass response are unchanged. No new asset or dependency.

Checked in a copy of `01de6cc` with only these changes, because Starsector and Redline work was in progress. Typecheck, lint and build passed, with 538 tests passing plus the known misses VC01 and VC01b. `verify-crimson-candidate.ts` passed. Dropout checks were clean over 299 frames on Standard and 300 on Low. Headless Brave on the GTX 1660 SUPER averaged 60 fps at 1600 × 900 on Standard and on Low. Standard had one 100 ms frame in the first run and one 33 ms frame in a repeat. The old version had none in its single run, so the cause is not known. Reduced motion stops travel, has no drop flash and eases the chorus light in slowly.

Real songs, the owner's normal browser window, phones and other GPUs remain untested.

Next action is owner review with a song that has a clear drop and one without. Rock texture and cleaner floor lines followed in the entry above.

## Starsector · Jump colours, sharp arrival and phone map — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the four jumps, silent](evidence/starsector/jump/jumps.mp4) · [Jump frames](evidence/starsector/jump/jumps.jpg) · [Phone](evidence/starsector/jump/phone.jpg) · [Phone on its side](evidence/starsector/jump/phone-landscape.jpg). The test script started these jumps at a chosen moment over a generated beat; the structure check covers a jump launched by a real drop.

- **Tunnel:** starts in the colours of the place left behind. The place ahead glows at the far end and its colours pass over the ship and into the cockpit light.
- **Arrival:** the tunnel tears away in streaks and the whole destination shows after about 0.3 s, settling by 0.85 s. It used to dissolve over 2 s.
- **Phone map:** on the cockpit's centre screen at every size, instead of over the canopy. The audio controls cover it while they are visible and fade out during playback.

When a drop jumps (FIELD at 80%), the 2 to 4 s tunnel, the 20 s pause and the 90 s route are unchanged. Pausing during an arrival now lets it finish.

Added `hyperdrive.ts` and `starsectorHyperdrive.test.ts`. Updated `flight.ts`, `space.ts`, `streaks.ts`, `cockpit.ts`, `hud.ts` and `StarsectorScene.tsx`. No new asset or dependency.

Checked on a clean copy of the last commit plus these files, because another session was editing Crimson Horizon. Typecheck, lint and build passed, with 539 tests passing plus the known misses VC01 and VC01b. The Starsector structure check passed all five rules. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 through the arrivals at all four places on Standard and on Low. One of three Low runs had two single 33 ms frames while other sessions were using the GPU; the other two stayed under 17 ms. Dropout checks were clean on both settings. The silent reduced-motion picture at Aurelia is identical to the previous version.

Real songs, the owner's normal browser window, real phones and other GPUs remain untested.

Next action is owner review with music.

## Redline · Dusk in long songs — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[All four regions at dusk](evidence/redline/dusk/regions.jpg) · [Portrait](evidence/redline/dusk/portrait.jpg)

The last of the three approved improvements. The sun starts to sink after 45 s of music and sits on the horizon at four minutes. The sky turns indigo with stars between the clouds, and the headlights come on about halfway through.

- **Coming back:** more than 2.5 s of silence, a pause or a new source brings the sunset back over about 15 s. In a mix without gaps, dusk holds until seven minutes, then lifts over the next two.
- **Music reactions:** they keep their full strength at dusk.
- **Silence and reduced motion:** always the original sunset. A still matched the previous build to within the variation between two captures of the same build.

Updated `music.ts`, `sun.ts`, `horizon.ts`, `Scenery.tsx`, `Car.tsx`, the Options help, the README and `redlineMusic.test.ts`. No new asset or dependency.

Typecheck, lint and build passed, with 544 tests passing plus the known misses VC01 and VC01b. The Options panel check passed. Redline's dropout checks were clean on Standard and Low. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 on Standard while dusk fell, with a longest frame of 16.8 ms. That run skipped the song clock ahead to four minutes; no full-length song was played. Real songs, phones and the owner's normal browser window remain untested.

Next action is owner review of all three Redline improvements with familiar songs, one of them over four minutes.

## Redline · A fuller mountain pass — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Before and after](evidence/redline/forest/before-after.jpg) · [Portrait](evidence/redline/forest/portrait.jpg)

The second of the three approved improvements. The identical cone trees are now drooping spruces, firs, saplings and a few dead trunks, grouped in groves with clearings between them. Smaller trees stand near the road and taller ones behind, so the peaks stay in view. Shrubs, boulders and fallen logs cover the bare ground that used to show as a flat strip at the horizon. The canyon, lake and plains are unchanged.

Updated `regions.ts` and `redlineRegions.test.ts`. Landmarks total 113,023 triangles on Standard and 96,167 on Low, with a tested limit of 120,000 and 100,000. Low keeps the same nearby trees and drops the far rows.

Typecheck, lint and build passed, with 536 tests passing plus the known misses VC01 and VC01b. Headless Brave on the GTX 1660 SUPER held 60 fps through the pass at 144 km/h on Standard and Low at 1600 × 900, measured just before the shrubs were thinned. The Redline dropout check was clean. Phones and the owner's normal browser window remain untested.

## Redline · The car feels the kicks — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[At rest, on a kick, and on a kick during turbo](evidence/redline/kick/kick.jpg)

The owner approved three Redline improvements: the car reacting to kicks, a richer mountain pass and dusk in long songs. This is the first.

- **Suspension:** a kick pushes the body down about 5 cm at the tail and it springs back within half a second. The wheels stay on the road.
- **Exhausts:** strong kicks fire four short flames, at most one burst every 0.3 s. A kick counts as strong at 60% or more of the recent strongest, so quiet songs react too.

The sun's response to bass is unchanged. Reduced motion shows neither effect. Updated `music.ts`, `drive.ts`, `Car.tsx`, `RedlineScene.tsx`, the Options help and `redlineMusic.test.ts`.

Typecheck, lint and build passed, with 536 tests passing plus the known misses VC01 and VC01b. The Options panel check passed. In headless Brave on the GTX 1660 SUPER, a generated 120 bpm beat gave one burst per kick at 60 fps, with a longest frame of 16.8 ms at 1600 × 900. Real songs and the owner's normal browser window remain untested.

## Redline · Black sides fixed — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Before and after](evidence/redline/black-sides/before-after.jpg) · [Portrait](evidence/redline/black-sides/portrait.jpg)

Redline's left and right sides no longer go black when the car speeds up. The side blur copies the canvas, which WebGL refuses while the canvas is multisampled (since `cc5acad`). `src/engine/multisample.ts` now resolves the picture first and copies that. No Redline code changed, and the blur works as before.

Added a test to `multisample.test.ts`. Typecheck, lint and build passed, with 535 tests passing plus the known misses VC01 and VC01b. In headless Brave on the GTX 1660 SUPER, a generated 26 s song turned the sides black on the old build and never on the new one. That held on Standard and Low at 1600 × 900, in portrait at 390 × 844 and when resized during playback, at a 60 fps median with no WebGL errors. One Standard run had a single 33 ms frame; the others stayed under 17 ms. Dropout checks were clean in all seven landscapes on Standard and on Low.

Real songs, the owner's normal browser window, phones and other GPUs remain untested.

Next action is owner review of Redline with a familiar song.

## All landscapes · Bass hits no longer missed — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

The shared onset detector skipped 21 of 120 kicks across six generated beats played in headless Brave: 33% on an uneven rock beat, 28% on a fast rolling bass, 19% on house, 14% on a plain beat, 6% on drum and bass and none on trap. With the fix it caught all 120. Other low hits, which include real bass notes as well as false ones, fell from 174 to 81.

A faint wobble in one kick's tail counted as a hit, and the detector's 0.12 s spacing rule then blocked the next kick. A bass peak now has to reach 20% of the strongest one in the last second (see DECISIONS). Very soft bass hits right after a loud one are ignored. Mid and high hits are unchanged.

This affects hits in Bloom, Lavender Peaks, Crimson Horizon, Nocturne, Redline and Starsector. Delirium follows the bass level directly.

Updated `src/audio/music/onsets.ts` and `onsets.test.ts`. The new wobble test fails on the old detector. No scene code, asset or dependency changed. Typecheck, lint and build passed, with 534 tests passing plus the known misses VC01 and VC01b. All seven landscapes ran with a house beat at 60 fps at 1600 × 900 on Standard, with no browser errors.

**Bug found in that check, since fixed (see above):** Redline's left and right sides go black about 4 seconds into the music and stay black, leaving the middle 38% of the picture. The bass fix did not cause it. The flicker fix `cc5acad` did: Redline's side blur copies the canvas, and WebGL can't copy from the multisampled buffer that commit introduced. The build just before it is fine. No other landscape copies the canvas this way. Copying from the resolved picture instead fixed it in a scratch build.

Real songs, shared tab audio, the owner's normal browser window and phones remain untested. The landscapes may feel busier, since their strengths were tuned while some hits were missing.

Next action is owner review of the landscapes with familiar songs.

## Starsector · Drop hit and bass reactions — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the drop](evidence/starsector/bass-drop/drop.mp4) · [Watch the four bass reactions](evidence/starsector/bass-drop/bass.mp4) · [Drop frames](evidence/starsector/bass-drop/drop.jpg) · [Bass frames](evidence/starsector/bass-drop/bass.jpg) · [Portrait](evidence/starsector/bass-drop/portrait.jpg). Both clips use generated audio. The drop comes about 5 seconds into the first.

- **Drop:** light bursts through the canopy in the destination's colour, the star trails surge and the cockpit lights up, all as the drop is detected. Drops too small to jump get it too.
- **Jump:** opens in 0.85 s instead of 1.6 s. The owner's rule that FIELD must reach 80% is unchanged, so the full tunnel still came 1.9 s after the drop in the test song (2.6 s before).
- **Bass hits:** lightning on Aurelia's dark side, flashes inside Vesper's clouds, arcs between Glacialis's crystals and flares racing around The Abyss. Nothing grows or sends out rings.

Added `strikes.ts` and `starsectorStrikes.test.ts`. Updated `flight.ts`, `space.ts`, `abyss.ts`, `glacialis.ts`, `streaks.ts`, `cockpit.ts`, `StarsectorScene.tsx`, the Options help and the README. No new asset or dependency.

Typecheck, lint and build passed, with 532 tests passing plus the known misses VC01 and VC01b. The Starsector structure check passed all five rules. The Options panel check passed. Dropout checks were clean over 300 frames on Standard and on Low. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 in all four destinations on Standard and on Low, with a longest frame of 16.8 ms. Reduced-motion stills in silence matched the previous version within 1 of 255 levels, and reduced motion with music shows no flashes.

Real music, the owner's normal browser window, phones, other GPUs and GPU time remain untested. The shared onset detector missed about a third of the kicks in a steady generated beat. Starsector now works around it (see DECISIONS); other landscapes still rely on it.

Next action is owner review with music.

## Lavender Peaks · Soft moonlight, builds, silver moon and fixed stars — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the build and drop with generated audio](evidence/lavender-peaks/soft-moonlight/build-and-drop.mp4) · [Calm song before and after](evidence/lavender-peaks/soft-moonlight/calm-before-after.jpg) · [Build before and after](evidence/lavender-peaks/soft-moonlight/build-before-after.jpg) · [Build to drop](evidence/lavender-peaks/soft-moonlight/build-to-drop.jpg) · [Moon before and after](evidence/lavender-peaks/soft-moonlight/moon-before-after.jpg) · [Stars before and after](evidence/lavender-peaks/soft-moonlight/stars-before-after.jpg) · [Open sky](evidence/lavender-peaks/soft-moonlight/open-sky.jpg) · [Portrait](evidence/lavender-peaks/soft-moonlight/portrait.jpg). The drop comes about 8 seconds into the clip.

Songs without a drop used to leave the valley dark. The owner saw the calm and build looks before approving the moon and stars.

- **Calm songs:** moonlight filters through the closed clouds as the music gets fuller, up to 36% of the open-sky light on the ridges and petals. With that light present, bass gently brightens the ridges and petal edges in any song.
- **Build:** a soft glow widens behind the clouds in place of the thin bright streak. It reaches the snow, then the mist, while the fireflies gather. The clouds still part on the drop.
- **Moon:** silver instead of cream, with softer patches and a shaded far side. It still ignores the bass pulse.
- **Stars:** fixed points while the aurora moves around them. They used to stretch with it.

Updated `moonlight.ts`, `response.ts`, `LavenderPeaksScene.tsx`, `windflowerShaders.ts`, the Options help and `lavenderMoonlight.test.ts`. No new asset or dependency. Silence, the composition, the flowers' movement and the drop timing are unchanged.

Typecheck, lint and build passed, with 527 tests passing plus the known misses VC01 and VC01b. The steady-moon and Options panel checks passed. Dropout checks were clean over 301 frames on Standard and on Low. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 with music, with a longest frame of 16.8 ms, including with the sky open on Standard and on Low. A reduced-motion still in silence matched the previous version within 1 of 255 levels.

Real music, the owner's normal browser window, phones, other GPUs and GPU time remain untested.

Next action is owner review with a calm song and one with a clear drop.

## Nocturne · Station, figure and reacting signs — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the build and drop with generated audio](evidence/nocturne/station/signs.mp4) · [Before and after](evidence/nocturne/station/before-after.jpg) · [At rest](evidence/nocturne/station/rest.jpg) · [Portrait](evidence/nocturne/station/portrait.jpg) · [Sign frames](evidence/nocturne/station/signs.jpg). The drop comes 8 seconds into the clip.

The street now ends at a small station with a warm light instead of the pale gate. Someone in a long coat waits under an umbrella just past the bridge. The owner approved the look of both before the signs were changed.

- **Station:** its amber light stays on in silence and grows with the overall level. The gate haze and the rain and steam near it take the same colour. The fog stays cool.
- **Figure:** about 65 px tall at 900 px high rather than the planned 55, because it has to stand in front of the blue haze at z −14 to stay dark. The umbrella sways with the wind, not the music.
- **LAIN:** bass hits light the letters from top to bottom. The occasional flicker and sparks are unchanged.
- **BIDU:** the ring speeds up and brightens through a build and sends out one pulse on the drop.

Added `Figure.tsx`, `signs.ts`, `nocturneSigns.test.ts`, `scripts/nocturne-figure.py` and `figure.glb`. Rebuilt `street-end.glb`. Updated the lighting driver, atmosphere, neon signs, effects, Options help, the Nocturne card and the asset register. No new dependency.

Typecheck, lint and build passed, with 525 tests passing plus the known misses VC01 and VC01b. The generated song gave one pulse for its one drop. Dropout checks were clean over 300 frames on Standard and on Low. The Options panel check passed. Headless Brave on the GTX 1660 SUPER held 60 fps at 1600 × 900 on Standard with music, with a longest frame of 16.8 ms over 720 frames. Reduced motion holds the scene still apart from lights finishing their fade.

Real music, the owner's normal browser window, phones, other GPUs and GPU time remain untested. If `street-end.glb` fails to load, the old gate boxes still appear in front of the warm light.

Next action is owner review with music.

## All landscapes · Single-frame dropouts fixed — IMPLEMENTED, OWNER CHECK PENDING — 2026-12-24

Whole meshes could vanish for a frame, seen first on Delirium's headland. On the GTX 1660 SUPER with ANGLE on OpenGL this affected every landscape except Starsector. With reduced motion on, a bad frame could stay on screen: one Delirium still had no sky. Antialiasing now happens in our own buffer instead of the browser's (see DECISIONS).

Added `src/engine/multisample.ts`, `tests/multisample.test.ts` and `scripts/verify-dropouts.ts`. Updated `LandscapeCanvas.tsx`, ARCHITECTURE, VERIFICATION and DECISIONS. Removed the flush in `LavenderPeaksScene.tsx` that this replaces. No new dependency and no change to any landscape's look.

- **Dropouts:** none in about 300 frames each for all seven landscapes on Standard and on Low, and for Nocturne on High. The previous build had 128 in Bloom and 36 in Redline in the same check. Delirium, Bloom and Nocturne were also clean on Vulkan.
- **Appearance:** reduced-motion stills of Bloom, Lavender Peaks, Crimson Horizon, Starsector and Redline matched the previous build within 2 of 255 levels. The Nocturne and Delirium stills from the previous build were themselves missing meshes. Delirium matched exactly at 700 × 900.
- **Recovery:** Delirium matched after resizing and back. Delirium, Bloom and Nocturne matched within 1 level after a forced context loss.
- **Speed:** frame times stayed at about 60 fps at 1600 × 900. GPU time and memory were not measured.

Passed typecheck, lint, build and all test files (519 passing, plus the known voice-detector misses VC01 and VC01b). All browser checks used headless Brave without music. The owner's normal browser window, other GPUs and phones remain untested.

Next action is an owner look at the landscapes in the normal browser. The D09 review below is still pending.

## Delirium D09 revision · Bioluminescent foam and meteor reflections — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Full bay](evidence/delirium/bioluminescence/bay.mp4) · [Shoreline close-up](evidence/delirium/bioluminescence/foam.mp4) · [Low portrait](evidence/delirium/bioluminescence/portrait.png). Both clips use generated audio. Watch the shower at 12–14 seconds in the full view and the bass entering at 2 seconds in the close-up. Press **7** to try Delirium.

Replaced the circular bass ripples with the owner's B and C choices. Bass lights the moving foam blue, treble adds small sparkles and a faint violet edge remains in silence. Each meteor casts a broken reflection on the bay. The sky timing and wave geometry are unchanged. Updated DeliriumScene, lighting, shaders, tide, Options help, README and decisions. Removed the ripple scheduler and its dedicated test file. The scene chunk is 11.01 kB gzipped. The implement-phase skill was unavailable, so the written workflow guided this revision.

Typecheck, lint, build and all 92 remaining test files passed. In headless Playwright Chromium 159 at 1280 × 720, the sky and both tide draws shared meteor data across 1,125 frames. The shower peaked at 14 and cleared in silence. At 390 × 844 on Low with reduced motion, the scene stayed pixel-identical before and during playback. Scene switching and Options help passed.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps on both Standard and Low at 1440 × 810 over six seconds during the shower. The 95th percentile frame interval was 17 ms on both. Existing bundle size and Three.js Clock warnings remain. Real music, native tab sharing, normal browser performance, physical phones and software rendering remain untested for this revision.

Next action is owner review of the foam and meteor reflections with music. D10 visual balance and performance polish remains proposed.

## Delirium D09 · Ocean highlights and ripples — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the water with generated audio](evidence/delirium/ripples/bay.mp4) · [Low portrait](evidence/delirium/ripples/portrait.png). The ten-second close-up starts with treble glints. Bass hits enter at 2 seconds and send ripples through the reflections. Press **7** for the full scene.

Added `ripples.ts` and `deliriumRipples.test.ts`. Updated DeliriumScene, lighting, tide, Options help, README and decisions. The Delirium chunk grew from 10.28 to 11.03 kB gzipped. No new texture reads, render passes or dependencies. The implement-phase skill was unavailable, so the written workflow guided this task.

Passed typecheck, lint, build and all 93 test files. Headless Playwright Chromium 159 at 1280 × 720 showed ten launches from ten generated bass hits, up to four simultaneous fronts and no fronts left at the end. Switching on reduced motion cleared the response. Low portrait at 390 × 844 matched D08’s reduced-motion still byte for byte before and during playback. Scene switching, Options help, local links and whitespace passed.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps at 1440 × 810 on Standard and Low over six seconds starting two seconds into playback. The 95th percentile frame interval was 17.1 ms on both. Existing bundle size and Three.js Clock warnings remain. Real music, native tab sharing, normal browser performance, physical phones and software rendering were not tested for D09.

Next action is owner review of ocean visibility and timing with music. D10 visual balance and performance polish remains proposed.

## Delirium D08 · Clouds and atmospheric lighting — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch D07 above and D08 below](evidence/delirium/atmosphere/sky.mp4). Both views use the same generated 17-second track. Watch the cloud edges during the build and the horizon as the bass enters at 12 seconds. Press **7** to review with music.

Updated Delirium’s lighting, sky shader and scene uniforms, lighting tests, Options help, README and decisions. No new texture reads, render passes or dependencies. The Delirium chunk grew from 10.00 to 10.28 kB gzipped. The implement-phase skill was unavailable, so the written workflow guided this task.

Passed typecheck, lint, production build, all 92 test files, scene switching, the Brave Options panel check, 1,971 local links and whitespace. City, arc and streak values matched D07 on 4,200 synthetic frames at 30, 60 and 120 fps. Playwright Chromium 159 verified 677 matching pairs of atmosphere values in the sky and mirror at 1280 × 720, separate responses to 100 Hz, 1 kHz and 8 kHz, decay after pause and silence, and immediate reset on reduced motion. Low portrait at 390 × 844 matched the D07 reduced-motion still byte for byte before and during playback.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps at 1440 × 810 during generated playback. Six-second samples starting at 8.5 seconds had 95th percentile frame intervals of 17.4 ms on Standard and 17.3 ms on Low. Existing bundle size and Three.js Clock warnings remain. Real music, native tab sharing, physical phones, normal browser performance and software rendering remain untested for D08.

Next action is owner review of the cloud colours and lighting with music. D09 ocean highlights and ripples remain proposed.

## Delirium D07 · Falling sky streaks — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the 17-second preview with generated audio](evidence/delirium/streaks/shower.mp4) · [Low portrait](evidence/delirium/streaks/portrait.png). Press **7**. Treble hits send narrow streaks down behind the clouds. A build brings brighter, more frequent trails. A detected drop releases a short shower. Quiet passages return to the original sky.

Added `streaks.ts` and updated lighting, shaders and DeliriumScene, scene help, tests, README and decisions. The shared audio analysis, city, arc and cloud motion are unchanged. The Delirium chunk is 10.00 kB gzipped. The project’s implement-phase skill was unavailable, so the written workflow guided the task.

Passed typecheck, lint, production build, 92 test files, local links and whitespace. A test caught a delayed launch exactly on pause. Fixed it and reran the suite. Playwright Chromium 159 verified 1,121 matching pairs of sky and mirror draws at 1280 × 720. At full local volume the maximum simultaneous count rose from one to seven during the build and thirteen during the shower, then fell to zero. Checked scene switching and help. Low portrait at 390 × 844 stayed pixel-identical during treble hits under reduced motion.

The bass enters at 12 s. The shared detector triggered the shower near 12.6 s at full local volume and 13.2 s at the default 50% in the initial run. The initial check expected a shower before 13 s and failed at 50%. Kept the shared detector settings. The preview uses full local volume with generated sound added at a lower listening level.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps at 1440 × 810 on Standard and Low. Six-second samples starting 8.5 s into playback covered the build and shower with a 17.1 ms 95th percentile frame interval on both. Existing bundle size and Three.js Clock warnings remain. Physical phones, real music, native tab sharing, normal browser performance and software rendering were not tested.

Next action is owner review of streak visibility and drop timing with music. D08 has not started.

## Delirium D06 · Stronger bass pulse — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Compare the original arc above and the stronger pulse below](evidence/delirium/arc/bass.mp4). Both views use the same generated 65 Hz kicks and sustained tones. Press **7** to try the adjustment with music.

In `lighting.ts` the arc now has a 40 ms attack while the waterfront keeps its 55 ms attack. In `shaders.ts` the bass-driven increase in line width is 50% larger at equal pulse strength. The arc’s resting width, release and sustained glow are unchanged. Updated deliriumLights tests, README and decisions.

Passed typecheck, lint, build and all 91 test files. Compared with the first version of the bass pulse (both are now in `df67ef2`) at 30, 60 and 120 fps using synthetic feature inputs. City and halo values matched exactly. Playwright Chromium 159 verified 643 matching sky and reflection draw pairs, pause and resume, scene switching and reduced motion. Low portrait at 390 × 844 stayed pixel-identical during generated bass, mid and high tones. Local links and whitespace passed.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps at 1440 × 810 on Standard and Low during generated playback. Both six-second samples after two seconds of warm-up had a 17.1 ms 95th percentile frame interval. Existing bundle size and Three.js Clock warnings remain. No real music, native sharing, physical phone or software rendering check this round.

Next action is owner review of the stronger bass pulse with music.

## Delirium D06 · Neon arc — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch and hear the arc](evidence/delirium/arc/pulse.mp4). This nine-second scene preview pairs 24 fps browser frames with the generated test tones. Listen for 65 Hz bass pulses, then sustained 330 and 494 Hz notes. The line widens on bass and the violet halo builds across notes, then fades in silence. Press **7** to try it with music.

Renamed cityLights.ts to lighting.ts in src/scenes/delirium and updated DeliriumScene, shaders, scene help, deliriumLights tests, README and decisions. The city mapping and ambient motion are unchanged. The Delirium chunk is 8.76 kB gzipped. No new dependencies or render passes.

Passed typecheck, lint, production build and all 91 test files. Playwright Chromium 159 verified matching arc values in 644 pairs of sky and reflection draws at 1280 × 720 using the generated local 100 Hz, 1 kHz and 8 kHz fixture. Also checked pause, resume, scene switching and toggling reduced motion during playback. With reduced motion at 390 × 844 on Low, scene pixels matched before playback and during each tone. Local links and whitespace passed.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps at 1440 × 810 on Standard and Low. Both six-second samples during generated playback had a 17.1 ms 95th percentile frame interval after two seconds of warm-up. Existing bundle size and Three.js Clock warnings remain. Physical phones, normal browser performance, software rendering, native tab sharing and real music were not tested for D06.

Next action is owner review of the arc’s pulse and glow with music.

## Nocturne · BIDU and LAIN swapped — DONE — 2026-12-24

At the owner's request, LAIN now runs down the red blade on the right, and BIDU sits above SOFTWORKS under the planet on the left. Only the lettering in `NeonAds.tsx` changed. Sign shapes, colors, motion and positions are the same. Replaced the Nocturne landscape card, which shows both signs.

Passed typecheck, lint, production build and all test files (509 passing, plus the two known voice-detector misses VC01 and VC01b). Compared the builds before and after in headless Brave at 1600 × 900. Both names fit and there were no browser errors. The 390 × 844 portrait crop still excludes both signs. The existing bundle size warning remains.

Delirium D05 owner review remains the next step.

## Delirium D05 · City lights and reflections — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-24

[Watch the harbour](evidence/delirium/lights/harbour.mp4). The silent eight-second close-up shows the generated local fixture in order. Bass warms the waterfront, mids brighten groups of windows and treble picks out the tower edges. Each tone lasts two seconds, followed by silence after the third. Press **7** to review Delirium with permitted music.

Updated App, DeliriumScene, cityLights and the city shader, landscape cards, Options help and its verification script, README, decisions and the city lighting and help tests. The Delirium chunk is 8.57 kB gzipped. The existing mirror carries the lighting changes to the bay. No new render pass, dependency or audio analysis changes.

Passed typecheck, lint, build, all 91 test files, the Brave Options panel check, 1,963 local links and whitespace. Playwright Chromium 159 on Linux verified local 100 Hz, 1 kHz and 8 kHz playback, matching light values across 645 pairs of mirror and main draws, fade on pause, resume, switching scenes and switching reduced motion on during playback. Low portrait at 390 × 844 gave identical reduced-motion scene pixels before playback and during each tone with controls hidden.

Headless Chromium on a GTX 1660 SUPER averaged 60 fps at 1440 × 810 during generated playback on Standard and Low. Each six-second sample after two seconds of warm-up had a 17 ms 95th percentile frame interval. Software-only SwiftShader at 1280 × 720 failed the response check. Features arrived 540–570 ms old, outside the shared 250 ms freshness limit. Existing bundle size and Three.js Clock warnings remain.

Next action is owner review of the lighting and its timing with music. Real music, native tab sharing, normal browser performance and physical phones remain untested for D05. No later phase started.

## Cleanup · Unused Lavender renderer and utility components — DONE — 2026-12-21

The owner approved removing code that the app no longer reaches. Removed 43 files:
- **Lavender:** the ten modules of the scrolling-ridge renderer that Windflower Ridge replaced, their nine tests, and eighteen LP01–LP07, corona and sun-pulse scripts. Those scripts could no longer run against the current scene.
- **Components:** `FullscreenControls`, `PerformancePanel`, `PerformanceProbe` and `SignalDiagnostics`, plus `src/engine/performance.ts` and its test.

Everything removed remains in Git at `9a4b371`. `tests/lavenderResponse.test.ts` no longer reads the deleted `motion.ts`. Updated ARCHITECTURE, VERIFICATION and DECISIONS. Kept `verify-lavender-steady-moon.ts`, `capture-lavender-sun.ts` and the Blender scripts. No runtime behaviour changes.

Passed typecheck, lint, production build, 90 test files (505 passing) and checks of 1,961 local links and whitespace. The two voice-detector cases are marked known misses (VC01 and VC01b) and fail the same way at `9a4b371`. The existing bundle size warning remains. Browser checks were not run because nothing the app loads changed.

Delirium D04 owner review remains the next step.

## Delirium D04 · Ocean and shoreline — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-21

[Full bay](evidence/delirium/shore/bay.mp4) · [Shoreline comparison with D03 above and D04 below](evidence/delirium/shore/comparison.mp4) · [Portrait](evidence/delirium/shore/portrait.webp). Press **7**. Each wave reaches a different point on the beach. Fine foam recedes with the water and leaves a reflective strip on the sand. Both silent clips use 360 controlled frames at 24 fps.

Updated `src/scenes/delirium/tide.ts` and `environment.ts`, `tests/deliriumWater.test.ts`, README and decisions. The grid gives the shoreline more detail at the same vertex count. The water now reflects more light at grazing angles. The Delirium JavaScript chunk grew from 6.99 to 7.98 kB gzipped. No new models, textures, dependencies or music mapping.

Passed typecheck, lint, production build, 100 test files, local links and whitespace. An early Chromium run caught a reserved GLSL name. Renamed it and reran the checks successfully. Playwright Chromium 159 verified camera and mirror alignment, scene switching and repeatable reduced-motion stills at 1440 × 810, 2100 × 900 and 390 × 844 including Low portrait. The top 63% of each still matched D03 pixel for pixel. The updated water and beach appear in reduced motion too.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps without audio at 1440 × 810 over 6 s after 2 s warm-up. The 95th percentile frame interval was 16.8 ms on Standard (DPR 1) and 16.7 ms on Low (DPR 0.75). Existing bundle size and Three.js Clock warnings remain. Physical phones, normal browser performance and real music were not tested. Review D04 before D05 music-responsive city lights and reflections.

## Delirium D03 · Volumetric clouds — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-21

[Full bay at normal speed](evidence/delirium/clouds/bay.mp4) · [Sky at 15× speed](evidence/delirium/clouds/sky-lapse.mp4). Press **7**. Wisps drift left a little faster than the larger clouds. Both clips are silent. The first shows 15 seconds at 24 fps. The second shows 150 seconds in 10 seconds. The frame difference at the first texture wrap near 124.5 seconds stayed within the surrounding range.

Updated `src/scenes/delirium/DeliriumScene.tsx`, `environment.ts` and `shaders.ts` to move four levels of detail through the existing cloud volume. Added `tests/deliriumClouds.test.ts` for relative motion, reset and wrap continuity. Updated scene help, README and decisions. Camera, water, palms, arc and music behavior are unchanged.

Passed typecheck, lint, build, 100 test files, Brave Options, local links and whitespace. Playwright Chromium 159 verified matching cloud offsets across 1,377 pairs of sky and reflection draws during interaction. Reduced motion restored the previous stills byte for byte on desktop, wide, portrait and Low portrait. Animation resumed after switching away and back.

Headless Chromium on Linux with a GTX 1660 SUPER averaged 60 fps at 1440 × 810 without audio over 6 s after 2 s warm-up. The 95th percentile frame interval was 16.7 ms on Standard (DPR 1) and 16.8 ms on Low (DPR 0.75). Existing bundle size and Three.js Clock warnings remain. Physical phones, normal browser performance and real music were not tested. Review cloud motion before D04 ocean and shoreline refinement.

## Delirium D02 · Palm wind — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-21

[Full bay](evidence/delirium/wind/breeze.mp4) · [Frond close-up](evidence/delirium/wind/fronds.mp4). Press **7**. The trunk bases stay anchored while the crowns lean, individual fronds bend and the leaflet tips flutter. The shorter tree responds 0.83 seconds later. Both silent clips show the same ten seconds at 30 fps.

Added wind weights to [Coast.blend](../references/delirium/Coast.blend) and `public/models/delirium/coast.glb`. Blender 5.3 reopened and validated the nine meshes, camera and 46 wind groups. All six exported meshes retained byte-identical positions, normals and indices. The GLB grew by 180,820 bytes. Updated `src/scenes/delirium/DeliriumScene.tsx`, added `palmWind.ts` and `tests/deliriumWind.test.ts`, and updated help, README and decisions. The mirror now renders on each animated frame. Camera, wave and audio behavior are unchanged.

Passed typecheck, lint, build, 99 test files, Brave Options, local links and whitespace. Playwright Chromium 159 verified mouse motion and byte-identical reduced-motion stills against the previous build on desktop, wide, portrait and Low portrait. The initial browser check counted camera matrix changes while the camera was stationary. Replacing that check with direct palm draw observations confirmed matching wind times for 1,377 pairs during interaction and 944 pairs during preview capture. Scene switching resumed animation.

Headless Chromium on Linux with the GTX 1660 SUPER averaged about 60 fps at 1440 × 810 without music over 6 s after 2 s warm-up. The 95th percentile frame interval was 16.8 ms on Standard (DPR 1) and 16.7 ms on Low (DPR 0.75). Existing bundle size and Three.js Clock warnings remain. Physical mobile devices, real music and normal-browser performance were not tested. Review D02 before starting D03 cloud motion.

## Delirium D01 · Mouse camera — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-21

[Eight-second camera pass](evidence/delirium/camera/parallax.mp4) · [Lower left](evidence/delirium/camera/desktop-left.webp) · [Upper right](evidence/delirium/camera/desktop-right.webp) · [Low portrait](evidence/delirium/camera/low-left.webp)

Press **7** and move the mouse across the bay. The camera eases toward the pointer and returns on exit or window blur. The lens stays level. The mirror follows the camera and stops redrawing when it settles. Touch leaves the view alone. Reduced motion restores the original still. Updated `src/scenes/delirium/DeliriumScene.tsx`, added `cameraMotion.ts` and `tests/deliriumCamera.test.ts`, and updated scene help, README and decisions. No changes to the scenery, wave animation or music mapping.

Passed typecheck, lint, production build, 98 test files, Brave Options checks, local links and whitespace. Production Playwright Chromium 159 checked desktop, wide, portrait and Low portrait. The main and mirrored camera positions stayed aligned at opposite corners. Reduced motion restored the pre-D01 stills byte for byte on all four layouts. Desktop also passed pointer exit, simulated blur and touch input checks. The silent 1280 × 720 clip uses 240 controlled frames at 30 fps.

In headless Chromium on Linux with the GTX 1660 SUPER, continuous generated pointer movement averaged about 60 fps at 1440 × 810 over 6 s after a 2 s warm-up. The 95th percentile frame interval was 16.7 ms on Standard (DPR 1) and 16.8 ms on Low (DPR 0.75). Existing bundle size and Three.js Clock warnings remain. Physical mobile devices, real music and normal browser performance were not tested. Review D01 before starting D02 palm movement.

## Delirium · Full 3D bay — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-21

[Watch the bay](evidence/delirium/3d/bay.mp4) · [Desktop](evidence/delirium/3d/desktop.webp) · [Second angle](evidence/delirium/3d/angle.webp) · [Wide](evidence/delirium/3d/wide.webp) · [Portrait](evidence/delirium/3d/portrait.webp) · [Low portrait](evidence/delirium/3d/low.webp)

The owner approved replacing the layered preview with one perspective scene. Press **7**. The city now uses the original harbour mesh directly. [Coast.blend](../references/delirium/Coast.blend) contains the skyline, three ranges, headland, palms, stones, camera and guide surfaces for the beach and water. Exported the new scenery to `public/models/delirium/coast.glb` (1,546,828 bytes). Blender 5.3 reopened the saved file and validated the camera and nine meshes. The background export wrote the assets before the process stopped responding on exit. A separate Blender validation run exited successfully.

In `src/scenes/delirium/`, `DeliriumScene.tsx` and `environment.ts` set up perspective, reflection, geometry and cloud density. `shaders.ts` and `tide.ts` draw the sky, materials, displaced waves, wet sand and foam in the browser. The painted backdrop is absent from the production build. Updated the picker image, README and `tests/deliriumWater.test.ts`. No music mapping or changes to other landscapes.

Passed typecheck, lint, production build, 97 test files, Markdown links and whitespace. Playwright Chromium 159 checked 1440 × 810, 2100 × 900 and 390 × 844 including Low portrait. All four views animated and returned to byte-identical stills on reduced motion. A separate test page shifted the camera right 9 units, raised it 1.6 and turned it 0.14 radians to inspect depth. The shipping camera stays fixed. The silent 8 s clip uses 192 controlled frames at 1280 × 720 and 24 fps.

Headless Chromium on Linux with a GTX 1660 SUPER averaged about 60 fps at 1440 × 810 on Standard (DPR 1) and Low (0.75). Both had a 16.8 ms 95th percentile frame interval over 6 s after 2 s warm-up without audio. Switching away and back resumed animation. Existing chunk size and Three.js Clock warnings remain. Physical mobile performance, normal browser performance and real music were not tested. Next step is owner review of the 3D view and motion.

## Delirium · Ambient water — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-21

[Eight seconds on desktop](evidence/delirium/water/bay.mp4) · [Portrait](evidence/delirium/water/portrait.webp). Press **7** to watch the bay without starting playback. The owner approved the static composition previously called Crystal Skies and this water phase. The current scene and model live in `src/scenes/delirium/` and `public/models/delirium/`.

Two crossing wave patterns move the reflections. Foam follows the painted shoreline onto wet sand and recedes. Reduced motion returns to the still preview. Updated `DeliriumScene.tsx`, `environment.ts`, `shaders.ts`, Options and its browser check, scene help, README and `tests/deliriumWater.test.ts`. No music mapping, camera or capture changes.

Passed typecheck, lint, build, 97 test files, Brave Options checks, local links and whitespace. Production Playwright Chromium 159 on Linux with a GTX 1660 SUPER checked 1440 × 810, 2100 × 900 and 390 × 844, including Low portrait. The initial Low comparison exposed a one-pixel viewport rounding difference after resize. Refreshing the harbour target on viewport changes fixed it. Reduced-motion pairs held still on all four layouts. Against the original build, Low matched exactly and Standard differed by at most one colour level. In the desktop motion comparison the upper 531 rows matched exactly while the reflected buildings, open water and foam moved. The silent clip uses 192 controlled frames at 1280 × 720 and 24 fps.

Animation resumed after simulated WebGL context loss and switching away and back. Both builds logged WebGL cleanup warnings on switching scenes after forced context loss. Existing bundle size and Three.js Clock warnings remain. No real music, physical mobile device or normal-browser performance checks. Next step is owner review of the wave pace and reflections before music mapping.

## Crystal Skies · Static preview — OWNER REVIEW PENDING — 2026-12-18

[Desktop](evidence/crystal-skies/preview/desktop.webp) · [Portrait](evidence/crystal-skies/preview/portrait.webp) · [Wide](evidence/crystal-skies/preview/wide.webp) · [Low with controls](evidence/crystal-skies/preview/low.webp) · [Picker](evidence/crystal-skies/preview/picker.webp)

Press **7** or pick Crystal Skies. Direction A's generated shoreline forms the backdrop in `src/scenes/crystal-skies/`. The [Blender harbour](../references/delirium/Harbour.blend) adds the more prominent skyline. ECHO loads `public/models/crystal-skies/harbour.glb` and uses the same tower faces and lights for the reflection. The model has its own framing in portrait. No animation or music mapping in this phase.

Updated the app, scene order, picker thumbnail, help, colours, tests, three browser checks and README. Four desktop columns keep the seventh card visible during playback at 1280 × 720. Smaller layouts retain the two-column scrolling picker.

Passed typecheck, lint, build, 96 test files and whitespace checks. Blender 5.3 reopened the standalone file with the harbour mesh, UVs and camera. Production Playwright Chromium 159 checked desktop, wide, square, portrait, Low, reduced motion, key 7, wraparound and switching during generated WAV playback. Two stills taken during playback with pointer movement matched byte for byte. Headless Brave passed the card checks across five layouts, control colours and Options. Verification output went to a temporary directory to preserve earlier evidence. Existing Vite chunk size and Three.js Clock warnings remain. Native device performance and real music were not tested.

Next step is owner review of the skyline size, reflections and framing before motion or audio work.

## Crimson Horizon V08 · Final visual review — OWNER APPROVED — 2026-12-18

The owner approved the final Crimson Horizon visuals, including the [hovering sun](evidence/crimson/hover/hover.mp4), [ridge and mist lighting](evidence/crimson/lighting/comparison.mp4) and [treble embers](evidence/crimson/embers/comparison.mp4). This closes the V01–V08 visual pass and supersedes the pending visual reviews below. No further Crimson work is scheduled.

Recorded the approval in `docs/PROGRESS.md` and `docs/DECISIONS.md`. Verified evidence links and whitespace. No application changes or new runtime tests for this checkpoint. The low-hover checks below stand. Real-music response and performance in a normal browser remain unverified.

## Crimson Horizon · Low hover — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-18

[One hover cycle](evidence/crimson/hover/hover.mp4) · [eclipse](evidence/crimson/hover/eclipse.png) · [drop](evidence/crimson/hover/drop.png) · [Low portrait](evidence/crimson/hover/portrait.png). The owner chose the middle height from the preview. The disc now floats above the pass, drifting ±0.38 units over 12 seconds of travel. Bass still changes its size. Reduced motion holds the middle height.

In `src/scenes/crimson-horizon/`, `cameraMotion.ts` and `CrimsonHorizonScene.tsx` align the disc, corona and terrain light and fit the central constellations above the corona. Moved the ember exclusion area in `embers.ts`. Updated the MI05 stationary fixture, README, scene help and `tests/crimson3d.test.ts`. No camera path or audio changes.

Passed typecheck, lint, build, 96 test files and production `verify-crimson-candidate.ts` with generated audio. Headless Playwright Chromium checked 240 controlled frames and 15 stills, including maximum bass, pointer extremes, all four figures on wide and Low portrait, and reduced motion. The halo projection and four terrain light heights matched the sun throughout. The silent 960 × 540 clip runs at 20 fps. Existing bundle size warning remains. Real music and normal browser performance remain manual. V08 awaits owner review.

## Crimson Horizon V07 · Ridge and mist lighting — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-18

[V06 above V07 in motion](evidence/crimson/lighting/comparison.mp4) · [calm](evidence/crimson/lighting/calm.png) · [build](evidence/crimson/lighting/build.png) · [drop](evidence/crimson/lighting/drop.png) · [wide](evidence/crimson/lighting/wide.png) · [Low portrait](evidence/crimson/lighting/portrait.png) · [timing](evidence/crimson/lighting/timing.json). The three desktop stills hold the same viewpoint. In the clip, watch the inner slopes as the sun opens around 3 s.

The owner approved proceeding to V07 and separate local commits. Saved V06 as `ca955e4`. In `src/scenes/crimson-horizon/material.ts`, rose light grazes the sun-facing ridges and falls away more quickly in the mist. The near foreground and valley floor stay dark. No changes to geometry, sun, sky, camera, embers or audio.

Discarded incomplete canvas images from the temporary Brave comparison in both versions. Repeated in Playwright Chromium with controlled inputs and no browser errors. The 6 s silent comparison uses 120 frames per version at 960 × 540 and 20 fps. Across those and 20 stills, camera, ignition, disc scale, triangles (83,570), points and draw calls matched. The 72 × 72 center and top 17% matched exactly before encoding. The bottom 18% differed by at most one level. At 47.99999 and 48 units of travel under strong haze, both versions showed a maximum change of 11 levels across the chunk boundary.

In headless Brave on Linux with the GTX 1660 SUPER, both versions averaged about 60 fps at 1440 × 810 with generated hits. Standard (DPR 1) and Low (0.75) each ran for 10 s after a 2 s warm-up. The 95th percentile frame interval was 16.9 ms for V06 and 17 ms for V07. Reduced motion stopped travel and cleared the embers in both.

Passed typecheck, lint, build, 96 test files, production `verify-crimson-candidate.ts` with generated audio, evidence links and whitespace checks. Existing bundle size warning remains. Real music, normal browser performance and owner visual acceptance remain manual. Stop for review before V08.

## Crimson Horizon V06 · Treble embers — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-18

[V05 above V06 in motion](evidence/crimson/embers/comparison.mp4) · [quiet accent](evidence/crimson/embers/quiet.png) · [strong accent](evidence/crimson/embers/accent.png) · [wide](evidence/crimson/embers/wide.png) · [Low portrait](evidence/crimson/embers/portrait.png) · [frame timing](evidence/crimson/embers/timing.json). Watch the valley banks around 3.5 s. The owner approved proceeding from V05 to V06.

In `src/scenes/crimson-horizon/`, `embers.ts` and `CrimsonHorizonScene.tsx` add sparks that rise and fade on high hits. A single reusable point buffer draws 96 points on Standard and 48 on Low. On phones, lower paths bring sparks into view below the eclipse. The production generated tone reached about 0.106 on the existing accent and 0.397 after the ember curve. No changes to the sky, sun, terrain, camera or audio analysis. Updated the README, scene help, motion and decision notes, `tests/crimsonEmbers.test.ts`, MI05 point counts and affected Crimson verification scripts.

Playwright Chromium rendered 120 matched moving frames and 13 paired stills. The silent 8 s clip uses controlled inputs at 960 × 540 per view and 15 fps. Camera, disc scale, ignition and 83,570 triangles matched. The upper 34% and central 72 × 72 pixels were identical before encoding. Seven pairs without an accent matched in full. Fixed the temporary harness to check every terrain index after jumping backward. At the start of the third batch a forced jump briefly reported ten geometries, returning to eight on the following frame.

Headless Brave on Linux, GTX 1660 SUPER, 1440 × 810, generated hits, 2 s warm-up and about 10 s per sample. V05 and V06 both averaged about 60 fps with p95 near 17 ms on Standard (DPR 1) and Low (0.75). Draw calls rose from seven to eight while lit and returned to seven at rest. The first timing page requested a missing favicon. The isolated page now supplies its own icon.

Passed typecheck, lint, build, all 96 test files, production `verify-crimson-candidate.ts`, `verify-vm04.ts` at six quality and viewport combinations, local links and whitespace. The initial high-hit check sampled too early in the attack and now waits for the envelope. Historical scripts with revised resource limits were typechecked only. Existing bundle size warning remains. Owner visual review, real music and normal browser performance remain manual. Stop before V07 lighting.

## Crimson Horizon V05 · Constellations — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[V04 above V05 in motion](evidence/crimson/sky/comparison.mp4) · [eclipse](evidence/crimson/sky/eclipse.png) · [dissolve](evidence/crimson/sky/dissolve.png) · [wide](evidence/crimson/sky/wide.png) · [Low portrait](evidence/crimson/sky/portrait.png). Around 3.8 s, the left figure breaks up as the next one forms above the sun.

In `src/scenes/crimson-horizon/`, `constellations.ts` defines four asymmetric groups, `constellationBeats.ts` advances one group at a time and `CrimsonHorizonScene.tsx` adds curved threads, pale rose stars, drifting cloud cover and a dissolve into grains. Four low hits draw and four hold. Drops finish the active figure only. Zero gain and reduced motion clear it. Updated README, scene help and both constellation test files. No sun, terrain, camera or audio analysis changes.

The clearance test caught a low tip too close to the sun. Raised it and lifted the low pivot on narrow screens. Two stills in both versions showed incomplete terrain after the isolated Playwright harness jumped backward. Rechecked 14 V05 stills after waiting for all four expected chunks. The silent 10 s comparison uses controlled inputs at 864 × 486 and 12 fps. Across 120 paired moving frames camera, ignition, disc scale, triangles (83,570) and draw calls (7) matched. The 72 × 72 central crop and bottom 154 rows matched pixel for pixel before encoding. No final browser errors.

Passed typecheck, lint, build, 95 test files, production `verify-crimson-candidate.ts` with generated audio, local links and whitespace checks. Existing bundle size and Three.Clock warnings remain. Real music timing and device performance remain manual. Next is owner review before V06 atmospheric particles. V07 lighting and V08 final review remain proposed.

## Crimson Horizon V04 · Carved valley floor — VISUALLY APPROVED — 2026-12-17

[V03 above V04 in motion](evidence/crimson/floor/comparison.mp4) · [eclipse](evidence/crimson/floor/eclipse.png) · [drop](evidence/crimson/floor/drop.png) · [held valley pulse](evidence/crimson/floor/pulse.png) · [Blender render](evidence/crimson/floor/study.png) · [editable study](../references/crimson-horizon/valley/Crimson-Horizon-V04.blend).

Built a separate Blender 5.3 study from ECHO's terrain and camera, then reopened and rendered the saved study. The eclipse marks scale. The browser keeps the existing sun, corona, bass response, pass, mountains and mist. In `src/scenes/crimson-horizon/`, `terrain.ts` adds four columns across the floor and `material.ts` carves shallow branching channels with shadows and broken edges that catch the light. The first browser pass hid parts of the veins. The cuts now become shallower with distance. Updated `tests/crimson3d.test.ts`, `tests/crimsonContours.test.ts` and `tests/crimsonValley.test.ts` for spacing, independence from audio and continuity across chunks.

Headless Playwright Chromium matched camera, disc scale, ignition and seven draw calls across 105 paired views, including wide and Low portrait. The frame rose from 81,522 to 83,570 triangles. The silent 5 s clip uses 100 controlled frames in two batches at 768 × 432 and 20 fps. A 72 × 72 crop inside the sun matched pixel for pixel throughout. Five more views used a held synthetic wave. No final browser errors.

Passed typecheck, lint, build, all 95 test files, production `verify-crimson-candidate.ts` with generated audio, documentation links and whitespace checks. Existing bundle size and Three.Clock warnings remain. The owner approved the V04 visuals at `a692e06`. This completes the planned valley work. Musical timing with real playback and frame pacing on the target device remain unverified. No further changes are scheduled.

## Crimson Horizon V03 · Mist between the ridges — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[V02 above V03](evidence/crimson/mist/comparison.mp4) · [eclipse](evidence/crimson/mist/eclipse.png) · [drop](evidence/crimson/mist/drop.png) · [maximum density and warmth](evidence/crimson/mist/warm.png). In `src/scenes/crimson-horizon/material.ts`, low crimson mist follows the banks and gathers in the hollows. The existing slow atmosphere controls its density and warmth. The farthest peaks now sink into the haze before the next terrain chunk arrives. Updated the vertex check in `tests/crimsonContours.test.ts`. No sun, camera, audio or valley floor changes.

At 1152 × 648 with density and warmth held at maximum, moving from 47.99999 to 48 units of travel revealed a jump in the far silhouettes beside the sun in V02. Across that boundary 4,045 pixels changed by up to 34 levels before the taper, 50 by at most one level afterward. Inspected rest, drop, wide, Low portrait and held atmosphere frames in headless Playwright Chromium. Two longer browser runs stopped early, so the final 100 frames were rendered in two batches. The silent 5 s comparison uses controlled inputs at 768 × 432 and 20 fps. All 105 paired views matched on camera, disc scale, ignition, triangles (81,522) and calls (7). The central 71 × 71 pixels matched throughout the clip and the bottom quarter differed by at most one level. No final browser errors.

Passed typecheck, lint, build, 95 test files, production `verify-crimson-candidate.ts` with generated audio, local documentation links and whitespace. Existing bundle size and Three.Clock warnings remain. Real music and device performance remain manual. Next is owner review before V04, the valley floor.

## Crimson Horizon V02 · Smoother mountains — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[V01 above V02 in motion](evidence/crimson/mountains/comparison.mp4) · [eclipse](evidence/crimson/mountains/eclipse.png) · [drop](evidence/crimson/mountains/drop.png). In `src/scenes/crimson-horizon/`, `terrain.ts` concentrates vertices on the inner banks, filters isolated peaks and derives the bank normals from the resulting heights. `material.ts` blends the light continuously over those slopes and adds soft crimson light along existing crests. The first version rounded the peaks too much and lost shadow detail, so the final version keeps 28% of the original height in the strongest smoothing region. No change to the V01 pass, sun, corona, bass response, camera or audio code.

Over 12 chunks (−1 to 10), the mean angle between successive row normals at even lateral positions from 8 to 20 units on both banks fell from 18.28° to 10.79° (10,584 pairs). All emitted positions, normals, features and folds within six units of the center matched V01 exactly. New `tests/crimson3d.test.ts` cases cover spacing, floor preservation, reduced height variation between adjacent rows and retained relief. The first test assumed both slopes spanned 3 units at x = ±12. The original left slope spans only 2.77 there, so the test now checks retention of over 90% of each original height range.

Headless Playwright Chromium matched camera, ignition and disc scale for 105 paired renders, including wide and Low portrait at opposite pointer limits. The silent 5 s comparison uses the same 100 controlled frames as V01 (768 × 432, 20 fps). The 72 × 72 crop inside the sun matched pixel for pixel throughout. Seven draw calls remain, with 81,522 triangles per frame, up from 69,234. No final browser errors. Passed typecheck, lint, build, 95 test files, production `verify-crimson-candidate.ts` with generated audio and documentation checks. Existing bundle size and Three.Clock warnings remain. Native performance and real music remain manual. Next is owner review before V03 atmospheric depth. V04 valley floor remains pending.

## Crimson Horizon V01 · Stable pass and shorter corona arcs — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Five-second comparison](evidence/crimson/eclipse/horizon-comparison.mp4) · [eclipse](evidence/crimson/eclipse/horizon-eclipse.png) · [drop](evidence/crimson/eclipse/horizon-drop.png). The original is above V01. In `src/scenes/crimson-horizon/`, `material.ts` shapes the distant valley beneath the disc, `CrimsonHorizonScene.tsx` keeps the halo plane at a fixed scale and `solarShaders.ts` lights short arcs along the rim. The disc, camera, audio timing, near terrain and mesh buffers are unchanged. Updated `tests/crimsonContours.test.ts` to check that only the pass blends away from the original positions and normals and that no music inputs drive the vertex stage.

Headless Playwright Chromium rendered 100 matched frames per version at 768 × 432 and 20 fps in an isolated copy. The silent comparison uses controlled travel, ignition, phase and bass across two chunk boundaries. Also inspected desktop, wide and Low portrait with opposite pointer extremes. All 105 pairs matched on camera, disc scale, ignition and render counts (7 calls, 69,234 triangles), with no final browser errors. A separate estimate sampled the centerline mesh vertices at 1,920 camera positions over 576 units of travel. At 810p the projected edge varied by 10.3 px at rest and 10.7 px at full bass before V01, and 0.052 px in both cases afterward. These are geometric estimates before rasterization.

Passed lint, typecheck, build, all 95 test files and `node scripts/verify-crimson-candidate.ts` with generated audio. The first render caught a reserved GLSL identifier, corrected before the final run. The old contour test required the former normal assignment verbatim and was revised for the new pass. Existing bundle size and Three.Clock warnings remain. Real music, hardware performance and visual acceptance remain manual. Next is owner review before V02 (smoother mountains). V03 atmosphere and V04 valley floor remain pending.

## UI12 · Picture cards replace the landscape menu — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Desktop](evidence/interface-landscape-cards/desktop-toolbar.png) · [cards](evidence/interface-landscape-cards/desktop-cards.png) · [320 px](evidence/interface-landscape-cards/narrow-toolbar.png) · [568 × 320 with Options](evidence/interface-quick-actions/small-landscape-options.png). The owner asked for the cards button to be the main selector and the dropdown to go. `AudioControls.tsx` no longer has the `<select>`; `LandscapeCards.tsx` now puts its button between ‹ and ›, showing a grid icon, the landscape's name and a chevron, which opens the same cards. Screen readers hear "Landscape: Redline, browse landscapes". The cards stay in the page while closed, each marked with `data-scene`; their pictures still load only when the panel first opens. ‹ ›, ← / →, keys 1–6, Options and the scenes are unchanged. `index.css`: the button is 11.5 rem wide, fills the row on phones, and on short screens under 600 px wide hides the grid icon while Options or the cards are open, because the longest name did not fit beside the panel at 568 × 320 (96 px of text in 84 px). Updated the README.

About eighty check scripts chose a landscape by setting `#scene-select`. They now click the landscape's card, read the current landscape from the card marked current, and wait for the picker where they waited for the menu; 81 files changed, mostly mechanically; `verify-app01.ts`, `verify-app03.ts`, `verify-audio-lab.ts`, `verify-control-colours.ts`, `verify-landscape-cards.ts` and `verify-quick-actions.ts` by hand. All pass lint; most were not rerun (see below).

Passed typecheck, lint, build, 95 test files (546 tests: 544 pass, 2 known voice misses), and headless reruns of `verify-landscape-cards.ts` (extended: no dropdown, picker name and label at start and after choosing, longest name fitting the picker at five sizes), `verify-quick-actions.ts` (after the 600 px fix above), `verify-options-panel.ts`, `verify-auto-hide.ts`, `verify-file-player.ts`, `verify-status-message.ts`, `verify-control-colours.ts` and `verify-lavender-steady-moon.ts`. Older checks rerun as samples: `verify-nocturne-surface-production.ts`, `verify-crimson-structure.ts` and `verify-starsector-structure.ts` pass, and the steady-moon check above chooses Lavender Peaks by its card. `verify-bloom-br1.ts`, `verify-bloom-br7.ts` ("Promise resolver undefined"), `verify-bloom-bl02.ts` and `verify-bloom-reflection-cleanup.ts` (source text they look for is gone), `verify-lavender-start-sun.ts` (its probe is gone) and `verify-nocturne-mi.ts` (camera values changed) fail. BR1, BL02, start-sun and MI were also run on the code before UI12 and fail at the same points; BR7 fails with BR1's error and reflection-cleanup on its source text before a browser starts. These predate UI12 and are not fixed here. No older Bloom check passes; Bloom is chosen by its card in the colour and cards checks. The other ~65 updated scripts, including APP01, APP02 and APP04 (already failing), were linted but not rerun. [Results](evidence/interface-landscape-cards/results.json). Next is owner review of the picker in use and on a phone.

## UI11 · Landscape picture cards — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Desktop](evidence/interface-landscape-cards/desktop-cards.png) · [390 px](evidence/interface-landscape-cards/portrait-cards.png) · [320 px toolbar](evidence/interface-landscape-cards/narrow-toolbar.png) · [844 × 390](evidence/interface-landscape-cards/short-cards.png). Added `LandscapeCards.tsx`: a "Browse landscapes" grid button after the › arrow opens a panel of six cards, each with a picture, the name and its number key; the landscape on screen, or the one loading, reads "Now showing". Choosing a card switches, closes the panel and returns focus to the button. The panel opens and closes like Options (× , Escape or a press outside), and opening either closes the other; `AudioControls.tsx` owns its open state and keeps the controls visible while it is open. `index.css`: three columns on desktop, two on phones and short screens; on short screens it takes the right edge like Options since UI08, and on phones and short screens the player hides while it is open. On phones the button sits beside the menu where it fits (390 px) and otherwise starts the row with Options (320 px). The pictures are 640 × 360 WebP files in `src/assets/landscapes/` (8–45 KB, 161 KB in all), made by the new `scripts/capture-landscape-cards.ts` from each landscape at rest without music, and fetched only when the panel first opens. The menu, ‹ ›, keys and scenes are unchanged. Updated the README.

Twenty-five older check scripts opened Options with the first `details` or `summary` on the page, which is now the cards button. They now name Options (`.audio-chooser`, `.chooser-trigger`), the element they always meant. Of those, the quick-actions, auto-hide, status and colour checks were rerun and pass; the older Bloom, Nocturne and APP checks were only linted.

Passed typecheck, lint, build, 95 test files (546 tests: 544 pass, 2 known voice misses) including `tests/landscapeCards.test.ts`, and the new headless `verify-landscape-cards.ts`: no pictures fetched before opening and six after; menu order, keys 1–6 and the current card marked; choosing by mouse and by Enter; Escape; Options and cards closing each other by mouse and Enter; controls kept visible for 4.5 s while a file played with the cards open; and at 1440 × 810, 390 × 844, 320 × 568, 844 × 390 and 667 × 375 the panel inside the screen, clear of the controls, every control clickable and the longest name fitting the menu. Reruns of the Options panel and file-player checks also passed. [Results](evidence/interface-landscape-cards/results.json). Before this task, `9bcd6d6` removed unused helpers from the UI10 colour check, which had failed lint since UI10. Next is owner review of the pictures and the feel on a phone.

## UI10 · Control colours per landscape — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Nocturne](evidence/interface-colours/nocturne-desktop.png) · [Bloom](evidence/interface-colours/bloom-desktop.png) · [Lavender Peaks](evidence/interface-colours/lavender-peaks-desktop.png) · [Crimson Horizon](evidence/interface-colours/crimson-horizon-desktop.png) · [Starsector](evidence/interface-colours/starsector-desktop.png) · [Redline](evidence/interface-colours/redline-desktop.png), each also at 390 × 844. Every control used Bloom's pink. Added `src/components/controlPalette.ts` with twelve colour roles per landscape, taken from each landscape's title colour, main light and darkest tones; Bloom keeps the original values. `AudioControls.tsx` sets the shown landscape's set as `--ui-*` variables on the controls. `index.css` reads them in place of 32 fixed colours, registered as colours so a change fades over 0.4 s, instantly with reduced motion; outside the controls the fallbacks are the original colours, so the landscape loading message is unchanged. Lavender's dark backing for Options now uses its own surface colour. Updated the README.

Passed typecheck, lint, build, 94 test files (545 tests: 543 pass, 2 known voice misses) including the new `tests/controlPalette.test.ts`, which holds every set to 4.5 : 1 for text and 3 : 1 for accents and edges (lowest: Crimson's button edge, 3.5 : 1). The new headless `verify-control-colours.ts` read 17 colours in use per landscape and matched them to the set, with Options open and a file playing. Right after Redline appeared the accent was still Starsector's and 0.7 s later it was Redline's; with reduced motion Nocturne's accent was in place at once. Reruns of the status, Options panel, quick-actions, auto-hide and file-player checks passed. [Results](evidence/interface-colours/results.json). Next is owner review of whether each set suits its landscape.

## UI09 · Close button for problem messages — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Blocked Play](evidence/interface-status/desktop-blocked.png) · [denied share](evidence/interface-status/desktop-denied.png) · [320 px](evidence/interface-status/narrow-denied.png). Problem messages stayed until the source state changed; a replacement file that could not be played kept its error up, and the controls visible, while the old song played on. `audioFeedback.ts` now marks which full messages can be closed: a failed replacement, a file that could not be opened or played, a denied, unsupported, failed or ended share, and a blocked Play. Analysis faults while a source is connected and messages in progress ("Opening…", "Choose a browser tab…") cannot. A closed message leaves what is still true: Playing after a failed replacement, Paused after a blocked Play, otherwise nothing. Its recovery button goes with it, so nothing hidden stays focusable; Play, Share and Open remain. `AudioControls.tsx` adds the 44 px × ("Close message"), remembers the closed message until the source state changes, so the same failure again shows in full, and moves focus to Share a tab for tab problems or Open audio file otherwise. Auto-hide treats a closed message as gone. `App.tsx` clears a closed switch notice. Updated `index.css` and the README.

Passed typecheck, lint, build, 92 test files (543 tests: 541 pass, 2 known voice misses) including the new closing test in `tests/audioFeedback.test.ts`, and the extended headless `verify-status-message.ts`. With generated faults it covered a blocked Play closed to Paused; a failed replacement closed by mouse to Playing with focus on Open audio file and the controls hiding 3001 ms later while the file played; the same failure shown in full again and closed with Enter; a denied share closed to nothing with focus on Share a tab and the sentence still in Options; a second denial shown in full; a suspended analysis with no ×; and the box at 320 × 568 with the × inside it. [Results](evidence/interface-status/results.json). The first browser run found the closed message's Retry Play button still in the page, invisible but focusable; fixed as above. Reruns of `verify-auto-hide.ts`, `verify-file-player.ts`, `verify-quick-actions.ts` and `verify-options-panel.ts` passed. Next is owner review with a screen reader and in use.

## UI08 · Options beside the controls on short screens — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[844 × 390](evidence/interface-quick-actions/short-options.png) · [667 × 375](evidence/interface-quick-actions/phone-landscape-options.png) · [568 × 320](evidence/interface-quick-actions/small-landscape-options.png). On screens 420 px tall or less, open Options was pinned top-left at full height and covered the landscape switcher and Share a tab; a headless probe found them unclickable at 844 × 390, 740 × 390, 667 × 375 and 1024 × 420. `index.css` now places the open panel at the right edge in place of the file player, which hides while it is open because Options already holds Play and Pause, and narrows the controls area so they wrap beside it. The panel is 352 px wide where there is room and narrows to about 250 px at 568 px wide. Closed, and on taller screens, nothing changes. Updated the README.

Passed typecheck, lint, build, 92 test files (542 tests: 540 pass, 2 known voice misses) and, for the first time since UI01, the whole of `verify-quick-actions.ts`. It now also covers 667 × 375 and 568 × 320 and, on short screens, checks that the panel does not touch the controls or the status, that the player is hidden and Options shows playback, and that the longest landscape name fits the menu. Every control was clickable with Options open at every size probed. Reruns of `verify-options-panel.ts`, `verify-auto-hide.ts`, `verify-file-player.ts` and `verify-status-message.ts` passed. [Results](evidence/interface-quick-actions/results.json). Not changed: with very large text on a tall phone the panel still takes the top of the screen. Next is owner review on a real phone held sideways.

## UI07 · Quieter status message — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Playing](evidence/interface-status/desktop-playing.png) · [portrait](evidence/interface-status/portrait-playing.png) · [no source](evidence/interface-status/portrait-empty.png) · [error](evidence/interface-status/desktop-error.png). The status box above the controls showed a full sentence all the time, and with no source it repeated the Share and Open buttons. `audioFeedback.ts` now also works out how the status shows, from the source and analysis state rather than the text: nothing with no source; a dot and a word (Ready to play, Playing, Paused, Ended, Receiving, Waiting for sound, Starting) in normal states; the full box, as before, for any error, recovery button or source-switch message. The dot is filled while sound flows. `AudioControls.tsx` shows the word with the full sentence as its tooltip; the sentence stays in the page, visually hidden, for screen readers and the Share and Open buttons' description. The announcement regions, Options' status line and auto-hide are unchanged. Updated `index.css` and the README.

Passed typecheck, lint, build, 92 test files (542 tests: 540 pass, 2 known voice misses) including the new display test in `tests/audioFeedback.test.ts`, the new headless `verify-status-message.ts`, and reruns of `verify-auto-hide.ts` and `verify-file-player.ts`. The status check covered no source at 1440 × 810 and 390 × 844, a file through ready, playing, paused and ended, an unplayable replacement, and a mocked generated tab receiving and then silent. In each state it checked the word, the dot, the tooltip, the hidden sentence, the announcement region, Options and overflow. With no source the status takes no room. [Results](evidence/interface-status/results.json). `verify-app01.ts` now expects the small form or nothing in normal states and still requires the full box with every recovery button. It passes its first four states, then stops at "Cancel sharing" because its mocked capture fails with a TypeError. `verify-app02.ts` (a script error) and `verify-app04.ts` (the same capture error) also fail. All three fail at the same point on the code before UI07, so these failures predate it and are not fixed here. The Starting word appears too briefly for the browser check and is covered by the unit test. Next is owner review: whether showing nothing with no source feels right, and a screen reader.

## LP-M1 · Steady Lavender Peaks moon — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Before, full bass](evidence/lavender-peaks/steady-moon/before/pulse-1.png) · [after, full bass](evidence/lavender-peaks/steady-moon/after/pulse-1.png). The owner asked for the moon to stop pulsating. Bass no longer grows the disc by up to 8%, widens the glow, brightens the inner rim and haze or reaches the silver wisps further out. Removed the halo response from `windflowerResponse.ts` and `MAX_MOON_EXPANSION` from `windflowerShaders.ts`; `LavenderPeaksScene.tsx` sends 0 in the unused part of the halo uniform. The resting moon, clouds, wisps, crater pattern, the drop wave from the moon to the flowers and the ridge and petal response to bass are unchanged. Updated `sceneHelp.ts` (Bass now names only the ridges and petals), the README and both tests.

Passed typecheck, lint, build, 92 test files (541 tests: 539 pass, 2 known voice misses), headless `verify-options-panel.ts` for the new wording and the new `verify-lavender-steady-moon.ts`. That check builds an isolated copy with every scene input held, at 960 × 540 Standard, and compares in-page pixels. Before the change, full bass changed 132,994 pixels by up to 77 levels across the moon and sky. After, rest and full bass are identical, and rest matches the old rest frame pixel for pixel (0 differing pixels in all three comparisons). [Results](evidence/lavender-peaks/steady-moon/after/results.json). Next is owner review with real music.

## UI06 · Shorter, clearer Options panel — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Folded](evidence/interface-options/portrait-nocturne.jpg) · [open](evidence/interface-options/desktop-bloom-open.jpg) · [before](evidence/interface-options/before/portrait-nocturne.jpg). Added `sceneHelp.ts` with the approved lists and replaced the six help paragraphs in `AudioControls.tsx`. The panel has the source part at the top, a landscape part and Display. The landscape heading is a disclosure button, closed by default and kept across landscapes, which opens the list. Nocturne lighting and Redline paint sit below it; Redline's help moved out of the paint picker into the list. Updated `index.css`, the README and DECISIONS.

The first version showed every list and was taller than before: at 1440 × 810, Bloom grew from 420 to 561 px and Nocturne from 664 to 841 px. Redline at desktop and Lavender Peaks at 390 px began to scroll. The owner chose to fold the list. Folded, the content heights measured against `3856ac7` are:

| Landscape | 1440 × 810 and 390 × 844 | 320 × 568 |
|---|---|---|
| Nocturne | 664 → 500 px, no longer scrolls | 769 → 548 px |
| Bloom, Lavender Peaks | 420 → 333 px | 479 / 498 → 354 px |
| Crimson Horizon | 382 → 333 px | 441 → 354 px |
| Starsector | 439 → 333 px | 518 → 354 px |
| Redline | 534 → 468 px | 613 → 488 px |

At 320 × 568 every panel still scrolls inside itself, as before. With Bloom's list open the panel is 569 px. Passed typecheck, lint, build, 92 test files (541 tests: 539 pass, 2 known voice misses) including `tests/sceneHelp.test.ts`, and headless `verify-options-panel.ts`, `verify-auto-hide.ts` and `verify-file-player.ts`. The panel check covered headings, exact wording, the fold, the Nocturne Manual slider, Redline paint and the High note. [Results](evidence/interface-options/results.json). Next is owner review of the wording and the fold.

## UI05 · Fuller file player — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Desktop](evidence/interface-file-player/desktop-player.png) · [320 px](evidence/interface-file-player/narrow-player.png). Added `PlayerProgress.tsx` and `time.ts`, and `position()` / `seek()` in `localFile.ts`. The player card shows elapsed and total time and a position bar. Dragging jumps on release. ← / → on the bar jump 5 s and Home / End go to the ends, without switching landscape. Space in `App.tsx` plays and pauses a local file, also in fullscreen, but not on focused buttons, fields or a shared tab. A jump back after the end offers Play and continues from there. A paused jump to the very end fires no browser ended event, so `localFile.ts` reports ended when that jump lands and the button reads Replay. The position is read every 250 ms. Analysis is unchanged and already resets on seek. Updated `AudioControls.tsx`, `index.css`, the README and VERIFICATION.

Passed typecheck, lint, build, 91 test files (540 tests: 538 pass, 2 known voice misses) including seek and time tests, and headless `verify-file-player.ts` and `verify-auto-hide.ts`. Measurements with the generated 45 s WAV: a real mouse drag from 25% to 50% left the file at 3.4 s while held, with the label at 0:22, and jumped to 22.9 s on release, still playing. Space on the focused Next button only pressed the button. A mocked tab ignored Space. The bar is 201, 231 and 161 px wide at 1440, 390 and 320 px, with no overflow. [Results](evidence/interface-file-player/results.json). The first run showed Play rather than Replay after a paused jump to the end; fixed as above. Next is owner review of mouse and touch dragging and of how each scene recovers after a jump in a real song.

## UI04 · Faster landscape switching — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Desktop](evidence/interface-scene-switching/desktop-toolbar.png) · [portrait](evidence/interface-scene-switching/portrait-toolbar.png) · [320 px](evidence/interface-scene-switching/narrow-toolbar.png). Added `sceneOrder` and `stepScene` in `scenes/scene.ts`. The menu, the new ‹ › buttons in `AudioControls.tsx` and the keys in `App.tsx` all use that list. ← / → step and wrap, 1–6 jump, and both work in fullscreen. The keys are ignored in form fields, with modifiers and on auto-repeat, sharing the F handler's guards. Presses step from the landscape last requested, so rapid presses work while one loads. The menu order is unchanged. Updated `index.css` and the README.

Passed typecheck, lint, build, 90 test files (537 tests: 535 pass, 2 known voice misses) including the new `tests/sceneOrder.test.ts`, and a headless rerun of `verify-auto-hide.ts`. Playwright Chromium on the production build with generated audio confirmed a full → lap, ← wrap and 1–6. Digit 7, Ctrl+→, auto-repeat, the menu and the volume slider did not switch, and the slider still moved. The buttons wrapped and three rapid → presses reached Starsector. The same audio element kept playing throughout. [Results](evidence/interface-scene-switching/results.json). The first layout pass clipped the name at 320 px ("Sta") and 390 px ("Crimson Horiz"). The switcher now takes a full row on phones, with Options moving beside Fullscreen, still 3 rows. All names fit with no overflow at 1440 × 810, 390 × 844, 320 × 568 and 844 × 390. The behaviour run used the build before that CSS width change. `verify-quick-actions.ts` still stops at the known 844 × 390 Options overlap. The owner asked for no visible browser windows, so later checks use headless scripts. Next is owner review, including the keys in real fullscreen.

## UI03 · Honest High quality option — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Bloom with the note](evidence/interface-quality/bloom-high-note.png) · [portrait](evidence/interface-quality/portrait-note.png). High has only ever applied to Nocturne, but the menu kept showing High elsewhere and the README promised double resolution everywhere. Added `renderedQuality` in `engine/quality.ts` and `supportsHighQuality` in `scenes/scene.ts`, used by `App.tsx`. `AudioControls.tsx` labels the option "High (Nocturne only)" and, when High is selected on another landscape, shows "*Landscape* has no High setting yet and uses Standard." under the menu, linked with `aria-describedby`. Corrected the README. Rendering is unchanged.

Passed typecheck, lint, build, 89 test files (535 tests: 533 pass, 2 known voice misses) including the new `tests/quality.test.ts`, and a rerun of `verify-auto-hide.ts`. Playwright Chromium at device pixel ratio 2 on the production build: the canvas rendered at 2× in Nocturne High, 1.5× (Standard) in Bloom with High still selected and the note shown, 2× again back in Nocturne, and 0.75× on Low with no note. At 390 × 844 the note fits the panel without overflow. No page errors. [Results](evidence/interface-quality/results.json). Next is owner review of the wording.

## UI02 · Stale source notices — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

Fixed the bug found during UI01. `App.tsx` now discards a source notice once the source state it was written for changes, instead of hiding it while the state differs. Previously a "could not be played" error for a replacement file disappeared on pause and returned on resume, which also stopped the controls hiding. Notice text, its Open audio file action and the auto-hide rules are unchanged.

`verify-auto-hide.ts` now runs the error case before pause, as originally planned, and checks that pause clears the error, resuming leaves it gone with the status "Playing local audio." and the controls hide again after 3001 ms. Before the fix this sequence brought the error back. Passed typecheck, lint, build, all 88 test files (533 tests: 531 pass, 2 known voice misses) and the full auto-hide check. `verify-quick-actions.ts` still stops at the known 844 × 390 Options overlap that predates UI01. Unchanged: a failed replacement still keeps the controls up until the source state changes, and an error that resolves after the state changed is still not shown. Next is owner review.

## UI01 · Auto-hide controls — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Hidden](evidence/interface-auto-hide/desktop-hidden.png) and [revealed](evidence/interface-auto-hide/desktop-revealed.png). Added `src/components/autoHide.ts` and its tests, and connected it in `AudioControls.tsx` and `index.css`. While a file plays or a shared tab is receiving sound, the toolbar, status and player fade out after 3 s without input and the pointer hides. Any mouse movement, click, touch, wheel or key press brings them back. They stay up with no source, when paused or ended, with an error, while Options is open, or while the pointer or keyboard focus is on a control. Reduced motion switches instantly. Scenes, audio and fullscreen are unchanged.

Passed typecheck, lint, build, all 88 test files (533 tests: 531 pass, 2 known voice misses) and the new `node scripts/verify-auto-hide.ts` in headless Brave with generated audio. Measured hide delays were 3001 ms for the file and 3002 ms for a mocked generated tab. The first run showed a tap on hidden controls pressed Pause because touch sends its click after the controls return; the hook now discards it. `verify-quick-actions.ts` now moves the pointer before each layout check. It still fails at 844 × 390 with Options open, where the panel covers the landscape selector. The unchanged code at `bfbf920` fails at the same point, so that predates UI01. Existing bundle size warning remains.

Found while testing and fixed separately in UI02: an error notice about an unplayable replacement file returned after pause and resume. Next is owner review of the timing and fade with real music, real tab sharing, a touch device and a screen reader.

## Crimson Horizon · Branching valley light — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

[Second pass](evidence/crimson/eclipse/veins.mp4) and [first pass](evidence/crimson/eclipse/transition.mp4) share the same generated music and 20 fps replay in Chromium. Compare the bass wave around 8 s and the ridge light around 15 s. In `src/scenes/crimson-horizon/`, `material.ts` directs the wave into narrow veins, `songShape.ts` separates terrain cooling from solar ignition, `solarShaders.ts` adds hot filaments and uneven loops, and `CrimsonHorizonScene.tsx` lights drifting cloud edges. Updated README, its image and the song shape tests. Terrain geometry, camera, constellations and audio analysis are unchanged.

Passed typecheck, lint, build, 88 test files, generated production and valley browser checks. The older valley probe initially failed against the existing bass curve. Updated its inputs, sampling and lifetime checks in `scripts/verify-vm03.ts` and recorded [measurements](reports/crimson/VM03_REVIEW.md). Inspected desktop, portrait and wide in both qualities. Existing bundle size and Three.Clock warnings remain. The next step is owner review of the foreground, afterglow and timing with real music.

## Crimson Horizon · Eclipse to plasma — IMPLEMENTED, OWNER REVIEW PENDING — 2026-12-17

The owner selected B into A and approved the full landscape pass. In `src/scenes/crimson-horizon/`, `songShape.ts` drives the transition, `solarShaders.ts` draws the evolving corona and plasma, `CrimsonHorizonScene.tsx` lights the sky and aligns the halo, and `material.ts` carries light across the ridges and valley folds. The terrain, camera, beat constellations and audio analysis are unchanged. Updated AudioControls help, README and the Crimson song-shape tests.

[20-second preview](evidence/crimson/eclipse/transition.mp4) uses generated music and a fixed-step replay of its analysis in Chromium at 960 × 540 and 20 fps. The drop occurs about 7 seconds in. A separate Playwright run with the generated file in the production player showed the front launch at 16.02 s, ignition above 99% by 18.24 s and cooling afterward. The solar phase held steady in reduced motion. Inspected desktop, wide with opposite pointer positions and Low portrait framing.

Passed typecheck, lint, build, all 88 test files, `node scripts/verify-crimson-candidate.ts`, documentation links and diff checks. Existing bundle size and Three.Clock warnings remain. Software WebGL cannot establish native performance. Next is owner review of appearance and timing with real music.

### Concept references

Generated and inspected three 1672 × 941 PNG concepts using OpenAI image generation and the [existing scene](evidence/crimson/song-stars/beat-8s-complete.jpg). [A · Living Plasma](../references/crimson-horizon/sun/a-living-plasma.png), [B · Dark Eclipse](../references/crimson-horizon/sun/b-dark-eclipse.png) and [C · Cosmic Synthwave](../references/crimson-horizon/sun/c-cosmic-synthwave.png) share the framing with some variation in the terrain and lighting.

## Lavender Peaks · Music review — OWNER APPROVED — 2026-12-17

The owner approved the music review of the combined Lavender Peaks scene. This closes the pending music review for the post-drop movement, traveling moonlight, halo and moon motion described below. The previous verification results and hardware limitations still apply. No further Lavender Peaks changes are pending for this task.

## Lavender Peaks · Moon motion — OWNER REVIEW PENDING — 2026-12-17

- [Eight-second close-up comparison and full landscape](evidence/lavender-peaks/windflower-ridge/live/night/moon-motion.mp4). Updated `windflowerShaders.ts`, the crop test in `windflower.test.ts`, Options help and README. The existing smoothed halo pulse expands the painted moon by up to 8% about its centre. A shifting silver corona surrounds it and a thin cloud crosses its face. The shared audio, camera, opening and traveling wave are unchanged.
- Matched Playwright replay in muted Chromium on Linux with software WebGL at 960 × 540 Standard. Reused the previous generated track analysis for seconds 16–24. Inspected the reveal and cloud passage. Decoded all 160 H.264 frames and AAC audio. At forced peak expansion the disc fit fullscreen Low at 390 × 844, 1280 × 360 and 960 × 540. Compared the two ends of the animation cycles and saw no visible seam. Two reduced-motion screenshots 700 ms apart matched byte for byte. No shader errors.
- Passed all 88 test files, typecheck, lint, build, local link and whitespace checks. Existing bundle size and THREE.Clock warnings remain. Next is owner review of the moon with permitted music on the target GPU. Live playback, native sharing and physical devices were not retested. No commit or push.

## Lavender Peaks · Moon halo and traveling light — OWNER REVIEW PENDING — 2026-12-17

- [First pass and new halo side by side](evidence/lavender-peaks/windflower-ridge/live/night/moon-halo.mp4). Updated `moonlight.ts`, Windflower response and shaders, `LavenderPeaksScene.tsx`, moonlight and response tests, README and Options help. A silver-lavender halo swells on bass around the fixed lunar disc. Each confirmed drop sends a single 3.2-second wave through the mountains, mist and flower heads. Softened an initially circular outer edge with the existing cloud detail.
- Compared the two passes in muted Playwright Chromium on Linux with software WebGL, using the same 60 Hz generated analysis and 960 × 540 Standard replay as below. Original lighting, camera and movement controls matched for all 2,520 samples. All 42 frames before the opening matched byte for byte. From 19.5 to 25.2 s, the middle 90% of grayscale readings in a band 34–47 pixels from the moon centre rose from 137–137 to 176–187 on a 0–255 scale. The inner disc stayed within 0.02 levels of its previous mean. Added light peaked on snow, mist and flowers at 17.3, 17.5 and 18.65 s. The clip uses seconds 15.5–25.5 of the generated fixture. Decoded all 200 H.264 frames and AAC audio.
- Checked the revealed pose on Low in fullscreen at 390 × 844, 1152 × 360 and 960 × 540. In a separate local player check, draw calls were temporarily skipped until 18.5 s. The opening crossed 1% at 16.26 s and reached 99%, then closed early when software rendering slowed. Reduced motion cleared the halo and wave and two canvas frames matched byte for byte. No shader errors. The owner reported the earlier recording pause was confined to the video or a switch away from the app.
- Passed all 88 test files, including 39 focused tests, typecheck, lint and production build. Existing bundle size and THREE.Clock warnings remain. Next is owner review with permitted music on the target GPU. Uninterrupted real-time playback, native sharing and physical devices remain unverified here. No commit or push.

## Lavender Peaks · Movement after the drop — OWNER REVIEW PENDING — 2026-12-17

- [13-second comparison with generated music](evidence/lavender-peaks/windflower-ridge/live/night/post-drop.mp4). Left shows `bfbf920`. Right shows the new response. Updated `LavenderPeaksScene.tsx`, Windflower response, motion, shaders and tests, Options help and README. As the moon opens, wind and clouds accelerate, mist rolls through the passes, the aurora billows and fireflies rise together. A slow camera push keeps the moon fixed. Bass hits travel through the meadow. Shared audio, drop detection and lighting timing are unchanged.
- Matched replay in Playwright with headless Chromium on Linux using software WebGL, Standard, 960 × 540 per side. Extended the [night fixture](evidence/lavender-peaks/windflower-ridge/live/night/night.mjs) to 16 bars and 42 seconds. Fed spectra from the generated WAV through the shared analysis and scene responses at 60 Hz. Replayed the resulting uniforms in both builds at 20 frames per second for seconds 14–27. All 42 frames before the opening matched byte for byte. Light and accent values matched across all 2,520 analysis samples. From 18–25 s the wave peaked once for each of 12 kicks. Median frame difference half a second apart rose from 2.15 to 9.55 in the valley and 4.02 to 9.05 in the clouds, measured as mean absolute grayscale change on a 0–255 scale. The moon centre stayed at zero difference. Decoded all 260 frames and AAC audio.
- Full real-time verification remains open. The unmodified baseline ran at about four frames per second and missed the drop. In a separate muted player check, temporarily skipping draw calls through 18.5 s allowed the opening to cross 1% at 16.26 s and reach 99%. It closed early as software rendering slowed. Reduced motion cleared the new controls and two canvas frames matched byte for byte. Checked the revealed pose in Low at 390 × 844 and 1152 × 360 fullscreen and 960 × 540 windowed via controlled replay. No shader errors.
- Passed all 88 test files, typecheck, lint, build, local links and whitespace checks. Existing bundle and THREE.Clock warnings remain. Next is owner review with permitted music on the target GPU. Physical devices and native sharing were not tested. No commit or push.

## Lavender Peaks · Highlights on the sun pulse — OWNER REVIEW PENDING — 2026-12-16

- Committed the earlier Lavender work locally as `d75e8f1` at the owner’s request. The separate Nocturne sign change in `NeonAds.tsx` remains uncommitted.
- Updated `response.ts`, `windflowerResponse.ts`, `windflowerShaders.ts`, `LavenderPeaksScene.tsx`, the Lavender and Windflower response tests, Options help and README. Lavender now computes the Redline sun pulse: 75% smoothed bass body with 0.18 s rise and 0.65 s fall, plus 25% low-hit attack. Valley snow and petal edges light only on this pulse. Removed light from treble sparkle, high-mid groups and low-mid waves. These still bend the flowers, and treble still lifts the fireflies. Sub-bass distance glow, moon timing, mist and camera drift are unchanged.
- A new test plays rapid kicks, held bass, hats and mids through the shared analysis at 30, 60 and 120 Hz. The Lavender pulse matched Redline’s `sunPulse` within 1e-8 on every frame and released to zero under reduced motion.
- Played the generated night track in muted headless Brave on Linux via Playwright on production builds at 1280 × 720 on Standard, before (`d75e8f1`) and after. Temporary instrumentation sampled lighting uniforms each frame. With the meadow lit from 17.23 s to 25.4 s across 13 kicks, before showed 26 distinct highlight peaks, 13 between kicks, excluding the uncaptured low-mid wave. After showed 13 peaks, all within 0.3 s of a kick. Petal highlight peak was 0.48 versus 0.53 before. No browser errors. The screenshot showed the same composition.
- Passed 520 tests with the two known voice misses, typecheck, lint and build. Existing bundle size warning remains. Next is owner review with permitted music. Low, mobile, physical devices and performance were not retested. No commit or push.

## Lavender Peaks · Atmospheric motion — OWNER REVIEW PENDING — 2026-12-16

- Updated `LavenderPeaksScene.tsx`, `windflowerGeometry.ts` and `windflowerShaders.ts`. Added `windflowerMotion.ts` and expanded the Windflower tests. Wind moves up the slope in broader waves, fireflies lift in small groups, mist rolls between ridges and cloud detail continues traveling during the reveal. Slow camera drift adds more movement to nearby flowers than to distant peaks. The existing midrange envelope controls the curtain’s speed. The Blender artwork, band assignments and moon timing are unchanged.
- Playwright in muted headless Brave on Linux, production build at 1280 × 720 on Standard. Inspected idle motion and the generated 42-second night fixture through 38 seconds. The first browser closed during the return. After softening the mist and refining cloud travel, the repeat run completed without browser errors. The opening crossed 1% at 16.26 s, reached 99% at 18.37 s and closed at 36.27 s. All 1,114 covered samples out of 2,297 total had zero music-driven lighting and firefly lift.
- Checked Low, fullscreen, portrait (390 × 844), ultrawide (1920 × 540) and playback through a switch to Bloom and back. Reduced motion held the animation inputs fixed. Two frames 750 ms apart differed by one color step at four pixels. A separate 960 × 540 shader check forced the start, end and crossfade boundaries. Mean absolute channel differences stayed below 0.01 on a 0–255 scale.
- Passed all 88 test files, typecheck, lint, build, local links and whitespace. Existing bundle size and THREE.Clock warnings remain. Next is owner review at rest and with permitted music. Native sharing, physical devices and hardware performance were not tested. No commit or push.

## Lavender Peaks · Enchanted Lavender live in ECHO — OWNER REVIEW PENDING — 2026-12-16

- [Live moonlit view](images/enchanted-lavender.jpg) · [Blender source](evidence/lavender-peaks/windflower-ridge/enchanted/enchanted-lavender.blend) · Exporter (`scripts/lavender-export.py`, in Git at `f68263b`). Updated the Windflower textures and plant data, Lavender Peaks renderer, geometry, shaders, response names, tests, chooser help and README. The sky and mist drift, the lavender bends in waves and 12 amber fireflies rise on treble in moonlight. The Blender study and its render retained their checksums.
- Played the [generated night track](evidence/lavender-peaks/windflower-ridge/live/night/night.mjs) extended to 16 bars and 42 seconds in muted headless Brave on Linux using Playwright and the production build. At 1280 × 720 on Standard the opening crossed 1% at 16.24 s, reached 99% at 18.37 s and closed by 36.27 s. Across 2,297 samples, all 1,114 with the moon covered had zero valley light, meadow light, bass accents and treble lift.
- Checked fullscreen and Low at 390 × 844, 1920 × 540 and 1280 × 720. The moon fits all three crops. The widest crop shows less foreground. Reduced motion zeroed the response. Two frames 750 ms apart differed by one color step at three pixels. Switching to Bloom and back retained playback. No browser errors.
- Passed all 87 test files, typecheck, lint, build, local links and whitespace. Existing bundle size and THREE.Clock warnings remain. The local preview has the generated track loaded for owner review. Real music, physical devices, native sharing and performance remain unverified. No commit or push.

## Lavender Peaks · Enchanted Lavender Blender still — OWNER REVIEW PENDING — 2026-12-16

- [1920 × 1080 render](evidence/lavender-peaks/windflower-ridge/enchanted/enchanted-lavender.png) · [Editable Blender scene](evidence/lavender-peaks/windflower-ridge/enchanted/enchanted-lavender.blend) · Generator (`scripts/lavender-enchanted.py`, in Git at `f68263b`) · [Concept B](../references/lavender-peaks/night/concepts/b-enchanted-lavender.png).
- Built the fully revealed moonlit view from the Windflower Ridge dawn study. Added lavender crowns, distant flower clusters, amber fireflies, stars and a smaller textured moon. The sky, aurora, mist and hillside light are painted into mesh colors. Compared the render with B and refined the cloud edges, snow, flower shapes and foreground highlights. The mountain silhouettes follow Windflower Ridge.
- Blender 5.3.0 reopened the separate file with auto-run disabled and no external assets. All 26 meshes validated. The 36 mm camera and coordinates of 21 reused meshes matched the dawn source. Cycles CPU produced a pixel-identical second render. Background Vulkan and shader cache warnings did not prevent rendering. Checksums of all three original Blender files matched. Local link and whitespace checks passed.
- Next is owner review of this static composition. No animation, music integration, app edits or browser checks in this task. The prior worktree changes remain in place. No commit or push.

## Lavender Peaks · Three night concepts — B SELECTED — 2026-12-16

- Generated [A · Cinematic Moonlight](../references/lavender-peaks/night/concepts/a-cinematic-moonlight.png), [B · Enchanted Lavender](../references/lavender-peaks/night/concepts/b-enchanted-lavender.png) and [C · Celestial Valley](../references/lavender-peaks/night/concepts/c-celestial-valley.png) with OpenAI image generation from the [live night view](images/lavender-peaks-night.jpg). All three show the revealed moon. The framing and terrain vary slightly between paintings.
- Visually inspected each still and verified three 1672 × 941 PNGs. No changes to Blender or the live app. Motion and audio checks are outside this concept comparison.
- The owner selected **B · Enchanted Lavender**. Local links and whitespace passed. Proposed next step, pending approval, is a separate Blender still of the moonlit meadow using the existing Windflower Ridge terrain.

## Lavender Peaks · Longer moon hold — OWNER REVIEW PENDING — 2026-12-16

- Updated `moonlight.ts` and `tests/lavenderMoonlight.test.ts`. A confirmed drop starts or renews a 15-second hold. Short musical rests no longer cancel it. The cloud banks ease shut over five seconds. Pause and sustained silence still release the light early.
- Checked the production build with Playwright in muted headless Brave at 1280 × 720 on Standard. Extended the generated night track to 16 bars. Across 2,357 samples, the opening first exceeded 1% at 16.26 s, stayed above 99% from 18.76 to 31.26 s, crossed halfway on return at 33.77 s and reached zero at 36.27 s. Valley and meadow light stayed off after closure. No browser errors.
- Passed timing tests at 30, 60 and 120 Hz, all 87 test files, lint, typecheck, production build and whitespace. Existing bundle and THREE.Clock warnings remain. Next is owner review with permitted music. Low and mobile were not retested. No commit or push.

## Lavender Peaks · Moon-only landscape lighting — OWNER REVIEW PENDING — 2026-12-16

- Updated `moonlight.ts`, `LavenderPeaksScene.tsx`, `windflowerShaders.ts`, moonlight tests, Options help and README. The clouds retain their build-up glow. The valley, flowers and reactive pollen now light up only with the visible moon. Mist, breeze, flower motion and ambient pollen continue in darkness. Moon timing is unchanged.
- [Playwright measurements](evidence/lavender-peaks/windflower-ridge/live/night/bands/visibility.json) in muted headless Brave on Standard. Landscape lighting stayed at zero in all 857 isolated tone samples and 1,265 closed-moon samples during generated music. The opening exceeded 1% at 16.28 s. Inspected the hidden and revealed views. Reduced motion kept all measured controls at zero. No browser errors.
- Passed all 87 test files, typecheck, lint, build and local link checks. Existing bundle and THREE.Clock warnings remain. Next is owner review with permitted music. Low, physical devices and native capture were not retested for this change. No commit or push.

## Lavender Peaks · Bass lighting and lavender waves — OWNER REVIEW PENDING — 2026-12-16

- Updated `windflowerResponse.ts`, `LavenderPeaksScene.tsx`, `windflowerShaders.ts`, the response tests, Options help and README. Sub-bass and bass light the terrain. Low mids drive the traveling wave, high mids brighten and bend flower clusters, and treble lights petal tips and pollen. Preserved the moon trigger, ambient breeze and parallax. No shared audio or Redline changes.
- [Bass at 145 Hz](evidence/lavender-peaks/windflower-ridge/live/night/bands/bass.png) · [Low mids at 450 Hz](evidence/lavender-peaks/windflower-ridge/live/night/bands/low-mids.png) · [Browser measurements](evidence/lavender-peaks/windflower-ridge/live/night/bands/checks.json). Fixed an initial plant shader compile error and reran the production checks in muted headless Brave. Verified six generated tones on Standard and Low. On the generated track, the opening stayed at zero before bass at 15.6 s, exceeded 1% at 16.29 s and peaked at 99.94%. Reduced motion kept all measured controls at zero across 725 samples. Screenshot differences were at most one color level.
- Passed all 87 test files, typecheck, lint and production build. No browser errors on the final run. Existing bundle and THREE.Clock warnings remain. Next is owner review with permitted music. Long-run stability, native capture and mobile hardware were not retested. Earlier Nocturne and stability changes remain separate and uncommitted.

## Nocturne · BIDU and LAIN SOFTWORKS — 2026-12-16

- Updated the stroke lettering in `NeonAds.tsx`. BIDU runs vertically on the right. LAIN sits above SOFTWORKS beneath the planet on the left. Kept the colors, motion, sign locations and camera unchanged.
- Passed typecheck, lint, all 87 test files and production build. Checked the local build in headless Brave with Playwright. Both labels fit at 1600 × 900. The existing 390 × 844 portrait crop excludes both signs. No browser errors. Existing bundle and THREE.Clock warnings remain. Owner review pending.

## Lavender Peaks · Night playback and fullscreen check — 2026-12-16

- Tested the production build at `e1a3136` with Playwright in muted headless Brave on a GTX 1660 SUPER. [Measurements and controls](evidence/lavender-peaks/windflower-ridge/live/night/stability.json) cover 145 seconds on Standard and 87 seconds on Low with mouse sweeps. Both runs used repeated copies of the [generated track](evidence/lavender-peaks/windflower-ridge/live/night/night.mjs) in the local player.
- All 48 fullscreen changes via the button and F showed or hid the menu as expected. The player kept the same source and running audio context, with no stalls, seeks or pauses before the end. The moon stayed concealed through all eight build-ups. The opening first crossed 1% at 16.24–16.34 seconds on the media clock, 0.64–0.74 seconds after the bass entered, and peaked above 99% every time.
- No abrupt meadow loss detected in 8,618 Standard and 5,192 Low canvas samples. The initial 25% threshold missed some grass-only losses in separate controls. At 10%, the check detected all 12 deliberate losses of lavender, grass or the whole meadow. Detail and violet pixel counts fell by at most 2.27% between consecutive samples in normal playback. Sampling gaps reached 101 ms, so a brief dropout could still be missed. The earlier intermittent flicker report remains open.
- Passed all 87 test files, typecheck, lint and production build. No browser errors. Existing bundle size and THREE.Clock warnings remain. Only this checkpoint and the measurements changed. Next is owner review of the lighting and timing with permitted music, audible playback and native Escape in the usual browser. No mobile hardware or native sharing check.

## Fullscreen mode — 2026-12-16

- At the owner's request, added a Fullscreen button to the toolbar and an F shortcut. Fullscreen covers the landscape and hides the whole menu, including the audio status and the player. Escape or F returns to the normal view. Playback continues. Loading and graphics-recovery notices stay visible. F is ignored while typing in a field or the landscape select. Edited `App.tsx`, `AudioControls.tsx` and `index.css`. The unused `FullscreenControls.tsx` is unchanged.
- Passed typecheck, lint, all tests (512 passed, 2 todo) and production build. In headless Playwright, the button and F entered and left fullscreen, and the menu was hidden only while fullscreen. Checked the toolbar at desktop width and at 390 px. No console errors. Not checked in a headed browser or on mobile hardware. iPhone Safari does not offer element fullscreen, so the button is hidden there.

## Lavender Peaks · Live night scene — OWNER REVIEW PENDING — 2026-12-16

- [20-second preview with generated music](evidence/lavender-peaks/windflower-ridge/live/night/night.mp4) · [Quiet](evidence/lavender-peaks/windflower-ridge/live/night/standard-rest.jpg) · [Build-up](evidence/lavender-peaks/windflower-ridge/live/night/standard-build.jpg) · [Drop](images/lavender-peaks-night.jpg) · [Low portrait](evidence/lavender-peaks/windflower-ridge/live/night/low-drop.jpg) · [Measurements](evidence/lavender-peaks/windflower-ridge/live/night/checks.json)
- Committed the approved concept comparison locally as `c125497`. Replaced dawn in the single Lavender Peaks entry. Updated the scene, CSS, response, Windflower shaders and framing, help, README and tests. Added `moonlight.ts`. The app still uses the Blender terrain and plants, mouse parallax, gusts, mist and pollen. No new runtime assets or dependencies. The Blender study and shared audio code are unchanged.
- Playwright in muted headless Brave on a GTX 1660 SUPER, production build. In the [generated track](evidence/lavender-peaks/windflower-ridge/live/night/night.mjs), bass starts at 15.6 s. The opening stayed at zero throughout the build, first exceeded 0.01 at 16.46 s on Standard, and peaked at 0.999. Low portrait showed the full moon. Fixed a hard cut on pause and verified a gradual return on Low. Reduced-motion build and drop screenshots matched byte for byte. No browser errors. Also checked full-reveal framing at 32:9 using controlled shader values.
- Passed all 87 test files, typecheck, lint, build, local links and whitespace. Decoded 600 H.264 frames and AAC audio and inspected sample frames. The clip pairs the app canvas with seconds 7–27 of the generated track. Existing main bundle and THREE.Clock warnings remain.
- Owner review of the lighting and drop timing with real music is next. Native tab sharing, sustained performance, mobile hardware and long-run meadow stability remain unverified. Implementation uncommitted. No push.

## Lavender Peaks · Night comparison — OWNER APPROVED — 2026-12-16

| Quiet | Build-up | Drop |
| --- | --- | --- |
| ![Indigo clouds conceal the moon above the misty valley](../references/lavender-peaks/night/01-quiet.png) | ![Silver light traces the cloud edges while the lavender stays in shadow](../references/lavender-peaks/night/02-build-up.png) | ![The full moon lights the ridges and meadow](../references/lavender-peaks/night/03-drop.png) |

- Used OpenAI image generation to make the first two stills from the existing drop painting. The main peaks, right-hand firs and meadow slope hold their framing. The build-up concentrates the light in the clouds and mist. The full moon and broad silver highlights on the grass appear only at the drop.
- Inspected all three PNGs. Quiet and build-up are 1671 × 941, and the unchanged drop is 1672 × 941. Fine details vary between paintings. These are concept references only. No changes to the live dawn scene or Blender. App, motion and audio checks were outside this comparison.
- Local link and whitespace checks passed. Owner approved the three views for implementation with the moon fully concealed through the build-up.

## Lavender Peaks · Night direction selected — 2026-12-16

- The owner chose a single nighttime landscape to replace dawn. Recorded the palette, moon, pollen and drop reveal in [Decisions](DECISIONS.md#2026-12-16--lavender-peaks-night-direction). Reviewed the [existing composition](evidence/lavender-peaks/windflower-ridge/windflower-dawn.png). The app still shows dawn and the earlier music and parallax work is intact.
- Proposed next step is to compare quiet, build-up and drop at the same camera angle before implementation. Whitespace and local link checks passed. No code or Blender changes.

## Lavender Peaks · Stronger landscape response — OWNER REVIEW PENDING — 2026-12-16

- Owner found the scenery response weak and approved tuning the gusts, mist and pollen. [Before and after](evidence/lavender-peaks/windflower-ridge/live/tuning/comparison.mp4), [full preview](evidence/lavender-peaks/windflower-ridge/live/tuning/lavender-peaks.mp4) and [measurements](evidence/lavender-peaks/windflower-ridge/live/tuning/tuning.json). Both videos use the same generated music as the earlier check.
- Updated `windflowerResponse.ts`, `LavenderPeaksScene.tsx`, `windflowerShaders.ts` and `tests/windflowerResponse.test.ts`. Bass travels across the meadow in 400 ms. Mist rises farther and clears faster. Treble lifts brighter pollen. The sun, camera, parallax, ambient timing, graphics submission and shared audio code are preserved.
- Peak controls in the generated beat section changed from 0.49 to 0.81 for wind, 0.20 to 0.43 for mist and 0.21 to 0.47 for pollen. The resting frames at the same breeze phase differed by at most one color level. Passed all 86 test files, lint, typecheck, production build, local links and whitespace. Verified Low shader delivery, pause and reduced motion in Playwright. Both H.264 previews decoded. Existing bundle and THREE.Clock warnings remain.
- Stability follow-up remains open. In one of 649 canvas frames in the first tuned OpenGL run, the lavender briefly vanished while grass remained. The repeat OpenGL run (649 frames) and Vulkan run (633) had no flagged frames. No change to the graphics workaround in this tuning pass. Next step is owner review with real music in the usual browser. No commit or push.

## Lavender Peaks · Meadow stability — BROWSER CHECKS PASSED, OWNER REVIEW PENDING — 2026-12-16

- Reproduced intermittent loss of the foreground plants in headless Brave on the GTX 1660 SUPER, including at rest. Added one WebGL `flush()` in `LavenderPeaksScene.tsx` after the final pollen draw. Kept antialiasing, depth, geometry, mouse and music behavior. The underlying driver or browser cause is unconfirmed.
- [Stability measurements](evidence/lavender-peaks/windflower-ridge/live/meadow-stability.json). In matched OpenGL mouse sweeps the near-blank foreground count fell from 27 of 256 frames to 0 of 255. Across six post-change runs, all 1,754 decoded canvas frames retained meadow detail. Included a full generated track, Low, reduced motion at rest, Vulkan and the browser default. Inspected sample frames. A separate diagnostic read before submission caught 11 misses in 1,255 samples. After submission all 1,258 samples retained detail through quality changes and a scene round trip.
- Passed lint, typecheck, all 86 test files, production build, whitespace and local link checks. Existing bundle warning remains. Short headless runs do not establish sustained performance or stability on other devices. No real songs, native tab capture or owner session tested. Next step is owner review with music in the usual browser. No commit or push.

## Lavender Peaks · Windflower Ridge music and mouse response — OWNER REVIEW PENDING — 2026-12-16

- [21-second preview with mouse movement and generated music](evidence/lavender-peaks/windflower-ridge/live/windflower-response.mp4) and [browser measurements](evidence/lavender-peaks/windflower-ridge/live/windflower-response.json). Bass drives meadow gusts, mids lift mist and highs lift and brighten pollen. Added gentle mouse parallax around the original view. Sun and corona behavior, audio engine and Blender study are unchanged.
- Updated `LavenderPeaksScene.tsx`, `windflowerShaders.ts`, the scene help and README. Added `windflowerResponse.ts` and tests. Standard keeps 170 pollen points. Low adds a draw for 64 points that fade in with treble. No new runtime assets or dependencies.
- Passed typecheck, lint, all 86 test files and production build. Playwright in muted Brave with temporary production probes verified generated 85, 850 and 7500 Hz groups, isolated pixel changes, release and reduced motion. The low-level hi-hats in the generated music pass raised pollen to 0.215 after tuning, up from 0.066. Checked mouse movement, recentering on blur and leave, touch input, reduced motion, 1280 × 720 Standard and 390 × 844 Low portrait framing. Existing bundle and THREE.Clock warnings remain.
- Open issue on this GTX 1660 SUPER with forced OpenGL in headless Brave. Meadow detail intermittently disappears, including in the earlier sun-only video. A direct pixel check also caught a missing meadow with all four plant draws submitted. Cause unknown. The final Vulkan run retained foreground detail across 1,390 browser samples and all 630 decoded preview frames. Diagnostic readback produced GPU stall warnings. No backend override in the app. No native performance, real-song, tab capture or hardware mobile conclusions.
- Next step is owner review in the usual browser, including meadow stability. No commit or push.

## Lavender Peaks · Generated music review — 2026-12-16

- [21-second preview](evidence/lavender-peaks/windflower-ridge/live/music-review.mp4) and [measurements](evidence/lavender-peaks/windflower-ridge/live/music-review.json). Played an [original generated track](evidence/lavender-peaks/windflower-ridge/live/dawn.mjs) through the local player in a temporary production build. Playwright sampled the shader values in muted Brave at 1280 × 720 on Standard. The preview uses a second canvas pass aligned with the generated WAV. FFmpeg decoded all 630 frames and the audio. Inspected sample frames.
- Each of the 16 kicks starting at 6 seconds had a low accent and a peak radius 7.2–8.2% above rest. The opening keys peaked below 0.05% expansion. The pulse and corona reached zero in the final silence and by 2.4 seconds after pausing during the beat. The meadow breeze continued.
- All 11 Lavender and Windflower test files passed. No browser errors. Existing bundle size and THREE.Clock warnings remain. No app or Blender changes. Owner review of the timing and listening with real music remain open.

## Nocturne · Moon — 2026-12-16

- At the owner's request, added a still, pale lavender moon in the sky gap between the left and centre substations (`nocturne/Moon.tsx`, mounted before `Skyline` in `NocturneScene.tsx`). It is a camera-facing shader disc with soft maria, a few craters, limb darkening and a faint violet halo. It sits about 330 m from the camera, inside the far plane and behind the towers. It has no audio response and no motion. It is not in the glow pass.
- Shader edits need a page reload in the dev server; hot reload swaps the text without recompiling.
- Passed typecheck and lint. Tests ran with only the known VC01/VC01b misses failing. Checked in Playwright screenshots at 1600×900. Not checked on narrow or portrait screens, where the towers move inward, or on Low quality. Owner visual review pending.

## Signature · Route map only — 2026-12-16

- At the owner's request, Starsector's handwritten signature on the right-hand display is gone. "by jonee" now sits in the route map's lower-left corner, in the map's own label font (600 monospace, muted blue-grey `#98bed3`). It is 0.95× the destination label size, which the owner asked to be a bit bigger. Wide screens only, like the binnacle map. `labelSize` is shared with `drawRoute` in `starsector/hud.ts`.
- At the owner's request, also removed Nocturne's neon tag: deleted `nocturne/Signature.tsx` and the now-unused `src/scenes/signature.ts`, and unmounted it from `NocturneScene.tsx`.
- Passed typecheck and lint. Tests ran with only the known VC01/VC01b misses failing. Checked the route map in a Playwright screenshot at 1600×900. Nocturne not rechecked in the browser after the removal.

## Nocturne and Starsector · Owner signature — 2026-12-16

- At the owner's request, both scenes now carry a small violet "jonee" signature with an underline flourish. The stroke shapes live in `src/scenes/signature.ts`. Neither signature reacts to audio.
- Nocturne: a neon tag below the ORBIT ad on the left wall, drawn by a shader in `nocturne/Signature.tsx` and mounted in `NocturneScene.tsx`. It has a light hum that stops when reduced motion is on.
- Starsector: drawn by the HUD in `starsector/hud.ts`, in the lower corner of the right-hand dashboard display. It follows the binnacle's look offset. It is hidden on narrow screens, where the console is covered.
- Passed typecheck and lint. Tests ran with only the two known VC01/VC01b voice misses failing. Checked both placements and legibility in Playwright screenshots of the dev server at 1600×900. Production build not run. Owner approved by asking for the commit.

## Lavender Peaks · Blender playback check — 2026-12-16

- Reopened [Windflower Ridge](evidence/lavender-peaks/windflower-ridge/windflower-wind.blend) in Blender 5.3.0 and inspected the 36 mm camera in Material Preview. Left the eight-second loop at frame 1. All 33 drivers varied across ten sampled frames and returned to their starting values at frame 193 within 1.3 × 10⁻¹⁵.
- The older Blender add-on protocol worked for this check. No scene or app files changed. Playback speed and music response were not tested. The suggested next step remains an in-app sun response review with permitted music.

## Lavender Peaks · Live dawn scene and restored sun — OWNER APPROVED — 2026-12-15

- Committed the preceding Blender motion study locally as `a27b989`. The live version replaces the existing Lavender Peaks renderer. Removed the temporary second menu entry after owner clarification. Restored the original corona and bass pulse at the owner's request. The wind, mist, pollen and cirrus remain ambient. The older scrolling terrain and ridge traces are retired.
- Updated `LavenderPeaksScene.tsx`, its CSS, Options help, README and screenshot. Added `windflowerGeometry.ts`, `windflowerShaders.ts` and `scripts/lavender-export.py`. The five local assets in `public/models/windflower/` total 1,441,184 bytes, loaded on first selection. Added asset and crop tests and updated the corona test to check the active shader.
- Passed typecheck, lint, all 85 test files, production build and whitespace. Vite reports the existing large main bundle. Context7 returned current Three.js and Blender docs, checked against installed Three.js 0.186.0 and Blender 5.3.0.
- Playwright production check in headless Brave on a GTX 1660 SUPER. Six choices with one Lavender Peaks, no page errors. Standard 1920 × 1080 and Low 1440 × 810 both averaged 60 fps over 2.5 seconds. The existing THREE.Clock warning remains. Software rendering was much slower. Kept the frame loop active after a demand-rendered return missed the plants. Repeated scene switches now retain the meadow and the selected local fixture. Reduced motion freezes wind and disables pulsing. Static comparison varied by at most one channel level.
- The short generated 60 Hz pulses gave a subtle response. A stronger synthetic kick raised the sun pulse to 0.354 (about 8.5% radius increase) and the corona envelope to 0.881. Both returned to zero on pause. [At rest](images/lavender-peaks.jpg), [bass hit](evidence/lavender-peaks/windflower-ridge/live/bass.png), [portrait](evidence/lavender-peaks/windflower-ridge/live/portrait.png), [browser measurements](evidence/lavender-peaks/windflower-ridge/live/checks.json).
- Owner approved the live version for local commit. Real songs, tab sharing, long sessions and physical mobile hardware were not tested. The next suggested check is to review the sun response with music.

## Lavender Peaks · Morning breeze — PROCEED TO LIVE STUDY — 2026-12-15

- Committed the approved dawn study as `a533c67`. The motion script (`scripts/lavender-wind.py`, in Git at `f68263b`) reads that file and saves a separate [animated Blender scene](evidence/lavender-peaks/windflower-ridge/windflower-wind.blend). The [silent preview](evidence/lavender-peaks/windflower-ridge/windflower-wind.mp4) shows wind crossing the meadow, pollen lifting, high clouds moving and mist drifting between ridges. The camera, sun and terrain stay fixed.
- Blender 5.3.0 reopened the scene with auto-run disabled. All 33 drivers passed. Sampled every 12 frames through frame 193 and checked that the roots of all 15,372 plants stayed fixed. The simplified mist drivers matched the original preview values on all 193 frames. Rendered frames 1 and 193 were pixel-identical.
- FFmpeg decoded all 192 frames of the 1280 × 720 H.264 preview at 24 fps. Increased encoding quality after the initial export showed excess change at the join. The final average absolute luma change across the join was 1.55, within the ordinary frame range of 1.25–1.59. Inspected sample frames. File links and whitespace passed.
- Owner requested proceeding to a live ECHO version. Motion in this Blender study is independent of audio. No app changes or real-time browser, performance or music checks in this step.

## Lavender Peaks · Windflower Ridge at dawn — OWNER APPROVED — 2026-12-15

- The Blender script (`scripts/lavender-blockout.py`, in Git at `f68263b`) now creates a separate [dawn study](evidence/lavender-peaks/windflower-ridge/windflower-dawn.blend) and [1920 × 1080 still](evidence/lavender-peaks/windflower-ridge/windflower-dawn.png). Refined the snowy mountain faces, sunlit fog, cirrus, fir branches and meadow. Added yarrow, pollen and subtle surface grain. The original blockout files are unchanged. Its generator is available at `9f81f8f`.
- Blender 5.3.0 passed mesh validation for all 23 meshes. Reopened the file without external assets and rendered identical pixels. Compared camera settings, sun and meadow geometry and the three fir trunks against the approved blockout. All matched. Reviewed the still against concept C and the blockout. Whitespace and file links checked.
- This is a static Blender study with painted lighting. No application changes or browser, motion, audio or runtime performance checks. The owner approved proceeding to the separate ambient motion study.

## Lavender Peaks · Windflower Ridge blockout — OWNER APPROVED — 2026-12-15

- Built the approved standalone study with the Blender script (`scripts/lavender-blockout.py`, in Git at `f68263b`). The [editable scene](evidence/lavender-peaks/windflower-ridge/windflower.blend) and [1920 × 1080 render](evidence/lavender-peaks/windflower-ridge/windflower.png) use a level camera, seven ridges, a low sun, meadow and three foreground firs. Light and mist are painted into the mesh colors for this static composition.
- Passed in Blender 5.3.0. All 21 meshes validated. The saved file reopened without external assets and rendered identical pixels. Reviewed the framing against C. Foreground plants and alpine shading are simplified. No application or audio changes. Browser, motion and performance checks were outside this study.
- Owner reviewed the composition and said “looks really good”. Preserve the framing for the proposed static art pass. That next task awaits approval.

## Lavender Peaks redesign concepts — OWNER SELECTED C — 2026-12-15

- Generated three stills with OpenAI image generation for visual planning only. [A · Sea of Clouds](../references/lavender-peaks/a-sea-of-clouds.png), [B · Sunlit Pass](../references/lavender-peaks/b-sunlit-pass.png) and [C · Windflower Ridge](../references/lavender-peaks/c-windflower-ridge.png).
- Inspected all three and verified the PNG dimensions at 1672 × 941. The owner selected C, Windflower Ridge. Recorded the choice in DECISIONS.md. No runtime changes or app checks. Proposed next step is a standalone Blender blockout for composition review.

## README refresh — COMMITTED — 2026-12-15

- Owner request: README reflects the current project. Added Starsector and Redline. Rewrote Nocturne (3.0 crossing), Bloom (song shape) and Crimson (stars and constellations) to match the in-app help. Fixed the Lavender Peaks ridge order (treble far, bass near). Added the High quality option and the per-landscape options, plus Blender, `npm run fixture`, the dev audio lab and the new folders. The owner's removal of the tagline is kept.
- No new screenshots: Starsector and Redline have text only, and docs/images/nocturne.jpg predates Nocturne 3.0.
- Checks: doc links (0 missing) and whitespace passed. Documentation only.

## Redline plate — DONE, UNCOMMITTED — 2026-12-15

- Owner request: the car's number plate reads JONEE instead of REDLINE (`src/scenes/redline/Car.tsx`). Letters are now drawn from `#` patterns; N is four cells wide so its diagonal reads.
- Checks: typecheck, lint and `npm test` passed (499 pass, 0 fail, 2 known todo). Browser screenshot at 1440×900 shows JONEE legible on the plate at rest. Not checked in motion or on Low quality.

## Encore SG01 — Red panda singer — SCRAPPED — 2026-12-15

- Owner scrapped the scene after two rounds of rough Blender versions (head-and-shoulders, then chibi). Script and renders deleted; no app code had changed. The owner has a different scene idea.

## VC01b — Voice estimate under a trap beat — AWAITING OWNER REVIEW — 2026-12-14

- Owner review of VC01 on a trap song (shared tab): "it rises with the singer alone, sometimes picks up with instrumentals alone, during agitated parts it barely picks up."
- Analysis of the owner's screen recording (frames and audio, local only; nothing kept in the repo), with an offline replay of the detector that reproduced the panel:
  - The intro is a rhythmic synth that read as voice 0.4–0.7.
  - In the drop, a loud 808 and hi-hats took the pitch track, so the centred rap read about 0.05.
  - The lab showed "not stereo" although the song is stereo (side about −16 dB). A stereo file does enable the centre cue, so the tab most likely arrived as mono.
- Changes in src/audio/music/voice.ts:
  - **Vocal band.** Pitch salience, lead level and centre now use only harmonics in 250 Hz–5 kHz, so 808s and bass no longer take the pitch track.
  - **Valley peakiness.** Peaks are measured against their nearest valleys (±70 Hz), not a local mean. Low voices' closely spaced harmonics no longer average into each other. Rap alone: clarity 5.3 → 11.6 dB, pitch correct 28% → 80%.
  - **Bounded vowel cue.** A count of formant peaks with at least 6 dB prominence: 1–3 counts as a vowel, 4 half, 5 or more none. This replaces the open-ended rise sum that read 50–100 dB on dense mixes.
  - **Syllable rhythm.** Measured whenever there is a weak harmonic lead (clarity ≥ 0.2), over 3–10 Hz (rap and fast speech), instead of 3–8 Hz.
  - **Held clarity.** The voice score is gated by clarity held for 0.3 s, so consonant gaps between syllables don't drop it.
- Lab:
  - The Vowel row shows formant peaks.
  - The Centre row shows the capture track's channel count.
  - Two new generated fixtures: voice-rap-808 (speech-like rap at about 7.6 syllables/s over a saturated 808 with glides, 16th hats with rolls, and a clap) and voice-trap-beat (the beat alone).
- Results (tests at 48 kHz/2048 → browser at 96 kHz/4096). Targets were set before measuring:

  | Fixture | Before | After (tests / browser) | Target | Status |
  |---|---|---|---|---|
  | rap over 808 | 0.00 | 0.34 / 0.32 | ≥ 0.4 | **known miss**, `todo` |
  | sung over band | 0.20 | 0.43 / 0.39 | ≥ 0.45 | **known miss**, `todo` |
  | trap beat alone | 0.00 | 0.04 / 0.04 | ≤ 0.2 | pass |
  | solo sung | 0.66 | 0.73 / 0.66 | ≥ 0.6 | pass |
  | pad | 0.07 | 0.20 / 0.19 | ≤ 0.2, p90 ≤ 0.35 | **regression**: passes at the limit (p90 0.346); its detuned chorus beating now reads as syllable rhythm |
  | drums | 0.00 | 0.01 | ≤ 0.2 | pass |
  | piano | 0.03 | 0.04 | ≤ 0.2 | pass |
  | saw lead | 0.06 | 0.06 | not asserted | unchanged |

  - Solo pitch: 99.5% of frames within a quarter semitone. Melody lag: 42 ms.
- Not done or not verified:
  - The owner's song after these changes (needs a new listening pass).
  - Whether Chrome tab capture really delivers mono; the panel now shows it.
  - The intro-synth false positive has no generated fixture.
- Checks:
  - typecheck and lint passed;
  - 494 tests passed, plus 2 todo (the known misses);
  - build passed;
  - `node scripts/verify-voice-lab.ts` passed with 8 fixtures;
  - whitespace and doc links passed.
- Evidence: [browser values](evidence/vc01/browser-voice.json).
- Owner listening pass on the same trap song: "it captures the singing much better now." Owner then reported the lab showed "capture channels 1" for the shared YouTube tab: tab audio arrives mono, so the centre cue only helps local stereo files.
- Next: owner approval to commit VC01 + VC01b; the character/scene step is not approved.

## VC01 — Voice estimate prototype (audio lab) — AWAITING OWNER REVIEW — 2026-12-14

- Goal: find out whether code alone can tell "a voice is singing" and give a melody envelope for a future singing character. This is lab only; no scene or production contract changes.
- src/audio/music/voice.ts reads the analyser spectrum the app already computes. It outputs `voice` (0–1 confidence), `melody` (lead harmonic envelope), `pitchHz` with confidence, and the cues behind them:
  - clarity (harmonic peakiness);
  - syllable rhythm (3–8 Hz level modulation);
  - vowel shape;
  - pitch movement (vibrato or glides);
  - centre panning (stereo sources only).
- Lab: a new VC01 panel in /audio-lab.html shows a test mouth that opens with melody × voice, a cue table, pitch with note name, and a 10 s plot. Six generated fixtures are in the Fixture list. The centre cue uses a lab-only mid/side analyser tap that `createAnalysis` attaches through the DEV observer.
- Generated results (tests at 48 kHz/2048; the browser at 96 kHz/4096 through the real analyser agrees):

  | Fixture | Voice |
  |---|---|
  | sung line | 0.66 (0.61 in browser) |
  | pad | 0.07 |
  | drums | 0.00 |
  | piano | 0.03 |
  | stepped saw lead | 0.06 (recorded as a possible confusion; not confused) |
  | **sung over mono band bed** | **0.20 (0.22 in browser)** |

  - Pitch on the solo line: 100% of loud frames within a quarter semitone, median error 1.4 cents.
  - Melody lags the syllables by 42 ms (correlation 0.94).
  - Centre cue: a voice over a panned pad reads 0.87; a panned lead reads 0.46; mono reads as not stereo.
- **Known miss:** sung over a mono band bed reaches 0.20, against the ≥ 0.45 target set before measuring. Its low phrases (110–165 Hz, under the pad and bass) lose the pitch track; the high phrases keep it about two thirds of the time. It is kept as a `todo` test, not tuned away. Over a panned bed the centre cue lifts the voice to about 0.6.
- Changes made during the work, each reasoned, not threshold tuning:
  - Rests are left out of the syllable measure.
  - The depth range now reads a standard deviation (1.5–4.5 dB).
  - The sung fixture adds lip radiation (1/h overall, not the plan's 1/h²), which real voices have.
  - The centre test uses a panned pad, because a louder panned saw captured the pitch track.
  - Tried and dropped: more harmonics, slower weights, and an octave-below preference. None helped the band case.
- Checks:
  - typecheck and lint passed;
  - 493 tests passed, plus 1 todo (the band miss);
  - build passed;
  - `node scripts/verify-voice-lab.ts` passed: real-analyser values, mono never stereo, stop resets, no overflow at 390/1440 px, no page errors, no VC01 code in dist.
- Evidence: [browser values](evidence/vc01/browser-voice.json), [lab panel](evidence/vc01/lab-voice-panel.png).
- Owner check pending: play real songs (local file or shared tab) in the lab and judge whether voice rises with the singer, falls in instrumental parts, and whether the test mouth looks like singing. Nothing is recorded or exported.
- Next: owner listening review. The character and scene step is not approved.

## Crimson Horizon CS01 follow-up — Constellations on the beat — OWNER APPROVED — 2026-12-14

- Owner: "the constellations don't sync with the music". They followed the slow build value and the drop's fading flare, so they crept out at an even pace and, on songs without a clear build and drop, barely appeared. Owner chose one line per beat.
- src/scenes/crimson-horizon/constellationBeats.ts: each low-band onset (kick or bass hit) snaps the next line in over 0.12 s; hits closer than 0.18 s count once. The 16 lines take four bars of four beats. A complete sky holds for one more bar, then clears (fading over 0.5 s) and starts over. A drop completes everything at once. Each beat briefly brightens the drawn lines and the figures' stars. After 3 s without hits the lines fade out over 1 s and reset. Reduced motion, zero reactivity and stale or paused input draw nothing.
- The sky shader now draws line i once the drawn count passes i; the per-line progress windows are gone. Star brightening at song peaks is unchanged.
- Checks: typecheck, lint, 487 tests (five new for the beat logic) and build passed. The Crimson chunk is 12.30 kB gzip (from 11.75).
- Browser: a generated 120 bpm kick from 1 s, dev server at 1920×1080. Lines drawn: 7 at 3 s, 11 at 5.5 s, all 16 at 8.6 s, and the first figure again at 12.3 s after the hold. That is one per kick after the start; the count runs one or two ahead from the opening, most likely the track's first transient registering as a low hit.
- Evidence: [beat sequence](evidence/crimson/song-stars/beat-sequence.jpg) (3, 5.5, 8.6, 12.3 s), [5.5 s](evidence/crimson/song-stars/beat-5s.jpg), [complete](evidence/crimson/song-stars/beat-8s-complete.jpg).
- Not verified: real songs (how often their kicks register as low onsets), other screen sizes, and the feel in motion on the owner's display.

## Crimson Horizon CS01 — Song-peak stars and constellations — OWNER APPROVED — 2026-12-14

- The approved CS01 plan (stars, a galactic band and sunset strata in the sky shader) was drafted and shown to the owner, who withdrew it: "remove it, have the stars we had before shine brighter when the song peaks and increase their amount." The draft is fully removed.
- Now: the existing pink sky specks are three times as many (1% → 3% of sky cells at Standard, 0.45% → 1.35% at Low), still only in the band above the ridges. They brighten with the song structure Crimson already reads: half the build level as a build rises, plus the drop surge when a drop lands (capped at 1). The same values already drive the rims, haze and sun halo, so the stars peak with them. The existing high-frequency glint is unchanged. Reduced motion keeps the slow build part and drops the surge, as for the halo.
- Constellations (owner follow-up: "have constellations form in the stars"): src/scenes/crimson-horizon/constellations.ts defines four small original figures (a kite, a chain, a triangle with a tail, a W) above the ridges and clear of the sun. Their stars look like the others at rest. As the peak value rises their lines draw from star to star in order, with a gap at each star and about a pixel wide; half the peak value completes them, so a strong build draws most of each figure and the drop the rest. They retract and fade as the music settles.
- Everything is drawn in the existing sky shader (star points and lines as uniforms): no new meshes, textures or draw calls; the terrain, sun and horizon are untouched. The Crimson chunk grows from 10.94 to 11.75 kB gzip.
- Checks: typecheck, lint, 482 tests (two new for the constellation layout and packing), build and whitespace passed. Generated test song (intro, build from 14 s, drop at 30 s) in the dev server at 1920×1080: stars faint at idle with no lines; late in the build the stars are lit and most of each figure is drawn; at the drop all four figures are complete.
- Evidence: [sky comparison](evidence/crimson/song-stars/sky-comparison.jpg) (before, idle, build, drop), [before](evidence/crimson/song-stars/before-idle.jpg), [idle](evidence/crimson/song-stars/after-idle.jpg), [build 27 s](evidence/crimson/song-stars/after-build-27s.jpg), [drop 32 s](evidence/crimson/song-stars/after-drop-32s.jpg).
- Not verified: real songs, other screen sizes (on portrait only the chain is in view), and the look on the owner's display.
- Owner approved and asked for the commit.

## Starsector SC01 — Cockpit hull from Blender — OWNER APPROVED — 2026-12-14

- scripts/starsector-cockpit.py rebuilds the cockpit's unlit hull in Blender 5.3 from the calls `airframe()` makes. `airframe(record)` reports each plate, wall and beam without changing its output; a test checks this.
  - Plain plates get a chamfered rim. Beams get bolts along their steel strip, and the strut-joint collars get a bolt in each corner.
  - Contact shading is baked into the vertex colours. Edges longer than 0.15 screen half-heights are split first, so big panels carry enough vertices. The bake uses 512 samples, and each vertex is averaged with its neighbours twice to remove blotchy triangles.
  - public/models/starsector/cockpit.glb is 262,060 bytes, no compression: 13,438 triangles, positions and colours only, in the airframe's frame space.
- Every light, meter, screen and the glass stay in code (`airframeLights`). On wide screens the scene draws the model hull followed by those lights, in the same single mesh and shader. Portrait keeps the code airframe and never fetches the file. The code airframe also shows while the model loads or if it fails.
- Footprint and lights, from Blender raycasts at five eye positions: the new hull stays inside the old on-screen outline (0 overshoot), and 99.81% of the light area is visible before and after.
- Checks:
  - Typecheck, lint, 480 tests, build, whitespace and doc links passed. The existing bundle warning remains.
  - The Starsector chunk grows from 20.31 to 21.02 kB gzip (+0.71). The plan said about +0.5. The GLTF loader now sits in a shared 14.32 kB gzip chunk that Starsector fetches on wide screens; Nocturne's chunk drops from 50.48 to 36.19 kB by the same amount.
- Browser run: `node scripts/verify-starsector-cockpit.ts <scratch> before|after`. It uses headless Brave with GPU, with the page clock frozen, then exactly 120 frames of 1/60 s, so both runs show the same moment.
  - Draw calls are 3 before and after at every size. Triangles go from 2,462 to 14,506 on wide screens.
  - Three Lavender Peaks ↔ Starsector switches held at 5 geometries, 0 textures and 3 programs. No page errors.
  - Portrait 390×844 matches before: no pixel differs by more than one level. The few one-level differences are in the 2D HUD canvas.
  - At 1152×720, 1920×1080, 2560×1080 and 1280×1024, 12.5–13.8% of pixels change by more than 8 levels: chamfer highlights, bolts and the darker baked shading.
  - A generated 120 bpm loop played through the file adapter; the meters and lights drew over the model as before (checked by eye).
- Evidence: [console before/after](evidence/starsector/sc01/console-before-after-1920.jpg), [strut joint before/after](evidence/starsector/sc01/joint-before-after-1920.jpg), 21:9 [before](evidence/starsector/sc01/before-2560x1080.jpg) / [after](evidence/starsector/sc01/after-2560x1080.jpg), 5:4 [before](evidence/starsector/sc01/before-1280x1024.jpg) / [after](evidence/starsector/sc01/after-1280x1024.jpg), portrait [before](evidence/starsector/sc01/before-390x844.jpg) / [after](evidence/starsector/sc01/after-390x844.jpg), [playing](evidence/starsector/sc01/after-playing-1920x1080.jpg), [Blender report](evidence/starsector/sc01/blender-report.json).
- Checkpoint: at 4:3, 16:10 and 21:9 the bolts kept their shape under the screen stretch. Without baked shading the hull looked almost identical to the old one; the shading is what makes the change visible. The owner liked the result ("reflects light from the outside, making it a bit more immersive").
- Deviations: the whole hull was built before the stretch checkpoint, not the left strut alone. The planned seams, vents, binnacle bolts and sill hatch were not added: the owner liked the hull as checked, so they wait for an owner decision.
- Not verified: native GPU frame time, and the look on the owner's display.
- Owner chose to keep the model. More surface detail (seams, vents, binnacle bolts, sill hatch) would be a new task, not yet approved.

## Nocturne NB05 — Mid-street walls, pass 1 — OWNER APPROVED — 2026-12-14

- scripts/nocturne-street-mid.py builds seven repeating units in Blender 5.3: a shutter door, a leaf door, a louvred vent, a junction box, the conduit run, a pillar and a wall beam.
  - Each unit is one mesh. The units share one 1024 px ambient occlusion map, each baked once at a right-hand bay inside the street.
  - They are placed as 64 linked copies, turned half a turn for the left wall.
  - public/models/nocturne/street-mid.glb is 321,268 bytes, no compression: 1,868 unique triangles, 14,552 placed. It loads as one merged draw call.
- Lights, music behaviour and the camera are unchanged. The upper-storey windows, light housings, downpipes and every light stay in code. The old boxes and shapes, including the 24 pillar and beam blocks, stay as fallbacks.
- Footprint: the old parts sat in the 1.8× stretched street group, so they stood out from the wall 1.8 times their drawn depth (vents up to 0.98 m, jambs 0.68 m). The units keep those on-screen depths. Turning a unit for the left wall mirrors its offsets along the street, so the conduit saddles are spaced to clear the violet strips on either wall.
- Pipeline:
  - `publish` takes a list of unit meshes with placements, and bakes and exports them as shared copies. Single-model pilots are unchanged.
  - The verifier's light parity now covers every glowing instanced batch (neon strips, panels, accents), not only the music-stepped ones.
- Checks:
  - Typecheck, lint, 477 tests, build and whitespace passed. The existing bundle warning remains.
  - Built from HEAD plus NB05's source files, the Nocturne chunk grows from 50.41 to 50.48 kB gzip.
- Browser run: headless Brave with GPU on GTX 1660 SUPER, reduced motion.
  - All 1,333 light rows are identical before and after.
  - Draw calls fell from 339 to 255 and triangles from 309,588 to 264,516. The old rounded three.js shapes were heavier than the units.
  - Three Bloom ↔ Nocturne switches held at 79 geometries, 24 textures and 55 programs. No page errors.
- Light visibility, from Blender raycasts at five camera positions:

  | Light | Before | After |
  |---|---|---|
  | Magenta panels | 92.2% | 92.9% |
  | Violet strips | 59.2% | 59.2% |
  | Violet accents | 72.2% | 73.2% |
  | Low strips | 43.7% | 49.4% |
  | Wall windows | 74.9% | 74.9% |
  | Cyan details | 100% | 100% |
  | Ledge windows | 38.6% | 38.6% |
  | Pavement lamps | 100% | 100% |

- Evidence: [left before](evidence/nocturne/nb05/before/left-lit.jpg) / [after](evidence/nocturne/nb05/after/left-lit.jpg), [right before](evidence/nocturne/nb05/before/right-lit.jpg) / [after](evidence/nocturne/nb05/after/right-lit.jpg), Standard 1152×720 [before](evidence/nocturne/nb05/before/standard-lit.jpg) / [after](evidence/nocturne/nb05/after/standard-lit.jpg) and [High](evidence/nocturne/nb05/after/high-lit.jpg).
- The visible change is small: 0.9% of the right crop's pixels and 0.4% of the standard frame change noticeably, and the idle crop not at all. Up close, the vent seams and screws, the junction-box lid, the conduit saddles and the I-column pillars read more solidly. The conduit catches a brighter highlight than the old matte box. The main gain is render cost.
- Review fix: turned for the left wall, a conduit saddle landed in front of the violet strip at z −35.3, and the strips dropped from 59.2% to 58.5% visible. Respacing the saddles restored them.
- Deviation: lights are routed by switching the collecting list around the bay loop's window block. The planned change to `box` was not needed.
- Correction to NB04: its "side panels" visibility group used the wrong positions (each door bay's z, not each light fixture's). Re-measured at the right positions, the panels are also 100% visible before and after. The cable anchors clear the panels' frames by at least 0.4 m. scripts/nocturne-street-end.py now has the right positions; NB04's committed blender-report.json keeps the old group.
- Not verified: native GPU frame time, and the look on the owner's display.
- Owner chose to keep the model. Pass 2 (upper-storey window frames, light housings, downpipes) would be NB06, not yet approved.

## Nocturne NB04 — Street end and overhead cables — OWNER APPROVED — 2026-12-14

- scripts/nocturne-street-end.py builds the end of the street and the cables in Blender 5.3. It exports public/models/nocturne/street-end.glb: 341,668 bytes, no compression, with two pieces.
  - The structure has a 512 px baked ambient occlusion map: 1,732 triangles.
  - The cables use vertex colour only: 3,604 triangles.
- Lights, music behaviour and the camera are unchanged. The gate light, its haze and the cyan shaft panes stay in code. Both pieces mount in world metres, outside the stretched street group. The old boxes and tubes stay as fallbacks.
- What was built:
  - **Gate:** I-columns on bolted base plates, an I-beam lintel with stiffeners, and a hood on struts. Two leaves carry the old ten bars at the same spacing, slimmer, between top and bottom rails, with hinges, a meeting stile, a lock box, a drop bolt and a threshold step.
  - **Shaft:** channel columns. Each window has a head, a sill with drip, jambs, and mullions and transoms between the panes. A ladder runs up the left side.
  - **Wall:** a plinth, ledges, seams, three pipes on brackets and a meter box. Fog hides most of this 57 m away.
  - **Cables:**
    - The four old spans are rebuilt on their anchors, with wall plates, arms and insulators.
    - Three new spans hang beyond the bridge, at z −12.4, −32.6 (two cables) and −42.6. Each anchors clear of the side windows and neon. Seen from the camera, each one's low middle falls above the shaft, in the dark bands between its windows, or between the hood and the first window.
    - Two drop lines run into junction boxes.
- Pipeline changes:
  - `publish` takes an optional unbaked second object, a finer light-sampling grid per lamp group, and the AO map size. The defaults are unchanged.
  - The verifier's light parity now also covers each lit music-stepped instance with its step (the cyan panes, the bridge tube) and the colour and strength of glowing meshes.
- Checks:
  - Typecheck, lint, 477 tests, build and whitespace passed. The existing bundle warning remains.
  - Built from HEAD alone, the Nocturne chunk grows from 50.22 to 50.41 kB gzip. That is over the planned +0.1 kB, because of the fallback code for two pieces.
- Browser run: headless Brave with GPU on GTX 1660 SUPER, reduced motion.
  - All 1,301 light rows are identical before and after, including the shaft panes' steps and the gate light's colour.
  - Draw calls fell from 354 to 339, because seven old meshes became two and the reflection draws each one again. Triangles rose from 296,916 to 309,588.
  - Three Bloom ↔ Nocturne switches held at 107 geometries, 23 textures and 55 programs. No page errors.
- Light visibility, from Blender raycasts at five camera positions. "Before" includes the old cable tubes.

  | Light | Before | After | After, with the cables |
  |---|---|---|---|
  | Gate light | 64.9% | 72.1% | 72.1% (cables cover none of it) |
  | Shaft panes | 97.9% | 100% | 97.7% |
  | Side-wall windows | 88.3% | 89.8% | 87.0% |
  | Side panels | 100% | 100% | 100% |

- Evidence: [gate before](evidence/nocturne/nb04/before/gate-lit.jpg) / [after](evidence/nocturne/nb04/after/gate-lit.jpg), [idle before](evidence/nocturne/nb04/before/gate-idle.jpg) / [after](evidence/nocturne/nb04/after/gate-idle.jpg), [cables before](evidence/nocturne/nb04/before/cables-lit.jpg) / [after](evidence/nocturne/nb04/after/cables-lit.jpg), Standard 1152×720 [before](evidence/nocturne/nb04/before/standard-lit.jpg) / [after](evidence/nocturne/nb04/after/standard-lit.jpg) and [High](evidence/nocturne/nb04/after/high-lit.jpg).
- Review fixes:
  - The first export was 641 KB. Six-sided tubes split on export at the 60° sharp-edge limit. Chamfers on far parts, capped insulators and a 1024 map added more.
  - Seven-sided tubes, plain far boxes and a 512 map brought the file under the 350 KB budget.
- Not verified: native GPU frame time, and the look on the owner's display. The change is small at 1152×720, because the end sits 57 m away behind fog and haze.
- Owner chose to keep the model.

## Nocturne NB03 — Left-side street pilot — OWNER APPROVED — 2026-12-14

- Owner approved the left-side pilot. scripts/nocturne-street-left.py builds the ORBIT shop's roller shutter, its canopy and the vending cabinet in Blender 5.3 with baked ambient occlusion. It exports public/models/nocturne/street-left.glb: 480,712 bytes, one mesh, no compression. Lights, the ORBIT sign, music behaviour and the camera are unchanged. Street.tsx's shared `walls` batch now holds only the curb blocks and ledges that both sides share.
- Each part keeps its old footprint:
  - **Shutter:** a 29-slat curtain behind the ORBIT plane, with guide rails, a bottom bar with handles and lock, and a shutter box carrying the underside strip.
  - **Canopy:** a sheet roof on rafters, with standing seams over a channel fascia, a gutter and outlet, and a wall ledger. Bolted tube posts carry a header beam. The braces land under rafters placed on their lines.
  - **Cabinet:** a bezel and a header behind the cyan strip, shelves with price rails, a delivery bay with flap, a keypad around the amber light, plinth vents, side louvres and a wall feed.
- Pipeline:
  - The street scripts share preview, light check, bake and export through `publish` in scripts/nocturne_blender.py. Regenerating NB02 that way gave the same triangles.
  - scripts/verify-nocturne-models.ts replaces verify-nocturne-nb02.ts and takes the pilot name.
  - The Blender scripts no longer write `__pycache__` into scripts/.
- Typecheck, lint, 80 test files, build and whitespace passed. Existing bundle warning remains. The Nocturne chunk grows from 50.20 to 50.22 kB gzip.
- Headless Brave with GPU on GTX 1660 SUPER, reduced motion. All 1134 code-driven lights are identical before and after. Draw calls rose from 351 to 354 and triangles from 285,618 to 296,916. Three Bloom ↔ Nocturne switches held at 113 geometries, 22 textures and 53 programs. No page errors. Low portrait 390×844 is pixel-identical, since this side is out of frame.
- Blender raycasts from five camera positions: canopy strips went from 74.9% to 77.1% visible, the ORBIT sign stayed at 100%, the cabinet lights went from 95.5% to 96.6%, and the pavement lamps stayed at 95.8%.
- [ORBIT before](evidence/nocturne/nb03/before/orbit-lit.jpg) / [after](evidence/nocturne/nb03/after/orbit-lit.jpg), [idle](evidence/nocturne/nb03/after/orbit-idle.jpg), [cabinet before](evidence/nocturne/nb03/before/cabinet-lit.jpg) / [after](evidence/nocturne/nb03/after/cabinet-lit.jpg), Standard 1152×720 [before](evidence/nocturne/nb03/before/standard-lit.jpg) / [after](evidence/nocturne/nb03/after/standard-lit.jpg) and [High](evidence/nocturne/nb03/after/high-lit.jpg).
- Review fix: the first curtain profile caught the shop light in bright bands behind ORBIT. Halving its depth brought it close to the old tone. The curtain still reads more defined than the old slats.
- Deviation: no downpipe. The shop's near end falls outside the frame, and a pipe at the far end would cross the cabinet.
- Owner chose to keep the model. Native GPU frame time remains unmeasured.

## Nocturne NB02 — Right-side street pilot — OWNER APPROVED — 2026-12-14

- Owner approved the right-side pilot. scripts/nocturne-street.py builds three parts in Blender 5.3 with baked ambient occlusion: the service stairs and landing; the freight door, louvre and canopy; and the NOVA case with its wall brackets. It exports public/models/nocturne/street-right.glb: 573,560 bytes, one mesh, no compression. Lights, music behaviour, camera and the left side are unchanged.
- Each part keeps its old footprint. The stairs gain thin treads with nosings, kick plates and channel stringers, with rails on the old lines. The landing gets a plate, beams and an H column on a base plate, and the plate is raised 3.5 cm to clear the NB01 girder. The door becomes two panelled leaves with handles and a framed louvre. The canopy becomes a hood with an underside open around the amber lamp. The NOVA case gets a bolted rim, caps and a junction box with conduit. Its brackets become I-beams with bolted wall plates and knee struts.
- NB01's helpers moved into scripts/nocturne_blender.py. Regenerating NB01 with them gave identical positions, normals, colours and triangle sets. Only the export order and the AO bake noise varied between runs, and the committed crossing.glb is unchanged. CrossingModels.tsx became NocturneModels.tsx, where `ModelPart` takes a file name. Street.tsx draws the replaced boxes as the fallback.
- Typecheck, lint, 80 test files, build and whitespace passed. Existing bundle warning remains. The Nocturne chunk grows from 50.14 to 50.20 kB gzip.
- Headless Brave with GPU on GTX 1660 SUPER, reduced motion. scripts/verify-nocturne-nb02.ts records all 1134 code-driven lights (1120 lamp instances, emissive meshes and point lights), and they are identical before and after. Draw calls rose from 348 to 351 and triangles from 270,906 to 285,618. Three Bloom ↔ Nocturne switches held at 112 geometries, 21 textures and 53 programs. No page errors.
- Blender raycasts from five camera positions: the stair lamps went from 66.7% to 100% visible, because the old stringer half-buried them. The door lamp, NOVA face and strips stay at 100%, and the pavement lamps move from 99.7% to 99.9%.
- [Close crop before](evidence/nocturne/nb02/before/detail-lit.jpg) / [after](evidence/nocturne/nb02/after/detail-lit.jpg), [idle before](evidence/nocturne/nb02/before/detail-idle.jpg) / [after](evidence/nocturne/nb02/after/detail-idle.jpg), Standard 1152×720 [before](evidence/nocturne/nb02/before/standard-lit.jpg) / [after](evidence/nocturne/nb02/after/standard-lit.jpg), [High](evidence/nocturne/nb02/after/high-lit.jpg) and [Low portrait](evidence/nocturne/nb02/after/low-portrait-idle.jpg). The right side is out of frame in Low portrait, so Low keeps the model.
- The first capture showed the handrail 0.8 m off its posts. Fixed by placing the rails on the old lines. Removed canopy tie rods that would have ended above the surround, before export. Deviation: the canopy hangs without visible supports.
- Owner chose to keep the model. Native GPU frame time remains unmeasured.

## Redline RL07 — Final review and performance — 2026-12-15

- The owner approved the final real-music review. This supersedes the earlier Redline review requests through RL07. No further scene changes are planned.
- Verified the production build on Linux with Playwright and headless Brave 159.0.8154.59. ANGLE reported NVIDIA GeForce GTX 1660 SUPER over OpenGL. Viewport 1440×810, device DPR 1. Each run had 5 seconds of warm-up and 30 seconds of sampling. Playback used the generated 45-second WAV from `npm run fixture -- --long`.
- Measured intervals between WebGL clears on the Redline canvas. These measure frame submission cadence. GPU execution time, headed presentation, High quality and sustained turbo under real music were outside this benchmark.

  | Quality | Render DPR | Buffer | Source | Frames | FPS | p95 interval | Longest interval |
  |---|---|---|---|---:|---:|---:|---:|
  | Standard | 1 | 1440×810 | Disconnected | 1800 | 60.0 | 17.0 ms | 23.0 ms |
  | Standard | 1 | 1440×810 | Generated WAV | 1800 | 60.0 | 17.0 ms | 18.3 ms |
  | Low | 0.75 | 1080×607 | Disconnected | 1800 | 60.0 | 16.8 ms | 17.2 ms |
  | Low | 0.75 | 1080×607 | Generated WAV | 1800 | 60.0 | 17.0 ms | 20.2 ms |

- Both playback samples advanced from about 5 to 35 seconds. No page errors, console errors, context loss or visibility interruptions observed. The benchmark did not take screenshots, so the earlier screenshot interruptions remain unexplained.
- Typecheck, lint, 84 test files, production build, whitespace and all 109 Redline evidence links passed. The shared bundle size warning remains. RedlineScene JS measured 96.71 kB (31.62 kB gzip). The implementation, tests and evidence are listed in the RL07 entries below. Redline is closed.

## Redline RL07 — Crimson Horizon sun timing — OWNER REVIEW PENDING — 2026-12-14

- Updated Redline music.ts and tests/redlineMusic.test.ts. Rapid kicks and sustained bass matched the normalized Crimson production curve frame by frame at 30, 60 and 120 Hz. Redline retains the 15% cap and no bass flash.
- Playwright Chromium with SwiftShader, 512×288 at 55 km/h. The resting frame matched. The synthetic 94 Hz [attack](evidence/redline/rl07/sun/curve-hit.png) measured 2.6% growth and [sustain](evidence/redline/rl07/sun/curve-held.png) measured 7.4%. No WebGL errors. Typecheck, lint, 84 test files, build and whitespace passed. Existing clock and bundle warnings remain. Review with real music.

## Redline RL07 — Sun expansion without bass flash — OWNER REVIEW PENDING — 2026-12-14

- Updated music.ts, Scenery.tsx, horizon.ts, AudioControls.tsx and redlineMusic.test.ts. Removed bass-hit brightness from the sky, cloud rims, halo and beams. Kept the 15% scale cap, reflection sizing and independent landscape cues.
- Playwright Chromium with SwiftShader, 512×288 at 55 km/h. [Rest](evidence/redline/rl07/sun/rest.png) matched exactly. The synthetic 94 Hz [hit](evidence/redline/rl07/sun/steady-hit.png) still gave 13.2% growth and [sustain](evidence/redline/rl07/sun/steady-held.png) gave 0.4%. No WebGL errors. Typecheck, lint, 84 test files, build and whitespace passed. Existing clock and bundle warnings remain. Review with real music.

## Redline RL07 — Softer sun pulse — OWNER REVIEW PENDING — 2026-12-14

- Owner liked the direction and requested a lighter touch. Updated sun.ts, horizon.ts and redlineMusic.test.ts. Maximum growth is now 15%. Shortened the bass rays and reduced their peak brightness. Timing is unchanged.
- Playwright Chromium with SwiftShader, 512×288 at 55 km/h. The same synthetic 94 Hz hit produced [13.2% growth](evidence/redline/rl07/sun/softer-hit.png) versus [17.6% before](evidence/redline/rl07/sun/hit.png), then [0.4% during sustain](evidence/redline/rl07/sun/softer-held.png). The resting frame matched exactly. Typecheck, lint, 84 test files, build and whitespace passed. No WebGL errors. Existing clock and bundle warnings remain. Review the revised peak with real music.

## Redline RL07 — 3D sun — OWNER REVIEW PENDING — 2026-12-14

- Replaced the painted disc with a sphere in Scenery.tsx. Added sun.ts, updated horizon.ts, AudioControls.tsx and tests/redlineMusic.test.ts. Bass hits expand the sphere by up to 20%. Its glow, beam origins and lake reflection follow the same scale.
- Playwright Chromium with SwiftShader at 512×288 and 55 km/h. A synthetic 94 Hz attack drove the measured SphereGeometry scale from [1.000](evidence/redline/rl07/sun/lake-rest.png) to [1.176](evidence/redline/rl07/sun/lake-hit.png) and back to [1.005](evidence/redline/rl07/sun/lake-held.png) during the held note. Also checked the plains [at rest](evidence/redline/rl07/sun/rest.png), [on attack](evidence/redline/rl07/sun/hit.png) and [during sustain](evidence/redline/rl07/sun/held.png).
- Typecheck, lint, 84 test files, build and whitespace passed. No WebGL errors. Existing clock and bundle warnings remain. Next, review pulse timing with real music and native performance.

## Redline RL07 — Bass-driven sunbeams — OWNER REVIEW PENDING — 2026-12-14

- Updated music.ts, Scenery.tsx, horizon.ts and AudioControls.tsx. Each confirmed low hit lengthens and brightens the rays independently of the cloud glow. The existing build and drop response remains.
- Playwright Chromium with SwiftShader at 512×288 and 55 km/h. Compared [rest](evidence/redline/rl07/beams/rest.png), [attack](evidence/redline/rl07/beams/hit.png) and [held bass](evidence/redline/rl07/beams/held.png) using analyser values from a synthetic 94 Hz tone. No WebGL errors. tests/redlineMusic.test.ts verifies repeat hits, decay and reduced motion at 30/60/120 Hz.
- Typecheck, lint, 84 test files, build and whitespace passed. Existing clock and bundle warnings remain. Next, review the pulse with real music on native hardware.

## Redline RL07 — Landscape response — OWNER REVIEW PENDING — 2026-12-14

- Owner reported that the road edges were the only clearly visible response. Updated Redline music.ts, Scenery.tsx and horizon.ts plus AudioControls.tsx help and tests/redlineMusic.test.ts. Kept the road sweep, driving, car, turbo and shared analyser unchanged.
- Playwright Chromium with SwiftShader on Linux. Used lighting values from the shared analyser and Redline lighting at 60 Hz, sampled eight frames into isolated and combined synthetic hits at −26 dB. Held the drive at 55 km/h. Compare Standard 512×288 [rest](evidence/redline/rl07/accents/quiet.png), [low mids](evidence/redline/rl07/accents/terrain.png), [upper mids](evidence/redline/rl07/accents/markers.png), [treble](evidence/redline/rl07/accents/high.png) and [combined](evidence/redline/rl07/accents/mixed.png). Low [sub-bass](evidence/redline/rl07/accents/sub.png), [bass](evidence/redline/rl07/accents/bass.png), [lake at rest](evidence/redline/rl07/accents/lake.png), [lake treble](evidence/redline/rl07/accents/water.png) and [390×844 pass](evidence/redline/rl07/accents/pass.png). Two reduced-motion frames matched exactly.
- Typecheck, lint, build, whitespace and 84 test files passed. The first suite run was interrupted and the first reduced-motion probe had a missing fixture name. Both passed on rerun. Checked isolated signals at 30/60/120 Hz and combined signals with reduced motion. No WebGL errors. Existing clock and bundle warnings remain. Next, review visibility and timing with real music at speed on native hardware.

## Redline RL07 — Speed effects and musical accents — OWNER REVIEW PENDING — 2026-12-14

- Added SpeedEffects.tsx and updated RedlineScene.tsx and drive.ts. Peripheral blur follows speed, turbo stretches the edges and acceleration moves the camera vertically by at most 8 mm. Updated music.ts, Scenery.tsx, horizon.ts and AudioControls.tsx to pulse the sky on bass and send midrange hits along the highway edges. Shared analysis and drive speeds are unchanged.
- Playwright Chromium with SwiftShader, held positions. At Standard 1280×720 the 55 km/h plains frame matched the previous one byte for byte. The middle 486 columns matched during [forced turbo at 155 km/h](evidence/redline/rl07/speed/turbo.jpg). Compare [burst](evidence/redline/rl07/speed/burst.jpg) and [after 16 seconds at speed](evidence/redline/rl07/speed/held.jpg). Low [portrait after resize](evidence/redline/rl07/speed/portrait.jpg) rendered with white paint. Two reduced-motion frames matched exactly.
- In tests/redlineMusic.test.ts, isolated synthetic hits through shared analysis triggered the two responses independently at 30, 60 and 120 Hz. At 896×504, compared with [quiet](evidence/redline/rl07/speed/quiet.jpg), forcing the [bass pulse](evidence/redline/rl07/speed/bass.jpg) changed rows 0–186 and the [midrange sweep](evidence/redline/rl07/speed/mid.jpg) changed rows 270–391. These are separate shader checks.
- tests/redline.test.ts covers speed thresholds, vibration, the loop and reduced motion. Typecheck, lint, all 84 test files, build and whitespace passed. No WebGL errors observed. Existing clock and bundle warnings remain. Review timing, camera feel and the extra framebuffer copy's cost with real music on native hardware before further polish.

## Redline RL07 — Car lighting — OWNER REVIEW PENDING — 2026-12-14

- Updated `Car.tsx`, `coachwork.ts` and `horizon.ts`. Paint reflects the sunset and a simplified regional palette. Both axles now cast contact shadows, the long shadow softens with distance and the tail lamps light the asphalt. No changes to camera, driving, audio analysis or turbo behavior. Added mount and clearance checks in `tests/redlineCar.test.ts`.
- Playwright Chromium with SwiftShader on Linux, held positions. Standard 1280×720 [plains at 55 km/h](evidence/redline/rl07/lighting/plains.jpg) and [lake with forced turbo at 155 km/h](evidence/redline/rl07/lighting/turbo.jpg). Low 390×844 [Alpine white on the pass](evidence/redline/rl07/lighting/portrait.jpg). Reduced-motion frames 1.1 seconds apart matched byte for byte. At 384×216 the largest RGB channel change in the car and road sample (x 157–226, y 130–199) between 0 and 5000 m was 1 out of 255.
- Temporary inspection camera only, 896×504. Compare the plains [before](evidence/redline/rl07/lighting/before.jpg) and [after](evidence/redline/rl07/lighting/detail-plains.jpg), [the same paint at the lake](evidence/redline/rl07/lighting/detail-lake.jpg) and [Electric blue in the canyon](evidence/redline/rl07/lighting/detail-canyon.jpg).
- Typecheck, lint, all 84 test files, build and whitespace passed. No shader or page errors. Existing Three.Clock and bundle warnings remain. Native GPU performance and motion with real music need owner review. Stop before the proposed speed effects pass.

## Redline RL07 — Atmospheric lighting and clouds — OWNER REVIEW PENDING — 2026-12-14

- Resumed verification of the lighting already in `src/scenes/redline/horizon.ts` and `Scenery.tsx` at `3939a35`. Cloud edges catch the sunset, cloud cover softens the sunbeams and low mist links the hills to the road. The existing warmth and ray controls still drive the lighting. No further scene, driving or audio changes in this checkpoint.
- Saved the earlier Playwright previews from headless Brave. Compare the plains at 55 km/h [before](evidence/redline/rl07/atmosphere/before.jpg), [after](evidence/redline/rl07/atmosphere/plains.jpg) and [with rays forced to full strength](evidence/redline/rl07/atmosphere/rays.jpg). Standard 1280×720 also shows the [canyon](evidence/redline/rl07/atmosphere/canyon.jpg), [lake at 155 km/h](evidence/redline/rl07/atmosphere/lake.jpg) and [pass](evidence/redline/rl07/atmosphere/pass.jpg). [Low portrait](evidence/redline/rl07/atmosphere/portrait.jpg) shows the pass at 390×844 with turbo and lighting forced on.
- Compared the original lossless frames at 55 km/h. The foreground road and car sample (x 412–769, y 425–719) matched the baseline in all four regions. At the same plains position, forcing rays or warmth changed the sky while the sampled centre of the sun stayed unchanged. Two reduced-motion frames 1.1 seconds apart matched exactly.
- Rechecked with Playwright and Chromium SwiftShader on Linux using held positions at 55 and 155 km/h. Covered all four regions at 384×216, plains, canyon and lake at 1280×720, and Low portrait at 390×844. The reduced-motion portrait pair matched byte for byte. At 384×216 the 0 and 5000 m frames differed by 0.050 on average per RGB channel (0–255). Forced rays and warmth each changed the sky.
- Three browser sessions closed during screenshots at different points. Short runs completed the remaining checks, including the full-size 155 km/h lake view. Cause unresolved. No shader errors reported. Existing Three.Clock and shared bundle warnings remain.
- Typecheck, lint, all 84 test files, build, evidence links and whitespace checks passed. Next, review the lighting in motion with real music on the owner's display and watch for interruptions. Native frame time remains unmeasured.

## Redline RL07 — Lake reflections — OWNER REVIEW PENDING — 2026-12-14

- Updated horizon.ts, Scenery.tsx and regions.ts. The lake reflects the sunset, clouds, distant ridge and sailboats. Small ripples follow wind time and treble brightens individual highlights. No changes to driving, asphalt or audio analysis. Added reflection alignment checks to redlineRegions.test.ts.
- Playwright in headless Brave, GTX 1660 SUPER. [Before and after](evidence/redline/rl07/lake/reflections.jpg), Standard 1280×720 at [55](evidence/redline/rl07/lake/sail.jpg) and [155 km/h](evidence/redline/rl07/lake/fast.jpg), plus [Low portrait](evidence/redline/rl07/lake/phone2.jpg). Wind and forced treble changed the water. The sampled car and road, plains, canyon and pass matched their baselines. Two reduced-motion frames matched.
- Direct GPU reads and clipped screenshots intermittently showed dark frames in both versions. A 24-frame full viewport check at 55 km/h did not reproduce them. Cause unresolved. In Chromium with SwiftShader at 640×360, all 24 positions per speed and version read successfully. From 2540 m at 1/60 s increments, median frame-to-frame mean absolute green-channel change in a 72×33 lake patch fell from 27.49 to 0.73 at 55 km/h and 29.50 to 1.14 at 155 km/h. This measures local motion only.
- Typecheck, lint, 80 test files, build and whitespace checks passed. Existing clock and bundle warnings remain. Review lake motion on the owner's display with music. Next proposed pass is atmospheric lighting and clouds.

## Redline RL07 — Grass depth, canyon and mountains — OWNER REVIEW PENDING — 2026-12-14

- Owner requested a fix for flat short grass followed by the mountain and canyon pass. Changed meadow.ts and Scenery.tsx to bend and rotate the blades, shade their roots and vary their depth on both presets. A first trial exceeded shoulder height. Lowered the verge and extended redlineRegions.test.ts to check blade depth and lane clearance. [Low before and after, left to right](evidence/redline/rl07/terrain/grass.jpg) and [Standard plains](evidence/redline/rl07/terrain/plains.jpg).
- Added recessed shelves, split caps and fallen slabs in regions.ts. Updated the sky in horizon.ts with terraced silhouettes, layered peaks, sunlit snow and shaded gullies. [Canyon](evidence/redline/rl07/terrain/canyon.jpg), [mountain pass](evidence/redline/rl07/terrain/pass3.jpg) and [portrait](evidence/redline/rl07/terrain/phone.jpg). No driving, audio or asphalt changes.
- Playwright in headless Brave on GTX 1660 SUPER. Compared Standard and Low at 1280×720 and Low at 390×844. Sampled car and road pixels stayed unchanged. Lake and plains matched before and after the rock pass. Two reduced-motion frames matched. Four 120-frame runs at controlled positions crossed the loop seam and sampled the canyon, pass entrance and pass at 55 or 155 km/h without WebGL errors or context loss.
- Passed typecheck, lint, 80 test files, build and whitespace checks. Existing clock and bundle size warnings remain. Native performance and motion with music still need owner review. Next proposed pass is water reflections and ripples.

## Redline RL07 — Roadside vegetation — OWNER REVIEW PENDING — 2026-12-14

- Owner approved the vegetation pass. Added meadow.ts and updated Scenery.tsx with shorter verges, denser windblown grass, low canyon scrub and cool grass under the pines. One instanced draw uses 139,200 triangles on Standard and 74,400 on Low. No driving, road or audio changes.
- Playwright in headless Brave on GTX 1660 SUPER at Standard 1280×720. Compared [plains at 55 km/h](evidence/redline/rl07/meadow/plains.jpg), [155 km/h with the beam](evidence/redline/rl07/meadow/speed.jpg), [canyon](evidence/redline/rl07/meadow/canyon.jpg), [pass](evidence/redline/rl07/meadow/pass.jpg) and Low [portrait](evidence/redline/rl07/meadow/phone.jpg). The sampled foreground road and car matched the baseline. The lake frame matched in full. Wind moved the field at a fixed position and two reduced-motion frames matched.
- Tested the loop from 4990 m at both speeds. Some of the 150 direct GPU reads per speed showed isolated brightness dips in the right field. Held browser screenshots at sampled positions and a second run of 48 steps per speed in Chromium with SwiftShader did not reproduce the dips. Cause unconfirmed. Next, review grass movement and stability on the owner's display before starting other scenery.
- Added redlineRegions.test.ts coverage for route repeat, shoulder clearance, triangle counts and Low placement. Typecheck, lint, 80 test files, build and whitespace passed. Existing clock and bundle warnings remain.

## Nocturne NB01 — Crossing model pilot — OWNER APPROVED — 2026-12-14

- Owner approved the train and bridge pilot. scripts/nocturne-crossing.py builds the bridge steel, track trestle and train bodies in Blender 5.3 with bevels and baked ambient occlusion only. It exports public/models/nocturne/crossing.glb: 1,434,348 bytes, no Draco or meshopt, four meshes and three AO JPEGs. CrossingModels.tsx loads it with three's GLTFLoader. The previous boxes stay while it loads or if it fails. Every light stays in code: bridge segments, edge tube, chevrons, underside ribs, magenta spill, train windows, strips and headlamp. Music behaviour, camera, skyline, walls and street are unchanged.
- Changed Crossing.tsx and NocturneScene.tsx, and ArchitectureDetails.tsx, which moves the unlit bridge structure into a fallback batch. scripts/nocturne-crossing-guides.json records the pre-NB01 light matrices. scripts/verify-nocturne-nb01.ts checks against them, which replaces the NT04 and NT06 parity baselines that Nocturne 3.0 had already changed. Deviation: the generator lives in scripts/, following RL07, not tools/blender/.
- Typecheck, lint, 80 test files, build and whitespace passed. Existing bundle warning remains. GLTFLoader raises the lazy Nocturne chunk from 36.14 to 50.14 kB gzip.
- Headless Brave with GPU on GTX 1660 SUPER, reduced motion. All 77 bridge emitters and 70 train lamps sit at their pre-NB01 matrices. Draw calls fell from 357 to 348 idle and from 364 to 355 with the lit train. Triangles rose from 250,206 to 270,906 idle and from 256,302 to 322,470 with the train. Three Bloom ↔ Nocturne switches held at 111 geometries, 20 textures and 53 programs. No page errors.
- Five Blender camera raycasts measured how much of each light group the camera can see, old boxes then new steel: ribs 31.9 to 35.1%, bridge segments 89.1 to 91.1%, chevrons 100% both, train lamps 23.5 to 27.8%.
- Before and after: Standard 1152×720 [idle](evidence/nocturne/nb01/before/standard-idle.jpg) / [after](evidence/nocturne/nb01/after/standard-idle.jpg) and [lit train](evidence/nocturne/nb01/before/standard-lit-train.jpg) / [after](evidence/nocturne/nb01/after/standard-lit-train.jpg); [High](evidence/nocturne/nb01/after/high-lit-train.jpg); [Low portrait 390×844](evidence/nocturne/nb01/after/low-portrait-idle.jpg); close crops [before](evidence/nocturne/nb01/before/detail-lit-train.jpg) / [after](evidence/nocturne/nb01/after/detail-lit-train.jpg). The first crops showed flat trestle diagonals missing the magenta spill, gusset plates on unbraced joints and a cab nose that merged with the wall. Fixed with channel diagonals, gussets only where the diagonals meet, and the old cab colour bands. The before frames were captured as PNG and converted to JPG. The after frames were captured as JPG.
- Owner chose to keep the models (committed in `b586834`) and had the Blender preview scene deleted. Native GPU frame time remains unmeasured. No further Nocturne work scheduled.

## Redline RL07 — Asphalt jitter — OWNER REVIEW PENDING — 2026-12-14

- Rolled back the sun halo in music.ts, Scenery.tsx, horizon.ts and redlineMusic.test.ts. Restored the travelling bass reflection. With owner approval, isolated the highway on a 16 m strip and filtered fast moving grain in Scenery.tsx and horizon.ts. Driving and turbo unchanged.
- Playwright, headless Brave on GTX 1660 SUPER, 1886×1030, audio off. Sampled 120 positions per speed at 1/60 s intervals from 1450 m. In a 100×160 asphalt patch starting at (275, 12) from bottom left, measured red-channel contrast between pixels five columns apart. Mean absolute change in that contrast per frame fell from 1.175 to 0.660 at 55 km/h and 0.775 to 0.548 at 155 km/h. Retried nine dark GPU readbacks across the four runs. Cause unconfirmed.
- With a solid diagnostic stripe, maximum row-to-row sideways error relative to the expected slope fell from 19.69 to 0.69 px at 155 km/h and 1.69 to 0.69 px at 55 km/h. Used 89–90 readable frames per run. Checked [restored beam](evidence/redline/rl07/stability/beam.jpg) and [155 km/h](evidence/redline/rl07/stability/fast.jpg) at Standard 1280×720 and Low portrait 390×844 framing. Two reduced-motion frames matched.
- Passed typecheck, lint, all 80 test files, build and whitespace checks. Existing Three.js clock and bundle size warnings remain. Next, review the asphalt in motion on the owner's display with music.

## Redline RL07 — Weathered asphalt — OWNER REVIEW PENDING — 2026-12-14

- Owner chose a weathered highway. Updated horizon.ts with visible aggregate, irregular tyre wear, tar-edged repairs and worn paint. Car, motion, camera and music timing unchanged.
- Playwright headless Brave, Standard 1280×720 at held [55 km/h](evidence/redline/rl07/road/55-0.jpg), [66 m](evidence/redline/rl07/road/patch.jpg) and [155 km/h](evidence/redline/rl07/road/fast.jpg), plus [Low 390×844](evidence/redline/rl07/road/phone.jpg). Reduced-motion frames matched. Normalized mean absolute difference between 0 and 5000 m was 0.00171. Fixed a reserved GLSL name during testing. No final shader errors.
- Five positions at 1/60 s intervals per speed. Mean absolute foreground shoulder changes on a 0–255 scale were 2.43 and 2.20 at 55 and 155 km/h, up from 1.06 and 1.43 on the smooth road. Two-frame differences were larger than one-frame differences at both speeds. Check for shimmer during continuous playback before further scenery work.
- Typecheck, lint, 80 test files, build and whitespace passed. Existing clock and bundle warnings remain.

## Redline RL07 — Car refinement — OWNER REVIEW PENDING — 2026-12-14

- Owner authorized the Blender car pass. Added scripts/redline-car.py, coachwork.json and coachwork.ts. Car.tsx now fits the Blender parts to the original chassis, refines the louvres and wheel arches, and shades paint and lamp reflections. No camera, route, drive or music changes. The eight part templates are in a separate unsaved Blender scene. The generator and runtime export are in the repo.
- Typecheck, lint, 80 test files, build and whitespace passed. New redlineCar.test.ts checks fit, wing separation and rolling radius. Redline chunk 24.37 kB gzip. Existing shared bundle warning remains.
- Playwright headless Brave with held positions and controls hidden. Standard 1280×720 [cruise](evidence/redline/rl07/cruise.jpg), [forced turbo](evidence/redline/rl07/fast.jpg), [blue with mouse look](evidence/redline/rl07/turn.jpg) and Low 390×844 [white](evidence/redline/rl07/phone.jpg). Direct canvas reads intermittently returned incomplete frames. Browser screenshots showed the whole scene and two reduced-motion frames matched byte for byte. Temporary inspection cameras only for [rear](evidence/redline/rl07/rear.jpg) and [wheel detail](evidence/redline/rl07/side.jpg). Existing clock warning remains.
- Review the car in motion. Real-music viewing and performance measurements remain manual. Stop before environment refinement.

## Redline RL06 follow-up — Fade only on long runs — OWNER REVIEW PENDING — 2026-12-14

- Owner chose a 12 s threshold. Restored normal drop behavior and high-speed trails in music.ts, drive.ts, RedlineScene and Car. Updated AudioControls help and the two Redline driving and music test files.
- Playwright headless Brave, Standard 1280×720, GTX 1660 SUPER, generated 20 s drop with a 450 ms gap. [Effects at 9 s](evidence/redline/rl06/drop/rl-early.jpg) and [sustained speed at 15 s](evidence/redline/rl06/drop/rl-late.jpg). Probe showed full strength at 12 s, 0.49 at 13 s and zero from 14 s through the rest of the drop at 155 km/h.
- Typecheck, lint, 79 test files, build and whitespace passed. Existing bundle size warning remains. Review with real music before polish.

## Redline RL06 follow-up — High speed after the burst — OWNER REVIEW PENDING — 2026-12-14

- Owner requested sustained speed without turbo or light trails. Split launch and sustained speed in music.ts, drive.ts, RedlineScene and Car. Updated AudioControls help, redline.test.ts and redlineMusic.test.ts.
- Typecheck, lint, all 79 test files, build and whitespace passed. Existing bundle size warning remains. Checked launch, sustained speed, release and resets at multiple frame rates.
- Playwright headless Brave on GTX 1660 SUPER, Standard 1280×720. Generated local file with a 10–30 s drop. [Initial burst](evidence/redline/rl06/drop/rl-onset.jpg) and [nine seconds later](evidence/redline/rl06/drop/rl-speed.jpg). From 16 to 30 s the probe showed 152.86–155 km/h and zero turbo. Speed fell to 63.87 km/h at 39 s. Review launch timing and sustained speed with real music before polish.

## Redline RL06 follow-up — Sustained turbo — OWNER REVIEW PENDING — 2026-12-14

- Owner reported that turbo ended mid-drop. The supplied clip showed ignition near 7 s and fading trails by 10 s. Reproduced the slowdown with a generated 20 s drop. Updated src/scenes/redline/music.ts to sustain boost while the section stays strong. Kept shared analysis and driving limits unchanged.
- Extended tests/redlineMusic.test.ts at 30/60/120 Hz for a long drop with intermittent kicks, a brief silence, breakdown, bass disappearing over loud backing and cancelled playback. Typecheck, lint, all 79 test files, build and whitespace passed. Existing bundle size warning remains.
- Playwright headless Brave, GTX 1660 SUPER, Standard 1280×720, generated 40 s local file, temporary read-only drive probe. One drop detected at 10.68 s. Held 154.9–155 km/h from 16 to 30 s, including a 450 ms gap at 20 s. Bass ended at 30 s. Speed fell to 134 km/h at 33 s and 64 at 39 s.
- Owner review with the original song remains pending. Check sustained speed and release timing before polish.

## Redline RL06 follow-up — Road flicker and turbo on drops — OWNER REVIEW PENDING — 2026-12-14

- Owner approved the combined fix and asked for more visible trails. Scenery and horizon filter the road. RedlineScene, music, drive and Car connect the shared drop detector to a boost, wing, four longer trails and exhaust glow. Updated AudioControls help and tests/redlineMusic.test.ts. No change to shared analysis.
- Typecheck, lint, all 79 test files, build and whitespace passed. Existing shared bundle warning remains. Synthetic spectrum tests at 30/60/120 Hz covered turbo before normal deployment speed, release, playback resets, reduced motion and the 155 km/h limit.
- Playwright Chromium with SwiftShader, Standard 768×480. Sampled five held positions from 2.5 m at 55 km/h in 1/60 s increments. Mean absolute RGB change between frames on a 0–255 scale fell from 13.18 to 0.52 on the right shoulder and 4.00 to 0.78 on foreground asphalt. Local samples only. [Road](evidence/redline/rl06/drop/road0.png), [forced burst at 72 km/h](evidence/redline/rl06/drop/turbo.png), 155 km/h [trails](evidence/redline/rl06/drop/pass.png) and [boost](evidence/redline/rl06/drop/peak.png), [Low portrait](evidence/redline/rl06/drop/phone.png). Two reduced-motion frames 1.1 s apart matched byte for byte.
- Generated 24 s local file with a bass entrance at 16 s. Chromium SwiftShader Low 240×160 missed the drop during repeated stalls. Suppressing drawing isolated one trigger. Playwright headless Brave with rendering enabled on a GTX 1660 SUPER at Low 640×400 and [Standard 1280×720](evidence/redline/rl06/drop/playback.jpg) confirmed one burst around 16.3 s, 61.8 to 132.9 km/h, then release.
- Review with permitted music on the owner's display for timing, visibility and road stability before polish. The shared detector needs eight seconds of audible music to warm up. Long frame gaps can reset it.

## Redline RL06 — Full Throttle — OWNER REVIEW PENDING — 2026-12-14

- Owner approved an automatic high-speed pass. Built the wing via Blender MCP in a separate Blender 5.3 scene. Retained the generator in scripts/redline-wing.py and the 116-triangle mesh in src/scenes/redline/wing.json. Car.tsx and drive.ts deploy the wing and fade four light trails with speed. Updated the Redline help in AudioControls.tsx. Driving limits, framing and audio analysis are unchanged.
- Typecheck, lint, 79 test files, build and whitespace checks passed. Existing bundle size warning remains. tests/redline.test.ts covers deployment thresholds, a short hit and sustained synthetic input through shared analysis at 30/60/120 Hz, coasting and reduced motion.
- Playwright Chromium with SwiftShader on Linux, temporary held speeds. Standard 960×600 at [55](evidence/redline/rl06/cruise.jpg), [119](evidence/redline/rl06/partial.jpg) and [155 km/h](evidence/redline/rl06/fast.jpg). Low 390×844 in Electric blue at [155 km/h](evidence/redline/rl06/phone.jpg). Switching to [reduced motion](evidence/redline/rl06/still.jpg) returned to 55 km/h and two frames 1.1 s apart matched byte for byte. No page or shader errors. Existing Three.Clock warning remains.
- Review how often the effects appear with permitted music, their visibility in motion and performance on native hardware. Stop before polish.

## Redline RL05 — Scenery and musical lighting — OWNER REVIEW PENDING — 2026-12-14

- Owner requested a smaller car again and authorized the musical pass. In drive.ts the rear now targets 18% of desktop width and at most 35% in portrait at cruise. The lens, car geometry, driving and route remain unchanged. RedlineScene, music.ts, Scenery and horizon use shared features for road-edge bass reflections, warm cloud rims, highlights on grass and water, and sunbeams on builds and drops.
- Typecheck, lint, 79 test files, production build and whitespace passed. The existing bundle warning remains. Updated redline.test.ts and added redlineMusic.test.ts covering isolated onsets through the shared analyser, song structure at 30/60/120 Hz, stale data, source changes, zero reactivity and reduced motion.
- Playwright Chromium with SwiftShader and held positions. Standard 960×600 [plains](evidence/redline/rl05/plains.jpg), [synthetic peak lighting](evidence/redline/rl05/lit.jpg) and [canyon](evidence/redline/rl05/canyon.jpg). Low 390×844 [pass](evidence/redline/rl05/portrait.jpg) and [lake at 155 km/h](evidence/redline/rl05/lake.jpg).
- Generated local tones in Low 360×240 with a temporary lighting probe produced warmth and highlights. Pause returned the four lighting outputs to zero. Reduced-motion playback produced identical screenshots one second apart. The 8 s generated pulse file produced no detected sweep with software drawing at 320×210. Replaying with WebGL draws suppressed isolated a 0.421 peak sweep strength. This verifies audio delivery only. Review short hits, landscape balance and performance with real music on native hardware. Stop before Full Throttle.

## Redline RL04 — Wider chase view and highway detail — OWNER REVIEW PENDING — 2026-12-14

- Owner approved RL03 scenery, requested less emphasis on the car and authorized RL04. Pulled the camera back and raised it in drive.ts. Target rear width at cruise is now 27% on common desktop screens and capped at 52% on phones. Scenery and highway.ts add directional chevrons at bends. The ground shader in horizon.ts adds shoulder cuts, studs, a tar seam and weathered markings. Kept the car, region artwork and driving dynamics intact.
- Typecheck, lint, 78 test files, production build and whitespace passed. tests/redline.test.ts covers framing and sign placement on all 16 bends. Existing shared chunk warning remains.
- Chromium with SwiftShader and temporary held distances. Standard 960×600 [Golden Plains](evidence/redline/rl04/plains.jpg) and [canyon](evidence/redline/rl04/canyon.jpg) at cruise. Low 390×844 [pass](evidence/redline/rl04/portrait.jpg) at cruise and [lake](evidence/redline/rl04/lake.jpg) at simulated 155 km/h. Low 1152×480 [mouse look](evidence/redline/rl04/wide.jpg) at simulated 155 km/h. After removing the probe, normal frames changed and two reduced-motion frames matched one second apart at 480×300. No page or shader errors observed. Existing clock and readback warnings remain.
- Review framing and road detail in motion. Native GPU performance and real-music viewing remain manual. Stop before musical choreography.

## Redline RL03 — Route regions — OWNER REVIEW PENDING — 2026-12-14

- Owner approved RL02 and authorized the region pass. Added sandstone mesas, a lake causeway with sails, and a pine pass with snowcapped peaks between stretches of Golden Plains. Updated RedlineScene's accessible label, Scenery, shapes and horizon, with new regions.ts and tests/redlineRegions.test.ts. The road, dynamics, audio and camera are unchanged in RL03.
- Passed typecheck, lint, 78 test files, build and whitespace checks. The existing shared chunk warning remains. Tests caught three outlying anchors, now bounded to their regions. Checked triangle grouping, roadside clearance, recycling bounds and near geometry across presets.
- Playwright Chromium with SwiftShader. A temporary browser probe sampled Standard 960×600 at [1.38 km](evidence/redline/rl03/canyon.jpg), [2.54 km](evidence/redline/rl03/lake.jpg) and [3.75 km](evidence/redline/rl03/pass.jpg). Low 384×240 advanced across four transitions and the loop seam at synthetic 55 and 155 km/h. Held 0 and 5000 m screenshots were visually similar with normalized mean absolute difference 0.00132. Two [Low reduced-motion portrait](evidence/redline/rl03/portrait.jpg) frames matched at 390×844. No page or shader errors observed. Existing Three.Clock warning remains.
- Native GPU performance and a continuous real-music drive remain manual checks. Stop for owner review of region timing and composition before highway detail.

## Redline RL02 — Driving dynamics — OWNER REVIEW PENDING — 2026-12-14

- Owner approved RL01 and authorized RL02. App now passes the shared music reader to RedlineScene. The drive module sets speed from sustained intensity, Car responds to acceleration and turns, and the chase camera pulls back with speed. Scenery keeps turbines turning at a steady rate. No changes to analysis, route, paint or other landscapes in this pass.
- Typecheck, lint, all 77 test files, production build and whitespace passed. Existing shared chunk warning remains. Added tests in tests/redline.test.ts for input freshness, acceleration, coasting, suspension, cadence at 30/60/120 Hz, reduced motion, framing and the 5 km seam at speed.
- Playwright Chromium on Linux with SwiftShader and a temporary drive-state probe. With generated local tones at Low 360×240, sampled 55.0 → 64.5 km/h, then 55.2 after pause. At Standard 640×400 the sampled target mostly stayed at cruise and the speed only reached 55.5 in the samples. Software rendering was slow, so sustained Standard response remains unverified. Two Low 390×844 reduced-motion screenshots during playback matched byte for byte. [Standard 1152×720 at speed](evidence/redline/rl02/fast.jpg) used a synthetic 155 km/h target for framing. No browser or shader errors observed. Existing clock and readback warnings remain.
- Review acceleration, coasting and camera feel with real music on native hardware. Native performance remains unmeasured. Stop before the next region pass pending owner approval.

## Redline RL01 — First Drive — OWNER REVIEW PENDING — 2026-12-13

- Owner requested the sixth landscape with a first-drive review before extending the route. Added the lazy scene, selector, six factory paints and custom colour in App, scene registry and AudioControls. New redline scene modules implement an original 3D wedge, Golden Plains, procedural sunset, automatic drive and bounded mouse look. Preview cruises at 55 km/h regardless of audio. Reduced motion holds the scene still.
- Typecheck, lint, all 77 test files, build and whitespace passed. Existing shared bundle warning remains. tests/redline.test.ts covers cadence, pose at the 5 km seam, framing and palette.
- Playwright Chromium with SwiftShader. Standard 1152×720 [drive](evidence/redline/rl01/first.jpg), [mouse look](evidence/redline/rl01/side.jpg) and [paint controls](evidence/redline/rl01/options.jpg). Custom turquoise survived switching to Bloom and back. Low [portrait](evidence/redline/rl01/phone.jpg) at 390×844 and [ultrawide](evidence/redline/rl01/wide.jpg) at 1680×720. Two reduced-motion frames were pixel identical. Confirmed movement between normal frames and sampled six distances in a temporary browser probe including both ends of the loop. Final runs had no page or shader errors. Existing Three.Clock and readback warnings remain.
- Native GPU performance and owner visual approval remain open. Stop here for car, camera and sunset review. RL02 driving dynamics needs separate approval. Later passes cover regions, highway detail, musical choreography, Full Throttle, polish and validation.

## Nocturne 3.0 — OWNER APPROVED — 2026-12-13

- Owner signed off on the full redesign through `c0f6e05`, including the [street adjustments](evidence/nocturne/street/high.jpg), [Sleeping Giants](evidence/nocturne/sleeping-giants/sequence.jpg), musical response and performance on their side. This closes the design review and supersedes prior Nocturne 3.0 owner-review reminders.
- Checked the scene, tests and help for obsolete ripple, rain-speed and tower blackout references. No further cleanup needed there. This checkpoint changes documentation only. The previous pass recorded typecheck, lint, 76 test files, build and Chromium previews. No independent native GPU measurements or full NT23 soak were recorded for this revision.
- No further Nocturne work scheduled.

## Nocturne 3.0 — Street placement — OWNER REVIEW PENDING — 2026-12-13

- Owner liked The Sleeping Giants and asked to fix the stairs and vending machine. Street now connects the right pavement to a supported railway service landing. The cabinet faces across the left walkway and sits within the storefront. Street, NeonAds and CityLife share the NOVA mounting position to keep the sign and sparks aligned above the stair approach. Music response, camera and skyline unchanged.
- Typecheck, lint, 76 test files, build and whitespace passed. Existing bundle warning remains. Playwright Chromium with SwiftShader, 1152×720, controls hidden and held synthetic inputs for [Standard](evidence/nocturne/street/verse.jpg) and [High with train](evidence/nocturne/street/high.jpg). No page or shader errors. Existing clock and readback warnings remain.
- Next is owner review of the street composition. Native GPU performance was not measured.

## Nocturne 3.0 — The Sleeping Giants — OWNER REVIEW PENDING — 2026-12-13

- Owner chose A to replace blinking megastructures. Updated grid, Megastructures and AudioControls help. Scattered rooms and aviation lights remain steady. Section energy gradually fills window groups, builds charge the vertical shafts and the three frames awaken together. Breakdowns and silence drain power from the roof down. The high bridges carry a slow light cycle. Kept street-level hits, train timing and shared analysis unchanged.
- Typecheck, lint, 76 test files, production build and whitespace passed. Existing bundle size warning remains. Updated nocturneDistrict tests for timing at 30/60/120 Hz, isolation from individual instruments, build cancellation, groove holds, reduced motion and reactivity.
- Playwright Chromium with SwiftShader and synthetic timelines. [Skyline crops](evidence/nocturne/sleeping-giants/sequence.jpg) show dormant, occupied, charging and awake in reading order. Standard for the first three, High for [awake](evidence/nocturne/sleeping-giants/high.jpg) and [retreat](evidence/nocturne/sleeping-giants/quiet.jpg), all 1152×720. Two settled [Low portrait](evidence/nocturne/sleeping-giants/portrait.jpg) idle frames at 390×844 with reduced motion were identical a second apart. No page or shader errors. Existing clock and readback warnings remain.
- Separate 57 s generated WAV through the file player with final drawing disabled for timing. One drop at 30.116 s. Power held at maximum from 32.498 to 47.215 s, returning to zero at 52.714 s.
- Next is owner review of skyline pacing with real music. Native GPU performance and the full NT23 soak remain unverified.

## Nocturne 3.0 N3-06 — Railway signals and cinematic polish — OWNER REVIEW PENDING — 2026-12-13

- Owner requested a replacement for instrument-driven smoke and raindrops, approved N3-05 with that change and authorized cinematic polish. Crossing and district now send paired pink chevrons outward on qualifying bass hits and fill them amber on builds. VisualState, grid and LightingDriver reuse the existing magenta attack. Removed the musical ripple pool, Street spray and songShape rain multiplier. Updated AudioControls help and the NT23 probe.
- Rain, Steam, sceneLights, Atmosphere and WetGround keep ambient precipitation, small natural puddle disturbances, drifting mist and train draft. Softened fixture spill in the weather, compressed bright wet highlights and added a subtle edge vignette in nocturne.css. Camera and train timing are unchanged.
- Typecheck, lint, 76 test files, production build and whitespace passed. Existing bundle size warning remains. Replaced puddle attack tests with bass acceptance, suppression and railway travel checks. Added weather light smoothing coverage at 30/60/120 Hz.
- Chromium with SwiftShader, held synthetic states at 1152×720 for Standard [bass](evidence/nocturne/n3-06/groove.jpg), [build](evidence/nocturne/n3-06/build.jpg) and High [express](evidence/nocturne/n3-06/high.jpg). Low [portrait](evidence/nocturne/n3-06/portrait.jpg) at 390×844 with reduced motion. Two settled idle frames one second apart were identical. No shader or page errors. Existing clock and readback warnings remain. A separate 57 s generated WAV timing run through the file player with final drawing disabled gave 19 bass attacks and one drop at 30.133 s.
- Next is owner review of signal readability and weather during real music. Native GPU performance and the full NT23 soak remain unverified.

## Starsector jumps only on a drop at the hype — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- The owner reported hypertravel triggering too often and sometimes before the hype moment, and asked that only 80% of the hype (FIELD) trigger it; they chose the recommended option. A jump now needs a drop with FIELD at 80% or more, at the drop or within 3 s after it. A steady groove and a build-up still charge the drive, to at most 90%, and can no longer jump by themselves. Previously a groove jumped after about 7 s and any detected drop jumped at once.
- Changed Starsector `flight.ts` (`FLIGHT.hype`, `hypeWindow`, the `armed` window; `buildCap`/`buildWarp` renamed `chargeCap`/`heldWarp` and now apply to every charge). Because a charge can now wait through a long groove, the route keeps moving during a charge, and the charge lets go before the next destination dissolves in. Updated the Starsector help in `AudioControls.tsx` (that hunk only), `tests/starsector.test.ts` (five tests rewritten for the new rule, one added) and `scripts/verify-starsector-structure.ts` (the drop check now requires FIELD at 80%). Decision in `DECISIONS.md`.
- PASS for typecheck, lint on the changed files, and 451 tests. The new test fails on the old code: an early drop jumped. [Browser check](evidence/starsector/structure/README.md) in headless Brave with the generated BR9 song, in a temporary worktree of HEAD plus this change: all five checks pass. The drop came at 30.20 s with FIELD at 0.69, and ignition followed at 30.71 s as FIELD reached 0.82.
- Known limits: a drop in roughly the first 20 s of a song, or straight out of near-silence early on, can take 4–5 s to bring FIELD to 80% and then does not jump. Real songs not checked.
- Follow-up the same day: the owner found the drive stuck at 90% (a groove filled it and could no longer jump) and chose the recommended fix: grooves no longer charge the drive at all. Only a build-up charges it, and the charge lets go as soon as the build falls below its hold level, even if the beat continues. A steady beat still drives debris, trails, speed and the tunnel's length. Removed the groove timer (`FLIGHT.groove`, `grooveTime`) from `flight.ts`, updated the help text and three tests. PASS for typecheck, lint, 452 tests and the browser check rerun (5/5: drop at 30.17 s with FIELD 0.67, ignition at 30.67 s with FIELD 0.81, arrival at Vesper).

## Nocturne 3.0 N3-05 — Musical choreography — OWNER REVIEW PENDING — 2026-12-13

- Owner approved N3-04 and requested N3-05. Updated Nocturne's songShape, grid, Street, LightingDriver, Atmosphere, Skyline and AudioControls help. Builds fill reflected curb strips from the gate. Drops reverse the sweep in amber. Rhythmic sections lift bass waves up the towers. Breakdowns dim the skyline, cool the mist and ease the rain. Shared analysis and train timing are unchanged.
- Typecheck, lint, 76 test files, production build and whitespace passed. Added coverage in nocturneDistrict and nocturneSongShape for wave direction, groove gating, breakdown and controls. Existing chunk warning remains.
- Playwright Chromium with SwiftShader and held synthetic states at 1152×720. Standard [build](evidence/nocturne/n3-05/build.jpg), [groove](evidence/nocturne/n3-05/groove.jpg), [breakdown](evidence/nocturne/n3-05/quiet.jpg) and High [drop](evidence/nocturne/n3-05/high.jpg). Settled [Low portrait](evidence/nocturne/n3-05/portrait.jpg) at 390×844 with reduced motion was pixel identical one second apart. No page or shader errors. Existing clock and readback warnings remain.
- Separate 57 s generated WAV through the file player with final drawing disabled for timing. Build peaked at 0.857, one drop at 30.115 s and 17 bass hits. Groove fell from 0.958 at 46 s to 0.088 at 47 s as the breakdown began.
- Next is owner review with real music and native GPU performance. N3-06 cinematic polish awaits approval.

## Nocturne 3.0 N3-04 — Living city — OWNER REVIEW PENDING — 2026-12-13

- Owner approved N3-03 and requested N3-04. `Street` and `NeonAds` add an animated ORBIT projection on the shutter and a NOVA neon blade with intermittent dimming and sparks. `Skyline` and `CityLife` add a rooftop cooling fan and two air shuttle routes behind the towers. `cityMotion` uses the existing district clock. `NocturneScene` passes reduced motion through to suppress faults. Music analysis and train timing are unchanged.
- Typecheck, lint, 76 test files, production build and whitespace passed. `tests/nocturneCityLife.test.ts` covers opposing routes, pauses, bounded dimming and reduced motion. Existing bundle size warning remains.
- Playwright Chromium on Linux with SwiftShader and controls hidden. [Idle](evidence/nocturne/n3-04/idle.jpg) and [build](evidence/nocturne/n3-04/build.jpg) at Standard, [express and sparks](evidence/nocturne/n3-04/high.jpg) at High, all 1152×720. Build and crossing use held synthetic inputs and city times. Two frames of [Low portrait](evidence/nocturne/n3-04/portrait.jpg) at 390×844 with reduced motion were pixel identical a second apart. No page or shader errors. Existing Three.Clock and readback warnings remain.
- Next is owner review of city activity. Native GPU performance and real-song timing remain manual checks. N3-05 musical choreography awaits approval.

## Nocturne 3.0 N3-03 — Rain and atmosphere — OWNER REVIEW PENDING — 2026-12-13

- Owner approved the N3-02 skyline visually and selected atmosphere next. Preserved the city, camera, train schedule, audio analysis and musical mappings.
- `Rain`, `rain` and `sceneLights` redistribute the same streak counts toward the street and include storefront and train lights. `WetGround` scatters highlights by pavement roughness and varies where rain lands. `Steam` and `steam` add a fourth vent and curved plumes. `Atmosphere` and `LightingDriver` add drifting mist below the track.
- Typecheck, lint, 75 test files, production build and whitespace checks passed. Added rain depth and local light tests in `tests/nocturneRain.test.ts`. Existing bundle-size warning remains.
- [Playwright evidence and limitations](evidence/nocturne/n3-03/README.md) covers all three quality presets, the reduced-motion freeze and the generated fixture. With drawing disabled the track triggered one drop and one express. Software rendering is too slow for reliable musical timing.
- Next is owner review of the atmosphere in motion. Real-song timing and native GPU performance remain manual checks.

## Nocturne 3.0 N3-02 — City reconstruction — OWNER REVIEW PENDING — 2026-12-13

- Rebuilt the skyline after the owner found the N3-01 landmark too small. `Megastructures`, `DistrictParts`, `Skyline` and `skyline` now place a foundry, central station and refinery beyond six lower blocks, with four more silhouettes behind them. The three roofs stand 111, 138 and 134 m above the street. The two cable-supported bridges recede to the station.
- Reframed `NocturneScene` and lifted overhead cables in `ArchitectureDetails`. Narrow screens compress the distant district horizontally. `grid` drives 24 illuminated floors per tower. Existing frequency mappings, wave timing, drop response and train scheduling are unchanged.
- Passed typecheck, lint, 75 test files, production build and whitespace checks. `nocturneSkyline.test.ts` checks the crown, bridge clearance, bass ripple and portrait framing. The existing bundle size warning remains.
- Playwright on Linux Chromium with software rendering and controls hidden. [Idle](evidence/nocturne/n3-02/idle.jpg), [build](evidence/nocturne/n3-02/build.jpg) and [express crossing](evidence/nocturne/n3-02/drop.jpg) at 1152×720 show both bridges clear of the train. [Reduced motion at 390×844](evidence/nocturne/n3-02/portrait.jpg) shows all three facades with the outer edges cropped. Build and crossing used held synthetic inputs and event ages. No page errors observed. Three.Clock and pixel readback warnings remain.
- Next is owner review of scale, framing and motion. Real-song timing and native GPU performance remain manual checks.

## Nocturne 3.0 N3-01 — Interconnected megastructures — OWNER REVIEW PENDING — 2026-12-13

- Replaced the reactor with three industrial towers and two illuminated bridges. `Megastructures`, `Skyline` and `DistrictParts` draw the landmark. Lower factory roofs, fewer upper windows and a higher view reveal the skyline. Updated Nocturne's scene help and removed the rotor from `Crossing`.
- `LightingDriver` drives `district.grid` using the existing bass, midrange, treble and song structure signals. Builds light floors upwards. Strong bass hits travel across both bridges. Drops briefly cut power from left to right and send light up each tower. Train dispatch and street timing are unchanged.
- Typecheck, lint, 75 test files, production build and whitespace checks passed. District and skyline tests cover independent bands, overlapping hits, drop recovery, motion controls, resets and camera range. Existing bundle size warning remains.
- Playwright on Linux Chromium with software rendering, Standard quality, controls hidden. See [idle](evidence/nocturne/grid/idle.jpg), [build](evidence/nocturne/grid/build.jpg) and [crossing](evidence/nocturne/grid/drop.jpg) at 1152×720 and [reduced motion](evidence/nocturne/grid/portrait.jpg) at 390×844. Both bridges remain visible on portrait with the outer towers cropped. The build and crossing hold synthetic inputs and event ages for inspection. No page errors observed. Three.Clock and pixel readback warnings remain.
- Next is owner review of this landmark in motion, including real-song timing and native GPU performance. The rest of N3-02 remains pending.

## Nocturne 3.0 N3-01 — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Rebuilt the near street in place with a lower drifting camera, shuttered shop, vending cabinet, freight entrance, wet pavement, brighter rain and vent steam. Nocturne's new `Street`, `Crossing`, `DistrictParts` and `district` use the existing visual state, song structure and reflection pass. The reactor spins above an elevated railway. Regular trains follow section energy, builds prepare the track and a detected drop calls a four-second express if available. Strong bass hits throw spray above the central ripple.
- Added High to the shared selector and quality types. Nocturne uses a higher pixel ratio cap, reflection resolution, rain count and steam detail. Other scenes use Standard rendering when High is selected. Updated the Nocturne help and added `tests/nocturneDistrict.test.ts`.
- PASS for typecheck, lint, build, whitespace and 75 test files. [Browser evidence and limitations](evidence/nocturne/n3-01/README.md) covers Standard, High, Low portrait and generated file timing. The software renderer missed the drop in continuous playback. The separate drawing-disabled run detected one crossing and bass waves. Existing bundle and Three.Clock warnings remain.
- Next is owner review of the playable slice, including real-song feel and native GPU performance. N3-02 city reconstruction awaits approval.

## Bloom seam off at rest — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner asked for the beam in the middle to be off when the landscape loads. Bloom `music.ts` now outputs a fill of 0 at rest instead of 1, and `BloomScene.tsx` starts the seam uniforms at 0, so the first frame is dark too. Updated comments in `monolith.ts`, two rest cases in `tests/bloomMusic.test.ts`, and `DECISIONS.md`. Playing behaviour is unchanged.
- PASS for the full test suite (437 cases), typecheck and lint on the changed files. An idle headless render (temporary worktree, reduced motion) shows the seam as a faint dim groove with no lit spot at its base, and the bright zigzag reflection in the lake gone. This makes the idle frame differ from the committed code, unlike the song-shape change below. Updated the two rest checks in `scripts/verify-bloom-level-bars.ts` (`idleOff`, `pauseTurnsSeamOff`); not rerun, so its committed evidence still shows the old lit seam. No commit or push.

## Bloom song shape: builds charge the aurora, drops release a storm — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner asked to make Bloom more reactive to song structure. My first answer only proposed a modest plan; the owner said almost nothing had changed and asked me to be bold. Bloom `music.ts` adds `SONG` and three envelopes (build charge, drop storm, loud-section energy), a river surge and new outputs. A build quickens the aurora and stretches its curtains, darkens the sky behind them, lifts the mist up the slopes, speeds and brightens the rivers, and gathers a halo round the seam. A drop sets off an aurora storm. The curtains flare, grow and race, the sky round them and the land take their colour, and a surge runs down every river. Loud sections keep a brighter, taller, quicker aurora. Shader changes are in `sky.ts`, `ranges.ts`, `rivers.ts` and `monolith.ts`, with wiring in `BloomScene.tsx`. Updated the Bloom help in `AudioControls.tsx` (that hunk only), `tests/bloomMusic.test.ts` (bounds) and `tests/bloomStructure.test.ts` (six cases), and added `scripts/verify-bloom-song-shape.ts`. `water.ts` is untouched. Decision in `DECISIONS.md`.
- PASS for 74 test files (433 cases), typecheck and lint on the changed files. [Browser check](evidence/bloom/song-shape/README.md) in headless Brave with the generated BR9 song: all ten checks pass, at Standard, at Low and under reduced motion, with no console errors. At the drop the sky's mean luminance rose from 0.353 (before) to 0.563, and its saturation from 0.238 to 0.374. The intro measured the same as before. Idle frames under reduced motion are pixel-identical to the committed code at Standard and Low. A before/after image is included. The first run caught a bass flash stacking onto the storm and turning the snow nearly white, which is fixed. The production build ran inside the check, in a temporary worktree of HEAD plus this change, to keep separate uncommitted Nocturne/App/quality/Bloom water work out of it.
- Not verified: real songs, owner art review, the storm's comfort and the aurora's motion speed on a real display, native GPU cost. Next is owner review. No commit or push.

## Song structure: brief silence pauses instead of restarting — IMPLEMENTED / OWNER REVIEWED — 2026-12-13

- Owner approved fixing the FIELD spikes found while reviewing the trail surge (committed as 59ffb46). `src/audio/music/structure.ts` adds `STRUCTURE.gapHold` (1.5 s) and a `gap` timer. While music is live, a shorter silence pauses the structure, and only the drop envelope keeps fading. Thresholds unchanged. Added a case to `tests/bloomStructure.test.ts` covering a chopped intro whose sound returns over three part-silent frames, a drop after a 1 s pause, and a long silence. With the pause disabled the case fails (FIELD jumps 0.58 in a frame, and a separate run misses the post-pause drop entirely). With it, FIELD moves under 0.02 per frame and the drop is found at 30.42 s. Made `scripts/verify-nocturne-structure.ts` use the furthest the fog reaches within 3 s of the drop, after a polling stall made its single 1 s sample miss the clearing. Decision in `DECISIONS.md`.
- PASS for 74 test files (427 cases), typecheck, and lint on the changed files. Browser checks in headless Brave with the generated BR9 song all pass: Starsector 5/5, Nocturne 5/5, Crimson 7/7. They ran in a temporary worktree of HEAD plus this change, to keep separate uncommitted Nocturne/App/quality/Bloom work in the main tree out of the build. Committed evidence was not replaced because the song has no gaps and the values matched earlier runs. Full-project lint still fails on that separate work (`NocturneScene.tsx:81`).
- Owner tested on their own machine and reported the brief FIELD peaks are gone and the song structure makes more sense. Not separately reported: a drop after a pause, or each scene's response. Silence of 1.5 s or more still restarts the warm-up. No push.

## Starsector trail surge on maintained FIELD peaks — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner reported brief FIELD spikes firing the trail surge (the "dash") and asked for it to trigger only on maintained peaks. Starsector `streaks.ts` adds `TRAIL_SURGE` (on 0.6, off 0.5, hold 2 s) and a held timer. Updated the Starsector help in `AudioControls.tsx` (that hunk only) and added a test to `tests/starsector.test.ts`. Decision in `DECISIONS.md`.
- PASS for 74 test files (426 cases), typecheck and production build, with lint clean on the changed files. The new test replays the owner's pattern of sub-second spikes to full at 30, 60 and 120 Hz without a surge, then surges after a 2 s hold and releases below 50%. Full-project lint fails on a warning in `src/scenes/nocturne/NocturneScene.tsx:81`, part of separate uncommitted Nocturne work in the tree (district, crossing, street, express train) that this task did not touch. No browser check, because the build would include that work in progress.
- Diagnosis of the spikes: any brief silent gap restarts the shared structure layer, which re-seeds from the next frame. A simulated chopped intro reproduces the jumps both before and after the opening-window fix. Proposed next: let gaps under ~1.5 s pause the structure instead of restarting it. No commit or push.

## Nocturne atmosphere-only drop — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner found the panels lighting up completely at the peak of a song; a softer 35% even lift (not committed) still felt out of place, and the owner chose an atmosphere-only drop. Nocturne `songShape.ts` drops `surgeMix` and adds `surgeDepth`, `fogClear` and a fog-clear envelope. `visualState.ts` no longer lifts any fixture at a drop; the gate glow and depth light bloom and the fog clears instead. Updated the Nocturne help in `AudioControls.tsx`, `tests/nocturneSongShape.test.ts` and `scripts/verify-nocturne-structure.ts`. Decision in `DECISIONS.md`.
- PASS for 74 test files (425 cases), typecheck, lint, production build and whitespace. A new test plays the same song with drop detection switched off and checks that magenta, violet, bridge, panel and detail levels are identical frame by frame. [Browser check](evidence/nocturne/structure/README.md): all five checks pass. At the drop the gate glow rose from 0.24 to 0.54 and the fog cleared from 61.7 m to 79.3 m, easing back to 74.6 m by 36 s. A before/after image at the drop is included.
- Next is owner review with real songs. No push.

## Starsector drop opens the tunnel; bolder FIELD trace — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner asked for another look at Starsector after the structure fixes and approved both proposals. Changed Starsector `flight.ts` (`FLIGHT.buildWarp`, build-held warp curve, ignition starts from the current warp) and `resonance.ts` (FIELD trace 2.2 px over a dark outline). Added three assertions to `tests/starsector.test.ts`; the hold assertion fails on the old code (warp 0.62) and passes now. Decision in `DECISIONS.md`. A groove charge, timings, the DRIVE readout, the route and the shared structure layer are unchanged. This revisits the owner-approved Starsector at the owner's request.
- PASS for 74 test files (424 cases), typecheck, lint, production build and whitespace. [Browser check](evidence/starsector/structure/README.md) in headless Brave with the generated BR9 song: all five checks pass. Warp held at 0.24 (was 0.62) and the drop took it from 0.25 to 1 in 1.6 s. A before/after comparison shows Aurelia still in view during the held build, and the FIELD trace now stands out over the Vesper nebula.
- Next is owner review with real songs: whether the build still feels charged enough, and whether the drop now lands. No push.

## Song structure opening-window fix — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner approved fixing the false build at song start found by the Crimson browser check, after committing Crimson as 040a13b. In `src/audio/music/structure.ts`, every average follows the level with a 0.15 s time constant for the first second of audible music, so a mostly silent first analyser frame can no longer seed the section low. Thresholds unchanged. Added a regression case to `tests/bloomStructure.test.ts` with 1-, 3- and 6-frame partial openings; it failed before the fix (3-frame case) and passes after. Decision in `DECISIONS.md`.
- PASS for 74 test files (424 cases; all existing Bloom, Starsector, Nocturne and Crimson cases unchanged), typecheck, lint, production build and whitespace. Browser checks rerun in headless Brave with the generated BR9 song: [Crimson](evidence/crimson-horizon/structure/README.md) now passes all seven checks (intro build 0.33 → 0.00). [Nocturne](evidence/nocturne/structure/README.md) and [Starsector](evidence/starsector/structure/README.md) still pass all five each, with the same timings. Bloom's browser check was not rerun; its unit cases pass.
- Next is owner review of all three scenes with real songs, especially intros. No push.

## Crimson Horizon builds and drops (step 4, second scene) — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner approved the proposal: brighter rims and thicker haze on builds, a large valley wave and a sun flare on drops, constant walking. Added `src/scenes/crimson-horizon/songShape.ts`, `tests/crimsonSongShape.test.ts` and `scripts/verify-crimson-structure.ts`. Updated Crimson `valley.ts` (shared `launchValleyWave`), `material.ts` (`songRim`), `CrimsonHorizonScene.tsx`, the Crimson help in `AudioControls.tsx` and `DECISIONS.md`. Shared structure thresholds, walking speed and other scenes are unchanged.
- PASS for 74 test files (423 cases; all prior Crimson tests unchanged), typecheck, lint, production build and whitespace. The new unit tests cover build, one drop wave and flare, Reactivity 0, Legacy, steady music and reduced motion. [Browser check](evidence/crimson-horizon/structure/README.md) in headless Brave with the generated BR9 song: the build lifted the rims to 0.88 and the haze density from 0.19 to 0.51. The flare and the drop wave (strength 1.39) started at 30.16 s, the flare faded by 41 s and travel held at 24 units/s.
- FAIL for the browser check's quiet intro: the build read 0.33 during the steady intro. Diagnosis: the shared structure layer seeds its averages from the first audible frame, which can be a mostly silent analyser window, so the seed lands low and the opening reads as a rise. This is pre-existing in `src/audio/music/structure.ts` and affects every scene; Nocturne's run happened to seed on a full frame. Not fixed here because it is outside the approved scope; fixed separately (entry above).
- Committed as 040a13b. Next is owner review with real songs. Lavender Peaks remains without structure. No commit or push.

## Starsector 3D cockpit — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Sculpted the interceptor in `src/scenes/starsector/cockpit.ts` with beveled metal, recessed instrument glass, raised switches and regional lighting. `StarsectorScene.tsx` and `hud.ts` share the camera travel and screen projection. Kept the steady flight, six meter inputs, route, hyperdrive timing and shared audio analysis.
- PASS for typecheck, lint, build, whitespace, 73 test files and 28 Starsector cases. Added a display geometry and map alignment regression in `tests/starsector.test.ts`. Existing bundle-size and Three.Clock warnings remain.
- Playwright on Linux, Chromium 159 software WebGL. [Dashboard before and after](evidence/starsector/cockpit/comparison.jpg) and [full cockpit](evidence/starsector/cockpit/interceptor.jpg) use the same synthetic Aurelia inputs at 1440×900 Standard, with app controls hidden. [Flight checks](evidence/starsector/cockpit/flight.jpg) show Vesper and Glacialis at opposite mouse limits, full-scale meters on Glacialis, hyperdrive and the Abyss at 1152×720 Low. Also checked the compact map at 390×844 with reduced motion. In a separate run without overrides, pointer movement shifted the map roughly 20 CSS pixels either way at 1440×900 and reduced motion returned it to center.
- Next is owner review of cockpit depth and mouse feel. No new real-song or native GPU measurement for this pass.

## Starsector — COMPLETE / OWNER APPROVED — 2026-12-13

The owner approved Starsector in full, including the final asteroid entrances and environmental depth in `a2463c2`. Real-song responsiveness was approved and the owner reported satisfactory GPU performance on their machine. No further Starsector work is pending.

## Starsector asteroid entrances and depth — IMPLEMENTED — 2026-12-13

- Owner approved real-song responsiveness and reported satisfactory GPU performance on their machine before this pass. No additional bass treatment requested. No new native GPU measurement.
- Changed Starsector `asteroids.ts`, `flight.ts`, `StarsectorScene.tsx`, `space.ts`, `glacialis.ts`, `abyss.ts` and `tests/starsector.test.ts`. Asteroids enter at the back, then coast through quiet sections. Region-specific parallax and approach distance give the layers different apparent speeds. No changes to bass, jump timing, shared analysis or trail settings.
- PASS for typecheck, lint, build, whitespace, 73 test files and 27 Starsector cases including repeated surges at 30, 60 and 120 Hz. [Playwright comparison](evidence/starsector/depth/comparison.jpg) in Chromium software WebGL, Standard, 960×600. Top two rows show 1, 2, 4 and 12 seconds of a synthetic controller sequence, with onset events stopping at 5 seconds. Bottom four rows compare held region distances of 0 and 35 with elapsed time advancing. Existing bundle-size and Three.Clock warnings remain.
- Next is owner review of these visual changes. No outstanding bass pass. No push.

## Starsector reduced trail density — IMPLEMENTED — 2026-12-13

- Reduced counts by about one third in `streaks.ts` and updated `tests/starsector.test.ts`. Peak capacity is 3,180 on [Standard](evidence/starsector/trails/fewer-peak.png) and 1,590 on [Low](evidence/starsector/trails/fewer-low.png). Playwright Chromium software WebGL at 1152×720 with held peak inputs.
- PASS for 73 test files, typecheck, lint, build and whitespace. A minute of synthetic structure inputs at 30, 60 and 120 Hz produced identical offsets to 400876d on every frame. Next is owner review with real music. Native performance unverified. No push.

## Starsector structure-driven star trails — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Updated Starsector `streaks.ts`, `flight.ts`, `StarsectorScene.tsx`, Options help in `AudioControls.tsx` and `tests/starsector.test.ts`. FIELD now controls a separate trail surge at 60% with release below 50%. No changes to the shared analyzer, debris, route or jump timing.
- PASS for 73 test files including 25 Starsector cases, typecheck, lint, build and whitespace. Controller checks cover 30, 60 and 120 Hz. Playwright Chromium, software WebGL at 1152×720 with synthetic settled trail states and a fixed camera and trail phase. Compare [59%](evidence/starsector/trails/field-before.png), [60%](evidence/starsector/trails/field-surge.png), [peak](evidence/starsector/trails/field-peak.png) and [Low peak](evidence/starsector/trails/field-low.png). Also checked hold, release and tunnel composition. Existing bundle-size and Three.Clock warnings remain.
- Next is owner review of surge frequency and visibility with real music. Native GPU performance remains unverified. No push.

## Starsector celestial pulse rollback — IMPLEMENTED — 2026-12-13

- Removed bass-driven scaling and expanding rings from Starsector `space.ts`, `abyss.ts` and `glacialis.ts`. Removed ripple history from `flight.ts` and `StarsectorScene.tsx`. Updated Options help and `tests/starsector.test.ts`. Retained steady flight and the softer lighting.
- PASS for 73 test files, typecheck, lint, build and whitespace. Playwright Chromium software WebGL at 960×600 produced byte-identical screenshot pairs for each of four regions with wave strength 0 and 1 at a held age of 0.1 seconds and all other inputs fixed. Existing chunk and Three.Clock warnings remain. Real-song appearance and hardware performance unverified.
- Next is choosing a replacement bass response. No new effect implemented or pushed.

## Starsector steady flight — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner chose forward debris and star trails with a steady cockpit. Removed automatic steering and roll from Starsector `flight.ts`, `StarsectorScene.tsx`, `hud.ts`, `glacialis.ts`, `space.ts`, `asteroids.ts` and `streaks.ts`. Removed the blue console wave in `cockpit.ts`. Updated `AudioControls.tsx`, `tests/starsector.test.ts` and `DECISIONS.md`. Mouse look, celestial ripples, instruments and jump timing remain intact.
- PASS for 73 test files including 23 Starsector cases, typecheck, lint and production build. [Silent motion preview](evidence/starsector/steady/flight.mp4) in Playwright Chromium with software WebGL, 960×600. Synthetic 120 BPM inputs drive the controller during recovery with player controls hidden. Existing chunk-size and Three.Clock warnings remain.
- Next is owner review of forward speed and trail density with real music. Native performance and real-song sync remain unverified. No push.

## Starsector flight between jumps — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner approved aggressive slalom and bass ripples originating at each region's primary object. Added Starsector `asteroids.ts`, updated `flight.ts`, `StarsectorScene.tsx`, `space.ts`, `glacialis.ts`, `abyss.ts`, `streaks.ts`, the Starsector help in `AudioControls.tsx`, `tests/starsector.test.ts` and `DECISIONS.md`. Jump rules, shared song analysis and other scenes are unchanged.
- PASS for 73 test files including 23 Starsector cases, typecheck, lint, production build and [Playwright flight checks](evidence/starsector/slalom/README.md). The generated song exposed weak motion in the loud section after landing. With the section-aware adjustment, the ship passed six large rocks in ten seconds during recovery and coasted out during the breakdown. Existing bundle-size and Three.Clock warnings remain.
- Next is owner review with real music, especially the pace of alternating turns and kick visibility. Native performance and real-song sync for this pass remain unverified. The project implementation skill was unavailable. Followed the documented workflow. No push.

## Nocturne builds and drops (step 4 of 4, first scene) — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner chose Nocturne and approved brightening windows instead of faster sequencing. Added `src/scenes/nocturne/songShape.ts` and `tests/nocturneSongShape.test.ts`; updated Nocturne `visualState.ts`, `LightingDriver.tsx`, `Rain.tsx`, the Nocturne help in `AudioControls.tsx`, and added `scripts/verify-nocturne-structure.ts`. Decision in `DECISIONS.md`. Shared structure thresholds, existing Nocturne timing, Manual and other scenes unchanged.
- PASS for 73 test files (410 cases; all prior Nocturne tests unchanged), typecheck, lint and production build. [Browser check](evidence/nocturne/structure/README.md) in headless Brave with the generated BR9 song: the build closed the fog from 73.9 to 62.3 m and brightened the nearest window from 0.07 to 0.25; one surge started at 30.12 s, took the main sign from 0.14 to 0.81 and faded by 41 s.
- Next is owner review with real songs, including whether the drop flare is comfortable on their display. Lavender Peaks and Crimson Horizon remain without structure. No commit or push.

## Song structure real-song review (step 3 of 4) — OWNER REVIEWED / NO TUNING NEEDED — 2026-12-13

- Owner played Pendulum – Propane Nightmares and two other tracks in Starsector on their own machine. Reported no false drops, and the hyperdrive triggered at appropriate hype moments, better than before. Thresholds in `src/audio/music/structure.ts` stay unchanged; no code changes.
- Not reported: missed drops, how the Subspace Resonance FIELD trace behaved, and a drop after complete silence (the known warm-up limitation). Bloom's structure response was not re-reviewed.
- Next is step 4 (other scenes react to builds and drops), which needs a scene choice and separate approval. No push.

## Starsector Subspace Resonance readout — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner requested a cockpit display of song structure under a scientific name; chose the glass HUD upper left and "Subspace Resonance" (FIELD = section loudness, PRESSURE = build-up, RUPTURE = drop). Step 2 was committed first as c23a46b. Added `src/scenes/starsector/resonance.ts`; updated `hud.ts`, `StarsectorScene.tsx`, `tests/starsector.test.ts`, `scripts/verify-starsector-structure.ts` and `DECISIONS.md`. No flight, audio or threshold changes.
- PASS for 72 test files (407 cases, including 19 Starsector), typecheck, lint, production build and whitespace. A new test checks a fixed 100 ms sampling rate at 30, 60 and 144 Hz, one marker per drop, clearing on a new source and stall handling. Its first version compared 32-bit trace values exactly and was corrected to a tolerance. [Browser check](evidence/starsector/structure/README.md) in headless Brave with the generated BR9 song: flight checks still pass, and the trace shows the build, the drop marker and the louder section at 1440×900, 1152×720 and 1920×1080, and is hidden at 390×844. A dark backing was added after the first run showed poor contrast over the tunnel.
- Next is owner review of the readout's look and step 3 (real-song tuning). No commit or push.

## Starsector builds and drops (step 2 of 4) — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner approved step 2. Starsector `flight.ts` now reads the shared song-structure layer: a build charges the drive and holds it at 90%, and the drop launches the jump. The groove detector remains the fallback. Ignition grows the warp and the charge from their current values. Updated the Starsector help in `AudioControls.tsx`, added two cases to `tests/starsector.test.ts`, added `scripts/verify-starsector-structure.ts` and recorded the decision in `DECISIONS.md`. Shared structure thresholds, other scenes, tunnel length and recovery are unchanged.
- PASS for 72 test files (406 cases, including 18 Starsector), typecheck, lint, production build and whitespace. [Browser check](evidence/starsector/structure/README.md) in headless Brave with the generated BR9 song through the real file adapter: the build charged at 24.1 s and held at 0.90, the drop was detected at 30.13 s and ignition began on the same frame, and the ship arrived at Vesper. The first run of the unit test found the build reached its threshold only 2 s before the drop; the pickup now follows the build from its start and the charge starts at 0.45.
- Owner testing found the drive readout snapping from a low value to 100% when a drop launched mid-charge: the launch set the charge to full in one frame. Fixed by ramping the charge with the warp through ignition. Two new assertions fail with the old line and pass with the fix. All checks above were rerun after the fix.
- Next is step 3: owner plays permitted real songs with clear builds and drops on their hardware, then thresholds are tuned. A silent gap before a drop restarts the structure warm-up and falls back to the groove path. No push.

## Shared song structure (step 1 of 4) — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner approved step 1 of the song-structure plan: share Bloom's structure layer without changing behavior. Moved `src/scenes/bloom/structure.ts` to `src/audio/music/structure.ts` (comments only changed) and updated the imports in Bloom `music.ts` and `tests/bloomStructure.test.ts`. Narrowed the outdated ARCHITECTURE rule and recorded the decision in `DECISIONS.md`. No scene, threshold or audio analysis changes.
- PASS for all 72 test files (404 cases, including the 8 Bloom structure cases unchanged), typecheck, lint, production build and whitespace. The moved module differs only in its header comment. Existing chunk-size warning remains. No browser check was needed because rendering code is unchanged; Bloom behavior with real songs remains unverified as before.
- Next is step 2, which needs separate approval: Starsector charges on builds and jumps on drops, keeping the current hit detector as a fallback. Real-song threshold tuning (step 3) remains open. No commit or push.

## Starsector route map — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Replaced the center progress strip with four illustrated destinations, a moving interceptor, a gold charging path and a brief arrival highlight. Updated Starsector `hud.ts`, `flight.ts`, `StarsectorScene.tsx` and `tests/starsector.test.ts`. The compact map moves above the controls on narrow or short screens. No audio or jump tuning changes.
- PASS for 72 test files including 16 Starsector cases, typecheck, lint, build and whitespace checks. Linux Playwright Chromium with software WebGL and held flight inputs at 1920×1080 verified [cruise](evidence/starsector/navigation/map-idle.png), [charge](evidence/starsector/navigation/map-charge.png) and [arrival](evidence/starsector/navigation/map-arrival.png). Also checked [1152×720](evidence/starsector/navigation/map-small.png) and [390×844 reduced motion](evidence/starsector/navigation/map-portrait.png). The first layout overlapped the planet at launch and the controls in portrait. Both were corrected. Existing chunk-size and Three.Clock warnings remain.
- Owner authorized local commits. Base landscape committed as 0681f94. Next is owner review of map readability in flight. Native performance and real-song timing remain unverified. No push.

## Starsector cockpit meter alignment — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Corrected the angled meter geometry and peak height in `src/scenes/starsector/cockpit.ts`. Added a 38-bar bounds check in `tests/starsector.test.ts`. Travel guide remains a suggestion. No audio changes.
- PASS for all 72 test files, lint, typecheck and build. Linux Playwright Chromium, software WebGL at 1920×1080 with held meter inputs verified [full](evidence/starsector/meters/bars-full.png), [mixed](evidence/starsector/meters/bars-mixed.png) and [idle](evidence/starsector/meters/bars-idle.png) levels after correcting the temporary fixture. Existing chunk-size and Three.Clock warnings remain. Real-song review pending. No commit or push.

## Starsector busy passage trigger — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Updated `src/scenes/starsector/flight.ts`, `src/components/AudioControls.tsx`, `tests/starsector.test.ts` and `DECISIONS.md`. Removed the volume shortcut and required sustained, layered hits. Shared audio, tunnel duration and recovery are unchanged.
- PASS for 72 test files including 14 Starsector cases, typecheck, lint, production build and whitespace. In Linux Playwright Chromium 159 with software WebGL at 848×530 Low, generated 125 BPM playback stayed in cruise for the first 16 seconds of synchronized hits. Adding mid and high offbeats brought charge at about 21 seconds and tunnel at 25.7 seconds. Vesper appeared after 4 seconds of full flight. Existing chunk-size and Three.Clock warnings remain.
- Next is owner review with real music. Device performance and real-song timing remain unverified. No SS04 work, commit or push.

## Starsector SS03 The Abyss and shorter jumps — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Added `abyss.ts` after Glacialis. Updated Starsector `flight.ts`, `space.ts`, `glacialis.ts`, `cockpit.ts`, `hud.ts`, `StarsectorScene.tsx`, Options help in `AudioControls.tsx` and `tests/starsector.test.ts`. Recorded timing and art decisions in `DECISIONS.md`. Full tunnel flight lasts 2–4 seconds, then the exit clears before 20 seconds of scenery. Removed the projected sphere and kept the flight HUD, bass waves and meters.
- PASS for 72 test files including 13 Starsector cases, typecheck, lint, production build and [Playwright route and layout checks](evidence/starsector/ss03/README.md). Four jumps completed on continuous generated music. The regression test caught groove accumulation during exit and passed after restricting qualification to cruise. Existing chunk-size and Three.Clock warnings remain.
- Next is owner review of busy-track pacing, the cockpit and The Abyss before SS04 polish. Real-song sync and native performance remain unverified. No shared audio changes, new dependencies, SS04 work, commit or push.

## Starsector SS02 Glacialis — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Interpreted the owner's “next step” as SS02. Added `glacialis.ts` and updated Starsector `flight.ts`, `space.ts`, `cockpit.ts`, `hud.ts`, `StarsectorScene.tsx`, Options help in `AudioControls.tsx` and `tests/starsector.test.ts`. Decision recorded in `DECISIONS.md`. No new dependencies, shared analysis changes or SS03 work.
- PASS for 72 test files including 12 Starsector cases, typecheck, lint, production build, whitespace and [Glacialis verification](evidence/starsector/ss02/README.md). Playwright Chromium with software WebGL completed three music-driven jumps and returned to Aurelia. Existing chunk-size and Three.Clock warnings remain.
- Next is owner review of the ice field, trail response and three-region timing. Real-song sync, prior SS01 artistic review and native performance remain unverified. The Abyss (SS03) awaits separate authorization. No commit or push.

## Starsector SS01 response revision — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner approved a bright drive core, waves across the cockpit, independent meters and gradual hyperdrive growth. Updated Starsector `flight.ts`, `StarsectorScene.tsx`, `cockpit.ts`, `space.ts`, `streaks.ts`, Options help in `AudioControls.tsx` and `tests/starsector.test.ts`. Recorded the decision in `DECISIONS.md`. SS02 remains unstarted.
- PASS for 72 test files including ten Starsector cases, typecheck, lint, production build and [Playwright generated-audio review](evidence/starsector/response/README.md). Updated timing expectations after replacing the fixed charge. Existing Three.Clock and large chunk warnings remain. Compared the supplied visuals locally without inspecting the soundtrack.
- Next is owner review of kick visibility, meter sync, tunnel growth and dynamics with permitted music. Native latency and hardware performance remain unverified. The local file player can cover part of the right meter on smaller windows. No commit or push.

## Starsector SS01 — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-13

- Owner approved the first flight between Aurelia and Vesper. Added the interceptor mesh, projected HUD, procedural space, flight controller and star trails under `src/scenes/starsector/`. Integrated through `scene.ts`, `App.tsx` and `AudioControls.tsx`. Added `tests/starsector.test.ts` and recorded the design in `DECISIONS.md`. No changes to shared audio, other landscapes or dependencies.
- PASS for 72 test files, typecheck, lint and production build. Eight Starsector tests include generated spectra at 90, 125 and 155 BPM across 30, 60 and 120 Hz. A test caught and verified the fix for residual tunnel shading after exit. [Production screenshots, generated playback and limitations](evidence/starsector/ss01/README.md). Standard and Low rendered. Local playback reached Vesper and stayed active through scene switches. Existing bundle-size and Three.Clock warnings remain.
- Next is owner review of SS01 framing, jump timing and real-song response. Native device checks remain open. Glacialis (SS02) and The Abyss (SS03) have not started. No commit or push.

## Nocturne existing mesh detail — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-12

- Owner requested more 3D detail on existing elements. Changed `ArchitectureDetails.tsx` and `NocturneScene.tsx`, added `industrialGeometry.ts` and `nocturneGeometry.test.ts`. Refined sign cases, vent louvers, shutters and jambs, junction boxes, pipes, rails and support beams. Repeated shapes are instanced. Emissive surfaces, composition and music controls are unchanged.
- Linux Playwright Chromium on software WebGL. Compare [previous Manual](evidence/nocturne/crossing-depth/after-manual.png) and [updated Manual](evidence/nocturne/mesh-detail/manual.png) at 1152×720. Also checked [idle](evidence/nocturne/mesh-detail/idle.png), [portrait](evidence/nocturne/mesh-detail/portrait.png) and [Low with generated 125 BPM audio](evidence/nocturne/mesh-detail/audio.png). Panels and upper windows lit and returned to zero. One early scene-switch frame was blank. Both repeats after settling matched the initial Low frame byte for byte.
- PASS for 71 test files, typecheck, lint, production build, whitespace and documentation links. Existing chunk-size and Three.Clock warnings remain. Next is owner review of metal highlights at normal playback brightness. Native GPU performance and real-song appearance remain unverified. No commit or push.

## Nocturne response timing — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-12

- Owner approved tightening Nocturne timing while preserving panel brightness. Counted the detector observation time toward visual attacks, shortened bass smoothing, removed the 100 ms panel delay and aligned the sweep steps with the bridge. Changed Nocturne `timing.ts`, `magenta.ts`, `spatial.ts`, `bridge.ts`, `violet.ts`, `visualState.ts`, `ripples.ts` and added `tests/nocturneTiming.test.ts`. No change to analysis, other scenes, brightness targets, Manual or reduced-motion settings.
- PASS for 70 test files, typecheck, lint, build, doc links and whitespace. Generated 105 ms spectral bursts at 90, 125 and 155 BPM through the real analysis code at 30, 60 and 120 Hz. Across 72 hits, the main sign peaked within one frame of confirmation. At 125 BPM and 60 Hz, the sign peaked 50 ms after the first input frame (previously 83–100 ms), and the first secondary accent peaked at 50 ms (previously 183 ms). These timings exclude audio capture and display latency.
- Linux headless Chromium, software WebGL Low, generated 125 BPM audio file at 480×280. Observed illuminated panels, ordered upper window sequences and return to zero. Existing chunk-size and Three.Clock warnings remain. Next is owner review with live tab playback. Native timing and real-song feel remain unverified. No commit or push.

## Nocturne panel visibility — IMPLEMENTED / OWNER REVIEW PENDING — 2026-12-12

- Restored cyan window sustain, brightened recessed magenta panels and raised the main sign sustain in `visualState.ts`. Preserved the light buffer across repeated layout effects in `ArchitectureDetails.tsx`. Updated Nocturne balance and visual state tests.
- PASS for 69 test files, lint, typecheck, build, doc links and whitespace. Linux Chromium development build, Low 840×400 with generated bass and chords showed illuminated magenta panels on both sides, cyan windows, pavement reflections and all three upper rows sequencing. The fresh browser session did not reproduce the complete blackout before the fix. The cause in the recorded session remains unconfirmed.
- Next is owner confirmation during tab playback. No commit or push.

## Nocturne music contrast — IMPLEMENTED / CHECKS PASS, OWNER REVIEW PENDING — 2026-12-12

- Followed up on the Nocturne recording review. Adjusted bass sustain and decay, treble sensitivity and local spill, window pulse contrast and depth lighting in `magenta.ts`, `bridge.ts`, `violet.ts`, `flicker.ts`, `spatial.ts` and `visualState.ts`. Updated the response matrix and Balance, Bridge, Magenta, Violet and VisualState tests. Shared analysis and geometry are unchanged.
- Compared the previous and current visual state at 60 Hz with synthetic features. With bass, sub and both mids at 0.35, held magenta fell from 0.667 to 0.347. Five frames after a 0.35 low hit, it reached 0.708 and fell to 0.412 after another 250 ms. Raising low mids to 0.45 and firing a 0.12 mid hit increased the active pane's lead over its neighbor from 0.090 to 0.200. These are normalized lighting values, not pixel measurements.
- PASS for all 69 test files, typecheck, lint, build, doc links and whitespace. Linux headless Chromium with software WebGL, Low at 640×400, generated chord playback showed four ordered cycles across the upper panes and a return to dark. Generated 5.7 kHz bursts lit bridge sections and violet strips. Standard reduced-motion idle and Manual screenshots at 1152×720 matched the previous build byte for byte. Existing bundle size and Three.Clock warnings remain.
- Next is owner review with a permitted song, especially rain glints and wet pavement during busy passages. Native GPU performance and real-song feel remain unverified. No commit or push.

## Nocturne crossing depth and musical windows — IMPLEMENTED / CHECKS PASS, OWNER REVIEW PENDING — 2026-12-12

- Owner requested the same open-ended improvement pass for Nocturne. Brought overhead cables into frame, added a second crossing and three midrange-reactive window grids above the gate, added blue haze driven by the existing depth light, and reduced gate washout. Changed `ArchitectureDetails.tsx`, `Atmosphere.tsx`, `LightingDriver.tsx`, `effects.ts`, `spatial.ts`, `nocturneEffects.test.ts` and `nocturneSpatial.test.ts`. Rationale in `DECISIONS.md`. No changes to shared analysis, camera or other scenes in this pass.
- [Captures, measurements and limitations](evidence/nocturne/crossing-depth/README.md). PASS for 69 test files, lint, typecheck, build, whitespace, Playwright Standard/Low, portrait, reduced motion, Manual and generated audio. Confirmed the upper cyan panels remain visible. An early switch screenshot was blank during startup. Both repeat switches matched the initial render after settling.
- Next is owner review of the gate and window response with a permitted song. No blocking failures. Native GPU timing and real-song feel remain unverified. No commit or push.

## Bloom mountain relief and treble light — IMPLEMENTED / CHECKS PASS, OWNER REVIEW PENDING — 2026-12-12

- Owner authorized a Bloom improvement with the choice of focus left open. Reshaped five ranges, corrected summit projection, separated the valley layers and added patchy snow, low mist and treble-lit ledges. Files changed in `src/scenes/bloom/` are `composition.ts`, `ranges.ts` and `BloomScene.tsx`. Two new tests in `tests/bloomRanges.test.ts`. Rationale in `DECISIONS.md`. Shared analysis, camera, monolith, bass flash and river timing are unchanged.
- [Evidence and limitations](evidence/bloom/alpine-ranges/README.md). PASS for 69 test files, lint, typecheck, build, whitespace, Playwright Standard/Low, wide, portrait, reduced-motion stills and generated local audio. The initial outline test and a new valley spacing check caught issues fixed before the final run. A wide screenshot timed out and passed on retry. Software rendering limited audio timing accuracy. No blocking failures remain.
- Next is owner review with a permitted song on native hardware. Real music, native performance and visual acceptance remain pending. No commit or push.

## Lavender Peaks bigger, centred sun — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-28

- Owner request, 2× chosen. The sun moves from (1.6, 1.9) to the horizontal centre (0, 1.9) and doubles in size (disc, haze, corona radius and strand displacement); the cast light reaches 1.4× wider. One `SUN` definition in `corona.ts` replaces the centre repeated in 7 places. Files: `corona.ts`, `illumination.ts`, `atmosphere.ts`, `LavenderPeaksScene.tsx`, `lavenderCorona.test.ts`, `lavenderLight.test.ts`, `verify-lavender-corona-noise.ts` and `assess-lavender-corona-noise.ts` (now read the new geometry), new `scripts/capture-lavender-sun.ts`.
- [Evidence](evidence/lavender-peaks/big-sun/README.md): before/after desktop and portrait, opening and reduced motion. PASS: 377 tests, lint, typecheck, build, whitespace, Lavender corona check and assessment (strand movement 7.1% of the ring vs 7.0% committed; corona-noise committed evidence restored afterwards). First attempt failed the assessment (movement halved) and was fixed by scaling displacement in the shader. Not tested: real songs, owner's screen. Uncommitted.

## Bloom bass flash over the landscape and stronger rivers — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-28

- Owner request, approved: bass hits flood every range surface with a short aurora-tinted flash (curtains and their light up to +40%); the rivers follow the louder mid band at double sensitivity, faster, up to +250% and 2× halo, flash with bass hits, and the mid-hit pulse is 2.5× brighter. Files: `music.ts`, `ranges.ts`, `rivers.ts`, `BloomScene.tsx`, `bloomMusic.test.ts`, new `scripts/verify-bloom-bass-flash.ts`.
- [Evidence](evidence/bloom/bass-flash/README.md): fresh before/after captures. At a hit the land is ~30 levels brighter (141 → 170); loud-chord river brightness ×1.18 → ×1.97; idle and after-silence frames unchanged. Sensitivities were doubled after the first after-capture (hits read ~0.35, mids ~0.06 raw). PASS: 377 tests (2 new), lint, typecheck, build, whitespace, level-bar browser check rerun (its evidence refreshed).
- Not tested: real songs, owner's eye (strength, pinkness), GPU time. Committed by the owner with the level bars as `31492f6`.

## Bloom seam and crystals as level bars — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-28

- Owner request, approved with the defaults: while music plays, the monolith seam fills from the bottom with the overall level, with a peak cap and a dim groove above; the left crystal rises with the bass, the right with the highs (up to 12% of the monolith's height). At rest the seam is fully lit and the crystals sit still (approved look). Reduced motion: slow bars, no cap, a third of the crystal travel. Files: `music.ts`, `monolith.ts`, `BloomScene.tsx`, tests in `bloomMusic.test.ts`/`bloomMonolith.test.ts`, new `scripts/verify-bloom-level-bars.ts`.
- [Evidence](evidence/bloom/level-bars/README.md). PASS: 375 tests (6 new), lint, typecheck, build, whitespace, browser check with a generated song (8/8). Reweighted once: a plain band average reached only 0.28 on a loud beat; now 0.46 average, 0.56 peak.
- Found: `scripts/verify-bloom-br9.ts` and 3 other throwaway-build scripts don't copy `tsconfig.scripts.json`/`tsconfig.tests.json` (added in Stage B), which the root `tsconfig.json` references, so their copied builds fail. Fixed only in the new script. Not tested: real songs, owner's eye, GPU time. Committed by the owner as `31492f6`.

## Tests type-checked with full strict (Stage B) — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-28

- Owner approved Stage B for tests only; scripts stay at Stage A. The config is split into `tsconfig.scripts.json` (was `tsconfig.tools.json`) and `tsconfig.tests.json` (strict, Vite types), both included in `typecheck`/`build`. 225 strict errors went to 0 with real types: fixture option and helper signatures, `as const` keys, inferred arrays instead of the Stage A `any[]`, typed Nocturne targets in place of casts. `scripts/nocturne-response-matrix.ts`, which a test imports, is also strict. No runtime change intended.
- PASS: 369 tests, lint, typecheck, build, `node --check` on all 224 files. 45 explicit `any` remain in tests (fake feature views, browser stand-ins); typing the feature views would need a shared test helper, not done. Stage A commit: `6f22745`. This round is uncommitted.

## Tests and scripts converted to TypeScript (Stage A) — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-28

- Owner approved converting `tests/` and `scripts/` from `.mjs` to `.ts` with type checking, Stage A. All 224 files renamed (69 tests, 155 scripts), and imports and spawned script paths updated. `npm test` now runs `tests/*.test.ts`. New `tsconfig.tools.json` (untyped parameters allowed, otherwise strict) is included in `typecheck`/`build`. Type errors went from 3,419 to 0, with no runtime change intended: mostly annotations for empty arrays and report objects, typed fixture options, `as const` tuples, casts on test stand-ins, `'utf8'` on JSON reads and `.href` on dynamic imports. One type-only annotation in `src/scenes/crimson-horizon/terrain.ts`. Active docs updated (`VERIFICATION.md`, `docs/README.md`); past entries, reports and evidence untouched.
- PASS: 369 tests, lint, typecheck, build, `node --check` on all 224 files, `check-doc-links.ts`, fixture generators. Not run: browser verify/compare scripts (they type-check and parse, but were not executed).
- Found: `scripts/assess-bloom-water.ts` imports exports removed in ec92ba0 and already failed to load as `.mjs`. Marked with `@ts-expect-error`, not fixed. Stage B (typing all parameters, about 2,900 errors) not started. No commit or push.

## Nocturne upper-panel restoration — FIXED; OWNER REVIEW PENDING — 2026-11-27

- Owner reported missing upper panels beyond the bridge after the detail pass. Restoring the original steel/frame/downpipe materials restores the full cyan panel faces in a fresh production capture. Removed the shared hardware maps and their helper; retained added geometry and wall detail. The previous emitter-transform check missed this rendered regression; the earlier visual-pass claim was insufficient.
- PASS lint, typecheck, build, all 69 test files, whitespace and production static Standard/Low/Manual/reduced-motion captures. [Restored view](evidence/nocturne/asset-detail/restored-manual-all-on.png). The exact renderer interaction is not isolated; restoring the original materials is the bounded verified correction. Prior resource counts and hardware-map descriptions are historical. Owner visual confirmation pending; no commit/push.


## Nocturne industrial asset detail — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-27

- Owner approved the proposed asset-detail pass. Added shutter backing and door hardware, folded vent rims/lips, junction-box lids and conduit connections, pipe saddle brackets, bridge beam joints/bolts, curb grilles and broken pavement joints (`ArchitectureDetails.tsx`). Detail is concentrated in the first three bays. The existing batches carry 531 additional boxes; all emitter transforms are unchanged.
- Shared 128×128 color/roughness maps give the hardware restrained wear (`hardwareSurface.ts`, new); existing wall maps gain runoff and patchy seam wear (`WallSurface.tsx`). The first hardware texture was too dark and was lightened. No lighting, camera, music response, dependency or other-landscape changes.
- [Evidence and verification](evidence/nocturne/asset-detail/README.md): PASS all 69 test files, lint, typecheck, build, whitespace; Playwright Standard/Low, desktop/portrait and three quality/scene-switch cycles. Both new maps dispose on every scene exit; resource counts remain level. Generated-song smoke passed on the first material candidate; final materials have static production captures. Headless idle GPU: Standard 4.75 → 4.67 ms, Low 4.10 → 4.19 ms (within noise). Existing bundle-size/Clock warnings and software-browser readback warnings remain.
- Owner appearance, real-song/native-window feel and native hardware performance remain unverified. No scope deviation, commit or push. Next action: owner review of this detail pass. Suggested commit if authorized: `Refine Nocturne industrial asset detail`.

## Lavender Peaks softer sun glow at rest and static grain — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-27

- This round covers review items 6 and 7, both approved with static grain. At rest, the sun's corona strands are wider and fainter with a longer outer fade, and its haze is wider with a softer disc edge, so the thin ring becomes a soft halo. Music activity quickly restores the approved crisp strands; music-time values are unchanged (`corona.ts`, `LavenderPeaksScene.tsx`). A faint static screen-fixed mottle (at most ±1.8 levels, kept off the sun disc) covers the sky and ridges (`grain.ts`, new). The ring goes from a +2.6 bump 4 px wide to +1.9 over 16 px. Grain fine texture is 0.48 (reference 0.43, before 0.21).
- [Evidence](evidence/lavender-peaks/softening/README.md). PASS: 369 tests (2 new), lint, typecheck, build, whitespace, APP02/APP03. Lavender corona check and assessment: failed with a first gradual version, then once more unexplained just after the fix, then passed twice in a row with the final code (committed evidence restored).
- Not tested: static grain while the ridges travel (stills only), the owner's monitor, real songs, portrait, pixel ratio 2, GPU time. All Lavender review items are now addressed. Stop for owner review; uncommitted.

## Lavender Peaks paler front layers and wider warm light — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-27

- This round covers review items 4 and 5, approved together with the plan. The three nearest ridges are paler and softer (`terrain.ts`). The front ridge's brightness goes from 130 to 145 (0–255). It's still the darkest, strongest layer, and every farther ridge is paler. The low-sky peach glow is wider, taller and slightly warmer, and the layer mist is warm across its whole width (`WARM_LIGHT` in `atmosphere.ts`, used by the sky in `LavenderPeaksScene.tsx`). The low sky goes from cool at the sides (red minus blue −6) to warm everywhere (+2 to +7). The sun, corona, music response, mist strength, tree line and camera are unchanged.
- [Evidence](evidence/lavender-peaks/light/README.md). PASS: 367 tests (2 new), lint, typecheck, build, whitespace, `verify-lavender-corona-noise.mjs` and its assessment, APP02/APP03 (committed evidence restored).
- Not captured: song screenshots. Not tested: the owner's monitor, real songs, portrait framing. Committed as `9c2d776`; owner visual review pending.

## Lavender Peaks tree-line fringe — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-27

- This round covers item 1 of the Lavender review, ridge-edge detail. Every ridge crest now carries a fine, irregular tree-line fringe like the reference's (`treeline.ts`, new; the outline is sampled more finely in `LavenderPeaksScene.tsx`). The fringe is finer on farther ridges, has small breaks, repeats with the terrain tile and doesn't react to music. The authored outline, mist, sun, colours, camera and music mapping are unchanged.
- [Evidence](evidence/lavender-peaks/treeline/README.md). PASS: 365 tests (3 new), lint, typecheck, build, whitespace, `verify-lavender-corona-noise.mjs` and its assessment, APP02/APP03 (committed evidence restored).
- Not measured: GPU time (about 7.5 times as many outline vertices). Not tested: the owner's monitor, real songs, portrait framing. Remaining review items (front-layer colour, wider warm light, optional corona softening and grain) are the owner's call. Committed as `c6779c8`; owner visual review pending.

## Lavender Peaks banding fix and layer mist — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-27

- An owner-requested review of Lavender Peaks against its reference found mild sky banding and six art-direction gaps. The owner approved fixing the banding and adding mist between layers, option (b), like the reference. Sky and ridges now dither (`LavenderPeaksScene.tsx`). A steady pale mist lies in horizontal bands at each ridge's foot and fades upward: stronger on farther ridges, none on the front ridge (`atmosphere.ts`). The music-driven valley mist and all approved features are unchanged.
- [Evidence](evidence/lavender-peaks/mist/README.md): per-ridge foot vs upper brightness now differs by 20–30 (before 7–12); front ridge unchanged; sky within 1 level, bands gone. Tuned from columns following steep flanks to horizontal bands. GPU noisy, no consistent change. PASS 362 tests (1 new), lint/typecheck/build, whitespace, `verify-lavender-corona-noise.mjs` and its assessment (committed evidence restored), APP02/APP03 (scope now ignores the Lavender folder; committed evidence restored).
- Not tested: the owner's monitor, real songs. Remaining review items (ridge-edge detail, front-layer colour, wider warm light, optional corona softening and grain) are the owner's call. Committed as `0e3c734`; owner visual review pending.

## Owner review — CRIMSON APPROVED; NT23 LEFTOVERS SKIPPED — 2026-11-27

- The owner reviewed Crimson Horizon in their own browser and answered "it looks good". That covers the passes since the review: defect fixes, sun glow, rim lines, darker values, foreground lines, mountain layers, ridge removal and glow band. The owner accepts the straight cut under the sun (review item 6 closed as accepted).
- The owner chose to skip the remaining NT23 checks (on-screen measurement and checklist); they stay unmeasured, not passed. The owner will push manually; nothing has been pushed from this session.
- No further task is authorized.

## Crimson Horizon glow band — OWNER APPROVED, COMMITTED — 2026-11-27

- Ridge removal committed at the owner's request (8813deb, not pushed). Owner approved the glow-band plan (review item 9) and chose option (b). The bands were music-driven valley waves seen edge-on far away and stacked in the drop. Waves now fade in with distance (none beyond 55 m, full by 35 m), and each launch briefly swells the sun-base glow (0.5 s decay) (`valley.ts`, `material.ts`, `CrimsonHorizonScene.tsx`). Launch timing and strength unchanged.
- [Evidence](evidence/crimson/glow-band/README.md): no stacked slivers in the drop burst; bright pixels under the sun about −60% (the rest is the sun edge and base glow). **Finding:** the waves were never visible on the near floor (unchanged 13.8–13.9 before and after), so in practice the travelling fronts are now seen only briefly at 35–55 m, and the swell carries the bass at the horizon. GPU within noise. PASS 361 tests (2 new), lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: real songs, swell timing feel. All nine review items have now been addressed (item 6 reopened after the ridge removal). Committed with the owner's review below.

## Crimson Horizon sun-cut ridge — REMOVED AND COMMITTED AT OWNER REQUEST — 2026-11-27

- Mountain layers committed at the owner's request (1f67c4f, not pushed). The owner saw the sun-cut ridge (8a20325) "following the globe": at 75 m it travelled with the camera in front of clearly visible moving terrain. A backdrop fix (sun, glow and ridge scaled out to 124–163 m) was implemented and captured but not kept. The owner chose to remove the ridge completely, with the sun back at 88 m.
- The ridge mesh and shader are reverse-applied from `CrimsonHorizonScene.tsx`, which is now identical to fab9072; `ridgeline.ts` and `tests/crimsonRidgeline.test.mjs` are deleted. The uncommitted backdrop work and its evidence are discarded. The straight cut under the sun returns (review item 6 reopened, owner's call). Sun-cut evidence stays in history (`docs/evidence/crimson/sun-cut/`).
- The still view matches the owner-approved preview pixel for pixel. PASS 359 tests (3 ridge tests removed), lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored). Committed at the owner's request (not pushed). Glow-band plan requested next.

## Crimson Horizon mountain layers — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Foreground committed at the owner's request (d442c95, not pushed). Owner approved the mountain-layers plan (review item 8) and chose option (b) pronounced. A throwaway distance-band mask measured the baseline: near 15.9, middle 17.9, far 23.1, so the middle and far ranges were already at target. **Deviation:** rather than hazing the far ranges lighter, the nearest mountains are darkened (×0.64 linear, easing out between 20 and 40 m) in `material.ts`. Near is now 12.8, middle 17.7, far 23.1, with steps of about 5 per layer.
- [Evidence](evidence/crimson/mountain-layers/README.md): sky and sun unchanged; foreground band −0.5 (near mountain feet). GPU timings noisy this round; one multiply, no cost claimed. PASS 362 tests, lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: the owner's monitor while travelling, real songs. Committed at the owner's request (not pushed). The owner then reported the sun-cut ridge visibly following the sun as the terrain moves; fix (option A) requested.

## Crimson Horizon foreground — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Sun cut committed at the owner's request (8a20325, not pushed). Owner approved the foreground plan (review item 7) and chose option (b), clear crest lines. The quiet-valley rule (floor under 1 m) stays. Folds are broader (exponent 3, was 8) and stretched along the valley (`terrain.ts`). A thin antialiased crimson line follows each fold crest on the near and middle floor, at about half the mountain rims' strength (`material.ts`). No new music mapping.
- [Evidence](evidence/crimson/foreground/README.md): two crimson lines sweep from left and right toward the sun's base. Averaged over 14 frames, the foreground crimson share is 1.02% → 1.55%; frames with almost none 4 → 2. The lines come and go along the journey. Tuned from a broad sheen (edge-on light) to screen-width crest lines, and from one line to two. GPU within noise. PASS 362 tests (3 new), lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: motion in a native window, real songs. Committed at the owner's request (not pushed); no explicit visual verdict recorded. Mountain-layers plan requested next.

## Crimson Horizon sun cut — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Darker values committed at the owner's request (fab9072, not pushed). Owner approved the sun-cut plan (review item 6) and chose option (b), coverage like the reference. The sun stays 88 m ahead while the terrain streams past, so the flat far floor sliced the disc. A distant ridge 75 m ahead now travels with the camera (`ridgeline.ts`, new; `Ridge` mesh in `CrimsonHorizonScene.tsx`): peaks cover 25.1% of the visible disc with a V at the centre, top half clear, ends tucked behind the side mountains. Dark base, crimson rim, sun-base glow; follows the sun's activity, no new music mapping.
- [Evidence](evidence/crimson/sun-cut/README.md): the straight cut is replaced by overlapping peaks; sun-region mean −9% (covered part); everything else unchanged; GPU within noise. The drop's glow bands (item 9) are now partly hidden. PASS 359 tests (3 new), lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: native window with mouse parallax, real songs. Committed at the owner's request (not pushed); no explicit visual verdict recorded. Empty-foreground plan requested next.

## Crimson Horizon darker values — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Rim lines committed at the owner's request (6edd60d, not pushed). Owner approved the darker-values plan (review item 4) and chose option (a) moderate. Only the terrain's base shading is scaled (`material.ts`: floor 0.36, mountains 0.32 linear); rims, glows, music lights, haze, far fade and sky unchanged.
- [Evidence](evidence/crimson/darker-values/README.md): valley floor and foreground 28 → about 13.5, mountains 32–34 → about 19, sky 26 unchanged; mountains now darker than the sky. Rim-pixel share fell about 15–20% because the rims sit on a darker base (unchanged rims, more contrast). GPU unchanged. PASS 356 tests, lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: the owner's monitor (owner once found this terrain too dark). Committed at the owner's request (not pushed); no explicit visual verdict recorded. Flat-sun-cut plan requested next.

## Crimson Horizon rim lines — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Sun glow committed at the owner's request (855eec1, not pushed). Owner approved the rim-line plan (review item 5). The old crest lines were faint because the public music style draws them at about 12% at rest, as one-pixel hairlines. A backlit rim term in the terrain shader (`material.ts`) now lights mountain surfaces turning edge-on while facing the sun: continuous crimson edges, mountains only, steady at rest, a little stronger with the sun's activity, after the night fade. Existing music contours unchanged.
- [Evidence](evidence/crimson/rim-lines/README.md): rim-pixel share roughly doubles (idle 1.0% → 2.2%, build 1.8% → 4.3%, drop 2.8% → 4.5%); sky and ground within 0.2. Tuned from a broad sheen (power 5) to thin edges (power 10). GPU about +0.2 ms at idle, music partly noise. PASS 356 tests, lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: native look, real songs. The biggest remaining gap to the reference is the overall darkness (item 4). Committed at the owner's request (not pushed); no explicit visual verdict recorded. Darker-values plan requested next.

## Crimson Horizon sun glow — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Owner approved the sun-glow plan (review item 3) and chose option (b). The idle sun is 20% of full (was 5.5%, revising C04); a dark-red sky halo, present at rest and growing with the sun's activity (`CrimsonHorizonScene.tsx`); a hot magenta glow on the far slopes around the sun's base, applied after the night fade, never on the foreground (`material.ts`). Music mapping unchanged.
- [Evidence](evidence/crimson/sun-glow/README.md): sun region at idle 39 → 56, drop 92 → 97; sky and ground unchanged elsewhere; GPU within noise. Comparison with the reference included. PASS 356 tests, lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: native look, real songs. Committed at the owner's request (not pushed); no explicit visual verdict recorded. Rim-line plan requested next. Remaining review items (darker values, rim lines, flat sun cut, foreground, depth layers, drop glow bands) are the owner's call.

## Crimson Horizon defects — COMMITTED AT OWNER REQUEST — 2026-11-27

- An owner-requested review of Crimson Horizon against its reference found two defects, plus seven art-direction gaps (unaddressed; owner's call). The owner approved fixing the two defects.
- **Dotted floor lines:** `pow()` on the bank value, which interpolation can push just below 0, gave NaN pixels. It is now clamped in both places (`material.ts`). **Sky banding:** three.js dithering added to the sky shader (`CrimsonHorizonScene.tsx`).
- [Evidence](evidence/crimson/defects/README.md): dots 142 → 0; sky within 1 level, bands gone; only 27 pixels in the frame change by more than 2 levels. A first dithering attempt broke sky compilation (missing `<common>`); caught by the capture, fixed before the checks.
- PASS 356 tests (1 new: every terrain `pow()` input guarded), lint/typecheck/build, whitespace, `verify-crimson-candidate.mjs`, APP02/APP03 (committed evidence restored). **Deviation:** the APP02/APP03 scope checks now ignore `src/scenes/crimson-horizon`, like Bloom and Nocturne.
- Not tested: other GPUs. Committed at the owner's request (0497078, not pushed), together with NT23 (1302a77).

## Nocturne NT23 — AUTOMATED REVIEW PASS; ON-SCREEN AND OWNER CHECKS PENDING — 2026-11-27

- NT22 committed at the owner's request (9ee5930, not pushed). Owner approved NT23, including an on-screen Brave window on this machine. No production code changed.
- [Evidence](evidence/nocturne/nt23/README.md), `verify-nocturne-nt23.mjs` on an instrumented throwaway build. All automated checks PASS with 0 errors: lost graphics recovered with every effect; 5 scene switches (one live context, heap level); 5 quality switches (renderer memory and programs exactly level); real tab switch (hidden while away, 60 fps on return); reduced motion at Standard and Low (no rain, frozen steam, no ripples or flicker, lights still follow music); 3-minute soak (steady 60 fps, GPU p95 about 6.6 ms, flat heap).
- The debug protocol's forced freeze leaves a headless page hidden with no frames at all, so a real tab switch replaced it.
- Cumulative NT16–NT22 cost (headless, versus 0598044): Low idle about +0.85 ms (NT18's always-lit gate keeps the glow passes on), Standard idle about +0.6 ms (noisy), music unchanged.
- **Pending:** the on-screen measurement did not complete (two attempts; the window was likely off-screen or covered; the owner chose to finish without it) and the owner checklist (real songs, smoothness, reduced-motion setting, tab/minimize, fullscreen Esc). PASS 355 tests, lint/typecheck/build, whitespace, APP02/APP03 (committed evidence restored). NT23 uncommitted. The NT17–NT23 roadmap is implemented; no further Nocturne phase is planned.

## Nocturne NT22 — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- NT21 committed at the owner's request (dffb542, not pushed). Owner approved the NT22 plan and chose the far-left strip. That strip (z −30.3) now has its own material, following its group times a flicker factor (`ArchitectureDetails.tsx`, `LightingDriver.tsx`, `visualState.ts`). A treble hit already accepted by the violet response, at least a quarter strength and 10 s after the last stutter, starts three soft dips over 0.35 s, never below 20% (`flicker.ts`, new). None in Manual, at Reactivity 0 or with reduced motion; no new music mapping.
- **Deviation from plan:** the planned half-strength minimum never fired, because the generated song's accepted hits peak at 0.04–0.124 (throwaway logging build, not kept). Quarter strength fires two stutters in the song, about 17 s apart.
- [Evidence](evidence/nocturne/nt22/README.md): reduced-motion frames pixel-identical before/after (the strip split changes nothing). The 0.35 s stutter isn't caught by screenshots; it rests on the tests and the logging run. GPU unchanged. PASS 355 tests (5 new), lint/typecheck/build, whitespace, `verify-nocturne-nt22.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: the stutter's look in a native window with real music; very soft treble may never trigger it. Committed at the owner's request (not pushed); no explicit visual verdict recorded. NT23 plan requested next.

## Nocturne NT21 — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- NT20 committed at the owner's request (1858951, not pushed). Owner approved the NT21 plan and chose that plumes **freeze** with reduced motion. Three slow plumes from existing wall vents (z −8.9 left by the cyan panel, −20.9 right and −28.9 left by magenta fixtures), lit by the nearby lights (`steam.ts`, `Steam.tsx`, new). Out of the reflection and glow passes. No new music mapping.
- The rain's light gathering moved into the new shared `sceneLights.ts` (same math).
- [Evidence](evidence/nocturne/nt21/README.md): visible drift in Manual all-on (two frames 4 s apart differ); reduced-motion frames 3 s apart pixel-identical (frozen). GPU within noise (Standard idle perhaps +0.2 ms). PASS 350 tests (3 new), lint/typecheck/build, whitespace, `verify-nocturne-nt21.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: drift in a native window, real songs. Committed at the owner's request (not pushed); no explicit visual verdict recorded. NT22 plan requested next.

## Nocturne NT20 — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Owner approved the NT20 plan. Puddle ripples: bass hits already accepted by the magenta response (at least 35% of full strength) start 2–3 rings at near floor spots on the fixtures' reflections (`ripples.ts`, new; `visualState.ts`, `LightingDriver.tsx`). The floor shader bends the reflection around each ring, strongest in puddles (`WetGround.tsx`). None in Manual, at Reactivity 0 or with reduced motion; no new music mapping.
- During tuning, throwaway logging builds (not kept) showed weak bass-line onsets crowding kick rings out of the pool, and far rings flattening to a few pixels. Hence the minimum hit strength and near spots.
- [Evidence](evidence/nocturne/nt20/README.md): `after-ripple-1.png` shows a fresh ring bending the magenta reflection. Idle unchanged; reduced-motion frame pixel-identical to before. GPU within noise. PASS 347 tests (4 new), lint/typecheck/build, whitespace, `verify-nocturne-nt20.mjs`, APP02/APP03 (committed evidence restored).
- Not tested: timing feel with real music, motion in a native window; weaker real kicks may start fewer rings. Committed at the owner's request (not pushed); no explicit visual verdict recorded. NT21 plan requested next.

## Nocturne NT19 — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-27

- Owner approved NT18 (committed f5a405d, not pushed) and the NT19 plan ("plan and approve"). Light rain: 1,800 streaks on Standard and 700 on Low, falling on the GPU from one time uniform, lit by the seven spill lights and the gate (`rain.ts`, `Rain.tsx`, new; `NocturneScene.tsx`). Hidden with reduced motion. On its own layer, so it isn't in the wet-floor reflection; `Glow.tsx` hides it in the glow pass. No new music mapping.
- [Evidence](evidence/nocturne/nt19/README.md): light rain in front of lit fixtures and the gate; faint drizzle at the gate at idle. Reduced-motion frame pixel-identical to before. GPU within noise (Standard idle about +0.25 ms). PASS 343 tests (4 new), lint/typecheck/build, whitespace, `verify-nocturne-nt19.mjs`, APP02/APP03 (committed evidence restored).
- Committed at the owner's request (not pushed); no explicit visual verdict recorded. Not tested: motion and feel in a native window, real songs, owner GPU (NT23). NT20 plan requested next.

## Nocturne NT18 — OWNER APPROVED ("approved", after the review fix) — 2026-11-27

- Owner approved the NT18 plan (changes NT13's colour balance and resting view) and chose that the gate floor also shows in Manual "All off". NT17 committed as ac0c90c (not pushed).
- `visualState.ts`: in Audio the cyan window grids' own glow is 2×, capped at 0.7; spill, timing and Manual levels unchanged. A constant gate floor (`GATE_FLOOR` 0.08, the gate's cool mix) in every mode; music lifts it as before. `ArchitectureDetails.tsx`: window panes black, so magenta spill no longer tints them. **Deviation:** the floor lives in `visualState.ts`, not `LightingDriver.tsx`/`effects.ts` as planned (same behaviour).
- **Review fix (owner request):** the near upper panes clipped to flat slabs and their glow filled the mullions. The window boost is now capped at 0.7 (below clipping) and the windows' NT16 glow is at 60%; the grid is back (pane 255 → 213), at the cost of a smaller cyan gain by area. An 80% glow trial clipped again.
- [Evidence](evidence/nocturne/nt18/README.md): idle gate region 5.7 → 15.3 luma with halo and floor reflection; panes much brighter but cyan area only clearly up in the build (3.01% → 5.89%); magenta unchanged; Manual levels unchanged (cyan area 27.8% → 25.0% from the lower window glow). GPU idle Low about +1 ms (glow passes now run at idle), Standard within noise; music unchanged within noise. PASS 339 tests (3 new; four dark-idle assertions updated to the floor), lint/typecheck/build, whitespace, `verify-nocturne-nt18.mjs`, APP02/APP03 (committed evidence restored).
- Owner approved NT18 with the review fix and it was committed at the owner's request (not pushed). Still not tested: native look, real songs, owner GPU (NT23). NT19 (light rain) not started; needs a plan and owner approval.

## Nocturne NT17 — OWNER APPROVED ("looks good") — 2026-11-27

- Before NT17: the owner's commit e42a6e9 had left out NT16's new files (`Glow.tsx`, `effects.ts`, its test, script and evidence). At the owner's request they were committed unchanged as 426d92f (not pushed).
- Owner approved the NT17 plan ([roadmap NT17–NT23](NOCTUNE_NT17_ROADMAP.md)). Distant skyline: six static towers beyond the back wall with 18% lit windows (fixed hash) and a faint sky glow (`skyline.ts`, `Skyline.tsx`, new). Violet strips 5 m (were 3.05 m) and wider, plus one angled accent per fixture bay on the same violet groups. Bridge diffusers 2.6 m (were 1.15 m) plus a front-edge tube, in the same six travel sections (`ArchitectureDetails.tsx`). Music mapping, colours, camera and NT16 effects unchanged.
- [Evidence](evidence/nocturne/nt17/README.md): idle changes only in the sky strip (luma 4.71 → 5.16) and behind the bridge railing; Manual all-on bridge region 107 → 118. GPU unchanged within run-to-run noise. PASS 336 tests (3 new), lint/typecheck/build, whitespace, `verify-nocturne-nt17.mjs`, APP02/APP03 (committed evidence restored).
- Owner reviewed the captures and answered "looks good" (2026-11-27). Still not tested: native look, real songs, owner GPU (NT23). NT17 uncommitted; NT18 not started and needs explicit approval (changes NT13 choices).

## Nocturne NT16 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner approved NT16 (review items 1, 2 and 4): glow around the lights (`Glow.tsx`, new), streaked wet-floor reflections (`WetGround.tsx`), and gate and fixture haze (`Atmosphere.tsx`, `LightingDriver.tsx`). Shared settings and helpers in `effects.ts` (new). Camera, parallax, fixtures, colours, spill and music mapping unchanged.
- [Evidence](evidence/nocturne/nt16/README.md): idle pixel-identical on Standard and Low. With music the glow, streaks and haze show (drop frame luma 9.4 → 12.8, gate 19.6 → 27.0; main magenta panel glare reduced after owner feedback). GPU: idle unchanged within noise; about +0.4 ms with music. PASS 333 tests (5 new), lint/typecheck/build, `verify-nocturne-nt16.mjs`, APP02/APP03 (scope check now excludes Nocturne; committed evidence restored).
- Not tested: native look and real songs. Stop for owner review. NT16 uncommitted.

## Nocturne visual review — NEXT PHASE CHOSEN — 2026-11-26

- Owner asked for a review of Nocturne against the Industrial Crossing reference board. Rendered headless at idle and during a generated song (build and drop). Main gaps: (1) no glow around lights, (2) faint, short wet-floor reflections, (3) cyan underused, with the magenta spill washing the right side, (4) thin atmosphere around the gate, (5) a flat far end with no distant towers, (6) weak neon strips and bridge underside, (7) near-black idle with no focal point.
- **Owner decision:** the next Nocturne phase will do 1, 2 and 4 together (glow, stronger streaked floor reflections, gate haze). Not planned or started; paused at owner request. Items 3 and 7 touch NT13-approved choices and need explicit approval if revisited.

## Bloom rebuild BR9 — COMMITTED (0598044) — 2026-11-26

- Owner compared Bloom with their Monolith Lake sketch and approved BR9: song structure, a night mood that deepens with loud sections and builds, build fog, a drop swell and ring burst, the warm bass seam and the aurora hue shift. Fixed camera kept. New `structure.ts`; `music.ts`, the sky, range, water and monolith shaders and `BloomScene.tsx` extended. **Changes BR8 routing:** the seam follows the bass; mid hits always pulse the rivers.
- Before BR9: the owner's BR8 commit (e535efc) had left out BR8's new files. At the owner's request they were committed unchanged as 91518db (not pushed).
- [Evidence](evidence/bloom/rebuild/br9/README.md): one drop found at 30.13 s on a generated song through the real analysis; build, fog, mood and reduced-motion behaviour as intended. PASS 328 tests (8 new), lint/typecheck/build, whitespace, BR9 browser checks, APP02/APP03 (committed evidence restored). GPU Standard 4.642 ms, Low 3.057 ms (unchanged).
- Not tested: real songs (thresholds are calibrated on generated songs), how dark the mood should get, native shared tab. Committed at owner request; not pushed.

## Bloom rebuild BR8 — COMMITTED BY OWNER (e535efc + 91518db) — 2026-11-26

- Owner approved BR8. Owner chose mouse parallax as the only movement (no music-driven monolith, crystal or camera motion). New `music.ts` (controller) and `parallax.ts`; shader uniforms added to water/rivers/ranges/monolith/crystals; `BloomScene.tsx` wires them. **Deviation:** idle stays the approved pose and the monolith rises 3% while playing, instead of settling lower when stopped.
- [Evidence](evidence/bloom/rebuild/br8/README.md): generated-track timeline through the real file adapter and analysis shows each band driving its own element, rings on bass hits, seam flashes on high-mid hits, settling after the end, and the reduced-motion rules. Parallax within ±2.5°/±1.2° with the fine pointer stubbed in the throwaway copy; touch 0; no frame-edge gaps on wide. PASS 319 tests (9 new), lint/typecheck/build, whitespace, BR8 browser checks, APP02/APP03 (committed APP evidence restored). GPU idle Standard 4.7 ms, Low 3.0 ms.
- **Fix during review:** the owner saw the lake reflection split along a line and shift sideways (GTX 1660, Brave on Hyprland). Throwaway A–F builds traced it to the reflection pass. The lake now computes its reflection lookup per pixel on a subdivided plane (`WATER_PLANE`, 96×48); the owner confirmed no cuts in the test build. PASS 320 tests (1 new in `bloomWater.test.mjs`), lint, build, whitespace, BR8 browser checks rerun. See [DECISIONS](DECISIONS.md).
- Not tested: real songs, listening feel, real-mouse feel, native shared tab. Owner declined the proposed `.claude/settings.local.json` change (allow all Bash); it was not made. Stop for review. BR8 uncommitted.

## Bloom rebuild BR7 — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-26

- Owner asks to commit BR7. BR7 (plus the earlier uncommitted owner performance note) committed on main; not pushed. BR8 (music response) not planned or started; awaiting owner direction.

## Bloom rebuild BR7 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner approved the BR7 plan. Adaptive camera (`cameraFor` in `composition.ts`, applied in `BloomScene.tsx`): narrow screens widen to keep half the reference width and raise the horizon (53% on a phone); desktop/16:9/wide unchanged. Low keeps all four aurora curtains (was two, which looked broken). River bounding-box early-out (`riverBox`); pixel-identical still frame.
- [Evidence](evidence/bloom/rebuild/br7/README.md): GPU timer queries (throwaway build, `scripts/measure-bloom-br7.mjs`) show Standard about 5–6.5 ms GPU per frame, rivers the largest part, Low about 3–5 ms; run-to-run variation up to about 1.2 ms, so the early-out saving isn't quantified. PASS 310 tests, lint/typecheck/build, whitespace, BR7 capture (7 shapes × 2 qualities), APP02/APP03 browser checks (committed APP evidence restored).
- /tmp quota filled by leftover Brave profiles from session scripts; owner approved deletion; the scripts now clean up. Stop for review. BR7 uncommitted.

## Bloom rebuild — owner native performance report — 2026-11-26

- Owner reports Bloom (after BR6: reflection + rivers) "runs well" on their machine with `npm run dev`. Recorded as an owner observation on their hardware, not a measured frame-time result; quality setting, browser and GPU were not stated. BR7 still awaiting owner direction.

## Bloom rebuild BR6 — COMMITTED AT OWNER REQUEST ("commit") — 2026-11-26

- Owner asks to commit BR6. BR6 committed on main; not pushed. BR7 (framing, quality, performance) not planned or started; awaiting owner direction. Real-GPU performance of Standard (reflection + river shading; one 33.5 ms headless frame) remains unverified.

## Bloom rebuild BR6 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner approved the BR6 plan. **Deviation:** the planned ribbon meshes were mostly hidden (cut by sloping ground, thin visible bands per range), so rivers are painted onto the terrain by the mountain shader from screen-fraction paths (`src/scenes/bloom/rivers.ts`; `ranges.ts` gains shared `rangeColumn`/`rangePoint` helpers and river glow).
- [Evidence](evidence/bloom/rebuild/br6/README.md): three drafts. PASS 306 tests (5 new), lint/typecheck/build, whitespace, BR6 capture (0 errors, mirror held, reduced motion still), APP02/APP03 browser checks (committed APP evidence restored).
- Cost: triangles unchanged; extra shading. One 33.5 ms frame in 30 s on Standard (headless; p95 16.8 ms); real-GPU impact unverified. Known: rivers follow screen paths, not individual valleys; pink softer than the reference. Stop for review. BR6 uncommitted.

## Bloom rebuild BR5 — OWNER APPROVED ("commit and proceed"); BR6 PLAN PENDING — 2026-11-26

- Owner approves BR5 and asks to commit and continue. No owner report on native-GPU performance yet; the reflection cost remains unverified on real hardware. BR5 committed on main; not pushed. BR6 (glowing rivers) plan presented; BR6 unstarted.

## Bloom rebuild BR5 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner approved the BR5 plan. New `src/scenes/bloom/water.ts` (water shader on three's bundled `Reflector`, wave/ring/resolution helpers). `BloomScene.tsx` replaces the flat placeholder; shared water phases follow the aurora pattern.
- [Evidence](evidence/bloom/rebuild/br5/README.md): four drafts. PASS 301 tests (3 new), lint/typecheck/build, whitespace, mirror alignment (0.6 px), BR5 capture (0 errors, reduced motion still), resources identical after 24 switches, APP02/APP03 browser checks (committed APP evidence restored).
- Cost: about 483k triangles per frame on Standard and 128k on Low (two passes). Headless timing is capped, so real-GPU impact is unverified. Known: reflected seam thinner and dimmer than the reference; reflected snow brighter; rings subtle. Stop for review. BR5 uncommitted.

## Bloom rebuild BR4 — OWNER APPROVED ("commit and proceed"); BR5 PLAN PENDING — 2026-11-26

- Owner approves BR4 and asks to commit and continue. BR4 committed on main; not pushed. BR5 (water) plan presented; BR5 unstarted.

## Bloom rebuild BR4 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner approved the BR4 plan. New `src/scenes/bloom/monolith.ts` (stone/seam and crystal shaders, hover and crystal motion helpers). The slab is turned −0.39 rad with total width held at 9% (`composition.ts`), and `BloomScene.tsx` replaces the placeholders. Uses three's bundled `RoundedBoxGeometry` add-on; no new dependency.
- [Evidence](evidence/bloom/rebuild/br4/README.md), including a monolith close-up next to the reference: three drafts. PASS 298 tests (5 new, framing test updated for the turn), lint/typecheck/build, whitespace, BR4 capture (0 errors, reduced motion still), APP02/APP03 browser checks (committed APP evidence restored). Frame timing is the headless cap only.
- Known: front face slightly darker than the reference; no water contact glow or ripples yet (BR5). Stop for review. BR4 uncommitted.

## Bloom rebuild BR3 — OWNER APPROVED ("commit and proceed"); BR4 PLAN PENDING — 2026-11-26

- Owner approves BR3 as is, keeping the planned 29–53 s aurora cycles, and asks to commit and continue. BR3 committed on main; not pushed. BR4 (monolith + crystals) plan presented; BR4 unstarted.

## Bloom rebuild BR3 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner approved the BR3 plan. New `src/scenes/bloom/sky.ts` (direction-based sky dome, four aurora curtains, seamless phase helpers); `ranges.ts` picks up green/pink aurora light; `BloomScene.tsx` wires a shared aurora state and reduced-motion freeze.
- [Evidence](evidence/bloom/rebuild/br3/README.md): 3 look drafts plus a motion fix (drift reduced to about a third). PASS 293 tests (4 new), lint/typecheck/build, whitespace, BR3 capture (0 errors, motion present, reduced motion 0% change), APP02/APP03 browser checks (committed APP evidence restored). Frame timing is the headless cap only.
- Open for owner: curtains visibly reshape over 8 s at the planned 29–53 s cycles; can be slowed. Stop for review. BR3 uncommitted.

## Bloom rebuild BR2 — OWNER APPROVED ("commit and proceed"); BR3 PLAN PENDING — 2026-11-26

- Owner approves BR2 and asks to commit and continue. BR1+BR2 (plus the paused-APP05 note) committed together as one checkpoint on main; not pushed. BR3 (sky + aurora) plan presented for approval; BR3 unstarted.

## Bloom rebuild BR2 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner asked why not 3D, then chose full 3D over painted cards or a hybrid, and approved the revised plan. New `src/scenes/bloom/ranges.ts` (terrain and shader), per-range snow and depth settings in `composition.ts`, and `BloomScene.tsx` uses the 3D ranges. 237,920 triangles on Standard, 59,480 on Low.
- [Evidence](evidence/bloom/rebuild/br2/README.md): eight drafts compared with the reference. Fixed a missing sRGB conversion in the custom shader, and mist that never showed (found with debug captures). PASS 289 tests (6 new), lint/typecheck/build, whitespace, BR2 capture (0 errors, 1 live context), resources identical after 24 switches, APP02/APP03 browser checks (committed APP evidence restored). Frame timing is the headless 16.7 ms cap on both qualities, not native GPU evidence. Switching back to Bloom costs about 47 ms vs about 31 ms (terrain rebuilt on mount).
- Known gaps for later phases: flat sky and no aurora light (BR3), a dark strip at the water line (BR5), placeholder monolith (BR4). Stop for owner review. BR1+BR2 uncommitted.

## Bloom rebuild BR1 — OWNER APPROVED ("proceed"); BR2 PLAN PENDING — 2026-11-26

- Owner says "proceed" after the BR1 blockout report: record framing approval and authorization to plan BR2 only. BR1 uncommitted. BR2 unstarted.

## Bloom rebuild BR1 — IMPLEMENTED / CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner: "scrap what was build and start over based on the references". Owner chose the Resonant Monolith reference, a fresh `src/scenes/bloom/` on the shared app, and visuals first. Plan approved. New [rebuild roadmap](BLOOM_REBUILD_ROADMAP.md) BR1–BR8 supersedes the previous Bloom roadmaps for current work.
- BR1: removed all previous Bloom modules, their 10 tests, legacy `reactivity.ts` and its test, and the unused `BloomDebugControls`. New `composition.ts` (framing maths from reference measurements) and a blockout `BloomScene.tsx` with the same props as before. `cameraTilt` test no longer imports Bloom. APP02/APP03 scripts' scope checks exclude Bloom.
- [Evidence](evidence/bloom/rebuild/br1/README.md): side-by-side with the reference at desktop, wide and portrait. PASS 283 tests, lint/typecheck/build, whitespace, BR1 browser capture (0 errors, 1 live context after switching), APP02/APP03 browser checks. Committed APP02/APP03 evidence images restored after reruns. Deviation: 5 links in the old BL07 evidence README pointed to deleted source files; they're now plain file names with a git-history note (no outcome text changed).
- Stop for owner review of the blockout framing. BR2 unstarted. Not committed. APP05 still paused; APP04 manual checklist still pending.

## APP05 — PLAN PRESENTED; PAUSED BY OWNER — 2026-11-26

- APP02–APP04 committed (`0dcf434`, `718faa2`, `0022fe4`) and pushed by the owner. APP05 plan was presented: current-state README/ARCHITECTURE summary, verbatim archive of older PROGRESS/VERIFICATION/ARCHITECTURE/ROADMAP entries to `docs/history/`, replacement of the stale M05 RELEASE_CHECKLIST with an application release record, a whole-flow screenshot walkthrough, and doc/command checks. Open decision: AGENTS.md references project skills that do not exist (options: remove references, create them, or leave).
- Owner: "lets stop ap05 for now". APP05 not started; no work done. APP04 manual checklist still pending owner results. Resume with "plan APP05" or send checklist results.

## APP04 — AUTOMATED CHROMIUM CHECKS PASS; OWNER MANUAL CHECKS PENDING — 2026-11-26

- Owner "approve without download" authorizes APP04 without Firefox/WebKit installs. Production change: unsupported-sharing wording in `tabCapture.ts` (+1 unit test). New `scripts/verify-app04.mjs`, [support matrix](evidence/application/app04/SUPPORT_MATRIX.md), [manual checklist](evidence/application/app04/MANUAL_CHECKLIST.md), [evidence](evidence/application/app04/README.md).
- PASS (headless Brave): hidden tab keeps file audio/analysis; shared-tab end; Disconnect from 6 states; reduced motion stills Bloom/Lavender/Crimson; phone/touch emulation. NOTE: forced freeze pauses media (accurate status, Play recovers); Nocturne already still in silence; simulated video-only share keeps the possibly misleading "enable Share tab audio" message pending real Firefox/Safari.
- PASS 333 tests, lint, typecheck/build, whitespace. MANUAL: Chrome/Edge native window and sharing audibility, Firefox, Safari, real phones, Orca, real slow network/GPU reset — all in the checklist; no cell marked passed without observation.
- Stop for owner review and manual checklist. APP05 unstarted. Owner asked to commit: APP02, APP03 and APP04 committed separately on main; not pushed.

## APP03 — OWNER APPROVED ("procced"); APP04 PLAN PENDING — 2026-11-26

- Owner says "procced" after the APP03 report: record approval and authorization to plan APP04 only. Real GPU reset/network failure, crash-boundary trigger and native performance remain unverified (APP04/manual). APP02+APP03 uncommitted; commits need separate authorization. APP04 unstarted.

## APP03 — IMPLEMENTED / CONTROLLED CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner "approve" authorizes the APP03 plan. Changes: App (on-demand Nocturne/Lavender/Crimson with idle preload after first draw, latest-wins switching, LandscapeBoundary, restart), AudioControls (select shows pending choice), LandscapeCanvas (context loss/restore + first-draw signal), new `engine/renderHealth.ts`, new `components/SceneStatus.tsx`, CSS. No scene, analysis, adapter, quality or dependency changes.
- [Evidence and measurements](evidence/application/app03/README.md): initial transfer 365.8→341.5 kB; entry/switch times and frame cadence unchanged; one live WebGL context and identical resource counts after 24 switches; audio continuous. Recorded (unchanged, out of scope) one deliberate analysis reset during rapid switching in both baseline and after.
- PASS 332 tests, lint, typecheck/build (chunk warning remains), whitespace, `verify-app03.mjs`, `verify-app02.mjs` rerun. Not run: real GPU reset/network failure, crash-boundary trigger, native performance/other browsers (APP04). APP02+APP03 uncommitted.
- Stop for owner loading/recovery review. APP04 unstarted. Proposed commits after authorization: APP02 `feat(app): safer source switching, playback access and accessible status`; APP03 `feat(app): load landscapes on demand and recover lost graphics`.

## APP02 — OWNER APPROVED ("proceed"); APP03 PLAN PENDING — 2026-11-26

- Owner says "proceed" after the APP02 report: record approval and authorization to plan APP03 only. Native picker/audibility, screen-reader speech, browser zoom and device checks remain manual (APP04). APP02 work is uncommitted; commit needs separate authorization. APP03 plan presented for approval; APP03 unstarted.

## APP02 — IMPLEMENTED / CONTROLLED CHECKS PASS; OWNER REVIEW PENDING — 2026-11-26

- Owner "approve" authorizes the presented APP02 plan. Production changes: App, tabCapture, localFile, AudioControls, audioFeedback, index.css; fallback strings only in the four scene files (16 changed lines, browser-verified to be fallback text only). Landscape visuals, music mapping, MI/analysis, toolbar design and dependencies unchanged.
- Source switching keeps what works: an unplayable file no longer drops a connected tab or a playing file; Share from a file reloads the same file at its position if sharing is cancelled, denied or fails. Narrow screens get Play/Pause inside Options. Help text rewritten for Lavender (outdated) and added for Bloom; Nocturne mentions the bridge. Fallbacks no longer name nonexistent menus. Failures announce via role=alert, routine status via role=status. Large text: narrow toolbar wraps instead of collapsing the landscape name; Options pins to the top when there is no room.
- [Evidence](evidence/application/app02/README.md). PASS 331 tests (5 new APP02 cases), lint, typecheck/build (existing chunk warning), whitespace, `scripts/verify-app02.mjs` browser run (0 errors; existing THREE.Clock warnings). Not run/manual: native tab picker and audibility, real screen-reader speech, other browsers/OS and real devices (APP04). 200% text was emulated by root font size, not browser zoom.
- Stop for owner flow/visual review. APP03 unstarted. No commit/push. Proposed commit after authorization: `feat(app): safer source switching, playback access and accessible status`.

## APP01 — OWNER APPROVED; APP02 PLAN PENDING — 2026-11-26

- Owner chose "APP01 approved, plan APP02", accepting the audio health/recovery feedback. Record artistic/flow approval only; native sharing audibility, screen-reader speech and broader browser/OS coverage remain manual gates carried to APP04. Bloom 3D water committed by owner (`db11cb2`); APP01 code already committed. No production changes in this checkpoint.
- Next: APP02 controls, accessibility and source transitions. Plan presented for separate owner approval under AGENTS one-phase rule; APP02 unstarted.

## Bloom post-BL08 3D water — OWNER VISUALLY APPROVED — 2026-11-24

- Owner approved the proposed3°downward orthographic view. Replaced the flat lake card and screen-space reflection draws with a GPU-displaced horizontal mesh, coherent layered waves/noise/normals, restrained highlights, world-space planar scene reflection and geometric musical rings. Standard33153vertices/65536triangles; Low18721/36864; mesh density concentrates around the ripple origin. No dependencies, CPU frame geometry rebuild, React hot state or shared-host change.
- [Implementation and camera design](BLOOM_3D_WATER_RECONSTRUCTION.md), [review/evidence index](evidence/bloom/water-3d/README.md), [before/after](evidence/bloom/water-3d/comparison.png), [matched states](evidence/bloom/water-3d/matched-states.png), [fixed-camera film](evidence/bloom/water-3d/current/water-demonstration.mp4), [parallax film](evidence/bloom/water-3d/current/mouse-parallax.mp4), [moving monolith/reflections](evidence/bloom/water-3d/smoke/moving-monolith-reflections.mp4). Controlled test scalars only; no owner audio/reference media copied.
- GPU field/gradient readback agrees with CPU within1.34e−7world. Mesh-vertex motion spans.13026world/~11.72desktop px; actual authored monolith hover spans.216world while reflections remain aligned. Qualified low event delivers ringStrength.71222 to final material. Maximum post-render hero reflection NDC error5.18e−13 across12responsive pointer corners; independent addon source-triangle tests cover9angles/3heights. Reduced clock freezes, four quality and three complete scene replacements return stable resources. Final browser errors0 and source hashes unchanged by probes.
- GTX1660SUPER headless1440×900: full scene16draws,78774Standard/41014Low triangles across both passes. Three2s GPU samples per mode: Standard median2.58–4.15ms,p954.18–4.90; Low median1.01–2.40,p953.41–4.38. Frame median16.7ms/p95≤17.2ms. Reflection adds7draws/one capped target; disabled comparison ranges overlap, so no precise marginal GPU claim. Native-window performance remains unverified.
- PASS59test files, lint/typecheck/build, whitespace; existing chunk warning. Production changes only BloomScene, new water.ts/WaterSurface.tsx, deletion of obsolete reflection.ts.107pre-existing sources remain unchanged, including shared MI, all other landscapes, Bloom generators/materials/music/lifecycle and APP01 audio work. Tests and isolated evidence helpers updated. Project skill files remain unavailable; established WORKFLOW/visual procedure used.
- Owner says “looks good now,” accepting the reconstructed water visually. Native-window performance/input feel and permitted real-song checks remain unverified; visual approval does not supply those observations. The approved view changes framing slightly; opaque world-space water now submerges low foreground bank geometry previously visible below water. Terrain generators/materials are untouched. Stop here: BL09 stays skipped, APP01 review pending, APP02 unstarted. No commit/push. Proposed commit only after separate authorization: `feat(bloom): reconstruct lake with displaced 3D water`.


## APP01 — IMPLEMENTED / CONTROLLED CHECKS PASS; OWNER REVIEW PENDING — 2026-11-23

- Owner requests implementation of the application audit plan. Execute APP01 only, then stop at its agreed review checkpoint. All four landscape implementations are considered complete; no visual rework is authorized. Persisted [application roadmap](APPLICATION_EXPERIENCE_ROADMAP.md); APP02–APP05 remain unstarted. Project phase skill files remain unavailable; used repository WORKFLOW and established browser procedure.
- Added typed analysis preparation/stream-start results and independent idle/starting/running/suspended/error health. Failed preparation never opens capture; failed graph attachment releases tracks before error publication. Local preparation failure and blocked-Play retry retain actionable reasons. Kept element attachment boolean and diagnostic APIs; lab adapter updated only for the typed result contract. DSP/MI sampling/calculations/session safeguards unchanged.
- Added one stable polite source-health region outside Options, with contextual recovery/cancel actions and focus return. Uses the existing500ms health timer and updates React only on health/activity changes; no frame data in state. Source publications read current health immediately. Popup bounds account for feedback height, with a short-height guard; broad responsive/player/accessibility/source-transaction changes stay APP02.
- [Evidence/review index](evidence/application/app01/README.md), [desktop initial](evidence/application/app01/initial-desktop.png), [portrait graph failure](evidence/application/app01/graph-failure-portrait.png), [suspended](evidence/application/app01/suspended-desktop.png), [browser assertions](evidence/application/app01/capture.json).33screenshots cover desktop/portrait/short viewport and all requested error/connected/silent/file states. Browser verifies failure cleanup and retries, stale acquisition disposal, real generated-file playback, retry without duplicate graph, focus and playback across all scenes. All101other existing sources preserved by hash, including every scene, rendering host, App and MI calculation module; pre-existing Lavender change preserved.
- PASS58test files, lint/typecheck/build and whitespace. No runtime errors in final browser check; existing Clock and chunk warnings remain. JS1298.51kB /363.42gzip; no dependencies, renderer passes/resources or new frame loop. Native sharing permission/audibility, screen-reader speech and browser/OS coverage remain manual; fault injections are explicitly synthetic and no owner media is recorded.
- Stop for APP01 owner visual review before APP02. No commit/push/deploy. Proposed focused commit after separate authorization: `fix(audio): expose analysis health and recovery feedback`.


## Lavender Peaks — lower startup mountain to reveal sun — 2026-11-23

- Owner requests a smaller mountain so the sun is visible when the landscape starts. Lowered only the far ridge peak centered at x1.6: amplitude3.7→3.2 (13.5%). Height directly under the sun becomes1.8249 instead of2.3249, revealing the upper disc while retaining natural mountain occlusion. Sun position/radius/pulse/corona, camera, other ridges, MI and other landscapes unchanged;106other source hashes preserved.
- [Before/after](evidence/lavender-peaks/start-sun/comparison.png), [desktop](evidence/lavender-peaks/start-sun/after/desktop-start.png), [portrait](evidence/lavender-peaks/start-sun/after/portrait-start.png), [assessment](evidence/lavender-peaks/start-sun/assessment.json). Fixed initial offsets, silence and reduced-motion browser captures show visible sun; camera and render counts match before. Temporary probes live only in isolated copies.
- PASS56test files, lint/typecheck/build (existing chunk warning), whitespace. One production parameter changed in terrain.ts; added capture helper/evidence and updated art/progress docs. No commit/push. Stop for owner visual review; Bloom BL09 remains skipped.

## Bloom — BL09 SKIPPED BY OWNER — 2026-11-23

- Owner says “skip this” in response to the proposed BL09 acceptance/comparison plan. Mark BL09 skipped, not passed; do not execute its comparison or request the skipped review. BL08 remains owner-approved and current Bloom visuals are preserved. Existing native/real-song/GPU evidence limitations remain documented, without treating missing observations as successful tests. No production changes, new task, commit or push authorized. Await the owner’s next direction.

## Bloom BL08 — OWNER APPROVED; BL09 PLAN READY — 2026-11-23

- Owner “aproved” accepts the BL08 audit and preserved visual baseline. Record artistic approval without inventing native input, real-song or GPU measurements. Production code remains unchanged; all previous user edits preserved. No commit/push.
- Proposed next task: BL09 acceptance only. Feed the same generated, time-annotated musical cases through existing analysis for Bloom/Crimson/Nocturne/Lavender under equivalent viewport/quality/source conditions; preserve each landscape's authored camera/motion. Capture scene pixels and scalar diagnostics only. Compare whole-frame participation, band separation, non-strobing attack clarity, build/quiet response and Bloom's calm depth. Verify transport/source/reduced-motion/quality regressions, then collect owner text observations from locally permitted music/native interaction. No owner audio recording or upload.
- Deliver a synchronized comparison, numeric findings and a passed/failed/manual-pending acceptance matrix. Preserve all production visuals/shared MI/other landscapes; report discrepancies before any corrective implementation. Await approval of this BL09 plan under AGENTS one-phase rule; BL09 execution unstarted. Native controls/real-song listening/native performance stay open until actually observed.


## Bloom BL08 — CONTROLLED AUDIT PASS / OWNER REVIEW OPEN — 2026-11-23

- Owner endorses latest visuals (“much better now”), then authorizes BL08 with “proceed.” Preserve the approved composition. Do not infer native/real-song checks from authorization; carry those gates forward. Read roadmap/workflow/art/reference docs; project phase skills remain unavailable.
- Reviewed Standard/Low resting/energetic framing, fog/stone/aurora/reflection readability at desktop1440×900,wide1920×810,portrait390×844. No defect justified production tuning. **All107production source hashes unchanged.** Added isolated BL08 capture/assessment helpers, evidence and progress documentation only; existing uncommitted work preserved.
- [Review and measurements](evidence/bloom/bl08/README.md), [desktop](evidence/bloom/bl08/desktop-matrix.png), [wide](evidence/bloom/bl08/wide-matrix.png), [portrait](evidence/bloom/bl08/portrait-matrix.png), [assessment](evidence/bloom/bl08/assessment.json). Low retains the focal stone/effects with fewer terrain/trail segments, one aurora layer and.75DPR; it already supplies the requested lighter fallback.
- Three2s active samples per configuration: Standard DPR1 at1440×900,Standard capped DPR1.5 at2160×1350,Low DPR.75 at1080×675. All median16.7/p9516.8ms; max16.9/16.9/17.1ms.13draws/9geometries/1texture/7programs unchanged. Unique attribute/index arrays180372Standard/64404Low bytes; not driver/heap memory. GPU execution/shader timings/native certification unmeasured; headless cadence is vsync limited and short-duration.
- PASS56test files, lint/typecheck/build (existing chunk warning), whitespace, twelve responsive on/off frames, final material delivery, three quality/full-landscape cleanup cycles and reduced-motion freeze. No runtime/WebGL errors or unexpected warnings. Known R3F-created THREE.Clock deprecation remains documented using installed source/version-matched Context7 docs; no dependency/shared-host patch or warning suppression. First harness warning assertion failed and its density emulation was corrected; a longer attempt terminated. Final shorter run passes and asserts real drawing-buffer DPR.
- Stop for BL08 owner review. No BL09, commit/push. Native mouse/shared-tab controls, real permitted-song listening and native performance remain explicit final acceptance gates.


## Bloom BL07 final perceptibility pass — IMPLEMENTED / CONTROLLED CHECKS PASS; OWNER REVIEW OPEN — 2026-11-23

- Owner authorizes five focused refinements after reviewing prior footage. Preserved working monolith ascent/autonomous lifecycle, orthographic projection/composition, mountain/stone geometry, palette, shared MI/source controls and other landscapes. Before tuning, captured original controller→material values and preserved source hashes in [audit](evidence/bloom/bl07-perceptibility/AUDIT.md). Limits were small orbital scale, overlapping/attenuated trails, absent direct mountain surface binding, white-core beam contrast and early ripple falloff; shared analysis was responding correctly.
- Increased independently phased stone orbits/vertical motion/rotation;10Standard/6Low distinct terrain-attached routes with separate mid-body versus presence/air pulse selection in existing fixed slots; material-owned local aurora fill on exposed mountain faces and stronger stone/haze excess; stronger high-mid beam/spill; larger sharper rings with projected origin and smooth terminal taper. No extra light, draw, buffer, texture, dependency, React frame state or analysis system. Changed only BloomScene/music/trails/lifecycle/monolith, added surface.ts in production.
- [Full review and evidence index](evidence/bloom/bl07-perceptibility/README.md), [matched frames](evidence/bloom/bl07-perceptibility/matched-states.png), [energetic before/after](evidence/bloom/bl07-perceptibility/comparison-energetic.png), [complete scene movie](evidence/bloom/bl07-perceptibility/current/complete-scene.mp4), [quiet autonomous floating/stones](evidence/bloom/bl07-perceptibility/current/autonomous-floating.mp4), [dedicated parallax](evidence/bloom/bl07-perceptibility/current/mouse-parallax.mp4). Separate trail/aurora/beam/ripple films and scalar traces are linked in the index. No captured media/audio.
- Measured12s zero-energy playback: monolith.21594world /19.43px vertical span; each stone~25.2px x /27px y / .760rad rotation. Delivered moderate/strong beam1.549/1.877, isolated attack2.684; other-band attacks retain1. Material-only off/on checks change mountain/stone/haze/lake pixels with exactly unchanged sky ROI. Nine camera reflection masks retain zero missing/extra pixels beyond1px AA tolerance; three repeated quality/full-landscape switches restore all resource counts.101other sources and stone-geometry constructors preserved by hash/byte comparison.
- PASS56test files, lint, typecheck/build (existing chunk warning), whitespace, matched controller→material/pixel assessment, individual/combined films, Standard/Low at three viewports, camera/cleanup checks. Render budget13draws/9geometries/1texture/7programs unchanged; Standard6852tri (+320),Low2308 (+160). Fresh three5s headless GTX1660SUPER windows16.7ms median/17.0ms p95, comparable with baseline17.0–17.1ms p95; not native/GPU certification. JS1295.49kB /362.60gzip.
- **Stop for owner visual/listening review.** Fine-pointer capability was emulated only for automated camera footage; native feel/shared-tab controls, real permitted songs and native performance remain manual. BL08 unstarted. No commit/push. Phase/visual-review skills remain unavailable; established WORKFLOW/isolated browser procedure used.



## BL07 remaining code/optical gaps addressed — CONTROLLED VERIFICATION PASS; NATIVE/OWNER GATES OPEN — 2026-11-23

- Owner reposts consolidated ten-section BL07 request after the assistant correctly acknowledges incomplete impulse/optical/native acceptance work. Preserve working features; finish the actual implementation gaps. This follow-up changes only BloomScene.tsx/lifecycle.ts and adds scene-local reflection.ts. Shared analysis, App/source controls, terrain/stone geometry and other landscapes remain unchanged; hashes verified in [assessment](evidence/bloom/bl07-final-gaps/assessment.json).
- Added separate smooth bounded fragment impulses: qualified low-mid accents address the left stone, high-mid accents the right, using the existing six-band event guards. Maximum target .04 world units,55ms smoothing, multiplied by delayed suspension amount. Rest/paused and reduced motion suppress new impulses; residual motion decays naturally. Monolith base float remains entirely playback-driven. Vertical phase now wraps over two cycles so the slower yaw harmonic also stays phase-continuous.
- Replaced rectangular/diamond hero reflection masks with four lightweight reflected meshes using the exact existing body, beam and fragment geometry buffers. A camera-space vertex projection mirrors every source vertex across the fixed waterline with the existing compression and wet distortion. Reflected materials consume the final beam/aurora/time values; soft broad beam glow remains in the existing water shader. No scene capture, render target, texture, new analysis or physical reflection pass. Normal reflected stone is faded/wave-banded so water detail remains readable. Shared geometry stays owner-disposed; reflected materials are normally disposed. Three repeated quality/full-landscape replacement cycles restore identical resource counts.
- [Final annotated expressiveness movie](evidence/bloom/bl07-musical-review/current/expressiveness-final.mp4) shows rest→ascent→musical buildup→separate qualified attacks→quiet floating→descent, with time-aligned authored control labels and measured positions/uniforms in [motion trace](evidence/bloom/bl07-musical-review/current/motion.json). No captured audio/media; video contains scene pixels only. [Final normal-water parallax footage](evidence/bloom/bl07-final-gaps/current/lifecycle-and-parallax.mp4), [energetic screenshot](evidence/bloom/bl07-final-gaps/current/energetic-final.png), [six-band matrix](evidence/bloom/bl07-final-matrix/current/capture.json), [cleanup capture](evidence/bloom/bl07-reflection-cleanup/current/capture.json).
- Full silhouette verification: [nine-view assessment](evidence/bloom/bl07-optics/current/silhouette-assessment.json) compares independent CPU rasterization of actual source triangles at recorded camera/world matrices against GPU diagnostic masks. Center, four extremes and four corners each have zero missing/extra pixels beyond1px antialias tolerance; includes body bevels/groove, beam and both facets. Diagnostics disable wet distortion/lighting only in an isolated copy; normal rendering remains wet/stylized. This closes the previous silhouette-alignment evidence gap, not the owner’s artistic judgment. Native fine-pointer feel remains unverified: camera tests explicitly emulate fine-pointer capability while sending real browser events.
- Six isolated bands/attacks render successfully. Recorded left low-mid impulse .01838 with right0; right high-mid impulse .01867 with left1.76e−8 residual from the previous event. Bass/subbass impulses are0 on both stones. Suppressed other-side tolerance1e−5world units covers natural decay (far below a pixel), not a new activation. Existing production-MI integration/session/stale/event-replay/gain/reduced tests continue to pass. Unit reflection tests cover every source vertex, nine camera angles and three hover heights; lifecycle tests include impulse bounds/rest/reduced suppression.
- Passed55test files, lint, typecheck/build (existing chunk warning), whitespace, GPU silhouette comparison, six-band browser matrix, final movie capture and resource cleanup checks. Updated active rendering cost13draws/6532Standard or2148Low triangles/9geometries/1texture/7programs: +4draws/+230triangles, no extra geometry buffers/textures. Three5s active headless ANGLE windows median16.7ms, p9517.0–17.5ms, max19.1ms; native GPU execution certification is not inferred. Final JS1292.82kB minified/361.87kB gzip. The cleanup-only final change was checked with repeated replacements; it does not alter the validated triangle projection.
- **All listed behavior implementation is now present; section10 acceptance is NOT fully complete.** Native pointer/shared-tab control, actual permitted-song listening and owner visual/musical approval remain explicit manual gates, as does native target-window performance certification. Ten-section traceability is appended to the Bloom roadmap. Do not call BL07 fully accepted, begin BL08, commit or push. No recordings of owner media requested or made.

## Bloom BL07 consolidated refinement — IMPLEMENTED / CONTROLLED CHECKS PASS; OWNER REVIEW PENDING — 2026-11-23

- Owner's consolidated pasted request supersedes the earlier narrow BL07 refinement and authorizes completing all listed improvements in one pass. Shared-tab fallback selected by owner: explicit Bloom floating pause/resume control. Preserved all prior user changes; no BL08 work, commit or push.
- Playback lifecycle now owns rendered vertical/yaw pose through new `lifecycle.ts`, completely independent of amplitude, context, MI freshness and gain. File input uses actual `LocalFileState.playing`; shared tab uses connected capture plus the explicit floating control in Bloom Options. Track end/disconnect/source replacement selects rest; source-tab transport cannot be observed, so the UI explains manual floating control. No legacy AudioSignal input. Rest center1.78 puts the bottom at waterY−.02; hover lift.648 (18% of3.6 height), oscillation±.108 (3%), period6s. Critically damped ascent/descent reaches approximately98% at4/5s. Phase/velocity remain continuous on pause/resume; reduced motion fades out oscillation but retains a calm suspension transition. Removed music-driven pose calculation from rendering path; music output pose placeholders stay constant.
- Two existing stones now rise after the monolith starts, with independent orbital/vertical/rotation phases and different depth positions. Their geometry/materials and asymmetric x/y composition are retained. Pointer camera preserves orthographic projection with smooth.25s bounded±2.5°/±1.2° orbit, no forward travel, fine mouse/hover gating, pointer-leave/window-blur neutral return and reduced-motion disable. Camera-neutral background cards keep the horizon stable. Body/seam and fragment analytic lake impressions use final camera-space projected pose; no full-scene reflection pass. Seam anchor geometric error is0px at recorded poses; body/fragment impressions remain wet stylized approximations, requiring owner optical review.
- Standard trails:8total,4perbank; Low4total,2perbank. One batched mesh still samples actual terrain triangles. Length/elevation/width/phase/speed differ; low/high mids drive primary routes, presence/air lift faint secondary routes, qualified attacks remain localized. Shader baselines are faint, with independently driven activity rather than uniformly bright lanes. Stronger final aurora response drives existing directional light, haze, stone and lake coherently; musical excess increases illumination while preserving ambient baseline. Beam has a narrow core, soft recessed opening glow and stronger adjacent stone response; reflected beam receives exactly the same final level. Expanded concentric ripples now remain visible at normal framing with independent ambient/event movement and bounded decay.
- Evidence: [prior/current generated mix](evidence/bloom/bl07-complete/current/before-after-mix.png), [rest/hover](evidence/bloom/bl07-complete/current/rest-hover.png), [quiet/energetic](evidence/bloom/bl07-complete/current/quiet-energetic.png), [camera extremes](evidence/bloom/bl07-complete/current/camera-extremes.png), [playback lifecycle video](evidence/bloom/bl07-complete/current/playback-lifecycle.mp4), [fine-pointer footage](evidence/bloom/bl07-complete-camera/current/lifecycle-and-parallax.mp4), [assessment](evidence/bloom/bl07-complete/current/assessment.json), [main capture](evidence/bloom/bl07-complete/current/capture.json), [actual file-controls capture](evidence/bloom/bl07-complete-controls/current/capture.json), [camera capture](evidence/bloom/bl07-complete-camera/current/capture.json). Before/after uses the same generated mix at the same media time/neutral framing; autonomous float/aurora phases differ. Videos contain only authorized scene pixels and generated controls, no captured media/audio.
- Measured real file playY2.4487→pause/descentY2.0294→resumeY2.1506→disconnectY1.7853→replacement-file readyY1.7829. Continuous floating survives generated quiet music (Y2.3689), not tied to signal amplitude. Unit checks verify bounds, phase continuity and reduced motion. Browser main run correctly suppressed camera on the headless no-hover profile; separate isolated run emulates only fine-pointer capability and sends real CDP pointer events. Measured yaw−2.454/+2.426°, pitch+1.173/−1.159°, neutral return. Native mouse feel/shared-tab picker and live control behavior remain manual; no bypass or permission mocks claimed as native verification.
- Passed54test files, lint, typecheck/build (existing chunk warning), whitespace, Standard/Low desktop/wide/portrait captures, generated bass/low-mid/high-mid/air/attacks/mixed/quiet, actual file playback controls and measured final shader/pose/reflection checks. Superseded intensity-lift tests replaced with explicit lifecycle tests; App input assertions and trail density budgets updated. Expanded routes use Float32 coordinates; actual mesh attachment error≤1.77e−6 world units, tested with3e−6 tolerance. First full harness had a20s wait limit before the25s mixed-case gap; corrected before final run. Screenshot continuity uses measured elapsed time, avoiding false failures from variable capture cadence. No runtime/console errors in final three browser runs. Native source/session controls use unchanged adapters; no shared analysis algorithms or other-landscape source changes.
- Resources:9draws/6302Standard or1918Low triangles/9geometries/1texture/6programs. Three5s headless ANGLE windows median16.7/p9516.8ms; sampled cadence is not native/GPU execution certification. JS1290.42kB minified/361.19kB gzip. Five existing production files changed (App, AudioControls, BloomScene, music, trails), new lifecycle.ts;99other existing sources preserved by hash, including mountain/stone geometry, other landscapes and shared MI.
- **BL07 remains at owner visual/musical acceptance, not fully approved.** Review hovering amplitude, stone movement, parallax depth, brighter environmental light, trail density, beam/ripple presence and optical reflection appearance. Native fine-pointer feel, shared-tab floating control, actual permitted songs and target-window performance remain manual. No BL08 or commit/push.

## Bloom BL07 — IMPLEMENTED / VERIFIED; OWNER VISUAL/LISTENING REVIEW PENDING — 2026-11-23

- Owner “aproved” approves BL07 choreography plan. Production change is confined to `src/scenes/bloom/music.ts`;103other existing source files match pre-task hashes. Approved geometry/materials/camera/palette, shared Music Intelligence and other landscapes are unchanged. No scene objects, dependencies, shaders, lights, render passes or frame-rate React state added. BL08 unstarted.
- Slower environmental intensity2.4s attack/3.8s release (was1.2/2); brightness3/4s and activity.8/1.4s. Existing low-band aurora response leads the monolith. Added an exact critically damped lift/yaw step with independent velocity state (.65/.9s tuning, bounds unchanged at+.30world units/±.08rad), so the stone follows and settles with weight rather than directly following the light envelope. Gain0, new sessions and reduced motion reset motion safely; normal silence releases to the authored hover. Trail sustained speed influence is now lane-specific (.035 rose/.065 mint) above the unchanged .125 idle rate. Accepted seam sustain/attack calibration is exactly unchanged across all replay frames.
- Corrected the low-ring latch: each fresh qualified low event sets its own measured strength; compatible low sub-bands merge within that event only. A quiet later hit no longer inherits a stronger previous ring. Event qualification, history size, source/stale guards and two fixed local trail-pulse slots remain intact. Existing final-output/reflection bindings carry inertial pose and light to the lake without extra analysis.
- Evidence: [synchronized BL06/BL07 comparison video](evidence/bloom/bl07/current/choreography-comparison.mp4), [full BL07 video](evidence/bloom/bl07/current/choreography.mp4), [motion contact sheet](evidence/bloom/bl07/current/motion-contact-sheet.png), [build before/after](evidence/bloom/bl07/current/comparison-build-late.png), [early release before/after](evidence/bloom/bl07/current/comparison-release-early.png), [later release](evidence/bloom/bl07/current/comparison-release-mid.png), [assessment](evidence/bloom/bl07/current/assessment.json), [capture](evidence/bloom/bl07/current/capture.json), [replay output trace](evidence/bloom/bl07/current/sequence-trace.json), [generated MI input schedule](evidence/bloom/bl07/generated-sequence.json). Fresh baseline replays retained pre-edit BL06 controller; every matched frame has identical features and camera. Authored38s silence→quiet→build→attacks→release schedule uses known generated spectra through unchanged production MI at60Hz. Videos render305fixed-camera frames at8Hz, annotated with test phase/time, no audio or captured media. Labels are test schedule names, not detected musical sections.
- Passed53test files, lint, typecheck/build (existing chunk warning), whitespace and browser verification. Five new focused tests cover slow context with independent seam attacks, sky-first response, continuous bounded inertia/cadence/reset, separate trail rates/shared idle rate and strong→quiet ring proportionality. Browser checks confirm Standard/Low at desktop/wide/portrait, exact idle pixels for matched desktop/wide/portrait and quiet start, unchanged resources, source continuity after repeated quality/scene switches and reduced-motion freeze. All replay delivered seam/stone/aurora/trail/ring/pose/reflection values agree with controller outputs. No runtime/console errors.
- Matched response evidence: context at14.5s is.2364 versus BL06.2802 (slower build), at24s.2213 versus.1645 (longer release). At21.5s heroY2.3738 versus2.3331, showing weighted settling. Sampled lift acceleration RMS during15–21s falls.31765→.01844world units/s² (8Hz finite difference; not a physical mass measurement). Seam values match BL06 at every replay frame, including~1.925 at16s and1 at37s. Quiet→build changes are visible in sky, terrain, hero and lake ROIs. Separate actual generated WAV analyser→MI regression retains zero false high-mid accents from bass/low-mid beside held highs; qualified high-mid accent peak.5372.
- Render resources unchanged:9draws/5342Standard or1678Low triangles/9geometries/1texture/6programs. Three fresh10s headless ANGLE GTX1660SUPER 1440×900 DPR1 windows: median16.7ms, p9517.0ms, max17.3ms, matching baseline. These are vsync-limited cadence measurements, not GPU execution/native certification. JS1286.26kB minified/359.58kB gzip (+~.51/.24kB). Existing manual native/real-song acceptance remains pending.
- **Stop for owner visual/listening review** of slower environmental evolution, weighted monolith settling and independent local accents. No BL08 work, commit/push/deploy. Project phase/visual-review skills remain unavailable; repository WORKFLOW and existing isolated browser/evidence procedure used. Proposed focused commit after explicit authorization: `feat(bloom): refine musical choreography and settling`.

## Bloom BL06 — OWNER AUTHORIZES CONTINUATION; BL07 PLAN PENDING — 2026-11-23

- Owner says “proceed” after the BL06 implementation/verification report. Record authorization to advance to BL07 planning; do not infer unreported real-song listening, native picker or hardware certification. Retain all BL06 technical evidence and approved visual baseline.
- Reviewed BL07 and current controller: separate ambient, sustained and onset layers already exist, but context shares a1.2/2s envelope, lift follows the same low-band sustain as aurora, and trail/low-ring triggers still need whole-scene build/quiet/attack assessment. Plan a bounded scene-local choreography pass: slower environmental evolution, weighted settling through existing lift/yaw, independent trail/seam accents and final-output-coherent water. Preserve geometry/camera/palette, band qualification/source guards and render budgets; no new scene objects, dependencies, shared analysis or other-landscape changes.
- Proposed evidence: generated time-annotated quiet→build→attacks→release sequences, matched fixed-camera BL06/current comparisons and motion clip, numeric input→final uniform→pixel checks, band isolation/lifecycle/reduced-motion regression, Standard/Low performance. Await separate BL07 plan approval under AGENTS. No production edits, commit/push/deploy in this checkpoint.

## Bloom BL06 — MIGRATED / TECHNICALLY VERIFIED; OWNER VISUAL/LISTENING REVIEW PENDING — 2026-11-23

- Owner “aproved” approves BL06 plan. Bloom now consumes the existing `MusicFeatureReader` from App. Removed its runtime `AudioSignal`, old fast/flux response, and signal delivery to the camera host. Camera tilt stays disabled; old halo was already absent. Shared Music Intelligence, source adapters/controls, terrain, camera and other landscapes were not modified. Approved geometry generators/poses-at-rest and intrinsic aurora functions match the retained pre-edit source; no new scene objects, lights, passes or dependencies.
- One scene-local `music.ts` controller reads the borrowed publication once per render, retaining only bounded scalar histories (64×6 energy/rise samples), independent envelopes and two fixed pulse slots per trail. Freshness uses the existing 250ms contract. Session/frame/time/gap guards, event age/session/sequence deduplication and attack-time ±90ms six-band rise qualification prevent retained-event replay and cross-band accents. New sources warm history from current energy. Gain0 clears musical output; stale/inactive/priming fades sustained response; reduced motion freezes clocks, suppresses event impulses and hero movement, retaining calm sustained light. General numeric helpers from signal.ts do not introduce an AudioSignal input.
- Calibrated **before tuning** through the unchanged production MI processor: generated periodic Blackman spectra at .03/.10/.30 amplitude give six-band energies ~.042/.141/.424 and similar onset strengths ([calibration](evidence/bloom/bl06/calibration.json)). Fixed sustained knee E/(E+.18), no per-song normalization. Low energy/context control restrained aurora expansion/light and slow monolith lift/yaw; high mids control seam sustain/accents. Existing rose/mint lanes use low/high mids independently, presence/air add restrained fine highlights. Localized qualified trail pulses travel downhill. Lake consumes final pose/light values, small low-event rings and spatial trail glints; no second equalizer.
- Existing material binding investigation found that increasing the core control did not update its procedural stone halo. Replaced implicit core-uniform sharing with material-owned seam and aurora uniforms explicitly driven by the controller. Regression checks assert shader/control identity; browser pixels demonstrate actual illumination, not just scalar output. Resting difference is limited to corrected stone illumination plus five capped trail-core pixels: 9398 pixels change, max channel delta8, none outside stone/reflection/trail regions. The approved visual character/camera/geometry remains. No BL07 choreography tuning.
- Evidence: [idle before/after](evidence/bloom/bl06/current/idle-comparison.png), [quiet/loud high mids](evidence/bloom/bl06/current/quiet-loud-high-mid.png), [sustained/attack](evidence/bloom/bl06/current/seam-sustained-attack.png), [seam detail comparison](evidence/bloom/bl06/current/seam-detail-comparison.png), [bass/high-mid](evidence/bloom/bl06/current/bass-high-mid.png), [actual generated mixed input](evidence/bloom/bl06/current/actual-mixed.png), [assessment](evidence/bloom/bl06/current/assessment.json), [matrix/browser capture](evidence/bloom/bl06/current/capture.json), [generated scalar trace](evidence/bloom/bl06/current/generated-trace.json). Fresh baseline replays preserved pre-edit Bloom modules with the original App prop in an isolated build. Candidate stills freeze ambient clocks for comparison while controller dynamics run normally; real generated playback is live. No owner/captured media inspected or recorded.
- Browser actual production analyser/MI path: quiet/loud high-mid energy .04242/.14139 → seam level1.0954/1.2207. Qualified high-mid accent peaks .4932; false high-mid accents from bass-only or low-mid attacks beside held high mids both zero. Silence returns seam1. Synthetic fixed-camera ROI red means: quiet83.42, moderate89.41, loud96.21, fresh attack126.96, release99.38. Snapshot/control/material/reflection uniforms agree exactly, including final hero position/yaw and projected seam. No runtime/console errors. Standard/Low at desktop/wide/portrait, generated-source identity/time through repeated quality/scene changes, stale/priming/gain0/reduced matrix all pass.
- Passed 52 test files, plus all14 focused Bloom music cases including existing production MI→controller integration, bounded history/pulses, one-read/borrowed-view safety, delayed/foreign/future events, sessions/rollback/gaps, band isolation, cadence, reduced motion, dynamic projection and material-owned uniforms. Lint, typecheck/build and whitespace pass; build retains existing chunk warning. Updated one historical Lavender test that still asserted Bloom's legacy App prop; Lavender production unchanged.
- Resources unchanged:9draws/5342 Standard or1678 Low triangles/9geometries/1texture/6programs. Three10s headless ANGLE GTX1660SUPER 1440×900 DPR1 windows: median16.7ms unchanged, p95≤17.0ms, max19.7ms; sampled mixed playback median16.7/p9516.8ms. Vsync-limited/sampled cadence is not GPU execution/native certification. JS1285.75kB minified/359.34kB gzip (+~6.56/1.69kB). Five existing production files changed (`App.tsx`, BloomScene/aurora/monolith/trails), new `music.ts`;98other existing sources preserved by hash, including audio engine and all other landscapes.
- **Stop for owner visual/listening review.** Controlled/generated acceptance is complete; real-song listening, native picker behavior and native hardware certification are not inferred. Historical legacy Bloom helper remains only for compatibility tests/unused debug component, absent from runtime App→Bloom imports. BL07 unstarted. No commit/push/deploy. Proposed focused commit after owner authorization: `feat(bloom): migrate scene controls to Music Intelligence`.

## Bloom BL05 — VISUALLY APPROVED; BL06 PLAN PENDING — 2026-11-23

- Owner says “aproved, lets move,” approving the terrain-following trails and requesting continuation. Preserve the approved current visual baseline and previous evidence; native performance certification remains pending.
- Audited BL06 against current code: App still passes legacy `analysis.signal` to Bloom; Bloom imports `AudioSignal`/old response for lake/sky. Music Intelligence is already enabled and supplies the same borrowed six-band/context/event reader used by other migrated scenes. Legacy halo geometry/motion is already absent and Bloom camera tilt is already disabled, so no shared host redesign is needed. `monolithProjection()` currently derives only the static authored pose; musical lift/yaw will require final-pose reflection inputs. Trail/aurora clocks are currently autonomous and must remain independent idle layers.
- Prepared BL06 plan: one scene-local controller reading once per frame, bounded scalar history, session/sequence/freshness-safe six-band event qualification and independent sustained/accent envelopes; pass the existing MI reader from App and eliminate legacy Bloom runtime dependencies. Connect aurora/environment, restrained hero motion/seam, the existing two trail lanes and coherent final-output water responses without adding geometry, capture logic or engine changes. Controlled generated feature distributions precede coefficient tuning; test signal-to-visible output, stale/priming/source changes, gain0, reduced motion and resource/source continuity. Await separate BL06 plan approval under AGENTS. Documentation-only checkpoint; no production edit, commit/push/deploy.

## Bloom BL05 — IMPLEMENTED / VERIFIED; OWNER VISUAL REVIEW PENDING — 2026-11-23

- Owner “aproved” authorizes the presented BL05 plan. Added two sparse terrain-following trails at Standard (rose left, mint right), one rose trail at Low. A soft localized accent travels downhill on each lane with offset phases, an 8s cycle and feathered ends. Reduced motion freezes the existing phase into static glow. No Music Intelligence linkage; BL06 remains unstarted.
- Production: new scene-local `trails.ts`, plus `BloomScene.tsx` integration. Both banks are generated once per quality and shared by the existing terrain meshes and a single batched ribbon generator. It barycentrically samples the actual upward-facing rendered triangles, including Low topology, without modifying them. Core antialiasing uses screen derivatives; transparent additive ribbons retain depth tests and bounded polygon offset. No geometry reconstruction per frame, React frame updates, dependencies, lights, textures, shadows, reflection passes or public diagnostics.
- [Resting before/after](evidence/bloom/bl05/current/comparison-resting.png), [illuminated before/after](evidence/bloom/bl05/current/comparison-illuminated.png), [motion clip](evidence/bloom/bl05/current/downhill-trails.mp4), [motion contact sheet](evidence/bloom/bl05/current/motion-contact-sheet.png), [portrait](evidence/bloom/bl05/current/portrait-comparison.png), [concept comparison](evidence/bloom/bl05/current/concept-before-after.png), [assessment](evidence/bloom/bl05/current/assessment.json), [capture](evidence/bloom/bl05/current/capture.json). Fresh baseline and final isolated builds use matched camera, water time 0 and actual resting/stronger aurora phases. The annotated 64-frame scene-only video drives a deterministic 8s trail clock in the temporary build, with water held and aurora kept near its resting phase; production clocks remain autonomous. Live clock advancement is verified separately. No captured/owner media used.
- Passed 51 test files, lint, typecheck/build (existing chunk warning), whitespace, desktop/wide/portrait Standard/Low browser captures and source/quality/scene continuity. New tests cover deterministic finite ribbon buffers, actual triangle attachment, winding, terrain preservation, downhill routing, subordinate corridor bounds, invalid delta handling, cadence/wrap and reduced-motion freeze. Runtime/console errors: none. Hidden/zero trails restore the fresh approved composition pixel-for-pixel. At both aurora phases, all pixels outside the two trail regions are identical; 1914/1918 trail pixels change. Manual .45→1 levels produce brightness sums 72201→160092. Bright pulse centroid moves downhill (x362,y302)→(x384,y313)→(x417,y329) at 1.2/2.4/3.6s. Camera, hero pose, terrain resources and aurora states match baseline.
- Resources: Standard 5022→5342 triangles (+320), Low 1598→1678 (+80); draws/geometries 8→9, programs 5→6, textures unchanged at 1. Three 10s headless ANGLE GTX 1660 SUPER 1440×900 DPR1 windows: median ~16.7ms unchanged, p95 17.0–17.1ms, max 17.3ms, no frames >33.4ms. Vsync-limited cadence is not native/GPU execution certification. JS 1279.19kB minified /357.65kB gzip (+~2.88/.94kB). Source hashes preserve 101 other existing files, including terrain, stone/fragments, aurora, other landscapes and shared analysis; only existing `BloomScene.tsx` changed plus new `trails.ts`.
- First preview's subpixel cores appeared dotted; widened modestly and added derivative antialiasing before final evidence. Uniform updates use a material ref to satisfy React lint rules without state. Project phase/visual-review skills remain unavailable; repository WORKFLOW/verification boundaries used. No additional trail reflections or shared illumination changes in BL05. **Stop for owner visual review** of downhill readability, restraint and focal hierarchy. No BL06 implementation, commit/push/deploy. Native performance remains manual pending.

## Bloom BL03 correction — VISUALLY APPROVED; BL05 PLAN PENDING — 2026-11-23

- Owner says “aproved, lets move,” accepting the corrected stone monolith, recessed seam, two fragments and associated reflection, and requesting the next phase. Preserve the approved current composition, BL02 terrain/camera and BL04 auroras/shared illumination. Earlier evidence and pending native performance limitations remain valid.
- Reviewed BL05 and terrain implementation: the scene has actual indexed mountain surfaces, with a height sampler and authored diagonal drainage valleys. Next plan is sparse terrain-attached downhill light trails, autonomous until BL06, with no terrain reconstruction or audio change. Proposed two restrained routes at Standard, one at Low, batched geometry and shader-traveling accents; reduced motion holds a static glow. Temporary test-only diagnostic levels and matched screenshots/video will establish direction/depth/focal hierarchy. Await separate BL05 plan approval under AGENTS; no production edit, commit/push/deploy in this checkpoint.

## Bloom BL03 stone correction — IMPLEMENTED / VERIFIED; OWNER VISUAL REVIEW PENDING — 2026-11-23

- Owner reopens BL03 after BL04 and approves the focused correction plan. Supplied Resonant Monolith reference: `references/bloom/e9db88c2-38de-4c1f-a9d2-f061b5053b89.png`. This supersedes the earlier monolith visual acceptance for this bounded correction only; BL05 remains unstarted.
- Replaced uniform box with a deterministic chamfered stone solid and real shallow seam groove. Height/center retained; depth .5→.65 and yaw -.22→-.38 expose the right face. Static procedural coloration, fine normal relief, restrained fissures/edge irregularities, stone-only directional fill and localized seam emission replace the surface glow plane. Core sits behind the groove lips and ahead of its floor. Exactly two different, asymmetric static faceted stone fragments share the material. Authored body/seam/fragment lake images stay within the existing water pass.
- Only production files changed from this task's fresh baseline: `src/scenes/bloom/BloomScene.tsx` and `src/scenes/bloom/monolith.ts`; 100 other existing sources preserved by hash, including BL02 mountains and BL04 aurora module. Camera/framing, shared key/fog, sky/aurora shaders, audio engine and other landscapes preserved. No new dependencies, lights, shadows, render targets, textures, frame-rate React state or BL05 work.
- Fresh matched browser [resting comparison](evidence/bloom/bl03-stone/current/comparison-resting.png), [illuminated comparison](evidence/bloom/bl03-stone/current/comparison-illuminated.png), [concept/full-scene comparison](evidence/bloom/bl03-stone/current/concept-before-after.png), [concept/hero detail](evidence/bloom/bl03-stone/current/concept-detail-comparison.png), [portrait comparison](evidence/bloom/bl03-stone/current/portrait-comparison.png), [assessment](evidence/bloom/bl03-stone/current/assessment.json), [capture](evidence/bloom/bl03-stone/current/capture.json). Both before and after were freshly captured from isolated builds, with fixed camera, reduced-motion freeze, water time 0, and actual aurora phase min strength .18 / max strength .30; no exaggerated illumination or production debug controls. Only authorized ECHO scenes and generated PCM used; no owner media.
- Passed 50 test files, lint, TypeScript/build (existing chunk-size warning), browser Standard/Low at desktop/wide/portrait, geometry/source lifecycle and reduced-motion freeze. Added deterministic/closed/finite/outward-cap geometry, bounds and physical groove/fragment tests. Protected pixels outside hero/reflection masks are exactly unchanged at both phases. Front/side mean channel values ~45/~72; seam/reflection alignment error <.04px. Camera, mountain resources and aurora state match baseline. Both fragments visible at all captured sizes. Initial shader syntax error in negative fragment coordinate corrected before final evidence; first light surface preview darkened toward reference graphite.
- Standard 4808→5022 triangles; Low 1384→1598 (+214 each). Draws/geometries 7→8; textures/programs remain 1/5. Three fresh 10s headless ANGLE GTX 1660 SUPER windows at 1440×900 DPR1: median 16.7ms before/after; final p95 16.9–17.0ms, max 17.7ms, no frames >33.4ms. Vsync-limited cadence does not certify GPU execution/native performance. Final JS 1276.31kB minified /356.71kB gzip (+~4.39/~1.54kB vs BL04).
- **Owner visual review pending.** Reflection remains a low-cost authored approximation, not full scene reflection; no native hardware certification or new music acceptance claimed. Reference terrain/trails/aurora styling intentionally not copied because approved BL02/BL04 are preserved. No commit/push/deploy. Stop here; do not implement BL05.

## Bloom BL04 — IMPLEMENTED / VERIFIED; AURORA VISUAL REVIEW PENDING — 2026-11-23

- Owner “aproved” approves BL04 plan. Added2soft autonomous mint/rose shader curtains (1Low), coherent lake impressions and shared restrained illumination of mountains, monolith and haze using existing key/fog. Approved solid/beam geometry, mountains/camera and audio pipeline preserved. No trails, new music mapping, shared MI changes or BL05 work. Hero stays static.
- Production: BloomScene integration plus new `aurora.ts`;100other existing sources match pre-task hashes. One time/strength/hue state drives shared uniforms/key color/intensity/fog. Curtains run inside existing sky/water passes, not new meshes/volumetrics. No new geometry/textures/lights/shadows/dependencies or frame-rate React state. Low quality reduces fold count; reduced motion freezes aurora phase/hue/strength. Existing legacy background response remains until BL06.
- [Desktop comparison](evidence/bloom/bl04/current/desktop-comparison.png), [full view](evidence/bloom/bl04/current/desktop-standard.png), [portrait](evidence/bloom/bl04/current/portrait-comparison.png), [idle motion video](evidence/bloom/bl04/current/aurora-idle.mp4), [illumination-on](evidence/bloom/bl04/current/aurora-on.png), [sky-only](evidence/bloom/bl04/current/sky-only.png), [assessment](evidence/bloom/bl04/current/assessment.json), [capture](evidence/bloom/bl04/current/capture.json).60fixed-camera frames show autonomous aurora motion with the temporary water-distortion clock held; production water remains autonomous. Baseline explicitly retains preceding approved BL03 capture, not a fresh baseline measurement.
- Passed50test files (3new aurora bounds/cadence/reduced/wrap cases), lint, TypeScript/build (existing chunk warning), whitespace, Standard/Low3aspect browser captures, static hero, generated source/quality/scene continuity, geometry stability and reduced water/aurora freeze. No runtime/console errors. Full-versus-sky-only isolation changes82064mountain/8000monolith/57498lake pixels in specified regions; reflected beam remains aligned within.38px with auroras isolated off. No owner media inspected.
- Rendering resources remain7draws/4808Standard or1384Low triangles/7geometries/1renderer texture/5programs. Fresh3×10s headless ANGLE GTX1660SUPER DPR1 median16.7ms/p9517ms/max17.9ms,0frames>33.4ms. GPU execution/native-window behavior remains unmeasured. Shader arithmetic increases within existing passes; app +~2.28kB minified/~.77kB gzip versus beam refinement.
- First shader preview exposed invalid negative-base pow pixels without console errors; corrected with absolute-value inputs and captured fresh final output. Visual tuning softened grey vertical bars into colored ribbons. Updated phase docs/tests/helpers/evidence and asset notes; earlier evidence/user changes preserved. No commit/push/deploy.
- **Stop for BL04 owner visual approval** of aurora restraint, motion and coherent receiving surfaces. Next is BL05 downhill mountain trails only after its plan approval. BL05–BL09 remain unstarted/unapproved; prior landscape phase skips unchanged.

## Bloom BL03 — VISUALLY APPROVED; BL04 PLAN PENDING — 2026-11-23

- Owner explicitly says “alright looks good to me, lets move,” approving the monolith, luminous beam and matching reflection and requesting the next phase. Retain all BL03 implementation/evidence; native performance and actual music acceptance are not inferred.
- Prepared BL04 only: restrained autonomous aurora curtains and shared ambient color/light across mountains, haze, monolith and lake. No production changes in this planning checkpoint; no BL05/BL06 work, commit/push/deploy. Await approval of the concrete BL04 plan under the roadmap phase workflow.

## Bloom BL03 luminous beam refinement — IMPLEMENTED / VERIFIED; VISUAL REVIEW PENDING — 2026-11-23

- Owner says the seam resembles a stripe and requests a light beam. Replaced black rectangular border with local soft additive pink glow; central light and endpoints are feathered, and reflection glow is broader. Existing geometry/pose, mountains, camera, audio and surrounding lighting preserved; no global bloom, light, dependency or BL04 work.
- Only production edit: `BloomScene.tsx`;100other existing sources match pre-task hashes. Existing3hero meshes now use2shared-program additive shader materials in place of flat border/core colors;7total draws/4808Standard or1384Low triangles/7geometries/1renderer texture/5programs remain. All parameters static; no frame-rate React state or new reflection pass.
- [Before/after](evidence/bloom/bl03-beam/current/desktop-comparison.png), [full view](evidence/bloom/bl03-beam/current/desktop-standard.png), [portrait](evidence/bloom/bl03-beam/current/portrait-standard.png), [assessment](evidence/bloom/bl03-beam/current/assessment.json), [capture](evidence/bloom/bl03-beam/current/capture.json). Standard/Low at3sizes passed; protected mountains/sky unchanged, rendered beam/reflection alignment difference.38px. Baseline explicitly retains preceding BL03 capture rather than claiming a fresh run.
- Passed49test files, lint, TypeScript/build (existing chunk warning), whitespace and isolated browser static hero/quality/source/scene continuity/reduced-motion checks; no runtime/console errors, generated PCM only. Fresh3×10s headless GTX1660SUPER median16.7ms, max19.1ms,0frames>33.4ms; native/GPU execution remains unmeasured. App +~.69kB minified/~.16kB gzip. Existing helpers now support ECHO_BL03_BEAM=1; prior changes/evidence preserved.
- **Stop for visual review.** No commit/push/deploy, BL04 unstarted. The effect is a localized emissive surface beam, not a volumetric lighting system.

## Bloom BL03 — IMPLEMENTED / TECHNICALLY VERIFIED; MONOLITH VISUAL REVIEW PENDING — 2026-11-23

- Owner moves on from BL02, approves the presented BL03 plan with “proceed.” Replaced8segmented torus fragments with one static rough graphite slab (1.2×3.6×.5, resting center.6/2.25, yaw−.22), dark inset border and narrow rose seam. No optional fragments. Current mountains/camera/lights/sky/palette preserved; no BL04auroras/trails or MI migration. Hero stays static; legacy sky/base-water response remains until BL06.
- Removed old halo geometry/pivots, bass scaling/rotation/frame mutations and ring-specific water uniforms/equations. New `monolith.ts` shares the authored pose/projection with the solid and existing lake shader. Dark body/front-side reflection and seam image use mirrored/compressed heights, mild horizontal breakup/fade and small waterline ripples. Analytic approximation only: no render target, new light/shadow/dependency or frame-rate React state.
- [Desktop comparison](evidence/bloom/bl03/current/desktop-comparison.png), [full desktop](evidence/bloom/bl03/current/desktop-standard.png), [wide](evidence/bloom/bl03/current/wide-comparison.png), [portrait](evidence/bloom/bl03/current/portrait-comparison.png), [Low portrait](evidence/bloom/bl03/current/portrait-low.png), [assessment](evidence/bloom/bl03/current/assessment.json), [capture](evidence/bloom/bl03/current/capture.json). Standard/Low at1440×900,1920×810,390×844. Sampled mountain/sky pixels unchanged; projected/rendered seam x747.5vsreflection747.399 (difference.101px). Old circular ring code/geometry absent; only deliberate small contact ripples remain.
- Passed49test files (2new projection/static-hero cases plus mountain suites), lint, TypeScript/build (existing chunk warning), whitespace, isolated production-browser fixed hero under generated bass, source/time continuity across quality/landscape changes, stable geometry/resource counts and reduced water freeze. No runtime/console errors; generated local PCM only, no owner media/native permission or audible-output claim. Production changed only BloomScene plus new monolith helper;99other existing sources, including mountains/audio/engine/other scenes, match pre-task hashes. New BL03 capture/assessment helpers preserve earlier evidence.
- Baseline→Standard:28→7draws,24760→4808triangles,28→7geometries,1→1renderer textures,6→5programs. Low1384triangles. Matched3×10s headless ANGLE GTX1660SUPER DPR1: median16.7ms/p9517ms before/after; current max19ms,0frames>33.4ms. Vsync-limited, not native/GPU execution certification. App roughly unchanged (+.03kB minified/−.04kB gzip). No commit/push/deploy; prior changes/evidence preserved.
- Updated active roadmap, architecture, art direction, decisions, verification and asset register. **Stop for owner BL03 visual approval** of solid volume/hover/seam and lake reflection before planning BL04. BL04–BL09 remain unstarted/unapproved; prior skipped phases stay unchanged. Suggested focused commit only if authorized: `Replace Bloom halo with static resonant monolith and lake reflection`.

## Bloom BL02 stronger range sculpting — IMPLEMENTED / VERIFIED; VISUAL REVIEW PENDING — 2026-11-23

- Owner feels the mountains can improve further. Made a stronger structural pass: offset substantial middle/near crests overlap the far skyline, connected diagonal drainage depressions give slopes relief, and restrained face/cavity tones emphasize the range hierarchy. Open shore, camera, halo/lake, lights/fog, audio and other landscapes preserved. No new decorative objects or BL03 work.
- Only production edit: `src/scenes/bloom/mountains.ts`;99other existing production files match pre-task hashes. No new topology, mesh/material/shader pass, asset, dependency or frame-rate work. Existing helpers support `ECHO_BL02_SCULPT=1`; independent prior-treatment snapshots/evidence retained. Six mountain tests now include actual middle-crest overlap, in addition to closure/normals/LOD/corridor/shore/color checks.
- [Desktop comparison](evidence/bloom/bl02-sculpt/current/desktop-comparison.png), [full view](evidence/bloom/bl02-sculpt/current/desktop-standard.png), [wide](evidence/bloom/bl02-sculpt/current/wide-comparison.png), [portrait](evidence/bloom/bl02-sculpt/current/portrait-comparison.png), [assessment](evidence/bloom/bl02-sculpt/current/assessment.json), [capture](evidence/bloom/bl02-sculpt/current/capture.json). Standard/Low at3aspect ratios, camera/halo transforms match and protected central sky/lake pixels unchanged. Sampled terrain changes85874pixels. Owner artistic acceptance remains pending.
- Passed48test files plus6focused mountain cases, lint, TypeScript/build (existing chunk warning), whitespace and isolated production-browser quality/scene/source continuity, geometry/resource stability and reduced motion. No runtime/console errors; generated local PCM only, no owner media. Geometry counts/budgets unchanged:28draws,24760/21336Standard/Low triangles,28geometries,1renderer texture,6programs.3×10s headless GTX1660SUPER DPR1 before/after median16.7ms; refined p9516.9–17ms, max17.2ms,0frames>33.4ms. Native/GPU execution remains unmeasured. App +~.16kB minified/~.06kB gzip versus detail pass; added sculpt/color calculations occur only at mesh creation.
- Updated current progress/roadmap/art/architecture/verification/decision/asset notes. Existing work/evidence preserved; no commit/push/deploy. **Stop for visual review of this stronger mountain pass.** BL03 remains unstarted, previous phase skips unchanged.

## Bloom BL02 depth / rock / portrait refinements — IMPLEMENTED / VERIFIED; VISUAL REVIEW PENDING — 2026-11-23

- Owner clarifies “with mountain refinnements,” authorizing remaining depth separation, rock shading and portrait composition. Cooler faint distance/darker middle/near color bands now separate depth; baked broad face tones and selected convex crest tint add restrained rock variation. Connected inner shoulders plus the right authored crest improve portrait participation using the same world geometry, without camera/aspect-specific terrain. Existing matte material, lights/fog, halo/lake/audio and other landscapes preserved. No BL03 work.
- Only production edit is `src/scenes/bloom/mountains.ts`;99other existing sources match pre-task hashes. No new geometry/attributes/uniforms/shader pass/textures/dependencies/frame-rate state. New position/color calculations run at geometry creation only. Existing quality/disposal/topology budgets retained.
- [Desktop comparison](evidence/bloom/bl02-detail/current/desktop-comparison.png), [wide](evidence/bloom/bl02-detail/current/wide-comparison.png), [portrait](evidence/bloom/bl02-detail/current/portrait-comparison.png), [full portrait](evidence/bloom/bl02-detail/current/portrait-standard.png), [Low](evidence/bloom/bl02-detail/current/portrait-low.png), [assessment](evidence/bloom/bl02-detail/current/assessment.json), [browser capture](evidence/bloom/bl02-detail/current/capture.json). Separate baseline preserves previous ridge/shore checkpoint. Camera/halo transforms and central lake/sky pixels match; sampled terrain changes86630pixels. Portrait side-region terrain pixels311→2373 and first visible row354→330 at390×844; metric excludes halo/UI and is not a whole-frame area claim.
- Passed48test files (5mountain geometry/corridor/shore/color scenarios), lint, TypeScript/build (existing chunk warning), whitespace and isolated production-browser Standard/Low at3aspect ratios, source/quality/scene continuity, stable geometry identity/counts and reduced-motion checks. Initial portrait test assumed a crest at the authored knot; actual tapered surface peaks farther outward, so the regression checks the measured peak inside x±3.4. Final capture/tests pass with no runtime/console errors; generated PCM only, no owner media. No new library/API integration; existing normal/material pipeline reused.
- Rendering budgets unchanged:28draws,24760/21336Standard/Low triangles,28geometries,1renderer texture,6programs. Matched3×10s headless GTX1660SUPER1440×900 DPR1: baseline/current median16.7ms; p9517/16.8ms; current max23.3ms,0frames>33.4ms. Native-window/GPU execution remains unmeasured and earlier BL02 spikes remain historical. App +~.67kB minified/~.35kB gzip from the prior shape pass.
- Existing capture/assessment helpers now support `ECHO_BL02_DETAIL=1`; updated current docs and tests, prior work/evidence preserved. **Stop for visual review before BL03.** No commit/push/deploy; prior skipped phases and other landscape approvals unaffected. Suggested commit only if authorized: `Refine Bloom mountain depth, rock tones and portrait shoulders`.

## Bloom BL02 ridge / shoreline refinement — IMPLEMENTED / VERIFIED; VISUAL REVIEW PENDING — 2026-11-23

- Owner “go ahead then” authorizes the recommended first2improvements: natural ridge structure and softer shoreline endings. Added monotone cubic shoulders/saddles, small static depth warp and broad offset spurs; separated the shallow submerged toe from buried closure so the visible shoreline descends gradually. Only production edit is `src/scenes/bloom/mountains.ts`;99other existing source files match pre-refinement hashes. Camera, halo, lake, material/colors/lights/fog, audio and other landscapes unchanged. No BL03 work.
- [Desktop before/after](evidence/bloom/bl02-refinement/current/desktop-comparison.png), [wide](evidence/bloom/bl02-refinement/current/wide-comparison.png), [portrait](evidence/bloom/bl02-refinement/current/portrait-comparison.png), [full desktop](evidence/bloom/bl02-refinement/current/desktop-standard.png), [assessment](evidence/bloom/bl02-refinement/current/assessment.json). Separate evidence preserves original BL02 checkpoint. Standard/Low at all3viewports; protected central sky/lake unchanged, camera/halo transforms match, sampled terrain changes73832pixels.
- Passed48test files (4mountain geometry/shore scenarios), lint, TypeScript/build (existing chunk warning), whitespace and isolated production-browser source/quality/scene-continuity, resource/geometry stability and reduced-motion checks. Regression verifies continuous shoulder slope and shallow toe rising gradually to the visible body. No runtime/console errors; generated local PCM only, no owner media. Updated existing verification/assessment helpers with a refinement mode; no new dependency/API or scene abstraction.
- Resources unchanged:28draws,24760/21336Standard/Low total triangles,28geometries,1renderer texture,6programs. Same4788/1364terrain triangles; new math runs at geometry creation only. Matched3×10s headless GTX1660SUPER DPR1: median16.7ms before/after, p9516.8ms baseline/16.8–17ms refined; no >33.4ms frames, refined maximum19.8ms. This does not erase prior BL02 spikes or certify native/GPU performance. App +~.58kB minified/~.26kB gzip.
- Updated progress/roadmap/architecture/art/verification/decision/asset notes. Prior uncommitted changes preserved; no commit/push/deploy. **Stop for visual review of the refined ridges/shore before BL03.** Remaining material/depth/portrait art refinements are not automatically authorized; native review and prior skipped phases remain unchanged.

## Bloom BL02 — IMPLEMENTED / TECHNICALLY VERIFIED; OWNER VISUAL GATE PENDING — 2026-11-23

- Owner selected orthographic framing and approved the BL02 plan. Replaced4flat silhouettes with2closed static3D mountain banks, matte normal-based shading and depth fog; preserved existing halo, lake/reflection, public inputs and audio mappings. Disabled only Bloom's legacy camera tilt for level framing. No monolith/aurora/trail or MI migration yet; BL03–BL09 unstarted/unapproved. Other landscapes/shared engine/analysis and prior uncommitted changes preserved. Local baseline reconciled at HEADa09d537; Bloom/App/host matched original BL01audit0860050.
- Production: `src/scenes/bloom/BloomScene.tsx`, new `mountains.ts`. Two bounded x±20/z−8…2solids use authored cross-sections, broad deterministic folds, indexed normals/color attributes, tapered inner shores and explicit geometry disposal.64×15/32×7cells per bank include closures within4788/1364terrain triangles. Low foreground transition finishes behind existing lake plane; no enclosing near walls. No new assets/dependencies/shadows/render passes/frame-rate state. Public quality propagates only into terrain LOD.
- [Desktop comparison](evidence/bloom/bl02/current/desktop-comparison.png), [wide](evidence/bloom/bl02/current/wide-comparison.png), [portrait](evidence/bloom/bl02/current/portrait-comparison.png), [full desktop](evidence/bloom/bl02/current/desktop-standard.png), [Low](evidence/bloom/bl02/current/desktop-low.png), [assessment](evidence/bloom/bl02/current/assessment.json), [browser capture](evidence/bloom/bl02/current/capture.json). Standard/Low at1440×900,1920×810,390×844. Matching reduced/frozen clocks preserve camera/halo transforms; central sky/lake pixels unchanged while terrain changes80505pixels in the sampled region. No beauty approval inferred.
- Passed48test files (3new geometry/topology/corridor/LOD scenarios), lint, TypeScript/build (existing chunk warning), whitespace, fresh isolated production-browser geometry identity/count stability, repeated quality replacements, source identity/time across all landscape switches, level camera under generated bass and reduced-motion phase freeze. Baseline/candidate no runtime/console errors.98other existing production files match pre-task hashes. Tests use generated local PCM only; no owner media inspected or native permission/audibility claimed. Context7 Three r186 normals/fog docs checked; project-specific skills absent, used documented WORKFLOW fallback.
- Rendering baseline→Standard:30→28draws,20029→24760triangles,30→28geometries,1→1renderer textures,5→6programs. Low21336total triangles. Three10s matched headless windows per build, ANGLE GTX1660SUPER DPR1: baseline/candidate median16.7ms, p9517.0/17.0–17.1ms. Candidate2isolated >33.4ms spikes (max140.2ms), baseline0; cause not established. No sustained median regression; **native frame-time/GPU execution and target-window review remain pending**, not certified. App +~1.59kB minified/~.64kB gzip; geometry data ~115kB Standard/~33kB Low. No new authored textures.
- Initial smoke corrected an assumed0texture count after actual renderer reported1in both builds. Initial steep shores looked like a narrow channel; final taper/depth transition restores open lake, with all final checks rerun. [Attempt notes](evidence/bloom/bl02/attempt-notes.json). Updated current roadmap/audit provenance, architecture, art direction, verification, decisions and asset register. Added fixture-free browser/assessment helpers plus geometry tests. No commit/push/deploy.
- **Stop for BL02 owner visual approval:** review mountain volume/depth, idle readability, lake/hero negative space across desktop/wide/portrait. Native performance caveat remains. Next BL03 monolith/reflection transition only after approval. Preserve Lavender LP08/LP09 and Noctune NT14/NT15 skips. Suggested focused commit only if authorized: `Add static 3D mountain banks to Bloom`.

## Bloom BL01 — RESONANT MONOLITH READ-ONLY AUDIT / ROADMAP DRAFT — 2026-11-23

- Owner chose a new Bloom direction: solid levitating rectangular monolith, real 3D mountains, cascading mountain light trails, auroras that illuminate the environment and reflective lake. Owner authorized planning/audit; implementation phases are not yet approved individually. [BL01 audit, music-to-visual mapping, BL02–BL09 proposed plan and Codex next-step prompt](BLOOM_RESONANT_MONOLITH_ROADMAP.md).
- Inspected latest committed public snapshot `0860050` (`origin/main`): Bloom still consumes legacy `AudioSignal`, renders flat `ShapeGeometry` mountain silhouettes, a fragmented torus halo and sky/lake shaders; the lake draws the old halo's circular reflection analytically. Shared Music Intelligence is enabled but not delivered to Bloom. Shared canvas already supports per-scene camera projection and disabling legacy tilt.
- This is documentation-only; no production/analysis/scene edits, no commit/push/deploy. No new scene pixel/music/device checks or full automated suite claimed. Owner's local uncommitted VS Code changes are not visible in this public snapshot and must be reconciled before BL02. Existing project-specific review skill unavailable; read-only documented fallback used.
- **Stop before BL02.** Next: ask Codex in Planning mode to validate its current working tree against BL01 and propose BL02 only (3D terrain/framing); await separate owner approval before implementation.

## Lavender Peaks LP04 — CORONA IMPLEMENTED / VERIFIED; EXPLICIT OWNER VISUAL GATE — 2026-11-23

- Owner “proceed” after LP03 authorizes LP04. [Implementation / gate](LAVENDER_PEAKS_MUSIC_INTELLIGENCE_ROADMAP.md#lp04-small-corona-owner-gate--2026-11-23). Existing sky shader now draws3small coherent ivory/rose strands behind opaque mountains; fixed core replaces rigid sun scaling. Hard footprint1.35×radius, restrained opacity/amplitude. Intrinsic clock, low-band body, high-mid/upper detail and qualified accents are separate. Gain0 preserves rest; stale/silence releases music; reduced freezes shape/phase and suppresses accents. No LP05 environment illumination.
- [Matched detail video](evidence/lavender-peaks/lp04/current/rest-strong-detail.mp4), [matched still](evidence/lavender-peaks/lp04/current/rest-strong-detail.png), [full rest](evidence/lavender-peaks/lp04/current/rest-on.png), [full strong](evidence/lavender-peaks/lp04/current/strong-on.png), [generated music demo](evidence/lavender-peaks/lp04/current/generated-music-demo.mp4), [optical checks](evidence/lavender-peaks/lp04/current/optical-assessment.json), [signal/uniform checks](evidence/lavender-peaks/lp04/current/assessment.json). Matched8s previews reset only the temporary test clock; production phase stays continuous. No owner media captured/inspected.
- Passed43test files (10corona/13ridge-response/6motion scenarios), lint/typecheck/build (existing chunk warning), fresh production-copy browser lifecycle/gain/stale/reduced/Low/re-entry and same-frame uniform checks.1065samples/445frames; mid accent .49131, held-high-mid/low-mid false accent0. Pixel effect rest→strong2.30×; visible radius1.215→1.281 within1.35; no out-of-bound changes, mountain leaks or clipped white. Accent-only subtraction changes1655pixels above baseline; low-mid-only keeps intrinsic rest. Human perception remains owner pending.
- Existing7calls/4616triangles/7geometries/0textures retained; no extra lights/passes/dependencies/frame-rate React state. App bundle +~3.80kB minified/~1.16kB gzip over LP03; incremental GPU/power remains LP08. Modified Lavender scene/response, added corona module, replaced retired sun test with corona tests, added verification helpers and historical LP03 guard, updated existing docs/evidence. All91other prior source files preserved; no commit/push/deploy. Context7 Three r186 derivative/color-space docs consulted; absent project skills use documented WORKFLOW fallback.
- Initial full run interrupted; an accent-only optical fixture subsequently used a later ridge response instead of the held one. Corrected fixture and captured fresh complete final evidence; [attempt notes](evidence/lavender-peaks/lp04/attempt-notes.json). Added a zero-radius shader angle guard. No failed attempt is claimed as passed evidence.
- **Stop at mandatory LP04 owner gate.** Explicit visual approval of corona scale/motion/restraint is required before LP05 illumination. Live real-song/native/device/final multi-minute matrix remain pending. Suggested focused commit only if authorized: `Add Lavender Peaks small music-reactive corona`.

## Lavender Peaks LP03 — SHADING IMPLEMENTED / PIXEL VERIFIED; OWNER CHECKPOINT PENDING — 2026-11-23

- Owner “proceed” after LP02 authorizes LP03. [Implementation / evidence](LAVENDER_PEAKS_MUSIC_INTELLIGENCE_ROADMAP.md#lp03-six-ridge-visual-checkpoint--2026-11-23). Six existing ridge materials now read their own calibrated sustain and qualified-event accents, with distinct tint/weight masks and depth-dependent dynamics. Foreground stays darker/slower; middle layers are more expressive. Geometry, camera, autonomous drift, sun, UI, MI and other scenes unchanged. No corona or travelling contours early.
- [63.8s aligned before/after](evidence/lavender-peaks/lp03/lp02-lp03-comparison.mp4), [paired frame](evidence/lavender-peaks/lp03/comparison-mixed.png), [pixel attribution](evidence/lavender-peaks/lp03/pixel-attribution.json), [actual uniform assessment](evidence/lavender-peaks/lp03/assessment.json), [browser checks](evidence/lavender-peaks/lp03/capture.json).1078 live samples/428frames, same-frame own-material delivery. All6quiet/loud bands change only their intended ridge interiors (off-band delta0); loud pixel changes exceed quiet. Dense far/middle/near display luma187.62/164.48/128.52. Quiet/loud high-mid material .14334/.35846; high-mid attack .20867; held-high-mid/low-mid-attack false accent0. Rest pixel-identical; active wraps Standard/Low differ by at most1channel at23/17pixels.
- Passed42 test files (14 response,6 motion/geometry scenarios), lint/typecheck/build, generated lifecycle/gain/reduced/quality/re-entry/periodic checks and rendered pixel attribution.7calls/4616triangles/7geometries/0textures preserved; bundle +~1.81kB minified/.60kB gzip over LP02. New fragment math's device cost remains unmeasured; final multi-minute/native/GPU matrix stays LP08. Context7 R3F9.8.2 uniform/negative-priority docs consulted. Named project skills remain absent; documented workflow fallback retained.
- Initial shader attempt showed no ridges and lint rejected JSX ref access; corrected reserved `patch` identifier and ref passing, added early console/pixel checks, stopped that attempt and captured fresh valid evidence. [Failure record](evidence/lavender-peaks/lp03/failed-initial/failure.json) is separate. No success claim from failed output. Production files: Lavender scene/response + new shading constants; other90existing source files match LP02. Tests/helpers/existing docs/evidence updated. No dependencies, frame-rate React state, commit/push/deploy; prior UI work preserved.
- **Stop at LP03 checkpoint.** Owner visual coherence and real-song listening remain pending; generated data does not establish artistic approval. LP04 small corona is next after continuation; mandatory LP04/LP07/LP09 owner gates remain.

## Lavender Peaks LP02 — MIGRATED / GENERATED VERIFIED; CHECKPOINT REVIEW PENDING — 2026-11-23

- Owner “proceed” accepts the LP01 migration design and authorizes LP02. [Exact implementation/evidence](LAVENDER_PEAKS_MUSIC_INTELLIGENCE_ROADMAP.md#lp02-migration-checkpoint--2026-11-23). Real-song owner listening remains pending; continuation is not a claim it occurred.
- App delivers only MI reader to Lavender; added scene-local six-band calibrated sustain and qualified broad-onset histories/deduplication. Legacy sun now consumes low energy plus qualified low accents. Drift is fixed .03/.05/.09/.13/.18/.24 rightward, including silence/gain0; reduced motion freezes travel/suppresses accents and sun pulse. No legacy Lavender consumers remain. Static geometry/shaders/palette/camera/UI and other landscapes/MI preserved; visible per-ridge shading remains LP03, corona LP04.
- [Matched rest](evidence/lavender-peaks/lp02/matched-rest.png) is pixel-identical to LP01; [generated video](evidence/lavender-peaks/lp02/generated-baseline.mp4), [measurements](evidence/lavender-peaks/lp02/assessment.json), [browser checks](evidence/lavender-peaks/lp02/capture.json).1074 samples/428 frames: quiet/loud high-mid response .14227/.35690, qualified attack peak .18183, held-high-mid/low-mid-attack false accent0; late music levels0 with continued drift. Actual sun uniform matches response. These ridge values are scalar responses, not yet delivered shading. Fixed-camera headless production-copy checks pass for stale, gain0, reduced, quality/re-entry and whole-period wrap; no native or owner-media claims.
- Passed42 test files (13 new response scenarios; updated motion/periodicity tests), lint/typecheck/build; existing chunk warning. Still7draw calls/4616triangles/7geometries/0textures. Added6656bytes bounded typed history, ~1.96kB minified/.64kB gzip bundle. Continuous reduced-mode frame sampling intentionally replaces demand rendering for live fading; final hardware/reduced-mode duty assessment stays LP08. No per-frame state updates or dependencies.
- Production changes: App Lavender prop only, Lavender scene integration, motion, new response module. The other88pre-existing source files match LP01 hashes. Tests, `verify-lavender-lp02.mjs`, LP01 fail-fast guard and existing docs/evidence updated. Prior UI changes preserved; no commit/push/deploy.
- **Stop at LP02 checkpoint.** LP03 is next after continuation; LP04/LP07/LP09 owner gates remain. Live real-song listening, final GPU/native checks and multi-minute visual seams remain pending. Suggested focused commit only if authorized: `Migrate Lavender Peaks to Music Intelligence`.

## Lavender Peaks LP01 — AUDIT / BASELINE READY; OWNER GATE PENDING — 2026-11-23

- Owner asks to execute the [Lavender roadmap](LAVENDER_PEAKS_MUSIC_INTELLIGENCE_ROADMAP.md). Approved execution plan starts with LP01, then migration-design approval before LP02. Owner selects continuous gentle drift and storyboard/written corona direction. Named project skills are absent; documented WORKFLOW fallback used.
- [Audit / exact proposed mapping](LAVENDER_PEAKS_MUSIC_INTELLIGENCE_ROADMAP.md#lp01-audit-and-proposed-migration--2026-11-23): current ridges share intensity/spectral-balance travel rather than independent bands. Sun uses legacy bass fast/transient/flux; ridge gradients are static. Existing orthographic2D renderer supports the proposed effects. MI reader is a borrowed reused view; broad onsets require scene-local band qualification. No blocking shared-engine incompatibility.
- [Original frame](evidence/lavender-peaks/lp01/original-no-audio.png), [63.9s generated video](evidence/lavender-peaks/lp01/generated-baseline.mp4), [assessment](evidence/lavender-peaks/lp01/assessment.json), [capture/checks](evidence/lavender-peaks/lp01/capture.json).1076 scalar samples/424 frames. Quiet/loud1000Hz high-mid means .04240/.14132 versus current nearest-ridge speeds .2664/.3478; all speeds maintain shared8:1 near/far ratio. Bass/low-mid high-mid leakage is negligible. Late silence MI energy0 contrasts with legacy intensity/travel residuals.
- Passed41 test files, typecheck, lint and build (existing chunk warning). Fresh Brave/CDP checks: fixed camera, generated playback, gain0/reduced freeze,90s bounded maximum-drive travel and4 nearest-ridge wraps. Whole-period frames differ at87 of1166400 pixels by at most1 channel value; CPU periodicity covers all6 profiles. Reported GTX1660 SUPER/DPR1,7 calls/4616 triangles, sampled p95 frame17ms are instrumented headless/dev observations, not final performance acceptance. No Playwright tool configured; established CDP fallback used. Sandbox initially blocked localhost; authorized escalation ran the audit.
- Added audit helper `scripts/verify-lavender-lp01.mjs`, generated evidence and documentation only. Probes/overrides live in a temporary copy; hashes prove all91 current production source files unchanged, preserving prior UI work. No engine/scene production change, dependency, commit, push or deployment.
- **Stop before LP02.** Proposed mapping approval and live real-song text observations remain pending. No owner media inspected/captured. Native capture/fullscreen, continuous multi-minute seam footage and final quality/device matrix are not claimed. LP02–LP09 unstarted. Suggested audit commit only if authorized: `Audit Lavender Peaks Music Intelligence migration`.

## PUBLIC CONTROLS — OWNER APPROVED — 2026-11-23

- Owner requests landscape names in place of top-left ECHO, removal of Reactivity and Enter fullscreen controls, and direct access to landscape/share/file actions outside Options. Implemented across all4 landscapes with a responsive bottom toolbar; Options retains status, disconnect/cancel, quality and Nocturne preview settings. Music response stays at the existing100% default; local volume remains.
- Modified `App.tsx`, `AudioControls.tsx`, `index.css`,4 scene label elements (Bloom fallback copy also corrected) and Lavender's Options contrast selector. No audio/MI/controller, scene geometry/material/camera or dependency changes. Existing Noctune approval and NT14/NT15 skip remain in effect; this is a separately requested UI task.
- Passed41 test files, typecheck/lint/build (existing chunk warning), and production browser verification on1440×810,390×844,320×568 and844×390. Verified all names, visible/hittable external actions with Options closed/open, keyboard Enter/Escape/focus, scrolling panel bounds, generated-file play/pause/disconnect/focus return and source identity across scene/quality changes. Share routing/denial is explicitly mocked; native picker/permission and audible output are not claimed from automation.
- [Desktop](evidence/interface-quick-actions/desktop-player.png), [portrait](evidence/interface-quick-actions/portrait-toolbar.png), [Options](evidence/interface-quick-actions/desktop-options.png), [browser results](evidence/interface-quick-actions/results.json). Added `scripts/verify-quick-actions.mjs`; updated usage/architecture/verification docs. The initial incomplete Enter simulation was fixed in the harness; a transient formatting syntax error was corrected before the final build. Final browser checks pass; no remaining implementation blocker.
- No agent commit/push/deploy; prior user changes preserved. Owner approves the updated UI with “looks good” (2026-11-23). Suggested focused commit only if authorized: `Expose landscape and audio actions in the main toolbar`.

## Noctune — NT14 / NT15 SKIPPED BY OWNER — 2026-11-23

- Owner explicitly directs “we skip nt 14 and 15.” Mark both phases **skipped**, not verified/completed. NT13/R5 remains owner-approved; the current implementation and existing R4/R5 evidence are retained.
- No further Noctune roadmap phase is queued. Preserve existing documented limitations and prior verification; no additional performance/accessibility/lifecycle or closeout work is implied.
- Documentation-only status update; no production code, evidence, commit, push or deployment changes. Prior uncommitted work preserved.

## Noctune NT13 / R5 — OWNER APPROVED, REVIEW GATE COMPLETE — 2026-11-23

- Owner explicitly answers **“Approve all five visual criteria”** and **“all worked”** to the five listed current-build real-song cases. This approves resting visibility, spatial movement, music specificity, foreground/depth participation and expressive parity with Crimson. [Exact owner decision](evidence/nocturne/nt13-refinement/r5/owner-review.json); [final R5 report](reports/nocturne/NT13_LIVE_REVIEW.md#nt13-r5--aligned-comparison-and-owner-gate-2026-11-23).
- NT13/R5 owner musical/artistic gate is complete under the approved generated-capture + live/text-only review policy. All five listening cases are owner-reported working; no captured owner audio/video or detailed passage data was requested/inspected. Prior bass/dimness feedback remains historical, not the current unresolved decision.
- [Standard comparison](evidence/nocturne/nt13-refinement/r5/standard-comparison.mp4), [Low comparison](evidence/nocturne/nt13-refinement/r5/low-comparison.mp4) and Manual references retained. R5 preserves all91 R3/R4 production source hashes.41 test files/lint/typecheck/build and all4 fresh captures/delivery checks pass; existing bundle warning and forced CDP-freeze automation limitation remain documented. Owner native minimize/Escape checks pass.
- **Next task: NT14 performance/accessibility/lifecycle review, awaiting continuation.** R4 target results are available as prior evidence, not automatic NT14 completion. No new production change, commit, push or deployment. Suggested evidence commit only if authorized: `Prepare aligned Noctune and Crimson final review`.

## Noctune NT13-R5 — ALIGNED COMPARISON READY, OWNER MUSICAL / ARTISTIC APPROVAL REQUIRED — 2026-11-23

- Owner “proceed” after R4 authorizes R5. Captured fresh Noctune/Crimson55s generated runs in Standard/Low, then encoded two source-aligned54s side-by-side comparisons with one generated soundtrack. Noctune position/quaternion fixed throughout; Crimson retains labeled authored travel/rebasing. Same source WAV, viewport/DPR/exposure/color space; no production change, all91 R3 hashes preserved.
- [Standard paired video](evidence/nocturne/nt13-refinement/r5/standard-comparison.mp4), [Low paired video](evidence/nocturne/nt13-refinement/r5/low-comparison.mp4), [quiet/dense/silent frames](evidence/nocturne/nt13-refinement/r5/paired-states.jpg), [measurements](evidence/nocturne/nt13-refinement/r5/comparison.json), [R5 five-criterion review](reports/nocturne/NT13_LIVE_REVIEW.md#nt13-r5--aligned-comparison-and-owner-gate-2026-11-23). Fresh Noctune Manual on/off references included; Manual remains an upper bound, not the Audio brightness target.
- Source-time0.5–54.5s is common across each paired video. Capture8Hz/request brackets (max~213ms) and25fps composite encoding mean passage-aligned evidence, not sample-accurate audio output. Sound is generated source muxing, never owner audio capture. Camera motion and scene-specific material/tone-mapping behavior remain explicit comparison differences.
- Passed41 test files/lint/typecheck/build (existing chunk warning), all4 production-copy captures, source/settings/camera/delivery/silence assertions and paired-video validation. Standard3305/3296 rows, Low3294/3296;439 frames each. No added production costs; retain R4 target measurements instead of inferring FPS from these recordings.
- Technical roles/depth/reflections/directional sequences have evidence. Quiet visibility, perceptibility and expressive parity require owner review; real-song cases B–E and latest case A re-review remain unreported. Prior positive R2 visual feedback and native-window confirmation do not substitute for that gate. No hypothetical tuning or redesign introduced.
- **NT13 stays open. Stop at R5 for owner criteria decision and permitted-tab live/text observations.** Do not start NT14, commit or mark artistic approval from generated checks. Suggested evidence commit only if authorized: `Prepare aligned Noctune and Crimson final review`.

## Noctune NT13-R4 — INTEGRATION / TARGET PERFORMANCE VERIFIED, CHECKPOINT REVIEW PENDING — 2026-11-23

- Owner “lets move” authorizes R4; “continue” resumes it. No production tuning: all91 R3 source hashes remain identical, preserving the approved appearance, camera, geometry, fixtures, MI and other scenes. R5 and NT14 not started.
- [Signal checkpoint frames](evidence/nocturne/nt13-refinement/r4/signal-checkpoint.jpg), [generated65s video](evidence/nocturne/nt13-refinement/r4/nocturne/standard/baseline/generated-baseline.mp4), [assessment](evidence/nocturne/nt13-refinement/r4/assessment.json), [full R4 findings](reports/nocturne/NT13_LIVE_REVIEW.md#nt13-r4--integration-and-target-machine-checkpoint-2026-11-23).13 spectrum windows ×3 modes pass: quiet/loud high-mid panel means.1045/.3104, delivered attack increment up to.105, no bass/low-mid cyan accents, stable held panel near other bands and exact late fixture silence. No clipping of generated peaks (max~.649).
- Current Standard/Low/reduced control runs cover zero, Manual isolation, real seek/session, explicit synthetic stale/retained-event readers, scene/quality continuity, reduced motion, portrait/wide/fullscreen API, actual hidden-tab return and abrupt file disconnect/reconnect. Earlier harness failures retained separately from validated matrix traces/current control reruns. Forced CDP freeze failed to restart rAF and is not claimed as passed.
- Owner selected this Linux/GTX1660 SUPER machine and reports native minimize/restore and fullscreen Escape “Both work normally.” Text observation only; no owner media accessed. [Owner record](evidence/nocturne/nt13-refinement/r4/owner-review.json). Final real-song roles/feel/Crimson parity remain R5 review items.
- [Target performance](evidence/nocturne/nt13-refinement/r4/performance/results.json): separate isolated production build,5s warmup +30s/quality,1800 samples each, no screenshot capture. Standard/Low60.0FPS; p95 frame17.0ms; GPU mean4.43/3.53ms, p95 GPU5.38/5.53ms;0 frames>33.3ms,0 disjoint queries. Real sustained MI input verified. Headless actual hardware, other desktop workload uncontrolled; no blanket headed/resolution guarantee.
- Passed41 test files, lint/typecheck/build (existing chunk warning); validated3 generated matrix traces and3 replacement control sets.196 calls/114 geometries/6 textures/8 points retained. No added passes/overdraw/dependencies. Verification helpers/generator, R4 assessment/performance scripts, existing docs and generated evidence updated; prior work preserved, no commit/push/deploy.
- **Stop for R4 visual checkpoint review.** R5 comparison/owner musical approval is next only after continuation. Suggested verification commit only if authorized: `Verify Noctune integration and target GPU performance`.

## Noctune NT13-R3 — ENVIRONMENT CUES IMPLEMENTED, OWNER REVIEW PENDING — 2026-11-22

- Owner says “its looking greats, lets keep going” after R2: positive visual feedback and authorization for R3 only. Added sparse emission on9 existing bridge ribs, a restrained bright-reflection lift on the wet pavement, and slow gate/haze/far-wall depth illumination. Authored geometry/camera, approved fixtures, R1 fill, R2 event choreography, MI and other scenes preserved.
- [Environmental checkpoint](evidence/nocturne/nt13-refinement/r3/environment-checkpoint.jpg), [generated Standard video](evidence/nocturne/nt13-refinement/r3/nocturne/standard/baseline/generated-baseline.mp4), [open controls](evidence/nocturne/nt13-refinement/r3/nocturne/standard/baseline/audio-controls-open.png), [R3 report](reports/nocturne/NT13_LIVE_REVIEW.md#nt13-r3--environment-participation-checkpoint-2026-11-22). Foreground reflects actual moving sources; bridge ribs follow the real bridge sections; one local far point follows slow context, not attacks.
- Passed41 test files (including new environment/contour cases), lint/typecheck/build (existing chunk warning), Standard/Low/reduced captures and source/delivery/contour/Manual/zero/silence checks. Captures3285/3293/3294 rows,439/439/437 frames. Standard Manual off is pixel-identical to R2. Controls leave central cues visible at1440×810; portrait/fullscreen broader checks stay with R4.
- Resources remain196 calls/114 geometries/6 textures; point count7→8 (one unshadowed local depth light). Added197 instance floats (~788B), only9 nonzero-capable rib entries; no new mesh/material/texture/reflection pass or temporal UV effect. Depth point peak~1.85 on generated source, slow tail~.05 late silence (.15 reduced). Device GPU/FPS remains unverified.
-5 production files change from R2 (`ArchitectureDetails`, `Atmosphere`, `LightingDriver`, `WetGround`, `visualState`);86 source files unchanged. Updated existing capture harness/test file/docs, added R3 comparison script/evidence. All91 source hashes match capture manifest. Prior uncommitted work preserved; no commit/push/deploy. Local preview http://127.0.0.1:5183/ serves rebuilt R3 after refresh.
- **Stop for R3 owner visual review.** No R4 integration work or NT14 continuation. Final real-song/artistic parity still requires owner review; prior Low Manual-on reference discrepancy remains documented. Suggested focused commit only if authorized: `Extend Noctune music response into bridge and depth`.

## Noctune NT13-R2 — SPATIAL SEQUENCES IMPLEMENTED, OWNER REVIEW PENDING — 2026-11-22

- Owner “proceed” following the R1 report authorizes R2 only. Added low-onset echoes through5 existing secondary magenta panels, qualified-mid sequences through5 cyan window depth groups and6 cyan details; bridge now follows high onsets. Existing finite violet bank accents, approved left cyan response, main magenta, R1 brightness/fill, authored geometry/material colors, camera, MI and other landscapes preserved. No R3 environment work.
- [Sequence checkpoint frames](evidence/nocturne/nt13-refinement/r2/spatial-sequences.jpg), [before/after](evidence/nocturne/nt13-refinement/r2/before-after.jpg), [generated Standard video](evidence/nocturne/nt13-refinement/r2/nocturne/standard/baseline/generated-baseline.mp4), [findings/limits](reports/nocturne/NT13_LIVE_REVIEW.md#nt13-r2--spatial-choreography-checkpoint-2026-11-22). Browser peaks progress near-to-far: magenta3.22–3.95s, windows9.11–9.69s, details9.22–9.82s; high-onset bridge15.34–15.94s left-to-right. Owner perceived direction/strength remains pending.
- Passed41 test files (new spatial regression plus54 contract/matrix cases), lint/typecheck/build (existing chunk warning), Standard/Low/reduced generated captures and actual attribute/point/delivery/lifecycle assertions. Counts remain196 draw calls/114 geometries/6 textures,7 point lights. Instancing retained;347 brightness floats, shared shader extension, no new lights/meshes/materials/shadows/reflection passes. Device GPU/FPS not approved.
- Standard Manual on/off and Low Manual off are pixel-identical to R1. Low Manual on differs from the older reference despite full recorded CPU values; current buffers/values pass, cause unconfirmed and explicitly retained in the report. No blanket pixel-parity claim or unrelated rendering fix.
-4 existing production files changed versus R1 (`ArchitectureDetails`, `LightingDriver`, `visualState`, `bridge`); new `spatial.ts`;86 existing source files preserved. Tests/verification scripts/docs/evidence updated; prior uncommitted work retained. No commit/push/deploy.
- **Stop for R2 owner visual review.** Real-song feel and previous quiet/readability gate remain pending; R3 not started and NT14 paused. Suggested focused commit only if authorized: `Choreograph Noctune light events through existing fixtures`.

## Noctune NT13-R1 — IMPLEMENTED, VISUAL / LIVE REVIEW PENDING — 2026-11-22

- Owner “proceed” after the R0 report authorizes R1 only. Added a restrained constant cool ambient fill (#708a9e, .35) and Audio-only final-level curve `2x/(1+x)`. Zero/full preserved, low/moderate levels lifted without a hard threshold; existing signal roles/timing, prior spill gains, Manual fixture values, camera, geometry, palette/materials, shared MI and other landscapes preserved. No spatial choreography added.
- [Before/after frames](evidence/nocturne/nt13-refinement/r1/before-after.jpg), [generated video](evidence/nocturne/nt13-refinement/r1/nocturne/standard/baseline/generated-baseline.mp4), [R1 findings/limitations](reports/nocturne/NT13_LIVE_REVIEW.md#nt13-r1--brightness-calibration-checkpoint-2026-11-22). Same-trace dense levels main .159→.273, windows .038→.073, cyan panel .111→.200. Quiet/silence lift is deliberately subtle; owner legibility approval is pending.
- All40 test files (including54 deterministic matrix cases), lint/typecheck/build passed; existing chunk warning remains. Standard/Low/reduced generated browser runs passed, including delivery, bass isolation/leakage bounds, late-silence zero, reduced accents suppressed, Manual→Audio and pause. Counts196 calls/114 geometries/6 textures unchanged;7 points plus1 inexpensive ambient light, no shadows/postprocessing. These are headless diagnostics, not device FPS approval.
- Only2 production files differ from R0, with88 original source files unchanged. Added R1 comparison script, extended existing temporary capture harness, adjusted final-level/matrix assertions and updated docs/evidence. Prior uncommitted work retained. Local built review app: http://127.0.0.1:5183/ (refresh). No commit/push/deploy.
- **Stop for R1 owner visual/live listening review.** Real-song calibrated distributions, quiet/silence legibility and accent perception are not certified by generated tests. R2 and NT14 remain unstarted/paused. Suggested focused commit only if authorized: `Calibrate Noctune musical brightness and resting visibility`.

## Noctune NT13-R0 — AUDIT / VISUAL EVIDENCE READY, OWNER CHECKPOINT PENDING — 2026-11-22

- Owner reopened NT13 via the [refinement roadmap](NOCTUNE_NT13_REFINEMENT_ROADMAP.md) and approved R0 only. Evidence policy selected: generated captures plus live owner text review; no private music recording. Owner's latest brightness feedback remains “still too dark”; it is not artistic approval. NT14 stays paused.
- [R0 findings/evidence](reports/nocturne/NT13_LIVE_REVIEW.md#nt13-r0--ground-truth-checkpoint-2026-11-22), [current fixture map](NOCTUNE_VISUAL_MAPPING.md#nt13-r0-current-worktree-audit--2026-11-22). Noctune consumes Music Intelligence only; current interface supports later scene-local work. Darkness combines low delivered levels with very dark environmental response, not a Manual/Audio exposure change. Dense generated means: magenta.159, windows.038, left cyan.111; cyan accent peak.014. No production tuning.
- Four generated55s videos/trace sets compare Noctune and Crimson at Standard/Low; Noctune camera remains fixed, Crimson retains logged authored travel. Manual on/off and quiet/dense light/reflection ablations included. Source soundtrack alignment has64–214ms screenshot brackets, not sample-accurate captured output. Real-song perception/parity and target-device performance remain pending.
- All90 source hashes preserved, including prior uncommitted spill lift. Added2 generated verification/measurement scripts and evidence; updated existing project docs. All40 test files, lint/typecheck/build pass (existing bundle warning); browser/delivery/freshness assertions pass without runtime errors. No new production lights/materials/geometry/dependencies; no commit/push/deploy.
- **Next: owner R0 checkpoint review, then separately approved R1 calibration.** Stop before further visual changes. Suggested focused commit only if authorized: `Audit Noctune NT13 response and capture R0 baselines`.

## Noctune 2.0 — NT13 APPROVED SPILL LIFT APPLIED, LIVE RE-REVIEW PENDING — 2026-11-22

- Owner reports bass timing works but Audio corridor is dim versus Manual, then approves the matched proposal with “do the lift.” Applied Audio-only spill1.5× main magenta/2× cyan windows/details, capped at original point full intensity. Manual stays original; emitter curves/timing, approved left cyan/point, other points, atmosphere, camera/geometry/materials and MI unchanged. [Applied change/evidence](reports/nocturne/NT13_SPILL_IMPLEMENTATION.md).
- Only visualState.ts changes in production: stable final spill record, derived after fixture levels, consumed by point adapter.4,200 matched frames preserve every controller/channel/reflection/atmosphere exactly;89 other source files unchanged.54 contract cases and all40 test files/lint/typecheck/build pass; existing bundle warning remains. Prior uncommitted work preserved.
- Generated normal/reduced60 s browser matrices pass all28 PCM/control criteria, exact capped point and unchanged emitter delivery, zero/Manual/pause, local qualification and silence. Normal3595 per-render samples/479 frames; reduced3599/480. Updated uninstrumented built Manual image is pixel-identical to original, with no startup/network errors. Resources114 geometries/6 textures and7 points retained; no owner media inspected/recorded or device-FPS approval inferred.
- Owner review app http://127.0.0.1:5183/ now serves the rebuilt version; refresh and re-share the permitted tab to repeat the bass passage. Corridor brightness/final musical approval and remaining NT13 cases are pending; NT14 unstarted. No agent commit/push/deploy. Suggested focused commit only if authorized: `Lift Nocturne Audio wall and pavement spill`.

## Noctune 2.0 — NT12 VERIFIED, LIVE MUSIC REVIEW NEXT — 2026-11-22

- Owner “proceed” after NT11 authorizes NT12; later “continue” resumes this same phase.54 unified feature/lifecycle cases at30/60/120 Hz,36 prescribed-spectrum configurations through unchanged MI at44.1/48/96 kHz, and28 actual browser PCM/control criteria pass. [NT12 matrix and synchronized evidence](reports/nocturne/NT12_MATRIX_REVIEW.md).
- No production changes: all90 original source hashes preserved, including shared MI/DSP/capture and approved fixtures/materials/camera/atmosphere. Existing checkpoint6693170 contains initial NT12 tests/artifacts; a replacement temporary source snapshot was created after verifying its hashes against the original manifest. Added one test file and5 verification/helper/generator scripts across this phase, plus evidence/docs; no agent commit/push/deploy.
- Passed40 test files, lint/typecheck/build. Both normal/reduced60 s PCM runs retain480 frames and3607/3599 per-render rows, with no runtime errors; positive-input zero/Manual/pause controls pass in both modes. Quiet/loud1000 Hz panel~.05512/.18372; held panel~.09187 with0 accents during low-mid-only attacks, while small-panel accent peaks~.05239. Duplicate/stale/session/suppression guards and exact material/point delivery pass. Both final fixture windows0; documented tiny FFT leakage and slow previous-band/atmosphere tails are not false activations.
- Resource counts114 geometries/6 textures and7 points unchanged; existing bundle warning remains. NT12 technical gate passed; NT13 owner-authorized live real-music review is next after continuation. Native picker/audibility, device FPS and perceived musicality remain pending. Suggested verification commit only if authorized: `Verify Nocturne feature-to-fixture response matrix`.

## Noctune 2.0 — NT11 ASSESSMENT READY, OWNER ARTISTIC APPROVAL PENDING — 2026-11-22

- Owner “proceed” after NT10 authorizes whole-scene coordination review. Generated quiet intro→bass entrance→mid addition→dense→breakdown→return→silence shows distinct existing roles and restrained localized overlap. No specific tuning defect found; retain all current mappings without a global limiter, shared gain or new energy-history layer. [NT11 synchronized review](reports/nocturne/NT11_COORDINATION_REVIEW.md).
- All90 source files byte-identical to this task's NT10 snapshot, including prior uncommitted implementation. Added only3 verification scripts, evidence and documentation; no production/test changes. Approved cyan, other fixtures, materials, camera, atmosphere and shared MI/capture remain intact.
- Passed39 test files, lint/typecheck/build and normal/reduced55 s generated browser checks.440 frames each; per-render numeric rows3299/3297 verify exact material/point delivery and stage roles. Dense main peak~.2314/panel~.1840/violet~.1095; windows~.04. At most1 violet accent bank and3 lit bridge sections; reduced accents/travel0. Final fixture levels0, with small normal/reduced atmosphere tails. Resources114 geometries/6 textures and7 points unchanged; existing bundle warning remains. No native/device-FPS/real-song acceptance inferred.
- NT11 technical assessment passed; its required owner artistic and grouped NT09–NT11 environment approval remain pending. Stop for that review before NT12 deterministic matrix. No commit/push/deploy. Suggested verification-only commit only if authorized: `Review Nocturne staged musical coordination`.

## Noctune 2.0 — NT10 IMPLEMENTED, ENVIRONMENT REVIEW PENDING — 2026-11-22

- Owner “proceed” after NT09 authorizes NT10. Existing MI intensity now drives capped slow distant glow; intensity-weighted activity modestly changes fog far; valid finite brightness makes a small palette shift. Normal illumination2/4 s, density3/5 s, tint4 s; reduced4/6 s and tint6 s. Existing fog near17, far66–74; no new scene elements/materials/passes. [NT10 review and before/after demonstrations](reports/nocturne/NT10_ATMOSPHERE_REVIEW.md).
- Only three production files differ from task-start NT09 source: new atmosphereResponse.ts, visualState.ts and LightingDriver.tsx.4,200 matched frames preserve every fixture/reflection output and full bridge state;87 other source files unchanged. Shared MI/DSP/capture, other landscapes, camera, floor/wall materials and approved cyan remain intact; previous uncommitted NT09 work preserved.
- Passed39 test files, lint/typecheck/build,45 s normal/reduced generated transitions, actual gate/haze/fog delivery, held-fixture context snapshots and maximum bounds. Eight Manual/idle/off quality/viewports are pixel-identical; near fixture crop is exact in controlled cases. Live energetic glow~.1215 vs baseline.1942; fog far~73.475 m. Late silence glow~.00051 normal/~.00290 reduced, approaching dark rest. Whole-frame draws196/triangles25,534/geometries114/textures6 and7 points unchanged. Existing bundle warning remains; no native/device-FPS/music acceptance inferred. Added a gate-pixel check and longer compositing wait after one stale-looking diagnostic screenshot.
- Stop for owner NT10 environment/music/device review; grouped NT09–NT11 artistic acceptance remains open. NT11 whole-scene coordination is next after continuation. No commit/push/deploy. Suggested focused commit only if authorized: `Add slow context-driven Nocturne atmosphere`.

## Noctune 2.0 — NT09 VERIFIED, EXISTING SURFACES RETAINED — 2026-11-22

- Owner “proceed” after NT08 authorizes NT09 surface assessment. Existing live planar reflection and associated point/material response already convey final fixture brightness; no production tuning or added shader/audio uniform is warranted. [NT09 findings and matched captures](reports/nocturne/NT09_SURFACE_REVIEW.md). Owner continuation authorizes progression after the lighting report without implying unperformed music/device checks passed.
- Started clean at f0485eb391e32bcf1654bb33f2bae33f99ef958d; all89 source files remain byte-identical. Added only three verification scripts, evidence and documentation. Approved fixtures, camera, global lighting, source/MI and existing floor/wall materials preserved.
- Passed38 test files, lint/typecheck/build,32 isolated atmosphere-frozen surface captures and9 uninstrumented built-production views. Magenta/cyan floor color increases with final level at both qualities; reflection/spill suppression establishes distinct pavement/wall contributions. Four production cyan/off pairs and reduced static pairs are pixel-identical. Standard/Low reflection targets1007×567/512×288; tracked114 geometries/6 textures and7 existing points unchanged. Existing bundle warning remains; no added production pass/allocation/cost.
- Record fixed-view limits: bridge head mirror images lie below the viewport, so visible floor mostly gets mean-driven spill; distant left violet is subtle, particularly at Low. No synthetic floor streak or framing change added. Owner environment/music/device acceptance remains pending; NT10 slow atmosphere is next after review/continuation. No commit/push/deploy. Suggested commit only if authorized: `Verify Nocturne local wet-surface response`.

## Noctune 2.0 — NT08 IMPLEMENTED, GROUPED LIGHTING REVIEW PENDING — 2026-11-22

- Owner “proceed” after NT07 authorizes NT08. Existing violet strips are regrouped6 right/6 left with exact original transforms/colors. Restrained presence/air sustain and alternating qualified high-event accents use240 ms finite pulses and400 ms cooldown, without queue/overlap. Each bank drives its own existing spill; reduced motion keeps slow sustain only. [NT08 report/demonstrations](reports/nocturne/NT08_VIOLET_REVIEW.md).
- Only four scene production files differ from this task's dirty NT07 snapshot: new violet.ts, visualState.ts, ArchitectureDetails.tsx grouping and LightingDriver.tsx binding.4,200 matched frames preserve every non-violet channel/reflection, complete bridge section state and atmosphere;85 other source files byte-identical. Shared MI/DSP/capture, approved cyan, other fixture controllers, camera and global lighting remain unchanged; earlier uncommitted work preserved.
- Passed38 test files, lint, typecheck/build, normal/reduced generated browser checks and actual independent material/point delivery. Bass/low-mid have no violet accents and only ~.000002 leakage-level glow; quiet/loud presence gives ~.0136/.0452 body. Eight static Manual/idle/off quality/viewport pairs are pixel-identical. Whole-frame draws194→196, triangles25,534/textures6 unchanged, geometries113→114, all7 point lights retained. Existing bundle warning remains; no native/device-FPS/real-song acceptance inferred. An initial far-point name mismatch was caught by browser inspection, corrected, and normal/reduced evidence rerun with strict independent-point assertions.
- Stop at grouped NT05–NT08 owner lighting/music/comfort/device review. NT09 wet-surface/material assessment is next only after owner continuation; no environment changes started. No commit/push/deploy. Suggested focused commit only if authorized: `Localize Nocturne violet high-frequency accents`.

## Noctune 2.0 — NT07 IMPLEMENTED, LIGHTING REVIEW PENDING — 2026-11-22

- Owner “proceed” after NT06 authorizes NT07. The two bridge diffusers are now six contiguous sections within unchanged footprints/housings. Existing fresh qualified low onsets trigger920ms left-to-right travel with1.04s start cooldown; dense events are dropped without stacking/restart/queue. No sustained scanner; reduced motion suppresses travel. Existing bridge spill follows mean section brightness. [NT07 review/demonstrations](reports/nocturne/NT07_BRIDGE_REVIEW.md).
- Only four scene production files differ from this task's dirty NT06 snapshot: new bridge.ts, visualState.ts, ArchitectureDetails.tsx segmentation and LightingDriver.tsx binding.4,200 matched frames prove exact non-bridge/atmosphere preservation;84 other source files byte-identical. Approved cyan, other fixture curves, camera/global lighting/MI/capture unchanged; earlier uncommitted work preserved.
- Passed37 test files, lint, typecheck/build, normal/reduced generated browser delivery and six built-production quality/viewports. Six static pairs pixel-identical; Desktop/Wide Low each differ at3 pixels by at most3/255 from subdivision rasterization. Six matrices cover original two diffusers; no new point lights. Whole-frame draws190→194/triangles25,510→25,534, geometries108→113/textures6 unchanged, measured across reflection+main using temporary instrumentation. Existing bundle warning remains; no device FPS/native/real-song acceptance inferred.
- NT07 owner music/readability/device review and grouped NT05–NT08 lighting approval remain open. NT08 treble/violet is next after owner continuation. No commit/push/deploy. Suggested focused commit only if authorized: `Add finite onset-driven Nocturne bridge travel`.

## Noctune 2.0 — NT06 IMPLEMENTED, LIGHTING REVIEW PENDING — 2026-11-22

- Owner “proceed” after NT05 authorizes NT06. Original cyan batch is now 336 windows plus 6 small wall panels with separate materials and responses. Windows use a slow, restrained low/high-mid blend; small panels use quicker low-mid sustain and rise-qualified mid accents. The approved left panel/controller/coefficients remain intact. [NT06 review and before/after demonstrations](reports/nocturne/NT06_MIDRANGE_REVIEW.md).
- Only four production files change from this task's NT05 working-tree snapshot: midrange.ts, visualState.ts, ArchitectureDetails.tsx grouping and LightingDriver.tsx binding. 4,200 matched-input frames prove exact magenta, approved left-panel, violet, bridge and atmosphere preservation; 83 other source files are byte-identical. Earlier uncommitted work preserved.
- Passed 36 test files, lint, typecheck/build, normal/reduced generated-audio browser checks and exact material/point delivery. All 342 original cyan transforms plus the approved panel are unchanged; six cyan-on Manual quality/viewports plus idle/off pairs are pixel-identical. Low-mid attacks over stationary high mids accent the small panels while left-panel accents stay 0. Reduced architectural accents stay 0. Renderer geometries 107→108/calls 82→83; textures 6/lights 7 unchanged. No FPS/native/device/music acceptance inferred; existing bundle warning remains.
- NT06 appearance/musical review and final grouped NT05–NT08 approval remain open. NT07 bridge choreography is next after review. No commit/push/deploy. Suggested focused commit after authorization: `Separate Nocturne midrange windows and cyan detail response`.

## Noctune 2.0 — NT04 APPROVED; NT05 IMPLEMENTED, LIGHTING REVIEW PENDING — 2026-11-22

- Owner “proceed” after the NT04 report approves the migrated baseline and authorizes NT05. Main right magenta now has a bounded bass/sub-bass sustained glow plus a finite low-onset accent; five secondary wall fixtures use a weaker, slower sustained response. Split the original eight magenta instances into 1/5/2 material batches without moving geometry; bridge retains its NT04 mapping until NT07. [NT05 report/demonstrations](reports/nocturne/NT05_MAGENTA_REVIEW.md).
- Only four scene production files change relative to the NT04 working-tree snapshot: new magenta.ts, visualState.ts, ArchitectureDetails.tsx material grouping, and LightingDriver.tsx bindings. Shared audio engine, cyan/violet/bridge response, atmosphere, source/UI/camera and approved cyan fixture remain intact. Earlier uncommitted work preserved.
- Passed 35 test files, lint, typecheck/build; 4,200-frame exact preservation of all non-target channels and 82 protected source files; actual eight instance transforms identical; six Manual quality/viewport captures plus idle/off match NT04 exactly. Generated before/after low-frequency demonstrations and reduced-motion traces retain measured material/light values. Renderer counter 80→82, geometries 105→107, textures 6 and point lights 7; no FPS/device claim. Existing bundle warning remains. Weak overlapping attack regression is fixed with a bounded carried tail, avoiding a brightness notch.
- NT05 appearance/musical acceptance remains pending; NT06 is next, with grouped NT05–NT08 lighting approval still open. No commit/push/deploy. Suggested focused commit after authorization: `Separate Nocturne magenta bass sustain and focal accents`.

## Noctune 2.0 — NT04 VERIFIED, OWNER MIGRATION APPROVAL PENDING — 2026-11-22

- Owner “procced” authorizes NT04 after NT03. [Migration review and comparison captures](reports/nocturne/NT04_MIGRATION_REVIEW.md) compare pre-migration e627ff8 with the actual current production build. All six desktop/wide/portrait Standard/Low Manual views, idle and panel-off pairs are pixel-identical. Same generated audio illustrates the intentional dimmer calibrated broad-group/atmosphere response; owner contrast/balance approval remains required.
- Passed 34 test files, lint, typecheck/build; production browser active playback across all scenes, source identity, quality/Canvas retention, Manual levels, zero Reactivity, pause/resume and disconnect/reconnect. Reduced media preference gives identical Manual pointer frames; isolated generated-attack browser trace records141 samples/140 frames with zero sharp panel accents and gradual sustain/release. Successful runs had no runtime errors. Test-runner canvas serialization was corrected; no app change was needed.
- All 85 src files, including prior uncommitted NT03 work, remain byte-identical to task-start. No production mapping/geometry/lighting/audio change. Existing bundle warning remains; native/music/device/performance gates are not inferred from generated/headless checks. Stop for owner NT04 migration visual approval before NT05. No commit/push/deploy. Suggested verification-only commit after authorization: `Verify Nocturne Music Intelligence migration baseline`.

## Noctune 2.0 — NT03 IMPLEMENTED, REVIEW PENDING — 2026-11-22

- Owner “procced” authorizes NT03 after NT02. Added one typed scene visual state with a single borrowed MI read per update, separate sustain-target/accent/final levels, named main/secondary magenta, cyan, violet, bridge and derived reflection outputs, and final atmospheric weights. LightingDriver now binds and delivers values; subcontrollers accept the same feature frame. Existing curves, batching, approved cyan geometry/color/spill/reflection and all shared DSP remain intact. [NT03 report](reports/nocturne/NT03_VISUAL_STATE.md).
- Passed 34 test files, lint, typecheck/build, 6,300-frame exact NT02 parity across 30/60/120 Hz, 41 protected source comparisons, and generated-audio browser checks (141 samples/140 frames, no runtime errors). Matched Manual on/off captures are pixel-identical to NT02; renderer remains 105 geometries/six textures. Existing bundle warning remains; no FPS/native/music/device acceptance inferred.
- Parameters and channels are recorded in the visual mapping/tracker. NT04 full migration parity and owner review is next; NT05 artistic changes remain gated. No commit/push/deploy. Suggested focused commit, only if authorized: `Unify Nocturne scene visual response state`.

## Noctune 2.0 — NT01 APPROVED; NT02 IMPLEMENTED — 2026-11-22

- Owner “Please implement the plan” approves the [NT01 audit/design](reports/nocturne/NT01_MIGRATION_AUDIT.md) and authorizes NT02. Reconciled the three owner-supplied roadmaps: exact MI/context semantics, panel point ×30, material batching, shared UI/canvas boundaries and media privacy. [NT02 implementation/evidence](reports/nocturne/NT02_INTEGRATION.md) records new mappings and deliberate differences from legacy normalization.
- Nocturne now requires only MusicFeatureReader for audio lighting and uses MI for receiving/silent feedback. Shared disabled-tilt canvas permits omission of legacy signal; other scenes retain their existing paths. Broad-group MI sustain/events and context atmosphere replace legacy fast/transient/flux/atmosphere. Cyan visual coefficients preserved; frame/event bookkeeping now prevents suppressed event replay.
- Passed 33 test files, lint, typecheck/build and generated-audio browser checks (141 numeric samples/140 frames), static dependency audit, protected source byte comparison and pixel-identical Manual cyan-on/off captures. Existing bundle warning remains. Audio engine, other landscapes, scene geometry/materials/reflections unchanged. No native/music/device/FPS acceptance inferred.
- NT03 is not started; next action is the bounded unified scene-response phase, followed by NT04 migration visual approval. Stop after NT02 for owner review under the approved one-task boundary. No commit/push/deploy. Suggested commit, only if authorized: `Migrate Nocturne lighting and status to Music Intelligence`.

## Nocturne cyan fixture live reactivity review — MEASURED, OWNER MUSIC REVIEW PENDING — 2026-11-22

- Owner visually approved the single cyan fixture. Ran the existing local-file/Music Intelligence/Nocturne Audio path with a generated 16.5-second WAV and fixed headless browser camera. [Review, video, annotated signal schedule and 123 measured signal-to-fixture samples](reports/nocturne/NOCTURNE_CYAN_MUSIC_REVIEW.md) cover bass-only, low-mid-only, high-mid sustain, five short attacks, mixed input and silence. An isolated `/tmp` copy supplied numeric probes; no production app/audio/scene source changed.
- Sustained high mids visibly lit the panel; high-mid events produced a distinct numeric accent, but the strongest sampled accent was only .071 over a .335 sustained tail and is visually subtle. Bass and low-mid passages kept the panel near zero while magenta followed bass independently. Silence faded the panel to near zero. Actual material and point-light values matched the scene mapping exactly; browser console had no exceptions. Short generated video includes time-aligned generated audio, not captured or private media.
- Proposed, **not implemented**: if owner wants a clearer separate attack cue after reviewing the video, increase only the scene-local accent coefficient/decay in a bounded follow-up. Existing visual composition and Music Intelligence remain approved/unchanged. Real-song musical feel, native audibility and device performance remain manual. No commit/push/deploy; stop for owner review.

## Nocturne left cyan composition — IMPLEMENTED, OWNER REVIEW PENDING — 2026-11-22

- Owner requested one recessed vertical cyan fixture to balance the dominant right magenta light. The earlier audit integration already supplied its independent high-mid controller; this pass reshaped and moved only that fixture/housing and its point light, plus corrected Nocturne control copy. It is now 1.75 m tall on the left near-midground wall at `z=-7.3`; the local shadowless point light is intensity 30/distance 9 at full level. Existing architecture, camera, magenta fixtures, global fill and Music Intelligence remain unchanged.
- [Visual review and screenshots](reports/nocturne/NOCTURNE_CYAN_VISUAL_REVIEW.md) includes reconstructed original, current cyan on/off and all-groups-off at 1440×810. Browser inspection found visible local wall spill and wet-floor reflection; on/off screenshot differences are quantified there. Headless browser capture had no runtime exceptions. Original scene was reconstructed in `/tmp` from `HEAD` Nocturne files, preserving working-tree changes. Project phase skills and Playwright were unavailable; used the established local CDP browser fallback.
- Passed 33 test files, lint, typecheck, build, documentation links and whitespace check. Existing bundle warning remains. Controlled sustain/transient/band-isolation and reduced-motion tests passed; no actual music, native capture or device performance claim. Owner appearance and musical review pending. No commit/push/deploy. Next action: review this single fixture; do not add another left-side fixture without approval. Suggested focused commit after authorization: `Balance Nocturne with one high-mid cyan wall fixture`.

## Nocturne left cyan panel and Music Intelligence audit — IMPLEMENTED, REVIEW PENDING — 2026-11-22

- Owner explicitly requested the bounded audit and panel integration. [Audit and measured mapping](reports/nocturne/NOCTURNE_CYAN_AUDIT.md) documents the legacy Nocturne `AudioSignal` path, all existing lighting groups, likely cause of long on/dark passages, and the separate Music Intelligence high-mid source. Audit was written before panel code. No Music Intelligence implementation changed.
- Added a left cyan fixture with its own scene material, point light, manual preview control and high-mid sustained/event-qualified response. Existing magenta, cyan and violet mapping remains unchanged. Source files: `src/scenes/nocturne/{ArchitectureDetails,NocturneScene,LightingDriver,lighting,reactivity,cyanPanel}` plus App/controls wiring and `tests/nocturneCyanPanel.test.mjs`.
- Passed 33 test files, lint, typecheck, production build, 444 local Markdown links, and whitespace check. Controlled feature-to-delivered-brightness values are in the audit. Existing large-bundle warning remains. Browser pixel/music/native/hardware checks not run; owner visual and musical review pending. No commit/push/deployment. Next action: review the left panel with permitted music; no next milestone authorized.

## Documentation organization — COMPLETE — 2026-11-22

- Owner “yes” approves the organization plan. Moved31 milestone reports to topic folders and440 original evidence artifacts into topic/milestone folders; all artifact bytes preserved. Core guides and authoritative roadmaps retain their existing paths. Added [documentation index](README.md), report indexes and [evidence index](evidence/README.md); local references updated.
- Archived older progress entries without changing their outcomes: [progress history](history/PROGRESS_THROUGH_2026-11-22.md). Current approval checkpoints remain below. Historical statuses do not override current approval.
- Documentation organization plus an offline link-check script and lint exclusion for immutable archived evidence; application/dependency files and prior uncommitted changes preserved. No app tests/browser rerun required. Initial lint found an unused import in a preserved historical evidence script; excluding docs/evidence/** from lint keeps archived artifacts byte-identical and active source checks enabled. Passed443 local Markdown targets, original artifact byte comparison, checker syntax, lint and whitespace checks; external URLs/heading fragments not checked. Project phase skills unavailable; followed WORKFLOW.md. No commit/push/deploy.
- Future maintenance: run `node scripts/check-doc-links.mjs` after moving docs. Add reports/evidence to existing topic folders and keep this checkpoint focused. No next development task authorized. Suggested commit after authorization: `Organize project reports evidence and progress history`.

## Crimson star visibility follow-up — APPROVED — 2026-11-22

- Owner “looks better now” approves the implemented star visibility follow-up. Owner previously approved the proposed larger/brighter stars with faint resting visibility. Modified only existing sky-fragment coefficients: Gaussian falloff80→55 (about21% wider at equal relative brightness), reactive multiplier1.8→2.5, constant resting emission.018. Same sparse selection, color, elevation mask and quality densities. Existing sun/camera/terrain/MI and all prior uncommitted work preserved. Approved VP00–VP05 remain closed; this is a requested follow-up.
- Passed lint, typecheck/production build, whitespace and generated fixed-camera Standard/Low resting/active browser checks; seven geometries/draw calls and no console errors. Existing bundle-size warning remains (~1,227.02kB JS/341.30kB gzip). No additional resources/dependencies. No new unit tests for shader constants; unchanged audio/lifecycle suite not rerun for this material-only adjustment. No hardware/native/music acceptance claim.
- Before/after screenshots inspected and retained as [rest comparison](evidence/crimson/stars/crimson-stars-rest-comparison.png), [active comparison](evidence/crimson/stars/crimson-stars-active-comparison.png), crimson-stars-{before,after}-*.png and JSON. Saved generated-only CDP check script in evidence; run from repository root with ECHO_VP05_LABEL=stars-<label>. Driver uses controlled scene features, not captured media. Capture times are not synchronized event phases; numeric air values are retained. Fixed camera isolates star visibility. Both quality presets retain sparse selection. Phase skills/Playwright unavailable; established browser fallback used.
- Temporary storage quota interrupted initial screenshot capture; removed only disposable VP05 browser profiles from /tmp, preserved evidence/project files, reran successfully. No automatic approval rejection. Final runs /tmp/echo-vp05-stars-beforeXjbWzX and /tmp/echo-vp05-stars-afterrrEBpP. Owner visual review accepted; no commit/push/deploy. Suggested focused commit after authorization: `Improve Crimson background star visibility`.

## Crimson visual polish complete — VP05 APPROVED — 2026-11-22

- Owner “aproved” accepts the final VP05 polish review. VP00–VP05 and constant walking are APPROVED; authoritative roadmap and VP05_REVIEW.md updated. Before/after and verification evidence remain archived under docs/evidence/crimson/vp05/vp05-*.
- No source changes or new implementation. Existing uncommitted work preserved. Documentation-only whitespace check passed; prior tests/browser evidence retained, not rerun. Project session-handoff skill unavailable; followed docs/WORKFLOW.md checkpoint procedure.
- Approval closes the artistic milestone; it does not invent native sharing/audibility, OS Escape, screen-reader or longer device-test results. Those limitations remain recorded. No commit/push/deployment authorized.
- Next action: stop Crimson work unless the owner requests a specific bug fix or new work. Suggested focused commit, only after authorization: `Verify final Crimson polish and release terrain GPU buffers`.


Earlier chronological entries: [progress history through 2026-11-22](history/PROGRESS_THROUGH_2026-11-22.md).
