import type { SceneId } from '../scenes/scene'

// UI06: how each landscape reacts, as short "trigger → effect" pairs for the Options panel.
// Wording approved by the owner on 2026-12-17; it replaces the earlier help paragraphs.
export const sceneHelp: Record<SceneId, readonly (readonly [trigger: string, effect: string])[]> = {
  bloom: [
    ['Music playing', 'The monolith floats, then settles when the music stops'],
    ['Bass', 'Aurora light fills the sky'],
    ['Mids', 'Light runs down the mountains'],
    ['High mids', 'The stone’s seam brightens'],
    ['Low hits', 'The lake ripples'],
    ['Build-up', 'The aurora quickens and stretches, the sky darkens and the mist lifts'],
    ['Drop', 'An aurora storm over the land and the lake'],
    ['Mouse', 'Shifts the view slightly'],
  ],
  'lavender-peaks': [
    ['Mids', 'The lavender sways and the mist lifts'],
    ['Bass', 'The ridges and petals glow in time with the Crimson and Redline suns'],
    ['Treble', 'Fireflies rise'],
    ['Build-up', 'The clouds glow'],
    ['Drop', 'The clouds part to reveal the moon and aurora, and a wave of moonlight crosses the snow, mist and flowers'],
    ['Always', 'Thin clouds cross the moon and silver wisps drift around its rim'],
    ['Mouse', 'Shifts your view'],
  ],
  'crimson-horizon': [
    ['Always', 'Steady travel and a hovering sun, even in silence'],
    ['Low hits', 'The eclipsed sun pulses and the stars trace one constellation at a time'],
    ['Low mids', 'The contours light up'],
    ['High mids', 'Brief streaks'],
    ['Treble', 'Embers rise over the valley and fade'],
    ['Build-up', 'Plasma curls inward'],
    ['Drop', 'The sun ignites, the sky turns crimson and light sweeps across the ridges and valley floor'],
    ['Mouse', 'Look around'],
  ],
  starsector: [
    ['Fast rhythms', 'Debris and star trails rush past between jumps'],
    ['FIELD rising', 'Trails speed up and multiply, surging after 2 s above 60% and easing below 50%'],
    ['Build-up', 'Charges the drive'],
    ['Drop with FIELD at 80% or more', 'A short jump between Aurelia, Vesper, Glacialis and The Abyss'],
    ['Highs', 'Comet tails light up'],
    ['Bass', 'Heats the black hole’s disc'],
    ['Mouse', 'Look around'],
  ],
  nocturne: [
    ['Bass', 'Magenta fixtures; bass hits sweep outward along the railway'],
    ['Mids', 'Cyan windows'],
    ['High mids', 'The left cyan panel'],
    ['Treble', 'Violet accents'],
    ['Low hits', 'Light across the bridge'],
    ['Overall level', 'The distant gate and haze'],
    ['Build-up', 'The street lights toward you and the towers’ shafts charge'],
    ['Drop', 'Amber light runs back and an express train comes when the track is free'],
    ['Drop or steady groove', 'The towers’ outlines light and send light between them'],
    ['Over a section', 'The towers fill with light; breakdowns darken the upper floors first'],
  ],
  delirium: [
    ['Preview', 'The bay stays still while your music plays'],
  ],
  redline: [
    ['Sub-bass', 'The horizon lights up'],
    ['Bass hits', 'The sun expands'],
    ['Low mids', 'Light sweeps across grass and mountains'],
    ['Mid hits', 'The road edges light'],
    ['Upper mids', 'Turbine blades and reflectors light'],
    ['Treble', 'Sparkles on grass and water'],
    ['Drop', 'Turbo and taillight trails, fading after 12 s while the car stays fast'],
    ['Mouse', 'Look around the car'],
  ],
}
