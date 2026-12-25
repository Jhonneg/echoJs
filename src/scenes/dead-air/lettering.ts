// Fat rounded capitals drawn as single strokes, so the broadcasts look the same on every
// machine whatever fonts it has. Each letter fills a box 1 high; numbers are its width.
type Letter = readonly [width: number, path: string]
export const alphabet: Record<string, Letter> = {
  A: [.8, 'M0 1L.4 0L.8 1M.16 .66H.64'], B: [.7, 'M0 0V1H.42Q.7 1 .7 .74Q.7 .5 .42 .48H0M.38 .48Q.63 .46 .63 .24Q.63 0 .38 0H0'],
  C: [.72, 'M.72 .2Q.6 0 .38 0Q0 0 0 .5Q0 1 .38 1Q.6 1 .72 .8'], D: [.74, 'M0 0V1H.3Q.74 1 .74 .5Q.74 0 .3 0Z'],
  E: [.6, 'M.6 0H0V1H.6M0 .5H.5'], F: [.58, 'M.58 0H0V1M0 .5H.48'], G: [.76, 'M.74 .2Q.62 0 .38 0Q0 0 0 .5Q0 1 .38 1Q.76 1 .76 .56H.44'],
  H: [.7, 'M0 0V1M.7 0V1M0 .5H.7'], I: [.001, 'M0 0V1'], J: [.5, 'M.5 0V.7Q.5 1 .24 1Q.04 1 0 .8'], K: [.66, 'M0 0V1M.64 0L0 .56M.22 .4L.66 1'],
  L: [.56, 'M0 0V1H.56'], M: [.9, 'M0 1V0L.45 .62L.9 0V1'], N: [.72, 'M0 1V0L.72 1V0'], O: [.8, 'M.4 0Q0 0 0 .5Q0 1 .4 1Q.8 1 .8 .5Q.8 0 .4 0Z'],
  P: [.66, 'M0 1V0H.36Q.66 0 .66 .28Q.66 .56 .36 .56H0'], Q: [.8, 'M.4 0Q0 0 0 .5Q0 1 .4 1Q.8 1 .8 .5Q.8 0 .4 0ZM.5 .7L.82 1.04'],
  R: [.68, 'M0 1V0H.38Q.66 0 .66 .27Q.66 .54 .38 .54H0M.36 .54L.68 1'], S: [.64, 'M.62 .16Q.5 0 .32 0Q.02 0 .02 .26Q.02 .46 .32 .5Q.64 .54 .64 .75Q.64 1 .32 1Q.1 1 0 .82'],
  T: [.7, 'M0 0H.7M.35 0V1'], U: [.72, 'M0 0V.62Q0 1 .36 1Q.72 1 .72 .62V0'], V: [.76, 'M0 0L.38 1L.76 0'], W: [1, 'M0 0L.24 1L.5 .25L.76 1L1 0'],
  X: [.7, 'M0 0L.7 1M.7 0L0 1'], Y: [.7, 'M0 0L.35 .5L.7 0M.35 .5V1'], Z: [.66, 'M0 0H.66L0 1H.66'],
  0: [.62, 'M.31 0Q0 0 0 .5Q0 1 .31 1Q.62 1 .62 .5Q.62 0 .31 0Z'], 1: [.3, 'M0 .2L.28 0V1'], 2: [.6, 'M.02 .24Q.06 0 .3 0Q.58 0 .58 .27Q.58 .46 0 1H.6'],
  3: [.6, 'M.04 .14Q.14 0 .3 0Q.56 0 .56 .24Q.56 .48 .26 .48Q.6 .48 .6 .74Q.6 1 .3 1Q.08 1 0 .82'], 4: [.68, 'M.5 1V0L0 .7H.68'],
  5: [.6, 'M.54 0H.08L.04 .44Q.16 .36 .3 .36Q.6 .36 .6 .68Q.6 1 .28 1Q.08 1 0 .84'], 6: [.62, 'M.5 0Q0 .1 0 .68Q0 1 .31 1Q.62 1 .62 .7Q.62 .42 .32 .42Q.04 .42 0 .68'],
  7: [.6, 'M0 0H.6L.22 1'], 8: [.62, 'M.31 .47Q.04 .47 .04 .23Q.04 0 .31 0Q.58 0 .58 .23Q.58 .47 .31 .47Q0 .47 0 .74Q0 1 .31 1Q.62 1 .62 .74Q.62 .47 .31 .47Z'],
  9: [.62, 'M.62 .34Q.62 0 .31 0Q0 0 0 .3Q0 .58 .31 .58Q.62 .58 .62 .34Q.62 1 .12 1'],
  '!': [.001, 'M0 0V.62M0 .99V1'], '?': [.56, 'M0 .22Q.04 0 .28 0Q.56 0 .56 .25Q.56 .46 .28 .5V.66M.28 .99V1'], '.': [.001, 'M0 .99V1'], ',': [.08, 'M.08 .96L0 1.14'],
  '-': [.4, 'M0 .52H.4'], ':': [.001, 'M0 .28V.29M0 .8V.81'], "'": [.001, 'M0 0V.16'], ' ': [.3, ''],
}
const known = new Map<string, Path2D>()

export function letterPath(text: string, x: number, y: number, height: number, gap: number): { path: Path2D, width: number } {
  const path = new Path2D()
  let across = x
  for (const c of text) {
    const [width, drawing] = alphabet[c]
    let shape = known.get(c)
    if (!shape) known.set(c, shape = new Path2D(drawing))
    path.addPath(shape, new DOMMatrix([height, 0, 0, height, across, y]))
    across += width * height + gap
  }
  return { path, width: across - x - gap }
}
