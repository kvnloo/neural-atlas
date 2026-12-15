import assert from 'node:assert/strict'
import test from 'node:test'
import {
  hadamard,
  quantize,
  relError,
  kurtosis,
  flattenGoal,
  cliffGoal,
  hadamardBlock,
  flattenState,
} from '../src/fleet/puzzles.js'
import { planetList, layoutPlanets, relRadius, parseParams, CLOSED_STAMP } from '../src/fleet/planets.js'

const spiky = n => Float32Array.from({ length: n }, (_, i) => (i % 97 === 0 ? 9 : Math.sin(i * 1.7) * 0.3))

test('hadamard is orthonormal and self-inverse', () => {
  const x = spiky(384)
  assert.equal(hadamardBlock(384), 64)
  const y = hadamard(x)
  const back = hadamard(y)
  let e = 0,
    nx = 0,
    ny = 0
  for (let i = 0; i < x.length; i++) {
    e += (back[i] - x[i]) ** 2
    nx += x[i] ** 2
    ny += y[i] ** 2
  }
  assert.ok(e < 1e-6)
  assert.ok(Math.abs(nx - ny) / nx < 1e-5)
})

test('rotation flattens outliers and makes the 3-bit goal solvable only with it', () => {
  // Dense body + a few 8x outliers (LLM-like); deterministic pseudo-noise.
  const x = Float32Array.from({ length: 384 }, (_, i) =>
    i % 53 === 7 ? 8 * Math.sign(Math.sin(i)) : Math.sin(i * 12.9898) * Math.cos(i * 4.1414),
  )
  assert.ok(kurtosis(hadamard(x)) < kurtosis(x), 'rotation lowers kurtosis')
  const g = flattenGoal(x, 3)
  assert.ok(g.best < g.naive * 0.8, `rotated ${g.best} vs naive ${g.naive}`)
  assert.ok(g.best <= g.target, 'goal reachable with rotation')
  assert.equal(g.needsRotation, g.naive > g.target)
  assert.ok(relError(x, quantize(x, 8)) < 0.02)
})

test('cliff goal: Gaussian crop has no skyscrapers and a real one-bit cliff', () => {
  // Deterministic near-Gaussian crop (Box-Muller on a fixed LCG), 24x16 like the terrain.
  let s = 7
  const u = () => (s = (s * 16807) % 2147483647) / 2147483647
  const x = Float32Array.from(
    { length: 384 },
    () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()),
  )
  assert.ok(Math.abs(kurtosis(x) - 3) < 1)
  const g = cliffGoal(x, 0.15)
  assert.ok(g.bits > 2 && g.bits < 8)
  assert.ok(g.at <= 0.15)
  assert.ok(g.below > 0.15)
  assert.equal(flattenState(x, g.bits, false).error, g.at)
})

test('planets: log radius, ordered, closed giants stamped, layout fits', () => {
  assert.equal(parseParams('26.4B'), 26.4e9)
  assert.ok(Math.abs(relRadius(1e10) / relRadius(1e9) - 1.5) < 1e-9)
  const list = planetList([
    { id: 'a', name: 'A', tag: '1.99B', colA: '#fff', colB: '#000' },
    { id: 'b', name: 'B', tag: '706K', colA: '#fff', colB: '#000' },
  ])
  assert.deepEqual(
    list.slice(0, 2).map(p => p.id),
    ['b', 'a'],
  )
  assert.equal(list.filter(p => !p.open).length, 3)
  assert.match(CLOSED_STAMP, /^ESTIMATED · CLOSED-WEIGHT REFERENCE$/)
  const box = { x: 14, y: 132, w: 362, h: 500 }
  const pos = layoutPlanets(list, box, { labelH: 46, gapK: 0.3, minSlot: 86 })
  for (const p of list) {
    const q = pos.get(p.id)
    assert.ok(q.x - q.r >= box.x - 0.5 && q.x + q.r <= box.x + box.w + 0.5)
  }
})
