import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodeFleetBinary, buildSectorLayout, reconcileFleet } from '../src/fleet/data.js'

const meta = JSON.parse(readFileSync('data/fleet_meta.json', 'utf8'))
const rawBin = readFileSync('data/fleet_items.bin')
const items = decodeFleetBinary(new Uint8Array(rawBin.buffer, rawBin.byteOffset, rawBin.byteLength))

test('fleet trace reconciles all 10,209 items, item+closure tokens, solves and closures', () => {
  const r = reconcileFleet(meta, items)
  assert.equal(r.coreItems, 1583)
  assert.equal(r.oeItems, 8626)
  assert.equal(r.totalItems, 10209)
  assert.equal(r.itemTokensCore, 3507517)
  assert.equal(r.itemTokensOe, 15076038)
  assert.equal(r.itemTokensTotal, 18583555)
  assert.equal(r.closureTokensTotal, 175837)
  assert.equal(r.grandTotalTokens, 18759392)
  assert.equal(r.coreSolves, 1239)
  assert.equal(r.oeSolves, 2428)
  assert.equal(r.mathRescues, 218)
  assert.equal(r.mathFails, 38)
  assert.equal(r.oeRescues, 1)
  assert.equal(r.oeFails, 9)
  assert.equal(r.rubric, 250)
})

test('voltron 24-layer hybrid and inkling 48-visit looped specs match verified configs', () => {
  assert.equal(meta.voltron.layerTypes.length, 24)
  assert.equal(meta.voltron.counts.conv, 13)
  assert.equal(meta.voltron.counts.sliding_attention, 5)
  assert.equal(meta.voltron.counts.full_attention, 6)
  const ink = meta.inkling
  assert.equal(ink.prelude + (ink.coreEnd - ink.coreStart) * ink.corePasses + ink.epilogue, 48)
  assert.equal(ink.uniqueBlocks, 24)
  assert.equal(ink.slidingVisits + ink.globalVisits, 48)
})

test('stationary benchmark sectors are disjoint and cover both suites cleanly', () => {
  const sectors = buildSectorLayout(meta.benches)
  assert.equal(sectors.length, 16)
  for (const suite of [0, 1]) {
    const sub = sectors.filter(s => s.suite === suite)
    for (let i = 1; i < sub.length; i++) {
      assert.ok(sub[i].start > sub[i - 1].end, `sector overlap in suite ${suite}`)
    }
  }
})

test('built standalone index.html passes strict zero-PLE and zero-local-path sanitization gate', () => {
  const html = readFileSync('index.html', 'utf8')
  assert.equal(/\bPLE\b/.test(html), false, 'uppercase PLE found in built index.html')
  assert.equal(/\/Users\/[a-zA-Z0-9._-]+/.test(html), false, 'local /Users/ path found in built index.html')
  assert.ok(html.includes('id="bin-fleet"'), 'missing bin-fleet payload')
  assert.ok(html.includes('id="fleet-meta"'), 'missing fleet-meta payload')
})
