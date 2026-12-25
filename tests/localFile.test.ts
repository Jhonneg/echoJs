import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANALYSIS_VOLUME, createLocalFile } from '../src/audio/localFile.ts'

// Only the file's name is read by the code under test.
const fakeFile = (name: string) => ({ name }) as File

function setup() {
  const elements:any[]=[], gains:number[]=[], revoked:any[]=[], states:any[]=[], calls:any[]=[]
  let next = 0
  globalThis.Audio = class extends EventTarget {
    paused = true
    ended = false
    src = ''
    currentTime = 0
    duration = NaN
    volume = 1
    plays = 0
    rejectPlay = false
    constructor() { super(); elements.push(this) }
    play() {
      this.plays++
      if (this.rejectPlay) return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
      this.paused = false
      this.ended = false
      this.dispatchEvent(new Event('playing'))
      return Promise.resolve()
    }
    pause() { this.paused = true; this.dispatchEvent(new Event('pause')) }
    removeAttribute() { this.src = '' }
    load() {}
  } as unknown as typeof Audio
  URL.createObjectURL = () => `blob:test-${++next}`
  URL.revokeObjectURL = (url) => revoked.push(url)
  const analysis = {
    prepare() { calls.push('prepare'); return {ok:true} },
    startElement(element: HTMLAudioElement) { calls.push(element); return true },
    setOutputGain(gain: number) { gains.push(gain) },
    resume() { calls.push('resume') },
    stop() { calls.push('stop') },
  } as unknown as Parameters<typeof createLocalFile>[1]
  const file = createLocalFile((state) => states.push(state), analysis)
  return { file, elements, gains, revoked, states, calls, analysis }
}

test('selection does not autoplay; pause/replay attach only once; volume retained', async () => {
  const { file, elements, gains, states, calls } = setup()
  file.setVolume(0.25)
  file.select(fakeFile('tone.wav'))
  const audio = elements[0]
  assert.equal(audio.volume * gains.at(-1)!, 0.25)
  assert.equal(audio.plays, 0)
  assert.equal(states.at(-1).status, 'ready')
  await file.play()
  file.pause()
  assert.equal(states.at(-1).status, 'paused')
  await file.play()
  audio.ended = true
  audio.dispatchEvent(new Event('ended'))
  assert.equal(states.at(-1).status, 'ended')
  audio.currentTime = 20
  await file.play()
  assert.equal(audio.currentTime, 0)
  assert.equal(calls.filter((call) => call === audio).length, 1)
  file.setVolume(2)
  assert.equal(audio.volume * gains.at(-1)!, 1)
})
test('the volume changes what is heard and never what is analysed', () => {
  const { file, elements, gains, analysis } = setup()
  file.select(fakeFile('tone.wav'))
  assert.equal(elements[0].volume, ANALYSIS_VOLUME)
  assert.equal(gains.at(-1), 1, 'the default sounds as it did before')
  for (const volume of [1, 0.2, 0]) {
    file.setVolume(volume)
    assert.equal(elements[0].volume, ANALYSIS_VOLUME)
    assert.ok(Math.abs(elements[0].volume * gains.at(-1)! - volume) < 1e-9)
  }
  // iOS ignores the element's volume, so the output has to do all of it.
  Object.defineProperty(elements[0], 'volume', { get: () => 1, set() {} })
  file.setVolume(0.3)
  assert.equal(gains.at(-1), 0.3)
  // The audio lab still sets the measured level with its slider.
  const count = gains.length, lab = createLocalFile(() => {}, analysis, true)
  lab.setVolume(0.25)
  lab.select(fakeFile('tone.wav'))
  assert.equal(elements[1].volume, 0.25)
  assert.equal(gains.length, count)
})
test('replacement, repeated selection and dispose release elements and URLs', async () => {
  const { file, elements, revoked, states } = setup()
  file.select(fakeFile('same.wav'))
  await file.play()
  file.select(fakeFile('same.wav'))
  assert.equal(elements[0].paused, true)
  assert.equal(elements[0].src, '')
  assert.deepEqual(revoked, ['blob:test-1'])
  const count = states.length
  elements[0].dispatchEvent(new Event('error'))
  assert.equal(states.length, count)
  file.dispose()
  assert.equal(elements[1].src, '')
  assert.deepEqual(revoked, ['blob:test-1', 'blob:test-2'])
  file.select(fakeFile('ignored.wav'))
  assert.equal(elements.length, 2)
})
test('play rejection allows retry without creating another media node', async () => {
  const { file, elements, states, calls } = setup()
  file.select(fakeFile('tone.wav'))
  elements[0].rejectPlay = true
  await file.play()
  assert.match(states.at(-1).message, /blocked/)
  elements[0].rejectPlay = false
  await file.play()
  assert.equal(states.at(-1).status, 'playing')
  assert.equal(calls.filter((call) => call === elements[0]).length, 1)
})
test('decode error releases resources and allows another file', () => {
  const { file, elements, states, revoked } = setup()
  file.select(fakeFile('broken.wav'))
  elements[0].dispatchEvent(new Event('error'))
  assert.equal(states.at(-1).status, 'error')
  assert.deepEqual(revoked, ['blob:test-1'])
  assert.equal(elements[0].src, '')
  file.select(fakeFile('valid.wav'))
  assert.equal(states.at(-1).status, 'ready')
})
test('late play rejection after replacement does not overwrite new state', async () => {
  const { file, elements, states } = setup()
  file.select(fakeFile('first.wav'))
  let reject!: (reason: unknown) => void
  elements[0].play = () => new Promise<any>((_, fail) => { reject = fail })
  const pending = file.play()
  file.select(fakeFile('second.wav'))
  reject(new DOMException('aborted', 'AbortError'))
  await pending
  assert.equal(states.at(-1).name, 'second.wav')
  assert.equal(states.at(-1).status, 'ready')
})
test('graph failure releases local resources', async () => {
  const { file, analysis, states, revoked } = setup()
  analysis.startElement = () => false
  file.select(fakeFile('tone.wav'))
  await file.play()
  assert.equal(states.at(-1).status, 'error')
  assert.deepEqual(revoked, ['blob:test-1'])
})

test('prepare failure preserves its reason, releases the selected file and never attaches or plays',async()=>{
 const {file,analysis,elements,states,revoked,calls}=setup()
 analysis.prepare=()=>({ok:false,message:'Web Audio unavailable'})
 file.select(fakeFile('tone.wav'));await file.play()
 assert.equal(states.at(-1).status,'error');assert.equal(states.at(-1).message,'Web Audio unavailable')
 assert.equal(elements[0].plays,0);assert.ok(!calls.includes(elements[0]));assert.equal(revoked.length,1)
})

test('APP02: snapshot and resume restore the same file at its position', async () => {
  const { file, elements, states } = setup()
  const chosen = fakeFile('song.wav')
  assert.equal(file.snapshot(), null)
  file.select(chosen)
  elements[0].currentTime = 42
  const saved = file.snapshot()
  assert.ok(saved)
  assert.equal(saved.file, chosen)
  assert.equal(saved.time, 42)
  file.clear()
  assert.equal(file.snapshot(), null)
  file.select(saved.file, { time: saved.time, message: 'Loaded again.' })
  assert.equal(states.at(-1).status, 'ready')
  assert.equal(states.at(-1).message, 'Loaded again.')
  elements[1].dispatchEvent(new Event('loadedmetadata'))
  assert.equal(elements[1].currentTime, 42)
  elements[1].dispatchEvent(new Event('error'))
  assert.equal(file.snapshot(), null)
})

test('APP02: probe accepts openable files, rejects failures and timeouts, and cleans up', async () => {
  const { elements, revoked } = setup()
  const { probeAudioFile } = await import('../src/audio/localFile.ts')
  const good = probeAudioFile(fakeFile('a.wav'))
  elements.at(-1).dispatchEvent(new Event('loadedmetadata'))
  assert.equal(await good, true)
  const bad = probeAudioFile(fakeFile('b.txt'))
  elements.at(-1).dispatchEvent(new Event('error'))
  assert.equal(await bad, false)
  assert.equal(await probeAudioFile(fakeFile('slow.wav'), 5), false)
  assert.equal(revoked.length, 3)
  assert.equal(elements.at(-1).plays, 0)
})

test('UI05: position and seek stay within the file and continue after the end', async () => {
  const { file, elements, states } = setup()
  assert.deepEqual(file.position(), { time: 0, duration: NaN })
  file.seek(10)
  assert.equal(elements.length, 0, 'no file: nothing happens')
  file.select(fakeFile('song.wav'))
  const audio = elements[0]
  file.seek(10)
  assert.equal(audio.currentTime, 0, 'length unknown: ignored')
  audio.duration = 60
  file.seek(12.5)
  assert.deepEqual(file.position(), { time: 12.5, duration: 60 })
  file.seek(-5); assert.equal(audio.currentTime, 0)
  file.seek(500); assert.equal(audio.currentTime, 60)
  // The browser marks it ended and finishes the jump; a paused jump to the end reads as ended (Replay).
  audio.ended = true; audio.dispatchEvent(new Event('seeked'))
  assert.equal(states.at(-1).status, 'ended')
  audio.ended = false
  file.seek(NaN); assert.equal(audio.currentTime, 60)
  await file.play()
  audio.ended = true
  audio.dispatchEvent(new Event('ended'))
  assert.equal(states.at(-1).status, 'ended')
  file.seek(30)
  assert.equal(audio.currentTime, 30)
  assert.equal(states.at(-1).status, 'paused', 'moving back after the end offers Play, not Replay')
  // The browser clears ended once the position is before the end; Play then continues from 30 s.
  audio.ended = false
  await file.play()
  assert.equal(audio.currentTime, 30)
  assert.equal(states.at(-1).status, 'playing')
  file.dispose()
  file.seek(5)
  assert.equal(audio.currentTime, 30, 'disposed: ignored')
})
