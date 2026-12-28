# Lavender Peaks by day: the Sunlit Pass mix

Concept for review, made in Blender 5.3.0 on 2026-12-27. The app is unchanged.

[Calm](calm.jpg) · [The petals as an aurora](aurora.jpg)

These replace the [first daytime stills](../pale-peaks/README.md), whose rounded hills the owner rejected. They mix the three concept pictures in `references/lavender-peaks`:

- **Sunlit Pass:** the rocky snow mountain on the right, its wooded ridges and the sunbeams.
- **Sea of Clouds:** cloud fills the valley where the hills were.
- **Windflower Ridge:** the pink cloud streaks and the large, detailed lavender close to the viewer.

The colours are paler than in those pictures, because the landscape stays pale the whole time.

In the second still the petals leave the lavender, stream left over the clouds, climb the mountain's ridge and curl off the summit into a hanging curtain above the sun.

Both are 1920 × 1080 EEVEE renders. Motion, music response and live performance are untested. The aurora scene has about 6.5 million vertices, so the live version needs a much lighter build.

Source: [build.py](source/build.py) builds and renders the scene. Shared positions are in [layout.py](source/layout.py), and each part has its own file. It uses helpers from [the first daytime stills](../pale-peaks/source/pale.py) and [the first concept](../petal-aurora/source/scene.py).
