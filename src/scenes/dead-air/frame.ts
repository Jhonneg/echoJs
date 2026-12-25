// The viewer looks into the room through a window fixed at the front of the television, so when
// the eye moves the set stays put while near things slide one way and far things the other.
// Metres, Y up, the room stretching away along -Z. Shared with scripts/dead-air-room.py.
export interface Pane { left: number, right: number, bottom: number, top: number }

export const eyeRest = { x: 0, y: 1.1, z: 4.2 } as const
export const sideEye = .36   // how far left and right of the middle the two extra renders were made
export const screenArea = { width: .88, height: .66, middle: .95 } as const

// The windows that were rendered. What is shown always stays inside them.
const pane = (bottom: number, top: number, aspect: number): Pane => {
  const half = (top - bottom) * aspect / 2
  return { left: -half, right: half, bottom, top }
}
export const rendered = { wide: pane(-.5, 1.7, 2.4), tall: pane(-1.02, 2.02, .56) } as const
export type Shape = keyof typeof rendered

export const shapeFor = (aspect: number): Shape => aspect < .85 ? 'tall' : 'wide'

// The part of the rendered window that fills a screen of this shape.
export function paneFor(aspect: number): Pane {
  if (shapeFor(aspect) === 'tall') {
    const height = Math.min(2.86, 1.56 / aspect), middle = .5 + (2.86 - height) * .14
    return pane(middle - height / 2, middle + height / 2, aspect)
  }
  const height = Math.min(2.02, 4.96 / aspect), middle = .61 + (2.02 - height) * .3
  return pane(middle - height / 2, middle + height / 2, aspect)
}

export interface Eye { x: number, y: number, z: number }

// A slow drift like someone shifting in a chair, plus the mouse. It never leaves the space
// between the side renders.
export function moveEye(eye: Eye, aim: { x: number, y: number }, time: number, delta: number, aspect: number, still: boolean) {
  if (still) return Object.assign(eye, eyeRest)
  const reach = shapeFor(aspect) === 'tall' ? .45 : 1, ease = 1 - Math.exp(-Math.min(delta, .1) * 2.4)
  const x = reach * (.085 * Math.sin(time * .23) + .025 * Math.sin(time * .41 + 1) + .2 * aim.x)
  const y = eyeRest.y + reach * (.018 * Math.sin(time * .31 + 2) + .06 * aim.y)
  const z = eyeRest.z - .1 * (.5 - .5 * Math.cos(time * .17))
  eye.x += (x - eye.x) * ease
  eye.y += (y - eye.y) * ease
  eye.z += (z - eye.z) * ease
  return eye
}

// Where the glass sits on the page, as fractions from the top left.
export function screenBox(aspect: number) {
  const p = paneFor(aspect), w = p.right - p.left, h = p.top - p.bottom
  return { left: (-screenArea.width / 2 - p.left) / w, top: (p.top - screenArea.middle - screenArea.height / 2) / h, width: screenArea.width / w, height: screenArea.height / h }
}
