import { useEffect, useState, type RefObject } from 'react'

// UI01: the controls fade out after this long without input while music plays.
export const AUTO_HIDE_DELAY_MS = 3000

export interface AutoHideState {
  source: 'tab' | 'file'
  filePlaying: boolean
  tabConnected: boolean
  // A connected tab is actually delivering sound, as the status message reports it.
  receiving: boolean
  // An error or a recovery action is showing.
  alerting: boolean
  optionsOpen: boolean
}

// Whether the controls may hide at all. Hover and keyboard focus are checked by the hook.
export function canAutoHide(state: AutoHideState): boolean {
  if (state.alerting || state.optionsOpen) return false
  return state.source === 'file' ? state.filePlaying : state.tabConnected && state.receiving
}

const wakeEvents = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focusin'] as const
const tapEvents = ['mousedown', 'mouseup', 'click'] as const

// Returns true while the controls should be hidden. Any input shows them again and
// restarts the delay. The value only changes on input or after the delay, never per frame.
export function useAutoHide(target: RefObject<HTMLElement | null>, allowed: boolean): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!allowed) return
    let timer: number | undefined, hidden = false, swallowUntil = 0
    const schedule = () => {
      clearTimeout(timer)
      timer = window.setTimeout(hide, AUTO_HIDE_DELAY_MS)
    }
    const hide = () => {
      const element = target.current
      // Keep them while the mouse rests on a control or a keyboard user is on one.
      if (element && (element.matches(':hover') || element.querySelector(':focus-visible'))) return schedule()
      hidden = true
      setIdle(true)
    }
    const wake = (event: Event) => {
      // A tap only reveals. Touch sends its mouse events and click after the controls are
      // back, so those would otherwise press a control the person could not see.
      if (hidden && event.type === 'pointerdown') swallowUntil = event.timeStamp + 1000
      hidden = false
      setIdle(false)
      schedule()
    }
    const swallow = (event: Event) => {
      if (event.timeStamp > swallowUntil) return
      if (event.type === 'click') swallowUntil = 0
      if (event.target instanceof Node && target.current?.contains(event.target)) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    for (const type of wakeEvents) document.addEventListener(type, wake, { capture: true, passive: true })
    for (const type of tapEvents) document.addEventListener(type, swallow, { capture: true })
    schedule()
    return () => {
      clearTimeout(timer)
      for (const type of wakeEvents) document.removeEventListener(type, wake, { capture: true })
      for (const type of tapEvents) document.removeEventListener(type, swallow, { capture: true })
      setIdle(false)
    }
  }, [allowed, target])
  return allowed && idle
}
