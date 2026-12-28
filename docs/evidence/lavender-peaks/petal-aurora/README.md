# Lavender Peaks: the field becomes the aurora

Concept for review, made in Blender 5.3.0 on 2026-12-27. The app is unchanged.

[Clip, 14 s with sound](clip.mp4) · [Calm](calm.jpg) · [The petals in flight](flight.jpg) · [The aurora](aurora.jpg) · [Through the clip](moments.jpg)

| Time | What happens |
| --- | --- |
| 0–1.6 s | Calm. Clouds hide the moon and the lavender is dim. |
| 1.6–6 s | Build-up. Light spreads through the lavender from the viewer's feet up the slope. The stems lean back and loose petals lift off. |
| 6 s | Drop. A gust bends the field over and tears petals loose. The clouds part. |
| 6–9 s | The petals cross the valley as a river, climb around the moon and reach the sky. |
| 9–11 s | Each petal climbs a ray of light, and the aurora opens along the river's path. It brightens on the beat. |
| 11–14 s | The aurora dims and some petals drift back over the field. |

The mountains, firs, moon, stars and fireflies come from [Enchanted Lavender](../windflower-ridge/enchanted/enchanted-lavender.png), and the flowers from the app's own plant data. The sky is repainted without its old aurora and with wider gaps in the clouds. The timing is set by hand to a generated track. It does not listen to music yet.

All 336 frames rendered. In a flash estimate, at most 6.8% of a 10° view changed brightness more than three times in a second, against a limit of 25%. Saturated red, live performance and real music are untested.

Source: [scene.py](source/scene.py) builds and poses the scene, [stills.py](source/stills.py) and [clip.py](source/clip.py) render it, and [music.py](source/music.py) makes the track.

Rendering this clip again needs two things deleted with the night scene on 2026-12-28: `scripts/lavender-enchanted.py` and `public/models/windflower/`. Both are in Git at `f68263b`.
