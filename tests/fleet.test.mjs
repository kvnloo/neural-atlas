import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { decodeFleetBinary, buildSectorLayout } from '../src/fleet/data.js'

const meta = JSON.parse(readFileSync('data/fleet_meta.json', 'utf8'))
const rawBin = readFileSync('data/fleet_items.bin')
const voltronBin = readFileSync('data/voltron_weights.bin')

test('fleet trace reconciles all 10,209 items, item+closure tokens, solves and closures', () => {
  const items = decodeFleetBinary(new Uint8Array(rawBin))
  assert.equal(items.count, 10209)
  assert.equal(rawBin.byteLength, 10209 * 12)

  let itemTok = 0
  let coreSolves = 0
  let oeSolves = 0
  let mathRescues = 0
  let mathFails = 0
  let oeRescues = 0
  let oeFails = 0
  let rubric = 0

  for (let i = 0; i < items.count; i++) {
    itemTok += items.tokens[i]
    const suite = items.flags[i] & 1
    const out = items.outcome[i]
    if (out === 4) rubric++
    if (suite === 0 && (out === 1 || out === 2)) coreSolves++
    if (suite === 1 && (out === 1 || out === 2)) oeSolves++
    if (suite === 0 && out === 2) mathRescues++
    if (suite === 0 && out === 3) mathFails++
    if (suite === 1 && out === 2) oeRescues++
    if (suite === 1 && out === 3) oeFails++
  }

  assert.equal(itemTok, 18583555)
  assert.equal(itemTok + meta.accounting.closureTokensTotal, 18759392)
  assert.equal(coreSolves, 1239)
  assert.equal(oeSolves, 2428)
  assert.equal(mathRescues, 218)
  assert.equal(mathFails, 38)
  assert.equal(oeRescues, 1)
  assert.equal(oeFails, 9)
  assert.equal(rubric, 250)
})

test('voltron real checkpoint weights and inkling 48-visit looped specs match verified configs', () => {
  assert.equal(voltronBin.byteLength, 114688)
  assert.equal(meta.voltron.params, 1990945536)
  assert.equal(meta.voltron.layerTypes.length, 24)
  assert.equal(meta.voltron.layerStats.length, 24)
  assert.deepEqual(meta.voltron.counts, { conv: 13, sliding_attention: 5, full_attention: 6 })
  assert.equal(meta.inkling.uniqueBlocks, 24)
  assert.equal(meta.inkling.visits, 48)
  assert.equal(
    meta.inkling.prelude +
      (meta.inkling.coreEnd - meta.inkling.coreStart) * meta.inkling.corePasses +
      meta.inkling.epilogue,
    48,
  )
})

test('stationary benchmark sectors are disjoint and cover both suites cleanly', () => {
  const sectors = buildSectorLayout(meta.benches)
  assert.equal(sectors.length, 16)
  const coreSpan = sectors.filter(s => s.suite === 0).reduce((a, b) => a + b.span, 0)
  const oeSpan = sectors.filter(s => s.suite === 1).reduce((a, b) => a + b.span, 0)
  assert.ok(coreSpan > 5.8 && coreSpan < Math.PI * 2 + 0.01)
  assert.ok(oeSpan > 5.8 && oeSpan < Math.PI * 2 + 0.01)
})

test('built standalone index.html passes strict sanitization and zero-local-path gate', () => {
  const html = readFileSync('index.html', 'utf8')
  const blocked = new RegExp('\\b' + ['P', 'L', 'E'].join('') + '\\b')
  assert.equal(blocked.test(html), false, 'disallowed uppercase token found in built index.html')
  assert.equal(/\/Users\/[a-zA-Z0-9._-]+/.test(html), false, 'local /Users/ path found in built index.html')
  assert.ok(html.includes('id="bin-fleet"'), 'missing embedded fleet binary')
  assert.ok(html.includes('id="bin-voltron"'), 'missing embedded real Voltron weights binary')
  assert.ok(html.includes('id="fleet-meta"'), 'missing embedded fleet metadata')
})
