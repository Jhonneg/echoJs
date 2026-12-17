import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatTime } from '../src/components/time.ts'

test('player times read m:ss below an hour and h:mm:ss from one hour', () => {
  assert.equal(formatTime(0), '0:00')
  assert.equal(formatTime(5.9), '0:05')
  assert.equal(formatTime(83), '1:23')
  assert.equal(formatTime(245), '4:05')
  assert.equal(formatTime(3599.99), '59:59')
  assert.equal(formatTime(3600), '1:00:00')
  assert.equal(formatTime(3723), '1:02:03')
})

test('unknown or invalid times show a placeholder', () => {
  for (const value of [NaN, Infinity, -1]) assert.equal(formatTime(value), '-:--')
})
