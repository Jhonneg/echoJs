import assert from 'node:assert/strict'
import { test } from 'node:test'
import { canAutoHide, type AutoHideState } from '../src/components/autoHide.ts'

const playingFile: AutoHideState = {
  source: 'file', filePlaying: true, tabConnected: false, receiving: false, alerting: false, optionsOpen: false,
}
const listeningTab: AutoHideState = {
  source: 'tab', filePlaying: false, tabConnected: true, receiving: true, alerting: false, optionsOpen: false,
}

test('controls may hide only while a source is actually playing', () => {
  assert.equal(canAutoHide(playingFile), true)
  assert.equal(canAutoHide(listeningTab), true)
  assert.equal(canAutoHide({ ...playingFile, filePlaying: false }), false, 'paused, ended or empty file')
  assert.equal(canAutoHide({ ...listeningTab, receiving: false }), false, 'tab connected but silent')
  assert.equal(canAutoHide({ ...listeningTab, tabConnected: false }), false, 'tab not connected')
})

test('the active source decides, not the other one', () => {
  // A stale receiving flag from a tab does not hide controls for a paused file.
  assert.equal(canAutoHide({ ...playingFile, filePlaying: false, tabConnected: true, receiving: true }), false)
  // A playing flag does not hide controls for a silent tab.
  assert.equal(canAutoHide({ ...listeningTab, receiving: false, filePlaying: true }), false)
})

test('errors, recovery actions and an open Options panel keep the controls visible', () => {
  for (const base of [playingFile, listeningTab]) {
    assert.equal(canAutoHide({ ...base, alerting: true }), false)
    assert.equal(canAutoHide({ ...base, optionsOpen: true }), false)
  }
})
