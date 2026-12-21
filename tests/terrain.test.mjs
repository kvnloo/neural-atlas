import assert from 'node:assert/strict'
import test from 'node:test'
import { terrainReading, terrainReadHtml } from '../src/fleet/terrain-read.js'

test('real crop callout shows the calibrated signed weight, not the int8 code', () => {
  // raw int8 126 with crop rms 74 -> 1.7 sigma; checkpoint rms 0.0183 -> +0.0312
  const info = { row: 12, col: 5, raw: 126, rms: 74, isInt8: true, plateId: 'q' }
  const r = terrainReading(info, 0.0183)
  assert.equal(r.text, '+0.0312')
  assert.equal(r.kind, 'bar')
  assert.equal(r.outlier, false)
  const html = terrainReadHtml(info, '1', 0.0183)
  assert.match(html, /tallest/)
  assert.match(html, /\+0\.0312/)
  assert.doesNotMatch(html, /127|outlier/)
})

test('outlier only at >= 3 sigma; sinks read as deepest with a minus sign', () => {
  const info = { row: 1, col: 2, raw: -0.9, rms: 0.25, isInt8: false }
  const r = terrainReading(info)
  assert.equal(r.kind, 'sink')
  assert.equal(r.text, '−0.900')
  assert.ok(r.outlier)
  assert.match(terrainReadHtml(info, '1'), /deepest.*outlier/)
  assert.equal(terrainReading({ ...info, raw: -0.74 }).outlier, false)
})
