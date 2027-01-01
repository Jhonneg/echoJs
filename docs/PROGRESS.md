# ECHO — current checkpoint

Owner workflow from 2026-12-17 onward: commit each completed task locally. Push only with separate explicit permission.

**Git.** Older entries, evidence and removed versions are in Git at `4319ecb`, which is on GitHub. To read the old log: `git show 4319ecb:docs/PROGRESS.md`. Unpushed commits were regrouped on 2026-12-24, 2026-12-27 and 2026-12-28 with identical final files, and the hashes in these docs were updated. For checks made before a regrouping, a hash names the commit that now holds the tested version. Several smaller commits may be folded into it, so its test count can differ from the one recorded.

This file describes what is live today. Requirements are in the other docs: [MOTION](MOTION.md) for what responds to what, [DECISIONS](DECISIONS.md) for reasons, [ROADMAP](ROADMAP.md) for tasks.

## Where things stand

| Key | Landscape | Status |
| --- | --- | --- |
| 1 | Nocturne (neon city) | **Approved 2027-01-01** |
| 2 | Bloom (rebuilt) | **Approved 2027-01-01**, with every change since the rebuild |
| 3 | Lavender Peaks (daytime) | **Approved 2027-01-01** |
| 4 | Crimson Horizon (breaking ground) | **Approved 2027-01-01** |
| 5 | Starsector | **Approved 2027-01-01**, with the asteroids and the other later changes. The Shell, its fifth place, **approved the same day** |
| 6 | Redline | Approved 2026-12-15, later changes **approved 2027-01-01** |
| 7 | Delirium (planet in the water) | **Approved 2026-12-27** |
| 8 | Dead Air | **Approved 2027-01-01**, with No Sleep TV and Wax Museum |

On 2027-01-01 the owner wrote "all approved" in answer to the list of open reviews. That covers the landscapes above, the app changes (UI01 to UI12, volume, shared song, bass hits, dropouts) and the voice estimate (VC01 and VC01b). It approves the results. It does not turn a check recorded below as not run into a passed one.

**Still open**

- Starsector's jump tunnel is far over the project's flash limit. Whether to tone it down was asked and not clearly answered.
- Three stills of other planet surfaces for Delirium.
- Manual checks on real browsers, phones and a screen reader (APP04, listed below).

**Next action:** the owner chooses the next task. None is approved.

**Not checked for any landscape unless an entry says so:** the owner's own songs, real tab sharing, a normal browser window, real phones and graphics cards other than the GTX 1660 SUPER. Most checks use headless Brave or Chromium with generated music. Flash figures are the project's own estimates, not certified tests.

## Starsector: the Shell is the fifth place (2027-01-01)

**Live in the app. Approved by the owner on 2027-01-01**, after the crack corners were fixed. The route is now Aurelia, Vesper, Glacialis, The Abyss, The Shell. [Jump into it, with sound](videos/starsector.mp4) · [Flight](evidence/starsector/shell/flight.jpg) · [Phone](evidence/starsector/shell/phone.jpg) · [Arriving and leaving](evidence/starsector/shell/jumps.jpg). [MOTION](MOTION.md) has what responds to what, [DECISIONS](DECISIONS.md) the reasons.

- **Lighter than the clip:** about 18,000 triangles and 4.4 MB instead of 237,000 and 40 MB, and about 7,500 triangles on Low. It takes roughly 0.15 s to build when Starsector opens.
- **Crack corners, same day:** the owner saw that the cracks did not meet where plates join. They now join exactly, and fade out softly at the broken edge.
- **Console map:** five places, with an icon and a name for the Shell.
- **Fixed on the way:** bass hits that lit cracks hidden behind the console, an opening that would have turned out of sight after about an hour, a small jump at the end of the fade from The Abyss, and rare sights that bunched up on a five-place route.
- **README preview:** filmed again. It shows the jump into the Shell, without the old star trails.
- **Graphics time at 1920x1080 on the GTX 1660 SUPER:** 2.1 ms a picture at the Shell (1.2 ms on Low). The other places take 1.3 to 2.4 ms. The slowest moment is halfway through the fade from The Abyss, at 3.3 ms. This leaves out the instruments.
- **Flashing (project's own estimate, limit 25%):** at most 3.7% at the Shell and 3.5% in its fades. Red flashes are 0% at the Shell and 7.8% in the fade from The Abyss, which has 9.7% itself. The jump tunnel is unchanged at about 99%, so it still does not meet the limit.
- **Long visit:** five laps by fade and by jump, resizing, a lost graphics context and five openings left nothing behind in memory.

Checked: typecheck, lint, build, 488 tests (2 more are marked to do) and documentation links. The checks ran the real scene in headless Brave with generated music, also at phone sizes, on Low and with reduced motion. Not checked: the owner's songs, real phones, other graphics cards, and the Shell in a normal browser window.

## Starsector: clip of the Shell (2027-01-01)

**Approved by the owner on 2027-01-01** ("looks much better now"), and since built into the app. The owner chose the Shell from the three stills below. [Clip with the jump into it](evidence/starsector/fifth-place/jump.mp4) · [Picture from it](evidence/starsector/fifth-place/shell-live.jpg). The app had not changed at this point. The test page is deleted and remains in Git at `bfb2fed`.

- **Second version, same day:** the owner said the first one (`e13f636`) looked like a 3D ball floating, not a massive structure. The Shell now runs out of the window, its panels are too small to count, haze softens what is far away, and a planet with a moon passes in front to show the size.
- **Drawn live:** real panels with their own shader, on the test page. The app's own flight code decides the jump and the strikes, from a generated song.
- **Two reactions:** each bass hit runs along the seams of one plate, and the star slowly brightens in loud sections. A drop also lights the canopy, as everywhere else.
- **Flashing (project's own estimate, limit 25%):** 3.8% at the Shell, with no red flashes. The jump tunnel was not measured again and is still over the limit.
- **Graphics time:** about 2.3 to 7 ms a picture at 1920x1080 on the GTX 1660 SUPER. This is a rough reading, not a frame rate test.
- **Stand-ins:** the Shell takes Aurelia's turn on the route, and the map screen is blank, because the app knows four places.
- **Not checked:** the owner's songs, phones, Low quality, reduced motion, a long visit, leaving the Shell, and the 6 s dissolve between places.

Checks: typecheck, lint, build, 473 tests (2 more are marked to do) and documentation links.

## Starsector: three stills for a fifth place (2027-01-01)

**The owner chose the Shell.** The app has not changed. The owner asked for a new travel stage, and for the first idea's star not to be green, because green stars do not exist.

- [The Shell](evidence/starsector/fifth-place/shell.jpg): an unfinished dark shell of panels around a white star, with light along the seams.
- [Ocean world](evidence/starsector/fifth-place/ocean.jpg): the night side of a green water planet at dawn, with lightning in its storms.
- [Dead star](evidence/starsector/fifth-place/remnant.jpg): a tiny white star with two beams inside torn green gas.

Each place is a Blender render with the app's real cockpit, asteroids and instruments on top. The route map is left blank, because it only knows four places. Not checked: movement, music, phones, frame rate and flashing. The app would draw the chosen place with a shader, so it will not match its still exactly.

## Starsector: asteroids instead of star trails (2026-12-28)

**Approved by the owner on 2027-01-01.** The owner found that the star trails polluted the screen, and chose asteroids and a few long streaks to show speed in high-hype moments. [MOTION](MOTION.md) has the exact behaviour.

- **Removed:** the star trails, also during the jump. The tunnel keeps its own painted streaks.
- **Added:** asteroids that follow how loud the section is, and 40 faint streaks at the window's edges while FIELD stays high. Neither follows single beats.
- **Unchanged:** the place ahead already approaches faster at loud moments.
- **Flashing (project's own estimate, limit 25% of a 10° view):** 3.5% in a loud section outside the tunnel, 5.1% before. The tunnel still reaches about 99%, as before, so it does not meet the limit. Not fixed, needs the owner's decision. No red flashes.

Checked: typecheck, lint, build, 473 tests (2 more are marked to do) and documentation links. The real app played a generated song through a build, a drop and a jump to Vesper, in wide and phone shapes. The [before and after clip](evidence/starsector/speed/before-after.mp4) shows the same generated song, with the old version on top. Not checked: the owner's own songs, and Low quality by eye.

## Starsector: blue drive back, rework scrapped (2026-12-28)

- **Scrapped:** the owner turned down flying inside the places and wants the landscape kept simpler. The test page, scripts, stills and clip are deleted, and remain in Git at `7b07fce`.
- **Drive colour:** the jump tunnel, star trails and cockpit light use the original blue and magenta again on every leg. The code for destination colours is gone. The 0.85 s opening and the clean arrival stay.
- **Flashing in the tunnel (project's own estimate, limit 25%):** red flashes fell from 94% to 4%. General flashes are still far over at about 100%, against 98% before, so the tunnel does not meet the limit. Not fixed, needs the owner's decision.

Checked: typecheck, lint, build, 471 tests and documentation links. The real app also played a generated song through a build, a drop and a jump to Vesper ([tunnel](evidence/starsector/jump/blue.jpg)). Flashing was measured on the scrapped test page, which used the live tunnel code. Not checked: real songs.

## Docs folder shrunk (2026-12-28)

The owner asked for a smaller `docs/` that describes only what exists now, and approved the plan.

- **Evidence:** deleted for versions of the landscapes that no longer exist, along with old checks of the controls and audio and step-by-step versions of today's landscapes (`154d202`, 3,927 files).
- **Documents:** removed finished roadmaps, `docs/reports/`, `docs/history/` and `START_HERE.md`.
- **This log:** cut from 3,157 lines to the entries for what is live. Everything removed is in Git at `4319ecb`.
- **Size:** `docs/` went from about 2.4 GB in 4,332 files to 253 MB in 343 files. A normal clone stays large, because the history keeps the old files.
- **Restored:** three Delirium planet stills were deleted by mistake and brought back, because the owner has not given an opinion on them yet.

Checked: typecheck, lint, build and all tests pass (472, with the known voice misses unchanged). All local documentation links work. The Blender sources for the live Nocturne and Lavender Peaks still load in Blender. Not checked: a full Blender export, and the old check scripts listed in [VERIFICATION](VERIFICATION.md) that need an update.

## README with a preview of every landscape (2026-12-28)

The owner asked for the README to show the project as it is now, videos included. Every landscape has a six-second preview in `docs/videos/`, linked to its full clip. [Lavender Peaks](videos/lavender-peaks.mp4) and [Redline](videos/redline.mp4) were recorded from the production build in headless Brave with a generated song, at a steady 60 fps. The other six previews are cut from existing clips. They are animated WebP pictures, because GitHub does not play MP4 files stored in a repository. Checked: the previews play in Brave and all local documentation links worked at the time. No check of the page on GitHub is recorded.

## Lavender Peaks

### Pale daytime landscape, live in the app: APPROVED BY OWNER 2027-01-01 (2026-12-28)

[Six moments in the app](evidence/lavender-peaks/sunlit-pass/live/moments.jpg) · [An ordinary stretch](evidence/lavender-peaks/sunlit-pass/live/between.jpg) · [A build-up on the mountain](evidence/lavender-peaks/sunlit-pass/live/glow.jpg) · [Stills it follows](evidence/lavender-peaks/sunlit-pass/README.md)

The owner said "build it in the live app". The scene is in `src/scenes/lavender-day/`. It replaced the night scene, whose code was deleted at the owner's request the same day. The landscape stays pale and sunny the whole time. On a drop the petals leave the lavender, climb the mountain and open into a curtain above the sun.

The owner reviewed it three times on 2026-12-28:

1. **"Too still for most of it"** (with a real song). Petals now ride the wind all song long, bands of wind roll over the lavender, the sea of clouds flows and heaves with the kicks, and cloud shadows cross the mountain. In an ordinary stretch of the generated song, the part of the picture that visibly changes within a quarter second went from 19% to 31%. In calm music it went from 17% to 21%. How often the curtain comes is unchanged.
2. **"The aurora petals look weird, change how they move".** Three loose strands now wind around each other on a wider, rounder path, about a quarter slower. In the curtain the petals keep rising through the silk.
3. **"Looks much better"**, and move the glow off the ground, where it was barely visible. In a build-up, warm light now climbs the snowy mountain. Notes glow inside the sea of clouds. The lavender itself no longer lights up. The light and first petals also follow the highs, because the shared build-up reading stays near zero when a build-up cuts the bass. The shared reading is unchanged.

**Latest checks, after the third change**

- Generated 46-second song: flash estimate 14.8% at Standard and 15.3% at Low, against a limit of 25%. 60 fps at 1280 × 720. Typecheck, lint, build and all tests passed (512).
- After the night scene and its own tests were deleted: typecheck, lint, build and all tests passed (472). The known miss in the voice tests is unchanged. The production build looked as before in headless Brave.
- Earlier versions of the day scene held 60 fps at 1920 × 1080 with no slow frame. That size was not measured again after the glow moved.
- Viewed for the first version: Standard, Low, 390 × 844, 2560 × 1080 and reduced motion, which stays still apart from slow light.

**Not checked:** real songs after the glow moved, tab capture, long sessions, weaker graphics cards, a smaller drop on screen and mouse movement. The clouds' swell on the right was reduced after the second round's runs and checked in still pictures only. The Blender exports were not run again after the night scene was deleted.

**Known limits**

- On a phone held upright the sun is outside the picture. The mountain and the curtain are in it.
- About 475,000 triangles at Standard and 240,000 at Low. Downloads are about 1.7 MB.

## Crimson Horizon

### The ground breaks apart, live in the app: APPROVED BY OWNER 2027-01-01 (2026-12-27)

[Video, 17 s with sound](evidence/crimson-horizon/ground/live/valley.mp4) · [Through the song](evidence/crimson-horizon/ground/live/song.jpg) · [In the app](evidence/crimson-horizon/ground/live/app.jpg) · [Sizes and quality settings](evidence/crimson-horizon/ground/live/sizes.jpg)

The owner approved the [clip](evidence/crimson-horizon/ground/clip/clip.mp4) with "yes, build the live version straight into the app". The sun pulse, constellations, mouse movement, palette and 24 m/s straight flight carry over from the old valley. The old valley was approved on 2026-12-18. That approval does not cover this version.

- **Slabs in the flight path:** slabs that hang above the path wait until they have passed before they move. A test flies ten songs to check it.
- **Flashing:** the test song reaches 18.2% of a 10° view for brightness and 17.0% for saturated red, against a limit of 25%. A harsh 174 bpm case reaches 3.9% and 7.9% ([figures](evidence/crimson-horizon/ground/live/flash.json)). The first live version reached 54%.
- **After the owner's first try, "ground exploding too often":** it now rests for 60 s after closing, or 30 s before a drop with a clear build. In simulations of four minutes with a drop every 8 s it opens 3 to 6 times, down from up to 29. Tests, stills and flashing were checked again. The video still shows the earlier timing. The owner has not yet heard the new timing with their music.

GPU time on the GTX 1660 SUPER is about twice the old valley's, with no late frames ([all sizes](evidence/crimson-horizon/ground/live/speed.json)):

| With the ground open | Old valley | Now |
| --- | --- | --- |
| 1600 × 900 Low | 0.94 ms | 2.23 ms |
| 1600 × 900 Standard | 1.54 ms | 3.76 ms |
| 1600 × 900 High | 1.54 ms | 3.84 ms |
| 1920 × 1080 Standard | 2.13 ms | 4.65 ms |

**Passed:** typecheck, lint, build, `npm test` (483 passed, plus the two known VC01 and VC01b misses), every mode of `verify-crimson-valley.ts`, `verify-dropouts.ts` on Standard and Low, `verify-landscape-cards.ts`, and the production build playing the generated song (1,313 frames, none late, no page errors).

**Failed:** `verify-audio-lab.ts` stops on a typing error inside the script (line 130), as it did in the commit before. The lab's Crimson preview was checked separately and works.

**Not run:** the owner's own music, tab sharing, a normal browser window, real phones and a weaker graphics card.

**Constellations** (carried over): each low hit draws one line, at most once every 0.36 s. The owner approved drawing them on the beat on 2026-12-14. The slower pace of 2026-12-24 was approved on 2027-01-01. On generated beats a new figure starts about every 4.0 s at 124 bpm house and 4.8 s at 110 bpm rock.

## Nocturne

### The neon city and its dragon: APPROVED BY OWNER 2027-01-01 (2026-12-27)

[City, desktop](evidence/nocturne/neon-city/app/desktop.jpg) · [Test song with sound](evidence/nocturne/neon-city/music/test-song.mp4) · [Dragon flight, 15 s with sound](evidence/nocturne/dragon-flight/live/dragon-flight.mp4) · [Close pass](evidence/nocturne/dragon-flight/live/close-pass.jpg) · [Japanese ads](evidence/nocturne/japanese-ads/ads.jpg)

The owner chose the city with the dragon over the old alley and a mix of the two. The scene is in `src/scenes/neon-city/`. The old alley was deleted and remains in Git at `c4856e9`.

**Music**

- Kicks light LAIN and run up the tower edges. Snares change one billboard. Hats turn the rooftop rings and light single rooms. The melody moves the lit floors. A build climbs every tower and a drop rolls a ring of light outwards.
- The eight billboards are drawn live at about 30 frames a second and advertise the other landscapes and BIDU Cola.
- With generated audio, 33 of 33 kicks, 17 of 17 snares and 34 of 34 hats showed. Two earlier runs showed 16 of 17 snares. The rule for telling snares from other mid hits is tuned only on the test song.

**Dragon**

- On a drop the dragon leaves its sign and flies for 9.6 s. Any drop can wake it, at most once a minute. A drop in the first 20 s needs a clear build-up. A song without drops gets a flight after 100 s.
- On ten generated songs it flew once or twice in each. The owner had tried two songs with an earlier rule and never saw it. Those two songs have not been tried with the new rule.
- `dragon.glb` adds 1.2 MB and loads after the city. If it fails, the dragon stays asleep. Reduced motion never loads it.
- Flashing is at most 22.6% of a 10° view in the last recorded figure, against a limit of 25%.

**View, signs and loading**

- The camera moves up to 1.2 m sideways and 0.5 m up or down with the mouse, added at the owner's request.
- All eight ads have Japanese text. LAIN is レイン and NOCTURNE is 夜想曲. BIDU SOFTWORKS stayed in Latin letters at the owner's request. A native speaker has not checked the wording.
- If the city fails to download, Restart now works. Dead Air, Delirium, Lavender Peaks and Starsector load their files the same way and **may share the old fault**. That was not tested.

**Latest checks, on the final model**

- Passed: typecheck, lint, build, `npm test`, and the `shots`, `life`, `app`, `music-flash`, `dragon` and `speed` modes of `verify-neon-city.ts`. The last recorded test count is 475 passed, plus the two known misses.
- GPU median without music: 2.84 ms at 1600 × 900 Standard, 2.00 Low, 2.98 High and 3.54 at 1920 × 1080 ([timings](evidence/nocturne/japanese-ads/speed.json)). Earlier runs went over the limit while other programs used the computer.
- The dragon's close pass stayed within its limits, but only just at 1920 × 1080 (4.64 of 4.74 ms).

**Not run:** the owner's own music, tab sharing, a normal browser window, real phones, speed while music plays, and what shows if the font fails to load.

**Known limits**

- On a phone held upright (390 × 844) the menu covers the person with the umbrella until it fades, 3 seconds into playback.
- With reduced motion, 0.15% of pixels changed over a second of music, probably the lit windows slowly following loudness.
- The model leaves out surfaces that can't be seen from the roof. Moving the camera more than 2.5 m needs a new export.
- Passing train windows flicker faster than three times a second in a small area.

**Set aside:** the [club alley](evidence/nocturne/alley/alley-music.mp4) concept is kept for a possible future nightclub landscape.

No further Nocturne step is approved.

## Delirium

### Planet in the water: APPROVED BY OWNER (2026-12-27)

[Video, 17 s with sound](evidence/delirium/planet/live/planet.mp4) · [Through the song](evidence/delirium/planet/live/song.jpg) · [In the app](evidence/delirium/planet/live/app.jpg) · [Sizes and quality settings](evidence/delirium/planet/live/sizes.jpg)

As a song builds, the tide goes out and the wet sand shows the planet. On the drop a glowing wave rolls in, the planet fills the sky and meteors shower down. It stays while the song is loud. The timing is in `src/scenes/delirium/planet.ts`.

- **Flashing:** the test song reaches 14.3% of a 10° view, against a limit of 25% ([figures](evidence/delirium/planet/live/flash.json)).
- **GPU time:** within 0.06 ms of the version before, except while the wave rolls in ([all sizes](evidence/delirium/planet/live/speed.json)). No late frames.

| During the wave | Before | Now |
| --- | --- | --- |
| 1600 × 900 Low | 0.60 ms | 0.72 ms |
| 1600 × 900 Standard | 1.11 ms | 1.35 ms |
| 1600 × 900 High | 1.13 ms | 1.98 ms |
| 1920 × 1080 Standard | 1.98 ms | 2.29 ms |

**Passed:** typecheck, lint, build, `npm test` (493 passed, plus the two known misses), every mode of `verify-delirium-planet.ts`, `verify-dropouts.ts` on Standard and Low, `verify-landscape-cards.ts`, and a production build playing the generated song without page errors or a frame over 25 ms.

**Not run by our checks:** the owner's own music, tab sharing, a normal browser window and real phones. The owner tried it and approved it. Nothing further is planned for Delirium. Giving single instruments their own response in the planet and bay was suggested, but is not approved.

**Awaiting owner review:** three AI-generated stills of a more detailed planet: [finer cloud bands](evidence/delirium/planet/cloud-study/concept.png), [a gas giant](evidence/delirium/planet/cloud-study/gas-giant.png) and [a blue gas giant](evidence/delirium/planet/cloud-study/blue-giant.png). No answer from the owner is recorded, and the app has not changed for them.

### The bay underneath (2026-12-21 to 2026-12-24)

These steps are part of the scene the owner approved. Each was marked as awaiting review when it was built, and the log does not say whether the approval closed them one by one.

- **Scene:** one 3D bay with moving clouds, palms in the wind, waves with foam on wet sand, and a camera that follows the mouse.
- **Music:** bass warms the waterfront and pulses the neon arc, mids light windows, treble picks out tower edges. Treble hits send meteors down. Bass lights the foam blue.
- **Last balance pass (D10):** both builds averaged 60 fps on Standard and Low at 1600 × 900, with a longest frame of 16.8 ms. Reduced motion was byte-identical before and during playback.
- **Known limit:** software-only rendering at 1280 × 720 failed the light response check. The audio readings arrived 540 to 570 ms old, past the shared 250 ms limit.

## Dead Air

### No Sleep TV music response: APPROVED BY OWNER 2027-01-01 (2026-12-25)

[TV close-up, 16.5 s](evidence/dead-air/no-sleep-tv/rave.mp4) · [The room](evidence/dead-air/no-sleep-tv/room.jpg)

Channel 02 only. The crowd jumps in a wave from the stage, mid hits steer the laser fans, and paired lights and glow sticks follow the high hits. The level bars hold their peaks, diamonds ripple and the smiley winks. Timing is in `raveMotion.ts` (`89fb0ed`), drawing in `musicShows.ts` and `people.ts` (`1632d5e`).

Lint, typecheck, build, all 101 test files and 17 focused tests passed. Jump timing was checked at 30, 60 and 120 fps. All three wall graphics were viewed in headless Brave at 1280 × 720 with no page errors. With reduced motion at 390 × 844, pictures one second apart matched. Not checked: real songs, native capture and phone performance.

### Wax Museum animation trial: APPROVED BY OWNER 2027-01-01 (2026-12-25)

[TV close-up](evidence/dead-air/wax-museum/dj.mp4) · [The room](evidence/dead-air/wax-museum/room.jpg)

Channel 06 only (`0da6679`). The DJ leans across the decks, nods, dips into a scratch and points above the crowd. Code is in `waxDJ.ts` and `waxMotion.ts`.

Lint, typecheck, build, all 100 test files and 14 focused tests passed. The production build was viewed at 1280 × 720 with a generated beat, and the reduced-motion picture at 390 × 844 was identical one second apart. Not checked: real music, native capture and phone performance. The owner's feedback on the DJ comes before any other programme changes.

### New headlines on 808 News (2026-12-25)

At the owner's request there are three: "Astra ran out of tokens again", "5 prompts and it's out" and "They're lucky Opus can't generate images". Lint, typecheck, build and all tests passed, apart from the known misses. All three were viewed as drawn, and the first two on the television. The saved evidence pictures still show the old headlines.

### Thirteen channels, added as landscape 8: LOOKED GOOD TO THE OWNER WITH REAL MUSIC (2026-12-25)

[Every channel](evidence/dead-air/shows/shows.mp4) · [All thirteen](evidence/dead-air/shows/shows.jpg) · [Their drops](evidence/dead-air/shows/drops.jpg) · [Phone](evidence/dead-air/shows/phone.jpg). The clip is silent, and a script picks the channels.

One television lights a dark 3D room with a cat watching. It shows static in silence, tunes in when a song starts and collapses to a dot when it ends. Channels change with the song or by clicking the set. The owner preferred it to the other television landscape and asked for it to be added.

- **Channels, in order:** Buy Buy Buy, No Sleep TV, 808 News, Insert Coin, Eye Candy, Wax Museum, Square Dance, The Deep End, No Exit, Rock Music, Heavy Weather, 3 AM Club and Please Stand By.
- **Drops:** every programme leaves the screen in its own way.
- **Checks when built:** typecheck, lint and build passed, with 582 tests passing plus the known misses. At 1600 × 900 it held 60 fps on Standard and Low for the whole generated song, with a longest frame of 16.8 ms.
- **Checks after merging:** the picker check passed in all five layouts, and key 8, the arrows, a click and the end of a song all worked in the production build without errors.
- **Flashing:** no programme exceeded one flash a second over the picture or 0.5 over the room. At most 4.3% of the frame, in the commercial, was above three a second at once. This is one generated song.
- **Not recorded or tested:** which songs, browser and audio source the owner used. Real phones and other graphics cards are untested.

## Bloom

### Monolith only hovers, water effect removed: APPROVED BY OWNER 2027-01-01 (2026-12-24)

[Quiet part, build, drop and loud section](evidence/bloom/hover/hover.mp4) · [The hover's path over 20 s](evidence/bloom/hover/path.jpg) · [Frames](evidence/bloom/hover/frames.jpg). The clip is silent and scripted.

The rising water was removed at the owner's request. The hover goes higher, lower and faster as the song gets bigger. At its strongest it travels seven times as far as the calm hover, and a full cycle takes 2.6 s instead of 9 s. Size and speed ease in, so a drop cannot jerk it. Reduced motion holds the stone still.

- Typecheck, lint and build passed, with 569 tests passing plus the known misses. The song-shape and level-bar checks passed.
- Median frame 16.7 ms at 1600 × 900 on both qualities. Standard had one 34.3 ms frame in 20 s. The longest on Low was 22.0 ms.
- Not run: the dropout check after this change, real songs, a normal browser window, phones and other graphics cards.

### Music response: APPROVED BY OWNER 2027-01-01 (2026-11-28 to 2026-12-13)

- **Song shape (2026-12-13):** a build quickens and stretches the aurora, darkens the sky, lifts the mist and speeds up the rivers. A drop sets off an aurora storm. Loud sections keep a brighter, taller aurora. All ten browser checks passed ([evidence](evidence/bloom/song-shape/README.md)). Not verified: real songs, the storm's comfort, the aurora's speed on a real display and GPU cost.
- **Seam off at rest (2026-12-13):** the monolith's beam is dark until music plays, at the owner's request. The saved level-bar pictures still show the old lit seam at rest.
- **Mountains and treble light (2026-12-12):** five reshaped ranges with patchy snow, low mist and treble-lit ledges. Not verified: real music and native performance.
- **Bass flash and rivers (2026-11-28):** bass hits flood the land with a short aurora-coloured flash, and rivers follow the mids more strongly ([evidence](evidence/bloom/bass-flash/README.md)). At a hit the land is about 30 levels brighter (141 to 170). Not tested: real songs, the owner's eye for strength and pinkness, GPU time.
- **Level bars (2026-11-28):** while music plays the seam fills with the overall level, the left crystal follows the bass and the right one the highs ([evidence](evidence/bloom/level-bars/README.md)). Not tested: real songs, the owner's eye, GPU time.

### Rebuild BR1 to BR9 (2026-11-26)

The owner asked to scrap the earlier Bloom and start over from the references. They approved BR1 to BR5 one at a time, asked for BR6, BR7 and BR9 to be committed, and committed BR8 themselves. A separate art approval of BR6 to BR9 is not recorded. The result is a 3D lake scene: five ranges, a sky with four aurora curtains, a reflecting lake, painted rivers, a stone monolith with two crystals, and mouse parallax as the only camera movement. [Evidence for BR9](evidence/bloom/rebuild/br9/README.md).

- GPU at BR9: Standard 4.642 ms, Low 3.057 ms. No GPU figures are recorded for the later changes.
- After BR6 the owner reported that Bloom "runs well" on their machine. Quality setting and browser were not stated.
- Not tested: real songs for the drop and mood thresholds, which are set on generated songs, and a native shared tab.
- Known: the rivers follow screen paths, not individual valleys, and the pink is softer than the reference.

## Starsector

The owner approved Starsector in full on 2026-12-13, including the real-song response, and reported satisfactory GPU performance on their machine. The entries below came later, except where noted.

### Changes of 2026-12-24: APPROVED BY OWNER 2027-01-01

- **Smaller Subspace Resonance panel:** 192 × 58 px instead of 304 × 91 at 1600 × 900. It sits higher, between the canopy and Aurelia's planet, and fades out after 2 s of silence. Late in a visit the last label touches the planet's edge. 556 tests passed plus the known misses.
- **Sights in calm music:** a [freighter](evidence/starsector/sightings/freighter.mp4) at Aurelia, a [new star](evidence/starsector/sightings/star.mp4) at Vesper, a [breaking comet](evidence/starsector/sightings/comet.mp4) at Glacialis and a [wreck](evidence/starsector/sightings/wreck.mp4) at The Abyss. At most one per visit, at least 90 s apart. About four visits in ten have none. Songs that stay loud and reduced motion never show one.
  - The freighter and wreck held 60 fps on Standard and Low.
  - The star and comet were measured while other programs kept the graphics card 64 to 77% busy. 11 of 12 runs held 60 fps. One star run on Low had 4 late frames, up to 50 ms, and its two repeats had none. This was not repeated on an idle card.
- **Tilted route map:** the four places are small models on a ring on the centre screen ([through a jump](evidence/starsector/route-map/jump-close-up.mp4), [phone](evidence/starsector/route-map/phone.jpg)). The owner approved the mock-up first. 551 tests passed plus the known misses, and it held 60 fps on Standard with music and Low without. `verify-starsector-cockpit.ts` was not run.
- **No star bursts on drops:** drops no longer change the stars, debris or speed, because the owner found the bursts annoying. The owner has not yet confirmed it with the song that showed them.
- **Sharp arrival:** the destination shows after about 0.3 s ([four jumps](evidence/starsector/jump/jumps.mp4), filmed with the destination colours that were removed on 2026-12-28). One of three Low runs had two single 33 ms frames while other work used the graphics card.
- **Drop light and bass strikes:** any drop flashes light through the canopy. Bass hits bring lightning at Aurelia, flashes in Vesper's clouds, arcs between Glacialis's crystals and flares around The Abyss ([drop](evidence/starsector/bass-drop/drop.mp4), [bass](evidence/starsector/bass-drop/bass.mp4)). It held 60 fps in all four places on Standard and Low.
- **"by jonee" removed** from the route map at the owner's request. Done.
- **All of them:** typecheck, lint and build passed, and the structure check passed all five rules where it was run. Not checked: real songs, a normal browser window, real phones and other graphics cards.

### Cockpit hull from Blender (SC01): OWNER APPROVED (2026-12-14)

[Console before and after](evidence/starsector/sc01/console-before-after-1920.jpg) · [Playing](evidence/starsector/sc01/after-playing-1920x1080.jpg) · [Blender report](evidence/starsector/sc01/blender-report.json)

`scripts/starsector-cockpit.py` builds the hull with chamfers, bolts and baked shading. `cockpit.glb` is 262,060 bytes with 13,438 triangles. Lights, meters, screens and glass stay in code. Phones held upright keep the code version and never load the file, and so does a failed download. More surface detail (seams, vents, binnacle bolts, sill hatch) would be a new task and is not approved. GPU frame time was not verified.

### Flight and jump rules still in force (2026-12-13)

- **Jumps:** need a drop with FIELD at 80% or more, at the drop or within 3 s after it. Only a build-up charges the drive, to at most 90%. The owner chose both rules.
- **Trails:** surge when FIELD stays above 60% for 2 s and release below 50%, so brief spikes no longer trigger them.
- **Tunnel and route:** the tunnel lasts 2 to 4 s, followed by 20 s of scenery. The route moves on after 90 s.
- **3D cockpit:** beveled metal, instrument glass and meters ([before and after](evidence/starsector/cockpit/comparison.jpg)). This version was marked as awaiting review and sits above the full approval in the old log. The owner later approved the hull that replaced its unlit parts.
- **Known limit:** a drop in roughly the first 20 s of a song, or straight out of near-silence early on, can take 4 to 5 s to bring FIELD to 80% and then does not jump.

## Redline

### Changes of 2026-12-24: APPROVED BY OWNER 2027-01-01

- **Dusk in long songs:** the sun starts to sink after 45 s of music and sits on the horizon at four minutes, with stars and headlights ([four regions](evidence/redline/dusk/regions.jpg), [portrait](evidence/redline/dusk/portrait.jpg)). More than 2.5 s of silence, a pause or a new source brings the sunset back over about 15 s. In a mix without gaps, dusk holds until seven minutes, then lifts over the next two. 544 tests passed plus the known misses. It held 60 fps on Standard. The test skipped the song clock ahead, so no full-length song was played.
- **Fuller mountain pass:** mixed trees in groves, shrubs, boulders and logs ([before and after](evidence/redline/forest/before-after.jpg)). Landmarks total 113,023 triangles on Standard and 96,167 on Low. It held 60 fps on both, measured just before the shrubs were thinned.
- **The car feels the kicks:** a kick pushes the body down about 5 cm, and strong kicks fire the exhausts, at most one burst every 0.3 s ([pictures](evidence/redline/kick/kick.jpg)). A generated 120 bpm beat gave one burst per kick at 60 fps.
- **Black sides fixed:** the left and right sides no longer go black at speed ([before and after](evidence/redline/black-sides/before-after.jpg)). The fix is in `src/engine/multisample.ts`. It held on Standard, Low, portrait and after a resize. One Standard run had a single 33 ms frame.
- **All four:** typecheck, lint and build passed. Dropout checks were clean for the dusk, forest and black-sides changes. None is recorded for the kicks. Not checked: real songs, phones, other graphics cards and a normal browser window.

### The drive (RL01 to RL07): OWNER APPROVED (2026-12-15)

[Cruise](evidence/redline/rl07/cruise.jpg) · [At speed](evidence/redline/rl07/fast.jpg) · [Lake](evidence/redline/rl07/atmosphere/lake.jpg) · [Canyon](evidence/redline/rl07/atmosphere/canyon.jpg) · [Pass](evidence/redline/rl07/atmosphere/pass.jpg)

The owner approved the final review with real music. That closed the earlier review requests up to RL07. A 5 km loop runs through plains, canyon, lake and mountain pass, from 55 to 155 km/h. Bass grows the 3D sun by at most 15% without a flash. A drop starts turbo and light trails, which fade after 12 s while the car stays fast. The number plate reads JONEE at the owner's request.

Generated 45-second song in headless Brave at 1440 × 810 on the GTX 1660 SUPER, before the changes above:

| Quality | Source | FPS | 95% of frames within | Longest |
| --- | --- | ---: | ---: | ---: |
| Standard | None | 60.0 | 17.0 ms | 23.0 ms |
| Standard | Generated WAV | 60.0 | 17.0 ms | 18.3 ms |
| Low | None | 60.0 | 16.8 ms | 17.2 ms |
| Low | Generated WAV | 60.0 | 17.0 ms | 20.2 ms |

- These are frame intervals. GPU time, a visible window, High quality and long turbo with real music were outside this test.
- **Unexplained:** some direct canvas reads and screenshots showed dark or incomplete frames in headless runs, and three browser sessions closed during screenshots. The final benchmark saw no errors or context loss, but took no screenshots.

## App and shared audio

### Volume and shared song: APPROVED BY OWNER 2027-01-01 (2026-12-24)

- **Volume:** for an audio file, the slider sets only what you hear. The visuals always get the level the old 50% setting gave. In Starsector, the strongest bass hit at 20% volume went from 0.43 to 1.00, and at 5% from 0.10 to 1.00. Shared tabs still follow the volume set on the site.
- **Shared song:** the audio engine follows loud sections, build-ups and drops all the time, so a landscape opened during a song starts from that. After a switch from Bloom to Starsector at about 9 s, Starsector knew 9.5 s of the song, against 0.4 s before. A pause, a jump within the song or a new source still starts again.
- Typecheck, lint and build passed, with 575 tests passing plus the known misses. `verify-file-player.ts` and the Starsector structure check passed. The audio lab's long measurement runs were not repeated, because its script stops early. Not checked: real songs, shared tabs, phones and a normal browser window. **Next:** the owner moves the volume during a song and switches landscapes in a loud section.

### Bass hits no longer missed: APPROVED BY OWNER 2027-01-01 (2026-12-24)

The shared detector skipped 21 of 120 kicks across six generated beats. With the fix it caught all 120, and other low hits fell from 174 to 81. A bass peak now has to reach 20% of the strongest one in the last second, so very soft bass right after a loud hit is ignored. 534 tests passed plus the known misses. All landscapes of that day ran at 60 fps with a house beat. Real songs and shared tabs are untested. Landscapes may feel busier, because their strengths were tuned while some hits were missing.

### Single-frame dropouts fixed: APPROVED BY OWNER 2027-01-01 (2026-12-24)

Whole meshes could vanish for a frame in every landscape except Starsector. Antialiasing now happens in our own buffer (`src/engine/multisample.ts`). There were no dropouts in about 300 frames for each of the seven landscapes of that day, on Standard and Low. The previous build had 128 in Bloom and 36 in Redline. GPU time and memory were not measured. **Next:** the owner's look at the landscapes in a normal browser.

### Song structure (2026-12-13)

One shared reading of loud sections, build-ups and drops is in `src/audio/music/structure.ts`.

- **Real songs: OWNER REVIEWED, no tuning needed.** The owner played three tracks in Starsector and reported no false drops. Missed drops were not reported on.
- **Brief silence: OWNER REVIEWED.** Silence under 1.5 s pauses the reading instead of restarting it. The owner said the brief peaks are gone. A drop after a pause was not separately reported.
- **False build at the start of a song: fixed.** All levels settle quickly in the first second.
- **Known limit:** the reading needs about eight seconds of audible music to warm up. Silence of 1.5 s or more starts it again.

### Controls, UI01 to UI12: APPROVED BY OWNER 2027-01-01 (2026-12-17)

What is in the app now. Checks were made with generated or mocked audio, and each step passed typecheck, lint, build and tests with the two known voice misses.

- **UI01 and UI02:** controls and pointer fade after 3 s without input while music plays, and come back on any input. Old error notices no longer return after a pause.
- **UI03:** High is labelled "High (Nocturne only)", and other landscapes say they use Standard.
- **UI04, UI11 and UI12:** picture cards choose the landscape, with ‹ ›, the arrow keys and number keys beside them. Keys 1 to 8 now cover all landscapes.
- **UI05:** the file player shows time and a position bar. Space plays and pauses.
- **UI06 and UI08:** a shorter Options panel with a foldable "how it reacts" list, placed beside the controls on short screens.
- **UI07 and UI09:** a quiet one-word status, with full messages for problems and a button to close them.
- **UI10:** control colours per landscape. Text keeps at least 4.5 : 1 contrast.
- **Fullscreen (2026-12-16):** a button and the F key. iPhone Safari does not offer it, so the button is hidden there. No review status is recorded.
- **Known limit:** with very large text on a tall phone, Options still takes the top of the screen.
- **Owner checks left:** real tab sharing, touch dragging, a real phone held sideways, keys in real fullscreen and a screen reader.

### Sharing, recovery and accessibility, APP01 to APP04 (2026-11-26)

APP01 to APP03 are **owner approved**. They cover audio health messages, safe source switching, loading landscapes on demand and recovering lost graphics. **APP04's automated checks passed in headless Brave, and its manual checklist is still open.** Nothing on this list has a recorded result:

- Chrome or Edge in a normal window: share a tab, hear it, stop sharing, switch away for 30 s and come back
- Firefox and Safari: play a file, then try to share. The sharing message there may be misleading
- Android and iPhone or iPad: play a file, use the controls by touch
- A screen reader (Orca), a slow network and a real graphics reset

APP05, a documentation and release pass, was paused by the owner before it started.

### Voice estimate in the audio lab, VC01 and VC01b: APPROVED BY OWNER 2027-01-01 (2026-12-14)

`src/audio/music/voice.ts` estimates whether someone is singing, plus a melody level and pitch, from the spectrum the app already computes. It is only in the audio lab (`/audio-lab.html`). No landscape uses it. Nothing is recorded or exported. VC01b followed the owner's test with a trap song, where agitated parts barely registered. It looks for the voice only between 250 Hz and 5 kHz, so 808s and bass no longer take over the pitch, and it handles fast rap better.

Targets were set before measuring. Tests run at 48 kHz/2048 and the browser at 96 kHz/4096:

| Fixture | VC01 | VC01b (tests / browser) | Target | Status |
| --- | --- | --- | --- | --- |
| rap over 808 | 0.00 | 0.34 / 0.32 | ≥ 0.4 | **known miss (VC01b)**, `todo` |
| sung over band | 0.20 | 0.43 / 0.39 | ≥ 0.45 | **known miss (VC01)**, `todo` |
| trap beat alone | 0.00 | 0.04 / 0.04 | ≤ 0.2 | pass |
| solo sung | 0.66 | 0.73 / 0.66 | ≥ 0.6 | pass |
| pad | 0.07 | 0.20 / 0.19 | ≤ 0.2, p90 ≤ 0.35 | **regression**, passes at the limit (p90 0.346) |
| drums | 0.00 | 0.01 | ≤ 0.2 | pass |
| piano | 0.03 | 0.04 | ≤ 0.2 | pass |
| saw lead | 0.06 | 0.06 | not asserted | unchanged |

**The two known misses** are kept as `todo` tests in `tests/voiceDetector.test.ts`, not tuned away:

- **VC01, sung over a mono band bed:** reaches 0.43 against ≥ 0.45. In VC01 the low phrases (110 to 165 Hz, under the pad and bass) lost the pitch track.
- **VC01b, rap over the trap beat:** reaches 0.34 against ≥ 0.4. A loud 808 and hi-hats cover the voice.
- **Also known:** the pad's detuned beating now reads as syllable rhythm. A rhythmic synth in the owner's song read as voice, 0.4 to 0.7, and has no generated fixture. Shared tab audio arrived as mono for the owner, so the centre cue only helps local stereo files.

**Checks:** typecheck, lint and build passed, 494 tests passed plus the 2 `todo` misses, and `verify-voice-lab.ts` passed with 8 fixtures. On the same trap song the owner said "it captures the singing much better now".

A singing character or scene is not approved.

## Checks and scripts that are known to fail

As recorded when each was last run, on the date shown.

- **`npm test`:** VC01 and VC01b above are expected misses, marked `todo`.
- **`verify-audio-lab.ts`:** stops on a typing error inside the script, line 130 (2026-12-27).
- **`verify-app01.ts`, `verify-app02.ts` and `verify-app04.ts`:** stopped on mocked capture or script errors (2026-12-17).
- **Older Bloom scripts:** `verify-bloom-br1.ts`, `verify-bloom-br7.ts`, `verify-bloom-bl02.ts` and `verify-bloom-reflection-cleanup.ts` failed, and no older Bloom check passed (2026-12-17). `assess-bloom-water.ts` cannot load, because it imports code that was removed. The newer song-shape and level-bar checks passed on 2026-12-24.
- **Build warnings:** the large bundle warning and the Three.js Clock warning appear throughout and were left as they are.
