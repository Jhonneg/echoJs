# Lavender Peaks by day: the Sunlit Pass mix

Concept made in Blender 5.3.0 on 2026-12-27. The owner approved it, and it has been live in the app since 2026-12-28.

[Calm](calm.jpg) · [The petals as an aurora](aurora.jpg) · [Six moments of the live version](live/moments.jpg)

These replace the [first daytime stills](../pale-peaks/README.md), whose rounded hills the owner rejected. They mix the three concept pictures in `references/lavender-peaks`:

- **Sunlit Pass:** the rocky snow mountain on the right, its wooded ridges and the sunbeams.
- **Sea of Clouds:** cloud fills the valley where the hills were.
- **Windflower Ridge:** the pink cloud streaks and the large, detailed lavender close to the viewer.

The colours are paler than in those pictures, because the landscape stays pale the whole time.

In the second still the petals leave the lavender, stream left over the clouds, climb the mountain's ridge and curl off the summit into a hanging curtain above the sun.

Both stills are 1920 × 1080 EEVEE renders. The six moments are held poses in the running app, without music.

Source: [build.py](source/build.py) builds and renders the scene. Shared positions are in [layout.py](source/layout.py), and each part has its own file. `clip.py`, `timeline.py`, `music.py` and `finish.py` belong to a 20-second clip. The owner stopped it before its final version was finished, so none is kept here. The live version's timing follows `timeline.py`, and `scripts/lavender-day-backdrop.py` and `scripts/lavender-day-meadow.py` export its pictures and plants from this scene. The scene uses helpers from [the first daytime stills](../pale-peaks/source/pale.py) and [the first concept](../petal-aurora/source/scene.py).
