import assert from 'node:assert/strict'
import test from 'node:test'
import recordings from '../recordings/voltron.json' with { type: 'json' }
import { createLiveBridge } from '../src/fleet/live.js'
test('public passes have complete causal hybrid activations', () => {
  assert.deepEqual(
    recordings.map(p => p.prompt),
    ['The quick brown fox', 'A neural network is'],
  )
  for (const { prompt, frames } of recordings) {
    assert.equal(frames.filter(f => f.predicting).length, 6)
    assert.equal(
      frames
        .slice(0, 4)
        .map(f => f.token)
        .join(''),
      prompt,
    )
    frames.forEach((f, i) => {
      assert.equal(f.position, i)
      assert.equal(f.layers.length, 24)
      assert.equal(f.top.length, 10)
      assert.equal(Buffer.from(f.vectors, 'base64').length, 26 * 2048 * 2)
      assert(f.ms > 0 && f.tps > 0)
      if (f.predicting && frames[i + 1]) assert.equal(f.top[0].id, frames[i + 1].id)
      f.layers.forEach((l, k) => {
        assert(l.norm > 0)
        assert.equal(l.sample.length, 64)
        assert(l.sample.every(Number.isFinite))
        if (k === 0 || k % 2 === 1) {
          assert.equal(l.taps.length, 7)
          assert(l.b >= 0 && l.c >= 0)
        } else {
          assert.equal(l.gates.length, 16)
          assert.equal(l.weights.length, 16)
          for (const row of l.weights) assert.equal(row.length, i + 1)
        }
      })
    })
  }
})
test('replay, pause and scrub never connect and release frames on disconnect', () => {
  const b = createLiveBridge(() => {})
  b.replay(0, recordings[0].frames)
  b.toggle()
  assert.equal(b.state.playing, false)
  b.selectFrame(5)
  b.selectFrame(-1)
  assert.equal(b.state.activeFrame, 5)
  b.speed(0.5)
  assert.equal(b.state.speed, 0.5)
  assert.equal(b.state.mode, 'offline')
  b.disconnect()
  assert.equal(b.state.frames.length, 0)
})
