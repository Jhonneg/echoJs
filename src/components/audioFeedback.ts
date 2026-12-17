import type { AnalysisHealth } from '../audio/health.ts'
import type { CaptureState } from '../audio/tabCapture.ts'
import type { LocalFileState } from '../audio/localFile.ts'

export interface AudioFeedback {
  text: string
  tone: 'neutral' | 'error'
  action: 'resume' | 'retry-tab' | 'reconnect-tab' | 'choose-file' | 'cancel' | 'play' | null
  // UI07: how the on-screen status shows. Errors, actions and notices always get the full box.
  display: StatusDisplay
  // UI09: the full box offers a close button. Never for analysis faults or messages in progress.
  closable: boolean
}
export type StatusDisplay = { kind: 'hidden' } | { kind: 'brief', label: string, live: boolean } | { kind: 'full' }
// A short-lived message about a source switch that did not replace the current source.
export interface SwitchNotice { text: string, tone: AudioFeedback['tone'] }

// Presentation only: transport, capture and analysis retain separate owners.
export function audioFeedback(source: 'tab' | 'file', capture: CaptureState, local: LocalFileState,
  health: AnalysisHealth, receiving: boolean, notice?: SwitchNotice | null,
  // The text of a message the user closed; it stays closed only while it is still the message.
  closedText?: string | null): AudioFeedback {
  const message = sourceMessage(source, capture, local, health, receiving, notice)
  const full = Boolean(message.tone === 'error' || message.action || notice)
  const closable = full && canClose(source, capture, local, notice)
  if (closable && closedText === message.text) {
    // A closed message leaves what is still true: a blocked file is paused, otherwise nothing plays.
    // Its button goes too, so nothing hidden stays focusable; Play, Share and Open remain.
    const display = source === 'file' && local.status === 'paused' ? { kind: 'brief', label: 'Paused', live: false } as const : { kind: 'hidden' } as const
    return { ...message, action: null, display, closable: false }
  }
  const display = full ? { kind: 'full' } as const : statusDisplay(source, capture, local, health, receiving)
  return { ...message, display, closable }
}

function canClose(source: 'tab' | 'file', capture: CaptureState, local: LocalFileState, notice?: SwitchNotice | null) {
  if (notice) return notice.tone === 'error'
  // A playing file or connected tab only reaches the full box through an analysis fault.
  if (source === 'file') return local.status === 'error' || (local.status !== 'playing' && Boolean(local.retryPlayback))
  return capture.status === 'unsupported' || capture.status === 'error' || capture.status === 'ended'
}

function statusDisplay(source: 'tab' | 'file', capture: CaptureState, local: LocalFileState,
  health: AnalysisHealth, receiving: boolean): StatusDisplay {
  const brief = (label: string, live = false) => ({ kind: 'brief', label, live }) as const
  if (source === 'file') {
    if (local.status === 'empty') return { kind: 'hidden' }
    if (local.status === 'ready') return brief('Ready to play')
    if (local.status === 'paused') return brief('Paused')
    if (local.status === 'ended') return brief('Ended')
  } else if (capture.status === 'disconnected') return { kind: 'hidden' }
  if (health.status === 'starting') return brief('Starting')
  if (source === 'file' && local.status === 'playing') return brief('Playing', true)
  if (source === 'tab' && capture.status === 'connected') return receiving ? brief('Receiving', true) : brief('Waiting for sound')
  return { kind: 'full' }
}

function sourceMessage(source: 'tab' | 'file', capture: CaptureState, local: LocalFileState,
  health: AnalysisHealth, receiving: boolean, notice?: SwitchNotice | null): Omit<AudioFeedback, 'display' | 'closable'> {
  if (notice) return { ...notice, action: notice.tone === 'error' ? 'choose-file' : null }
  if (source === 'file') {
    if (local.status === 'error') return { text: local.message, tone: 'error', action: 'choose-file' }
    if (local.status !== 'playing') return {
      text: local.status === 'empty' ? 'Choose a shared tab or a local audio file.' : local.message,
      tone: local.retryPlayback ? 'error' : 'neutral', action: local.retryPlayback ? 'play' : null,
    }
  } else {
    if (capture.status === 'connecting') return { text: 'Choose a browser tab and enable Share tab audio.', tone: 'neutral', action: 'cancel' }
    if (capture.status === 'unsupported') return { text: capture.message, tone: 'error', action: 'choose-file' }
    if (capture.status === 'error') return { text: capture.message, tone: 'error', action: 'retry-tab' }
    if (capture.status === 'ended') return { text: capture.message, tone: 'neutral', action: 'retry-tab' }
    if (capture.status === 'disconnected') return { text: 'Choose a shared tab or a local audio file.', tone: 'neutral', action: null }
  }
  if (health.status === 'error' || health.status === 'idle') return {
    text: health.status === 'error' ? health.message : 'Audio analysis stopped. Reconnect or select the file again.',
    tone: 'error', action: source === 'tab' ? 'reconnect-tab' : 'choose-file',
  }
  if (health.status === 'suspended') return { text: health.message, tone: 'error', action: 'resume' }
  if (health.status === 'starting') return { text: health.message, tone: 'neutral', action: null }
  return { text: source === 'file' ? 'Playing local audio.' : receiving ? 'Listening to your shared tab.' : 'Tab connected · waiting for sound.', tone: 'neutral', action: null }
}
