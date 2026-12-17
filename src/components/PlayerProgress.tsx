import { useEffect, useRef, useState } from 'react'
import { formatTime } from './time'

export interface PlayerPosition { time: number, duration: number }

// UI05: elapsed / total time and a bar to jump within the local file.
// The position is read every 250 ms, like the status polling; no per-frame React state.
export function PlayerProgress({ position, onSeek }: {
  position(): PlayerPosition
  onSeek(seconds: number): void
}) {
  const read = useRef(position)
  useEffect(() => { read.current = position })
  const [now, setNow] = useState(position)
  // While the bar is dragged the time follows it; the jump happens on release.
  const [dragging, setDragging] = useState<number | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const refresh = () => setNow((previous) => {
    const next = read.current()
    return next.time === previous.time && Object.is(next.duration, previous.duration) ? previous : next
  })
  useEffect(() => {
    const timer = window.setInterval(refresh, 250)
    return () => clearInterval(timer)
  }, [])
  const seek = (seconds: number) => {
    onSeek(seconds)
    setDragging(null)
    refresh()
  }
  // React's onChange follows every movement; the native change event fires on release
  // (and once per keyboard step), which is when the file should jump.
  const commit = useRef(seek)
  useEffect(() => { commit.current = seek })
  useEffect(() => {
    const element = input.current
    if (!element) return
    const changed = () => commit.current(Number(element.value))
    element.addEventListener('change', changed)
    return () => element.removeEventListener('change', changed)
  }, [])

  const known = Number.isFinite(now.duration) && now.duration > 0
  const value = known ? Math.min(dragging ?? now.time, now.duration) : 0
  return (
    <div className="player-progress">
      <span className="player-time">{formatTime(known ? value : NaN)}</span>
      <input
        ref={input}
        type="range"
        min={0}
        max={known ? now.duration : 1}
        step="any"
        value={value}
        disabled={!known}
        aria-label="Position"
        aria-valuetext={known ? `${formatTime(value)} of ${formatTime(now.duration)}` : 'Not available yet'}
        onChange={(event) => setDragging(Number(event.currentTarget.value))}
        onKeyDown={(event) => {
          if (!known) return
          const target = event.key === 'ArrowLeft' ? value - 5 : event.key === 'ArrowRight' ? value + 5
            : event.key === 'Home' ? 0 : event.key === 'End' ? now.duration : null
          if (target === null) return
          event.preventDefault()
          seek(Math.max(0, Math.min(now.duration, target)))
        }}
      />
      <span className="player-time">{formatTime(known ? now.duration : NaN)}</span>
    </div>
  )
}
