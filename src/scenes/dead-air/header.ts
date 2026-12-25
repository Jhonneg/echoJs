// The bar along the top that says which channel this is. It opens tall on every change, then
// shrinks to a strip. The set draws it, so it isn't part of the picture that lights the room.
import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from 'three'
import { layer, letters } from './paint'
import { programmes, type Programme } from './signal'

const names: Record<Programme, readonly [name: string, color: string]> = {
  commercial: ['AD BREAK', '#ff7a1f'], rave: ['RAVE NIGHT', '#e02ad0'], news: ['ECHO NEWS', '#e3173e'], arcade: ['ARCADE', '#1fa860'],
  kaleidoscope: ['STAINED GLASS', '#7a4be8'], dj: ['ON THE DECKS', '#e0482a'], shapes: ['SHAPES', '#1f46c8'], deepsea: ['DEEP SEA', '#0f86b8'],
  tunnel: ['LIGHT TUNNEL', '#d02a68'], rocks: ['SPACE ROCKS', '#3a62d0'], weather: ['WEATHER', '#1177d6'], midnight: ['LATE CARTOONS', '#6a35c0'],
  testcard: ['TEST CARD', '#5a5f70'],
}

export function createHeader() {
  const canvas = layer(1280, 120, () => {}), pen = canvas.getContext('2d')!, picture = new CanvasTexture(canvas)
  picture.colorSpace = SRGBColorSpace
  picture.minFilter = LinearMipmapLinearFilter
  picture.anisotropy = 4
  let age = 0, there = 0, tall = 1
  return {
    picture,
    name(channel: Programme) {
      const [name, color] = names[channel], number = String(programmes.indexOf(channel) + 1).padStart(2, '0')
      pen.fillStyle = '#0b0d24'
      pen.fillRect(0, 0, 1280, 120)
      pen.fillStyle = color
      pen.beginPath(); pen.roundRect(2, 18, 236, 84, 14); pen.fill()
      letters(pen, `CH ${number}`, 120, 40, 40, 11, '#ffffff', 16)
      letters(pen, name, 268, 38, 44, 11.5, '#ffffff', 19, false)
      letters(pen, 'ECHO TV', 1130, 42, 36, 9, '#ffd84a', 15)
      picture.needsUpdate = true
      age = 0
    },
    // How much of the bar has come down, and how tall it is: 1 on a change, then .6.
    step(on: boolean, dt: number, still: boolean) {
      age += dt
      const near = (from: number, to: number, time: number) => still ? to : from + (to - from) * (1 - Math.exp(-dt / time))
      there = near(there, on ? 1 : 0, .07)
      tall = near(tall, still || age > 3.5 ? .6 : 1, .1)
      return { there, tall }
    },
    dispose() { picture.dispose() },
  }
}
