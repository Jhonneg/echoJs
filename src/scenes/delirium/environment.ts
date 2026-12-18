import { BufferAttribute, BufferGeometry } from 'three'

// Contours are measured from the top left of Neon Shores. Z increases toward
// the viewer. Keep the city on the same waterline across all camera crops.
export const width = 1672
export const height = 941
export const sea = 617

export function framing(aspect: number) {
  const span = Math.max(.35, Math.min(1, aspect / (width / height)))
  const rise = Math.max(.81, Math.min(1, width / height / aspect))
  return { span, rise, left: (1 - span) * .935, bottom: (1 - rise) * (height - sea) / height }
}

type Profile = readonly [x: number, top: number, bottom?: number, paintedEdge?: number][]
type Depth = (x: number, y: number, fraction: number) => number

// Connect successive cross sections. The third attribute measures distance
// from each edge so the materials can soften a crest or feather into haze.
function strip(profile: Profile, depth: Depth, floor = sea, rows = 1) {
  const positions: number[] = [], edges: number[] = [], indices: number[] = []
  for (const [column, [x, top, bottom = floor, paintedEdge = bottom]] of profile.entries()) {
    for (let row = 0; row <= rows; row++) {
      const t = row / rows
      const y = top + (bottom - top) * t
      const i = positions.length / 3
      positions.push(x, height - y, depth(x, y, t))
      edges.push(y - top, paintedEdge - y)
      if (column && row) {
        const left = i - rows - 1
        indices.push(left - 1, left, i, left - 1, i, i - 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('edges', new BufferAttribute(new Float32Array(edges), 2))
  geometry.setIndex(indices)
  return geometry
}

const skyline: Profile = [
  [0,487],[39,472],[81,476],[121,462],[160,450],[228,468],[276,489],[298,489],[343,518],
  [379,512],[419,521],[469,503],[501,498],[538,509],[570,529],[634,550],[668,548],[718,566],
  [782,556],[812,550],[859,563],[925,577],[960,572],[1016,583],[1091,571],[1149,596],
  [1218,589],[1292,604],[1342,601],[1423,610],[1520,598],[1672,604],
]

// Small deterministic outcrops keep long slopes from looking like straight lines.
function ridge(profile: Profile, z: number) {
  const points: [number, number][] = []
  for (let i = 1; i < profile.length; i++) {
    const [x0, y0] = profile[i - 1]
    const [x1, y1] = profile[i]
    const count = Math.ceil((x1 - x0) / 3)
    for (let j = 0; j < count; j++) {
      const t = j / count, x = x0 + (x1 - x0) * t
      const rock = 1.3 * Math.sin(.18 * x) + .64 * Math.sin(.47 * x + z) + .4 * Math.sin(1.76 * x)
      points.push([x, y0 + (y1 - y0) * t + rock * Math.sin(Math.PI * t)])
    }
  }
  const [x, y] = profile[profile.length - 1]
  points.push([x, y])
  return strip(points, (x, _, t) => z + t * (1.5 + .45 * Math.sin(x * .04)), sea + 1, 4)
}

// The inner line of foam divides the open water and wet sand.
const beach: Profile = [
  [0,936],[120,928],[242,911],[381,884],[515,862],[635,841],[770,813],[910,791],
  [1036,768],[1162,748],[1272,729],[1360,715],[1426,698],[1470,684],[1510,672],[1672,662],
]

export function environmentGeometry() {
  return {
    sky: strip([[0,0],[width,0]], () => -26, height),
    clouds: strip(skyline.map(([x, y]) => [x, 180, sea, y]), () => -22),
    farRange: ridge(skyline, -18),
    nearRange: ridge([
      [0,505],[73,478],[103,479],[159,451],[190,461],[226,469],[296,492],[370,546],
      [434,523],[473,504],[501,498],[537,509],[576,532],[653,566],[749,598],[789,591],
      [853,607],[924,610],[1016,584],[1091,572],[1122,582],[1151,598],[1257,617],
    ], -14),
    islands: ridge([
      [0,565],[87,548],[132,561],[246,599],[310,611],[484,590],[587,615],[652,609],
      [732,597],[799,617],[858,617],[921,601],[962,584],[1034,609],[1069,617],
    ], -10),
    harbour: strip([[0,272],[width,272]], () => -6, sea),
    water: strip(beach.map(([x, y]) => [x, sea, y]), (_, y) => -4 + (y - sea) * .035, height, 14),
    sand: strip(beach, (_, y) => -3.9 + (y - sea) * .035, height, 8),
    headland: strip([
      [1142,655,657],[1191,647,659],[1234,640,661],[1266,647,662],[1300,625,664],
      [1351,632,664],[1395,596,665],[1427,589,666],[1456,570,666],[1490,570,666],
      [1509,567,667],[1516,558,667],[1551,535,668],[1584,531,669],[1596,531,669],[1626,509,670],[1672,488,670],
    ], (x, _, t) => .5 + (x - 1142) * .004 + t * 1.25, 670, 5),
    distantPalm: strip([[1360,426,549],[1450,426,551],[1494,426,577],[1525,526,568]], () => 3.5),
    tallPalm: strip([
      [1232,320,408],[1280,281,452],[1350,222,430],[1410,212,430],[1485,212,411],
      [1548,244,481],[1560,308,502],[1580,460,539],[1610,507,525],
    ], (_x, _y, t) => 5.4 - t * .8, 540, 6),
  }
}
