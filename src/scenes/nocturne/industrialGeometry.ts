import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Shape, Vector2, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// One mesh per repeated profile. Dimensions are in metres, with the wall on +X.
// The opposite facade uses the same geometry rotated half a turn around Y.
function assemble(parts: BufferGeometry[]) {
  const geometry = mergeGeometries(parts.map(part => part.index ? part.toNonIndexed() : part))
  if (!geometry) throw new Error('Incompatible Nocturne detail geometry')
  return geometry
}

function foldedSection(points: [number, number][], length: number) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)))
  return new ExtrudeGeometry(shape, {
    depth: length - .006, bevelThickness: .003, bevelSize: .002, bevelSegments: 1,
  }).translate(0, 0, -(length - .006) / 2)
}

// The front lip drops below the inclined blade. The return at the back
// blocks the line of sight between slats when viewed from down the alley.
function ventBlade() {
  return foldedSection([
    [-.105, -.058], [-.105, -.008], [.068, .053], [.068, .078],
    [.083, .078], [.083, .041], [-.089, -.02], [-.089, -.058],
  ], 1.28)
}

function shutterSlat() {
  return foldedSection([
    [.013, -.095], [-.016, -.078], [-.04, -.047], [-.04, .048],
    [-.012, .08], [.013, .089], [.013, .069], [-.02, .04],
    [-.02, -.04], [.013, -.074],
  ], 1.62)
}

function panelCase() {
  const parts: BufferGeometry[] = [new RoundedBoxGeometry(.43, 3.3, 1.25, 2, .07)]
  // Raised bezel, recessed diffuser and finned sides. The luminous face is
  // a separate instance so the original audio-controlled surface stays intact.
  for (const side of [-1, 1]) {
    parts.push(new RoundedBoxGeometry(.09, 3.05, .055, 1, .014).translate(-.23, 0, side * .535))
    parts.push(new RoundedBoxGeometry(.09, .075, 1.12, 1, .016).translate(-.23, side * 1.52, 0))
    for (let i = 0; i < 4; i++) {
      parts.push(new BoxGeometry(.031, 2.83, .045).translate(-.115 + i * .072, 0, side * .64))
    }
    for (const end of [-1, 1]) {
      parts.push(new CylinderGeometry(.037, .037, .028, 6).rotateX(Math.PI / 2)
        .translate(-.07, end * 1.51, side * .634))
    }
  }
  return assemble(parts)
}

function ventCase() {
  const parts: BufferGeometry[] = [new RoundedBoxGeometry(.35, 1.3, 1.5, 2, .055)]
  for (const side of [-1, 1]) {
    // Side cheeks enclose the ends of the blades inside the rim.
    parts.push(new RoundedBoxGeometry(.218, 1.19, .047, 1, .012)
      .translate(-.26, 0, side * .655))
    // The folded seam on the side of the casing is prominent at grazing angles.
    parts.push(new RoundedBoxGeometry(.045, 1.24, .068, 1, .012).translate(-.105, 0, side * .75))
    for (const y of [-.51, 0, .51]) {
      parts.push(new CylinderGeometry(.033, .033, .025, 6).rotateX(Math.PI / 2)
        .translate(-.105, y, side * .792))
    }
  }
  return assemble(parts)
}

function downpipe() {
  const parts: BufferGeometry[] = [new CylinderGeometry(.09, .09, 8, 20)]
  // Turned collars have two flanges and a narrower groove for the seal.
  const profile = [
    [.088, -.122], [.103, -.113], [.106, -.07], [.135, -.06], [.142, -.05],
    [.142, -.019], [.119, -.012], [.119, .012], [.142, .019], [.142, .05],
    [.135, .06], [.106, .07], [.103, .113], [.088, .122],
  ].map(([radius, height]) => new Vector2(radius, height))
  for (const y of [.8, 3.5, 6.5]) {
    parts.push(new LatheGeometry(profile, 20).translate(0, y - 4, 0))
    for (const side of [-1, 1]) {
      parts.push(new BoxGeometry(.115, .11, .06).translate(-.124, y - 4, side * .055))
      parts.push(new CylinderGeometry(.029, .029, .2, 6).rotateX(Math.PI / 2).translate(-.143, y - 4, 0))
    }
  }
  return assemble(parts)
}

// The handrails and their sleeves share a single section on each side of the deck.
function bridgeRail() {
  const parts: BufferGeometry[] = []
  for (const y of [.65, 1.05, 1.5]) {
    const radius = y === 1.5 ? .047 : .032
    parts.push(new CylinderGeometry(radius, radius, 6.2, 12).rotateZ(Math.PI / 2).translate(0, y, 0))
    for (let x = -3; x <= 3; x++) {
      parts.push(new CylinderGeometry(radius + .017, radius + .017, .15, 10)
        .rotateZ(Math.PI / 2).translate(x, y, 0))
    }
  }
  for (let x = -3; x <= 3; x++) {
    parts.push(new CylinderGeometry(.038, .046, 1.06, 12).translate(x, .97, 0))
    parts.push(new CylinderGeometry(.062, .094, .115, 12).translate(x, .5, 0))
  }
  return assemble(parts)
}

function doorJamb() {
  const parts: BufferGeometry[] = [new RoundedBoxGeometry(.38, 3.1, .18, 1, .028)]
  for (const side of [-1, 1]) {
    // Return lips inside the shutter track, with a recessed reveal between them.
    for (const x of [-.14, .034]) {
      parts.push(new BoxGeometry(.024, 3.02, .029).translate(x, 0, side * .099))
    }
    for (const y of [-1.19, 0, 1.19]) {
      parts.push(new CylinderGeometry(.035, .035, .022, 6).rotateX(Math.PI / 2)
        .translate(-.052, y, side * .099))
    }
  }
  return assemble(parts)
}

export const industrialProfiles = {
  panelCase, ventCase, ventBlade, shutterSlat, downpipe,
  junctionCase: () => new RoundedBoxGeometry(.3, .62, .48, 2, .045),
  doorJamb, bridgeRail,
  // Horizontal I-section running the width of the bridge.
  bridgeBeam: () => foldedSection([
    [-.08, -.145], [.08, -.145], [.08, -.116], [.017, -.116],
    [.017, .116], [.08, .116], [.08, .145], [-.08, .145],
    [-.08, .116], [-.017, .116], [-.017, -.116], [-.08, -.116],
  ], 6.1).rotateY(Math.PI / 2),
}
export type IndustrialProfile = keyof typeof industrialProfiles
