// Fat rounded capitals drawn as single strokes, so the broadcasts look the same on every
// machine whatever fonts it has. Each letter fills a box 1 high; numbers are its width.
type Letter = [width: number, path: string]
const letters: Record<string, Letter> = {
  A: [.8, 'M0 1L.4 0L.8 1M.16 .66H.64'], B: [.7, 'M0 0V1H.42Q.7 1 .7 .74Q.7 .5 .42 .48H0M.38 .48Q.63 .46 .63 .24Q.63 0 .38 0H0'],
  C: [.72, 'M.72 .2Q.6 0 .38 0Q0 0 0 .5Q0 1 .38 1Q.6 1 .72 .8'], D: [.74, 'M0 0V1H.3Q.74 1 .74 .5Q.74 0 .3 0Z'],
  E: [.6, 'M.6 0H0V1H.6M0 .5H.5'], F: [.58, 'M.58 0H0V1M0 .5H.48'], G: [.76, 'M.74 .2Q.62 0 .38 0Q0 0 0 .5Q0 1 .38 1Q.76 1 .76 .56H.44'],
  H: [.7, 'M0 0V1M.7 0V1M0 .5H.7'], I: [.001, 'M0 0V1'], L: [.56, 'M0 0V1H.56'], N: [.72, 'M0 1V0L.72 1V0'],
  O: [.8, 'M.4 0Q0 0 0 .5Q0 1 .4 1Q.8 1 .8 .5Q.8 0 .4 0Z'], R: [.68, 'M0 1V0H.38Q.66 0 .66 .27Q.66 .54 .38 .54H0M.36 .54L.68 1'],
  S: [.64, 'M.62 .16Q.5 0 .32 0Q.02 0 .02 .26Q.02 .46 .32 .5Q.64 .54 .64 .75Q.64 1 .32 1Q.1 1 0 .82'], T: [.7, 'M0 0H.7M.35 0V1'],
  U: [.72, 'M0 0V.62Q0 1 .36 1Q.72 1 .72 .62V0'], W: [1, 'M0 0L.24 1L.5 .25L.76 1L1 0'], Y: [.7, 'M0 0L.35 .5L.7 0M.35 .5V1'],
  9: [.62, 'M.62 .34Q.62 0 .31 0Q0 0 0 .3Q0 .58 .31 .58Q.62 .58 .62 .34Q.62 1 .12 1'], '!': [.001, 'M0 0V.62M0 .99V1'], '?': [.56, 'M0 .22Q.04 0 .28 0Q.56 0 .56 .25Q.56 .46 .28 .5V.66M.28 .99V1'], ' ': [.3, ''],
}

export function letterPath(text: string, x: number, y: number, height: number, gap: number): { path: Path2D, width: number } {
  const path = new Path2D()
  let across = x
  for (const c of text) {
    const [width, drawing] = letters[c]
    path.addPath(new Path2D(drawing), new DOMMatrix([height, 0, 0, height, across, y]))
    across += width * height + gap
  }
  return { path, width: across - x - gap }
}
