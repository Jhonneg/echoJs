import type { OnsetEvent } from '../../audio/musicFeatures.ts'

// The detector observes a rise before publishing it. Count that time toward
// the rise and hold, but never skip the peak just because confirmation took longer.
export function attackStart(event: OnsetEvent, maxCreditSeconds: number) {
  const observed = event.emittedAtSeconds - event.timeSeconds
  const credit = Number.isFinite(observed) ? Math.min(maxCreditSeconds, Math.max(0, observed)) : 0
  return event.emittedAtSeconds - credit
}

// Keep simultaneous sweeps together as they cross successive fixtures.
export const FIXTURE_STEP_SECONDS = .12
