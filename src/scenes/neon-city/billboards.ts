import { BufferGeometry, CanvasTexture, LinearMipmapLinearFilter, Mesh, NoColorSpace, Vector4, type IUniform } from 'three'
import type { GraphicsQuality } from '../../engine/quality'
import { drawAd } from './adArt'
import { screenMaterial } from './materials'
import { ADS, adMoment, type CityMusic } from './music'

// The five boards: how wide the visible picture is for its height, how much of the foot a water tank
// or a roof hides, and how many pixels tall the picture is drawn at Standard's 1.25.
const SHAPES = [
  { aspect: 1.346, foot: .22, tall: 256 }, { aspect: 1.545, foot: 0, tall: 180 }, { aspect: 2, foot: 0, tall: 208 },
  { aspect: 1.333, foot: 0, tall: 240 }, { aspect: 2.435, foot: .44, tall: 144 },
]
const SHARPNESS: Record<GraphicsQuality, number> = { low: .8, standard: 1.25, high: 1.6 }
const EVERY = .03     // seconds between two drawings of one ad: about 30 a second
const AT_ONCE = 3     // ads drawn in one frame, so the work spreads itself over the frames between
const LATE = .1       // an ad this far behind is drawn whatever the others need

function createPicture(width: number, height: number) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  // The shader turns the colours into light. Marked as sRGB, each upload costs the graphics card several times more.
  const texture = new CanvasTexture(canvas); texture.colorSpace = NoColorSpace; texture.minFilter = LinearMipmapLinearFilter; texture.anisotropy = 8
  return { ctx: canvas.getContext('2d', { alpha: false }), texture }
}

/** The ads on the towers, drawn live. Each board keeps the picture it is changing from until the new one has slid over it. */
export function createBillboards(screens: Mesh<BufferGeometry>, mist: IUniform<number>, quality: GraphicsQuality) {
  const geometry = new BufferGeometry(), boards = SHAPES.map(({ aspect, foot, tall }, i) => {
    const height = Math.round(tall * SHARPNESS[quality]), width = Math.round(height * aspect), light = new Vector4()
    const pictures = [createPicture(width, height), createPicture(width, height)], material = screenMaterial(mist, light, foot, pictures[0].texture, pictures[1].texture)
    geometry.addGroup(i * 6, 6, i)
    return { width, height, light, pictures, material, ad: -1, drawnAt: NaN }
  })
  // The model stores the boards in order, two triangles each. Its own geometry stays as the loader made it.
  geometry.setIndex(screens.geometry.index); for (const [name, attribute] of Object.entries(screens.geometry.attributes)) geometry.setAttribute(name, attribute)
  const mesh = new Mesh(geometry, boards.map(b => b.material))

  return {
    mesh,
    draw(m: CityMusic, seconds: number, still: boolean) {
      const moment = adMoment(m, seconds), due: { board: typeof boards[number], behind: number }[] = []
      m.boards.forEach(({ ad, last, age }, i) => {
        const board = boards[i]
        board.light.set(ad, last, Math.min(99, age), .76 + .26 * Math.exp(-age / .3) + .06 * m.kick + .2 * m.drop)
        if (board.ad !== ad) {
          board.pictures.reverse(); board.ad = ad; board.drawnAt = NaN
          board.material.uniforms.now.value = board.pictures[0].texture; board.material.uniforms.last.value = board.pictures[1].texture
        }
        const behind = Number.isNaN(board.drawnAt) ? Infinity : Math.abs(seconds - board.drawnAt)
        if (still ? behind > 0 : behind >= EVERY) due.push({ board, behind })
      })
      due.sort((a, b) => b.behind - a.behind).forEach(({ board, behind }, i) => {
        if (i >= AT_ONCE && behind < LATE) return
        const { ctx, texture } = board.pictures[0]
        if (!ctx) return
        drawAd(ADS[board.ad], ctx, board.width, board.height, moment)
        texture.needsUpdate = true; board.drawnAt = seconds
      })
    },
    dispose() { geometry.dispose(); for (const { pictures, material } of boards) { material.dispose(); for (const { texture } of pictures) texture.dispose() } },
  }
}
