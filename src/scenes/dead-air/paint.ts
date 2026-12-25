// Drawing tools shared by every programme.
import { letterPath } from './lettering.ts'
import type { Signal } from './signal.ts'

export const W = 640, H = 480
export type Pen = CanvasRenderingContext2D

export function seeded(seed: number) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
export function fade(pen: Pen, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = pen.createLinearGradient(x0, y0, x1, y1)
  for (const [at, color] of stops) g.addColorStop(at, color)
  return g
}
export function glow(pen: Pen, x: number, y: number, r: number, stops: [number, string][]) {
  const g = pen.createRadialGradient(x, y, 0, x, y, r)
  for (const [at, color] of stops) g.addColorStop(at, color)
  pen.fillStyle = g
  pen.fillRect(x - r, y - r, 2 * r, 2 * r)
}
export function shape(pen: Pen, path: string, fill: string | CanvasGradient) {
  pen.fillStyle = fill
  pen.fill(new Path2D(path))
}
export function disc(pen: Pen, x: number, y: number, r: number, color: string | CanvasGradient) {
  pen.fillStyle = color
  pen.beginPath()
  pen.arc(x, y, Math.max(0, r), 0, 7)
  pen.fill()
}
export function letters(pen: Pen, text: string, x: number, y: number, height: number, weight: number, color: string | CanvasGradient, gap = weight * 1.35, middle = true) {
  const width = letterPath(text, 0, 0, height, gap).width
  const { path } = letterPath(text, middle ? x - width / 2 : x, y, height, gap)
  pen.lineCap = pen.lineJoin = 'round'
  pen.lineWidth = weight
  pen.strokeStyle = color
  pen.stroke(path)
}


// A layer painted once.
export function layer(width: number, height: number, paint: (pen: Pen) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  paint(canvas.getContext('2d')!)
  return canvas
}
// Draw a layer about its middle.
export function stamp(pen: Pen, picture: HTMLCanvasElement, x: number, y: number, sx = 1, sy = sx, turn = 0) {
  pen.save()
  pen.translate(x, y)
  pen.rotate(turn)
  pen.scale(sx, sy)
  pen.drawImage(picture, -picture.width / 2, -picture.height / 2)
  pen.restore()
}
export type Show = (pen: Pen, s: Signal, time: number, dt: number) => void
export const TAU = 2 * Math.PI
export const wave = (t: number, k: number) => Math.sin(t * (.7 + k * .37) + k * 2.4)
