# Roadmap

One task at a time. Present a short plan and wait for the owner's approval before starting. Status and evidence live in [PROGRESS.md](PROGRESS.md), and reasons in [DECISIONS.md](DECISIONS.md). If a required check cannot run, say so and do not call the task done.

**No task is approved right now.** The next proposal is Starsector, below.

## Starsector — Inside the Places

**The three stills are ready and await owner review (2026-12-28).** The plan was saved on 2026-12-27, and the owner started it on 2026-12-28. The stills use the app's own graphics on a development page. Today's Starsector is unchanged.

1. [Aurelia from outside](evidence/starsector/inside/aurelia-outside.jpg), with a lower dashboard, no floating flight readouts and the bobblehead.
2. [Aurelia from inside the rings](evidence/starsector/inside/aurelia-inside.jpg).
3. [The Abyss from inside](evidence/starsector/inside/abyss-inside.jpg).

No later step is approved. The owner also has to decide whether to keep the bobblehead.

**Idea:** calm music keeps today's views from outside. A jump comes out inside the next place, and the ship stays there while the song is loud. When it settles, the ship drifts back out. A long loud section without a drop also enters the current place, so songs that never jump get there too.

**Why:** the four places look good but stay outside the window, so a chorus plays over the same view as a verse. Songs without a sharp drop in a very loud section never jump. The dashboard fills nearly a third of the screen.

| Place | Inside |
|---|---|
| Aurelia | Skimming just above the rings, ice and rock streaming below, the planet filling half the sky |
| Vesper | A canyon of glowing clouds, new stars lighting up in its walls |
| Glacialis | In a comet's tail, between crystals the size of buildings |
| The Abyss | Low over the burning disc, the starry sky bent into a ring around the ship |

**Music:** kicks keep today's lightning, flashes, arcs and flares, but all around the ship. Snares and hats light single stars, crystals and ring fragments. A build charges the drive and closes in on the place. A drop jumps under today's rules (FIELD at 80%).

**Keep:** all four places, the cockpit, the route map, the jump and the earlier owner choices: steady forward flight without banking, no star bursts, no expanding rings. Lower the dashboard a little and cut the floating readouts.

**Open question for the owner:** an astronaut bobblehead on the dashboard that nods to the beat and is pinned back during jumps. Not decided.

Stop for owner review after each step:

- **SI01 Stills.** Aurelia from outside and inside, and The Abyss inside.
- **SI02 Clip.** One jump that comes out inside Aurelia's rings, with generated music.
- **SI03 Aurelia live.** On a development page, with today's Starsector untouched. Compare GPU time with today's on the same machine.
- **SI04 The other places,** one at a time: The Abyss, Glacialis, then Vesper. Vesper is the likeliest to be too slow, because it flies through clouds.
- **SI05 Switch over** in the app, with help text, landscape card, Low quality, portrait and reduced motion.

## Crimson Horizon — The Sun Pulls the Ground Apart

**Built and live in the app since 2026-12-27. Awaiting owner review.** The owner approved the stills, the clip and building it straight into the app. See [how it responds](MOTION.md) and the [video](evidence/crimson-horizon/ground/live/valley.mp4), which shows timing from before the ground was made to open less often.

These limits still apply to any further change:

- **Keep:** the plasma surface, the sun's pulse, veins, constellations, crimson palette, mouse movement and a straight flight at constant speed.
- **No travellers.** The owner turned down a line of small figures with lanterns walking towards the sun.
- **The sun stays one disc that transforms.** The owner turned down a moon sliding off it, because the sun looked split in two.
- **The ground stays rigid** and only breaks at big moments. The owner had earlier rippling terrain removed.
- **Breaking stays rare.** The owner found the first version opened too often.
- **The slabs must not look like asteroids,** which Starsector already has. Give them flat tops and visible gaps below.
- **Bright edges rushing past can break the flash limit.** Keep the slabs to the sides and fade their glow as they pass close.
- **Nothing in front of the sun may travel with the camera.** A ridge removed on 2026-11-27 looked stuck to the sun.

## Nocturne — Neon City

**Built and live in the app since 2026-12-27.** NC01 (still city) and NC02 (music) are accepted. NC03 (the city replaces the alley) and NC04 (the dragon's flight) are built and awaiting owner review. No further step is approved. [Video of the flight](evidence/nocturne/dragon-flight/live/dragon-flight.mp4).

A native speaker has not checked the Japanese on the signs and billboards.

## Waiting for the owner

Built, with no recorded approval. The details are in PROGRESS.md, or in its older version in Git at `4319ecb`.

- **Lavender Peaks:** the daytime landscape, live since 2026-12-28. The next look is at the glow on the mountain and in the clouds, with the owner's own music.
- **Crimson Horizon and Nocturne:** see above.
- **Bloom:** the song-shape response (BR9 and later), the seam and crystals as level bars, the bass flash, and the monolith's hover.
- **Starsector:** the 2026-12-24 passes: drop hit and bass reactions, jump colours, tilted route map, rare sights and the smaller Subspace Resonance panel.
- **Redline:** the 2026-12-24 passes: kicks felt by the car, a fuller mountain pass, dusk in long songs and the black sides fix. The landscape itself was approved on 2026-12-15.
- **Dead Air:** the Wax Museum and No Sleep TV animation. The landscape itself looked good to the owner with real music.
- **Delirium:** three still pictures of other planet surfaces (finer clouds, a gas giant, a blue gas giant). The planet in the app is approved. See the [cloud study](evidence/delirium/planet/cloud-study/README.md).
- **All landscapes:** volume no longer dims the visuals, landscapes share the song, and the fixes for missed bass hits and single-frame dropouts.
- **Interface:** UI01 to UI12, listed under Finished work.
- **VC01 and VC01b:** the singing-voice estimate in the audio lab. Two tests record its known misses. A scene that uses it is not approved.

## Unfinished work

None of this is approved to start.

- **APP04, manual checks.** Automated Chromium checks passed on 2026-11-26. The owner's checks in real browsers, on phones and with a screen reader are still open. The list is in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).
- **APP05, documentation and application acceptance.** Planned, then paused by the owner on 2026-11-26. Later documentation work covers part of it. Still open are the walkthrough of the whole app with screenshots and the final release record. So is a decision about the project skills that `AGENTS.md` names, because they are not in the repository.
- **Music Intelligence, last steps.** Every landscape now uses the newer music features. The end-to-end check (MI07) and the clean-up (MI08) never had their own review. The old audio signal is still calculated, but only the shared camera tilt and the audio lab read it, and every landscape turns that tilt off. Removing it needs its own approved task.
- **Failed downloads.** Nocturne forgets a failed model download so that Restart can try again. Lavender Peaks, Starsector, Delirium and Dead Air load files the same way without that fix, so Restart may keep failing there. Not tested.
- **`scripts/verify-audio-lab.ts`** stops early with an error inside the script.

## Future ideas

Ideas only. Each needs its own plan and approval.

- **Nightclub landscape.** See [LANDSCAPE_IDEAS.md](LANDSCAPE_IDEAS.md).
- **High quality for other landscapes.** Only Nocturne has it. Each landscape needs its own check on real hardware.
- **Delirium:** single instruments with their own response in the planet and the bay. Suggested, not approved.
- **Beyond the current app:** microphone input, a browser extension or system audio, a catalogue, accounts and sharing. See [VISION.md](VISION.md).
- **Publishing.** The site is not hosted anywhere. Hosting needs a separate plan and permission.

## Finished work

Details of removed versions, old plans and reports are in Git at `4319ecb`.

**Foundation**

- P01 to P05: app scaffold, tab capture, frequency analysis, local files, first Bloom scene and evaluation. Approved.
- G1: audio feasibility. Approved. G2, the formal go or no-go for production, was never recorded.
- M01 to M03 and M05: source controls, fullscreen, graphics quality and the full-window interface. Accepted, and since redesigned.
- M04: accessibility and release review. Done, with no recorded approval.
- Direct toolbar controls, 2026-11-23. Approved.
- APP01 to APP03: visible audio problems and recovery, safer source changes, and loading landscapes on demand. Approved.
- Music Intelligence MI01 to MI05: measured energy, onsets and context, first used in Crimson Horizon. Accepted.
- Song structure: shared detection of build-ups, drops and loud sections. The owner reviewed it with real songs.
- Tests and scripts converted to TypeScript.

**Interface, built on 2026-12-17 and awaiting owner review**

- UI01: controls hide while music plays.
- UI02: old source notices no longer come back.
- UI03: the High option says it is for Nocturne only.
- UI04: previous and next buttons, arrow keys and number keys.
- UI05: time, position bar and Space key for local files.
- UI06: shorter Options with a "how it reacts" list.
- UI07: a dot and a short word for normal states.
- UI08: Options beside the controls on short screens.
- UI09: a close button on problem messages.
- UI10: control colours for each landscape.
- UI11: landscape picture cards.
- UI12: the cards replace the landscape menu.

**Landscapes**

- Bloom: rebuilt from the Resonant Monolith reference on 2026-11-26. BR1 to BR5 approved, BR6 to BR9 committed.
- Starsector: approved on 2026-12-13, and its Blender cockpit on 2026-12-14.
- Redline: approved on 2026-12-15.
- Delirium: the planet in the water approved on 2026-12-27.
- Dead Air: chosen over Transmission and added as the eighth landscape on 2026-12-25.
- Removed or replaced: the first Bloom, Nocturne's alley, Crimson Horizon's old valley, the dawn and night versions of Lavender Peaks, and Transmission.
