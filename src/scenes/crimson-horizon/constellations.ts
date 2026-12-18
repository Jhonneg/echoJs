// Unit sky rays and relative brightness. Each path takes four low hits.
// Keep the middle star near the horizontal centre of its group for portrait framing.
type Star = [x: number, y: number, light: number]
type Link = [number, number]
type Figure = { stars: [Star, Star, Star, Star, Star]; lines: [Link, Link, Link, Link] }

export const CONSTELLATIONS: Figure[] = [
  // A sweep rising from the left ridge, curling back at its tip.
  { stars: [[-.436,.181,.43], [-.364,.202,.68], [-.303,.241,1], [-.268,.291,.51], [-.277,.31,.32]],
    lines: [[0,1], [1,2], [2,3], [3,4]] },
  // A small fork suspended high to the right of the eclipse.
  { stars: [[.119,.238,.46], [.106,.271,.72], [.067,.29,1], [.041,.282,.41], [.07,.31,.55]],
    lines: [[0,1], [1,2], [2,3], [2,4]] },
  // Two wings with a bright low pivot.
  { stars: [[.244,.266,.51], [.281,.214,.65], [.344,.187,1], [.389,.197,.4], [.447,.239,.82]],
    lines: [[0,1], [1,2], [2,3], [3,4]] },
  // A crooked spear falling towards the pass.
  { stars: [[-.164,.304,.56], [-.117,.283,.38], [-.086,.245,.83], [-.088,.223,1], [-.052,.212,.46]],
    lines: [[0,1], [1,2], [2,3], [3,4]] },
]

export const LINES_PER_FIGURE = CONSTELLATIONS[0].lines.length
export const STARS_PER_FIGURE = CONSTELLATIONS[0].stars.length

export function packConstellations() {
  // Star w is the beat it first lights up. The starting star leads the stroke.
  const stars = CONSTELLATIONS.flatMap(({ stars, lines }) =>
    stars.flatMap(([x,y,light], i) => [x,y,light,lines.findIndex(([,end]) => end === i) + 1]))
  const lines = CONSTELLATIONS.flatMap(figure => figure.lines.flatMap(([a, b]) => [
    figure.stars[a][0], figure.stars[a][1], figure.stars[b][0], figure.stars[b][1],
  ]))
  return {
    stars: new Float32Array(stars), lines: new Float32Array(lines),
    starCount: stars.length / 4, lineCount: lines.length / 4,
  }
}
