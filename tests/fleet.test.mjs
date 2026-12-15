import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  authoredToDisplay,
  displayToAuthored,
  stickyTimelineSnapDisplay,
  TIMELINE_NODES as TL_ALL,
} from '../src/fleet/timeline.js'
import * as audit from './e2e/army/sweep-audit.mjs'
import { decodeFleetBinary, buildSectorLayout } from '../src/fleet/data.js'
import { MODEL_CATALOG, LM_FAMILIES, allNetworkModels, catalogById } from '../src/fleet/catalog.js'
import {
  createHapticEngine,
  buildHapticEvent,
  stickySnap,
  defaultBrowserSound,
  HAPTIC_VOCAB,
} from '../src/fleet/haptics.js'
import {
  stepSpring,
  rubberBand,
  pickSnap,
  chooseSwipeSnap,
  computeSnaps,
  snapOnSelect,
} from '../src/fleet/sheet.js'
import { componentsForLayer, findComponent, cropStats, cellInfoAt } from '../src/fleet/components.js'
import {
  extractPublicRadarCandidates,
  normalizePublicUrl,
  cleanPublicTitle,
} from '../scripts/sync_radar_candidates.mjs'
import {
  COMMUNITY_BREAKTHROUGHS,
  LEADERBOARD_ROWS,
  RAM_TIERS,
  breakthroughBySlug,
  breakthroughsForModel,
  commandForBreakthrough,
  minResidentGbForModel,
  paretoCrownsForTier,
  recordStamp,
  stampSummary,
} from '../src/fleet/community.js'
import {
  HINT_STEPS,
  dismissHints,
  hintsProgress,
  loadHintsState,
  markHintDone,
  resetHints,
  selectActiveHint,
} from '../src/fleet/hints.js'
import {
  TIMELINE_DOMAINS,
  TIMELINE_NODES,
  MODEL_SORT_MODES,
  MODEL_TECH_TAGS,
  filterTimelineNodes,
  organizeModels,
  resolveConceptModelTarget,
  stickyTimelineSnap,
  timelineChildrenOf,
  timelineNodeById,
} from '../src/fleet/timeline.js'
import { parseRoute, serializeRoute, EXPERIMENT_PRESETS } from '../src/fleet/routes.js'
import {
  buildSharePayload,
  formatVisitorCount,
  initVisitorCounter,
  resolvePublicUrl,
  resolveViewsEndpoint,
} from '../src/fleet/share.js'
import {
  makeVoltronModelGraph,
  makeVoltronLayerGraph,
  makeInklingModelGraph,
  makeInklingLayerGraph,
  makeFamilyModelGraph,
  makeFamilyLayerGraph,
  makeSLMNetworkGraph,
  makeConceptSpecimenGraph,
} from '../src/fleet/graphs.js'
import {
  PARETO_AXES,
  PARETO_BENCHMARKS,
  PARETO_POINTS,
  computeParetoFrontier,
  fmtIpw,
  paretoBenchById,
  paretoLayout,
  renderParetoChartHtml,
} from '../src/fleet/pareto.js'
import { networkInspector } from '../src/fleet/panels.js'
import {
  resolveTelemetryEndpoint,
  isTelemetryOptedOut,
  sanitizeTelemetryPayload,
  createAnalytics,
} from '../src/fleet/analytics.js'
import { arrange, prepare } from '../src/unfold.js'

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
  const privateOps = /:1153[01]\b|mbp_live|Studio loopback|always-on mechanical lane|t_f14a9829/i
  for (const [label, text] of [
    ['index.html', html],
    ['src/fleet/catalog.js', readFileSync('src/fleet/catalog.js', 'utf8')],
    ['src/fleet/community.js', readFileSync('src/fleet/community.js', 'utf8')],
    ['src/fleet/pareto.js', readFileSync('src/fleet/pareto.js', 'utf8')],
    ['src/fleet/timeline.js', readFileSync('src/fleet/timeline.js', 'utf8')],
    ['src/fleet/analytics.js', readFileSync('src/fleet/analytics.js', 'utf8')],
    ['api/telemetry.js', readFileSync('api/telemetry.js', 'utf8')],
    ['src/fleet/panels.js', readFileSync('src/fleet/panels.js', 'utf8')],
    ['src/fleet/graphs.js', readFileSync('src/fleet/graphs.js', 'utf8')],
    ['docs/COMPONENT_MAP.md', readFileSync('docs/COMPONENT_MAP.md', 'utf8')],
    ['docs/DESIGN_SYSTEM.md', readFileSync('docs/DESIGN_SYSTEM.md', 'utf8')],
  ]) {
    assert.equal(blocked.test(text), false, `disallowed uppercase token found in ${label}`)
    assert.equal(/\/Users\/[a-zA-Z0-9._-]+/.test(text), false, `local /Users/ path found in ${label}`)
    assert.equal(privateOps.test(text), false, `private operational metadata found in ${label}`)
  }
  assert.ok(html.includes('id="bin-fleet"'), 'missing embedded fleet binary')
  assert.ok(html.includes('id="bin-voltron"'), 'missing embedded real Voltron weights binary')
  assert.ok(html.includes('id="fleet-meta"'), 'missing embedded fleet metadata')
})

test('LM families and model catalog expose all 11 models with verified public HTTPS repos', () => {
  assert.ok(LM_FAMILIES.length >= 7)
  assert.ok(MODEL_CATALOG.length >= 11)
  for (const id of [
    'voltron',
    'inkling',
    'hobbylm-embed',
    'hobbylm-1b',
    'cua-s1',
    'zaya',
    'qwen-0.5b',
    'qwen3.5-4b',
    'qwen3.8-27b',
    'qwen4',
    'muse-glimmer-30b',
    'network',
  ]) {
    const m = MODEL_CATALOG.find(x => x.id === id)
    assert.ok(m, `missing model ${id}`)
    assert.ok(m.familyLabel && m.repos?.length > 0, `missing family or repo links for ${id}`)
  }
  for (const m of MODEL_CATALOG) {
    assert.ok(m.repos?.length > 0, `missing repo links for ${m.id}`)
    for (const r of m.repos) {
      if (m.closedWeight) {
        // Closed-weight references may only cite official vendor / benchmark / paper pages
        assert.match(
          r.url,
          /^https:\/\/(www\.)?(openai\.com|anthropic\.com|blog\.google|vals\.ai|arxiv\.org)(\/|$)/,
          `invalid closed-weight url ${r.url}`,
        )
      } else {
        assert.match(r.url, /^https:\/\/(github\.com|huggingface\.co)\//, `invalid repo url ${r.url}`)
      }
    }
  }
  assert.equal(allNetworkModels(meta).length, 17)
})

test('Sound Atlas haptics engine enforces preemption, refractory spacing, THUD ordering, and stickySnap', () => {
  // THUD must always be last in any LRA composition (S25 Ultra active braking contract)
  for (const [name, spec] of Object.entries(HAPTIC_VOCAB)) {
    const idx = spec.composition.findIndex(s => s.p === 'THUD')
    if (idx >= 0) assert.equal(idx, spec.composition.length - 1, `THUD must be last in ${name}`)
    assert.ok(spec.composition.length <= 10)
  }

  let clock = 1000
  const sent = []
  const eng = createHapticEngine({
    now: () => clock,
    win: { __atlasHaptics: { play: ev => sent.push(ev) } },
    nav: { userActivation: { hasBeenActive: true } },
    soundFeel: false,
  })
  const r1 = eng.trigger('keep')
  assert.equal(r1.played, true)
  assert.equal(r1.channel, 'atlasBridge')
  // Lower-rank micro tick immediately after keep must be preempted
  clock += 10
  const r2 = eng.trigger('micro')
  assert.equal(r2.played, false)
  assert.equal(r2.reason, 'preempted')
  // After keep completes, micro fires; 5ms later it is preempted while still playing
  clock += 200
  assert.equal(eng.trigger('micro').played, true)
  clock += 5
  assert.equal(eng.trigger('micro').reason, 'preempted')
  // Web-channel refractory: after span (28ms) ends, a repeat inside minGapMs (36ms) is throttled
  const webEng = createHapticEngine({
    now: () => clock,
    win: {},
    nav: { userActivation: { hasBeenActive: true }, vibrate: () => true },
  })
  clock += 500
  assert.equal(webEng.trigger('touch').played, true)
  clock += 33
  assert.equal(webEng.trigger('touch').reason, 'refractory')

  // Sticky magnetic chapter notches snap within radius and stay free outside
  assert.deepEqual(stickySnap(351.0, [0, 21.8, 178.4, 348.4, 516.1, 727.0], 8.5), {
    value: 348.4,
    snapped: true,
    notch: 348.4,
  })
  assert.equal(stickySnap(400.0, [0, 21.8, 178.4, 348.4, 516.1, 727.0], 8.5).snapped, false)
  assert.ok(buildHapticEvent('drillIn').nativeSpanMs > 40)
})

test('Music Glide bottom sheet physics settle smoothly without overshoot oscillation and rubber-band bounds', () => {
  const snaps = computeSnaps({ H: 900, W: 1440, peekH: 118, topLimit: 72 })
  assert.ok(snaps.full < snaps.half && snaps.half < snaps.peek)
  assert.equal(snapOnSelect('peek'), 'half')
  assert.equal(snapOnSelect('half'), 'half')
  assert.equal(snapOnSelect('full'), 'full')

  // Critically damped spring settles from peek -> half in < 1.2s
  const sh = { y: snaps.peek, v: 0 }
  let steps = 0
  while (stepSpring(sh, snaps.half, 1 / 60, false) && steps < 120) steps++
  assert.equal(sh.y, snaps.half)
  assert.equal(sh.v, 0)
  assert.ok(steps > 8 && steps < 90, `unexpected spring step count ${steps}`)

  // Reduced motion snaps in 1 call
  const shRed = { y: snaps.peek, v: 500 }
  assert.equal(stepSpring(shRed, snaps.half, 1 / 60, true), false)
  assert.equal(shRed.y, snaps.half)

  // Rubber-band resists monotonically and never exceeds raw overscroll
  assert.ok(rubberBand(100) > 0 && rubberBand(100) < 100)
  assert.ok(rubberBand(200) > rubberBand(100))
  assert.equal(pickSnap(snaps.half + 20, -1800, snaps), 'full')
  assert.equal(pickSnap(snaps.half - 20, 1800, snaps), 'peek')
})

test('deep-link router parses and serializes models, layers, matrices, and experiments cleanly', () => {
  const rLayer = parseRoute('#hobbylm-embed/layer/7', { meta })
  assert.equal(rLayer.model, 'hobbylm-embed')
  assert.equal(rLayer.view, 'layer')
  assert.equal(rLayer.layer, 7)
  assert.equal(rLayer.snap, 'half')

  // Malformed percent-encoding never throws at startup
  const rBad = parseRoute('#%E0%A4%A/layer/3', { meta })
  assert.ok(rBad && typeof rBad === 'object')

  const rPart = parseRoute('#voltron/layer/3/proj-0?lora=stoa&audio=1', { meta })
  assert.equal(rPart.model, 'voltron')
  assert.equal(rPart.view, 'layer')
  assert.equal(rPart.layer, 3)
  assert.equal(rPart.part, 'proj-0')
  assert.equal(rPart.lora, 1)
  assert.equal(rPart.audio, true)

  const rExp = parseRoute('#exp/math500-rescue', { meta })
  assert.equal(rExp.view, 'trace')
  assert.equal(rExp.traceT, 348.4)
  assert.equal(rExp.traceSpeed, 0.125)
  assert.equal(rExp.traceBenchIdx, 1)
  assert.ok(rExp.traceSampleIdx >= 0)

  const rInk = parseRoute('#inkling/unrolled/layer/28', { meta })
  assert.equal(rInk.model, 'inkling')
  assert.equal(rInk.view, 'layer')
  assert.equal(rInk.unrolled, true)
  assert.equal(rInk.layer, 28)

  const rItem = parseRoute('#trace/item/4200', { meta })
  assert.equal(rItem.view, 'trace')
  assert.equal(rItem.traceItem, 4199)
  assert.equal(rItem.tab, 'items')

  assert.ok(Object.keys(EXPERIMENT_PRESETS).length >= 8)

  const hash = serializeRoute(
    {
      activeModel: 'voltron',
      view: 'layer',
      voltronStage: 3,
      sel: { layer: 3, part: 'proj-0' },
      sheetSnap: 'half',
      sheetTab: 'layer',
      cartridge: 1,
      showAudio: true,
    },
    { meta },
  )
  assert.equal(hash, '#voltron/layer/3/proj-0?lora=stoa&audio=1')

  // Full snap & overview layer selection round-trip distinctly from unfolded layers
  const hashOverview = serializeRoute(
    {
      activeModel: 'hobbylm-embed',
      view: 'model',
      sel: { layer: 7, part: null },
      sheetSnap: 'full',
      sheetTab: 'bench',
    },
    { meta },
  )
  assert.equal(hashOverview, '#hobbylm-embed?layer=7&tab=bench&snap=full')
  const parsedOv = parseRoute(hashOverview, { meta })
  assert.equal(parsedOv.model, 'hobbylm-embed')
  assert.equal(parsedOv.view, 'model')
  assert.equal(parsedOv.layer, 7)
  assert.equal(parsedOv.tab, 'bench')
  assert.equal(parsedOv.snap, 'full')
})

test('every architecture model has isolated model-specific experiments and genuine unfoldable 3D layers', () => {
  // Verify zero Voltron MedXpertQA / RareBench leakage into non-Voltron models
  for (const m of MODEL_CATALOG) {
    if (m.id === 'voltron' || m.id === 'network') continue
    const blob = JSON.stringify(m)
    assert.equal(
      /MedXpertQA|RareBench|HealthBench/i.test(blob),
      false,
      `cross-model benchmark leaked into ${m.id}`,
    )
  }

  // Verify ALL custom architecture models produce unfold-compatible model + layer graphs (mix & collect)
  const fleetStub = { meta }
  const checks = [
    ['voltron', makeVoltronModelGraph(fleetStub, null), makeVoltronLayerGraph(fleetStub, null, 3)],
    [
      'inkling-24',
      makeInklingModelGraph(fleetStub, null, { unrolled: false }),
      makeInklingLayerGraph(fleetStub, null, 12, { unrolled: false }),
    ],
    [
      'inkling-48',
      makeInklingModelGraph(fleetStub, null, { unrolled: true }),
      makeInklingLayerGraph(fleetStub, null, 28, { unrolled: true }),
    ],
  ]
  for (const id of [
    'hobbylm-embed',
    'hobbylm-1b',
    'cua-s1',
    'zaya',
    'qwen-0.5b',
    'qwen3.5-4b',
    'qwen3.8-27b',
    'muse-glimmer-30b',
    'realtime1-mini',
    'jepa-anything',
    'synergy',
    'gpt-6.3-astra',
    'claude-opus-5.5',
    'gemini-4-neon',
  ]) {
    const spec = catalogById(id)
    checks.push([
      id,
      makeFamilyModelGraph(spec, null),
      makeFamilyLayerGraph(spec, null, Math.min(2, spec.archSpec.layers)),
    ])
  }

  for (const [name, modelG, layerG] of checks) {
    assert.ok(!modelG.staticLayout, `${name} should support full 3D unfold/pinch`)
    assert.ok(modelG.layerCount >= 2, `${name} missing layerCount`)
    const pm = prepare(modelG)
    const pd = prepare(layerG)
    assert.ok(pd.byId.get('mix'), `${name} detail graph missing mix boundary plate`)
    assert.ok(pd.byId.get('collect'), `${name} detail graph missing collect boundary plate`)
    const plan = arrange(pm, pd, layerG.layer, 1, 0)
    assert.ok(plan && pd.visible, `${name} arrange() unfold failed`)
  }
})

test('share payload builder and privacy-first visitor counter enforce offline zero-network and session deduplication', async () => {
  // Offline file:// and localhost resolve share URLs to public Vercel origin and make ZERO counter calls
  assert.equal(
    resolvePublicUrl('#voltron/layer/3', {
      protocol: 'file:',
      hostname: '',
      origin: 'null',
      pathname: '/index.html',
    }),
    'https://tensor-atlas.vercel.app/#voltron/layer/3',
  )
  assert.equal(resolveViewsEndpoint({ protocol: 'file:', hostname: '' }), null)
  assert.equal(resolveViewsEndpoint({ protocol: 'http:', hostname: '127.0.0.1' }), null)
  assert.equal(
    resolveViewsEndpoint({ protocol: 'https:', hostname: 'tensor-atlas.vercel.app' }),
    '/api/views',
  )
  assert.equal(
    resolveViewsEndpoint({ protocol: 'https:', hostname: 'kvnloo.github.io' }),
    'https://tensor-atlas.vercel.app/api/views',
  )

  const payload = buildSharePayload(
    {
      activeModel: 'voltron',
      view: 'layer',
      voltronStage: 3,
      sel: { layer: 3, part: 'proj-0' },
      sheetSnap: 'half',
      sheetTab: 'layer',
      cartridge: 1,
      showAudio: true,
    },
    { meta },
    {
      protocol: 'https:',
      hostname: 'tensor-atlas.vercel.app',
      origin: 'https://tensor-atlas.vercel.app',
      pathname: '/',
    },
  )
  assert.equal(payload.url, 'https://tensor-atlas.vercel.app/#voltron/layer/3/proj-0?lora=stoa&audio=1')
  assert.match(payload.xIntentUrl, /^https:\/\/x\.com\/intent\/tweet\?/)
  assert.ok(payload.markdown.includes(payload.url))
  assert.equal(formatVisitorCount(1248), '1,248')

  // First session visit POSTs; second visit in same session GETs without double-counting
  const calls = []
  const store = new Map()
  const fakeStorage = {
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
  }
  const pillEl = {
    hidden: true,
    attrs: {},
    setAttribute(k, v) {
      this.attrs[k] = v
    },
  }
  const countEl = { textContent: '' }
  const fakeFetch = async (url, opts) => {
    calls.push([url, opts.method])
    return { ok: true, json: async () => ({ views: opts.method === 'POST' ? 42 : 42 }) }
  }
  const loc = { protocol: 'https:', hostname: 'tensor-atlas.vercel.app' }
  const v1 = await initVisitorCounter({ pillEl, countEl, loc, storage: fakeStorage, fetchImpl: fakeFetch })
  assert.equal(v1, 42)
  assert.equal(pillEl.hidden, false)
  assert.equal(countEl.textContent, '42')
  const v2 = await initVisitorCounter({ pillEl, countEl, loc, storage: fakeStorage, fetchImpl: fakeFetch })
  assert.equal(v2, 42)
  assert.deepEqual(calls, [
    ['/api/views', 'POST'],
    ['/api/views', 'GET'],
  ])
})

test('defaultBrowserSound defaults ON and honors explicit mute persistence; chooseSwipeSnap steps decisively', () => {
  assert.equal(defaultBrowserSound({ getItem: () => null }), true)
  assert.equal(defaultBrowserSound({ getItem: () => '1' }), true)
  assert.equal(defaultBrowserSound({ getItem: () => '0' }), false)

  const snaps = computeSnaps({ H: 844, W: 390, peekH: 132, topLimit: 68 })
  // Subtle deliberate 55px upward swipe from peek must open to half (never stubbornly snap back!)
  assert.equal(
    chooseSwipeSnap({ y: snaps.peek - 55, s0: snaps.peek, v: -180, snaps, current: 'peek' }),
    'half',
  )
  // Subtle deliberate 55px downward swipe from half must fold back to peek
  assert.equal(
    chooseSwipeSnap({ y: snaps.half + 55, s0: snaps.half, v: 180, snaps, current: 'half' }),
    'peek',
  )
  // Fast upward flick from peek jumps straight to full
  assert.equal(
    chooseSwipeSnap({ y: snaps.peek - 120, s0: snaps.peek, v: -2600, snaps, current: 'peek' }),
    'full',
  )
})

test('Level-3 component metadata covers every 3D plate across Voltron, Inkling, and all 7 family models', () => {
  const fleetStub = { meta }
  const fakeWeights = {
    layerMain: () => new Int8Array(2048).map((_, i) => ((i * 37) % 251) - 125),
    layerSub: () => new Int8Array(384).map((_, i) => ((i * 29) % 251) - 125),
    layerGate: () => new Int8Array(256).map((_, i) => ((i * 19) % 251) - 125),
    derivedCrop: (seed, r, c) => new Int8Array(r * c).map((_, i) => (((i + seed) * 31) % 251) - 125),
  }

  // Voltron Conv (L01) and Full Attention (L03)
  for (const [layerNum, expectedCount] of [
    [1, 11],
    [3, 12],
  ]) {
    const graph = makeVoltronLayerGraph(fleetStub, fakeWeights, layerNum)
    const comps = componentsForLayer({
      activeModel: 'voltron',
      fleetData: fleetStub,
      weights: fakeWeights,
      layerNum,
    })
    assert.equal(comps.length, expectedCount)
    const graphIds = new Set(graph.plates.map(p => p.id))
    for (const c of comps) {
      assert.ok(graphIds.has(c.id), `Voltron L${layerNum} component ${c.id} missing from 3D graph`)
      assert.ok(c.crop && c.crop.length > 0, `Voltron L${layerNum} ${c.id} missing crop`)
    }
    const q = findComponent(comps, 'proj-0')
    const st = cropStats(q.crop, q.rms)
    assert.ok(st.count === 384 && st.rms > 0 && st.max > st.min)
    const cell = cellInfoAt(q.crop, q.rows, q.cols, 17, q.rms)
    assert.equal(cell.row, 1)
    assert.equal(cell.col, 1)
    assert.equal(cell.calibrated, true)
  }

  // Inkling (24 physical + 48 unrolled) and all 7 family models
  for (const [id, layerNum, unrolled] of [
    ['inkling', 12, false],
    ['inkling', 28, true],
    ['hobbylm-embed', 7, false],
    ['hobbylm-1b', 4, false],
    ['cua-s1', 2, false],
    ['zaya', 5, false],
    ['qwen-0.5b', 3, false],
    ['qwen3.5-4b', 6, false],
    ['qwen3.8-27b', 8, false],
  ]) {
    const graph =
      id === 'inkling'
        ? makeInklingLayerGraph(fleetStub, fakeWeights, layerNum, { unrolled })
        : makeFamilyLayerGraph(catalogById(id), fakeWeights, layerNum)
    const comps = componentsForLayer({
      activeModel: id,
      fleetData: fleetStub,
      weights: fakeWeights,
      layerNum,
      inklingUnrolled: unrolled,
    })
    assert.ok(comps.length >= 11, `Expected >=11 components for ${id}`)
    const graphIds = new Set(graph.plates.map(p => p.id))
    for (const c of comps) {
      assert.ok(graphIds.has(c.id), `${id} L${layerNum} component ${c.id} missing from 3D graph`)
      assert.equal(c.realWeights, false, `${id} must honestly label config schematic provenance`)
    }
  }
})

test('community breakthroughs, creator deep links (#c/...), Pareto Crowns, and Field Stamps stay honest & task-isolated', () => {
  // Verify @shinboson LookAtMyQuant breakthrough exact metadata & route round-trip
  const lamq = breakthroughBySlug('inkling-lookatmyquant')
  assert.ok(lamq, 'missing @shinboson Inkling LookAtMyQuant breakthrough')
  assert.equal(lamq.creator, '@shinboson')
  assert.equal(lamq.minGb, 0.62)
  assert.equal(lamq.tiers.length, 4)
  assert.ok(lamq.links.some(l => l.url.includes('shinmegamiboson/Inkling-2-Mini-LookAtMyQuant-0.6-8.7GB')))
  assert.ok(lamq.links.some(l => l.url.includes('x.com/shinboson/status/2132185216613540127')))

  // Every breakthrough points to a valid catalog model & public HTTPS links with provenance + harness
  for (const bt of COMMUNITY_BREAKTHROUGHS) {
    assert.ok(catalogById(bt.modelId), `invalid modelId ${bt.modelId}`)
    assert.ok(bt.harness && bt.provenance && bt.retrieved)
    assert.ok(bt.links.length >= 1)
    for (const l of bt.links) assert.match(l.url, /^https:\/\//)
  }

  // Deep link #c/inkling-lookatmyquant and #inkling/breakthrough/lookatmyquant parse cleanly
  const rShort = parseRoute('#c/inkling-lookatmyquant', { meta })
  assert.equal(rShort.model, 'inkling')
  assert.equal(rShort.breakthrough, 'inkling-lookatmyquant')
  assert.equal(rShort.tab, 'bench')
  assert.equal(rShort.snap, 'half')

  const rLong = parseRoute('#inkling/breakthrough/lookatmyquant', { meta })
  assert.equal(rLong.model, 'inkling')
  assert.equal(rLong.breakthrough, 'inkling-lookatmyquant')

  const ser = serializeRoute(
    {
      activeModel: 'inkling',
      view: 'model',
      inklingUnrolled: false,
      activeBreakthrough: 'inkling-lookatmyquant',
      btTier: '0.6gb',
      sheetTab: 'bench',
      sheetSnap: 'half',
    },
    { meta },
  )
  assert.equal(ser, '#c/inkling-lookatmyquant')

  // Hardware-tier Pareto Crown: at <=1 GB, @shinboson LookAtMyQuant (0.62 GB) takes Reasoning crown!
  assert.equal(minResidentGbForModel(catalogById('inkling')), 0.62)
  const crowns1g = paretoCrownsForTier(1.0)
  assert.equal(crowns1g.reasoning.id, 'inkling-lookatmyquant')
  assert.equal(crowns1g.specialists.modelId, 'hobbylm-embed')

  // Strict task-class separation: Embedders & GUI never appear in Reasoning leaderboard
  assert.equal(
    LEADERBOARD_ROWS.reasoning.some(r => r.modelId === 'hobbylm-embed' || r.modelId === 'cua-s1'),
    false,
  )
  assert.equal(RAM_TIERS.length, 5)

  // Field Stamps persist cleanly without popups
  const map = new Map()
  const store = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) }
  recordStamp({ modelId: 'inkling', stage: 'layer' }, store)
  const st = recordStamp(
    { modelId: 'inkling', stage: 'bench', breakthroughSlug: 'inkling-lookatmyquant' },
    store,
  )
  const sum = stampSummary(st)
  assert.equal(sum.stampedCount, 1)
  assert.equal(sum.seenBreakthroughs, 1)
  assert.ok(breakthroughsForModel('inkling').length >= 3)

  // 3D LookAtMyQuant, Halo BF16 & GSQ-RCO lenses build clean Inkling 3D graphs
  const gTrellis = makeInklingModelGraph({ meta }, null, {
    unrolled: false,
    breakthrough: 'inkling-lookatmyquant',
    btTier: '0.6gb',
  })
  assert.ok(gTrellis.labels.some(l => l.title.includes('LookAtMyQuant')))
  const gHalo = makeInklingModelGraph({ meta }, null, {
    unrolled: false,
    breakthrough: 'inkling-halo-bf16',
  })
  assert.ok(gHalo.labels.some(l => l.title.includes('Halo BF16')))
  const haloBt = breakthroughBySlug('inkling-halo-bf16')
  assert.ok(haloBt && haloBt.creator === '@pranavkarra' && haloBt.modelId === 'inkling')
  assert.equal(parseRoute('#c/inkling-halo-bf16', { meta }).breakthrough, 'inkling-halo-bf16')
  const gHaloH200 = makeInklingModelGraph({ meta }, null, {
    unrolled: false,
    breakthrough: 'inkling-halo-h200',
  })
  assert.ok(gHaloH200.labels.some(l => l.title.includes('Halo H200')))
  const haloH200Bt = breakthroughBySlug('inkling-halo-h200')
  assert.ok(haloH200Bt && haloH200Bt.creator === '@abhibuilds' && haloH200Bt.modelId === 'inkling')
  assert.equal(haloH200Bt.primaryMetric.value, 3.203)
  assert.ok(haloH200Bt.links.some(l => l.url === 'https://x.com/abhibuilds/status/2132168303334629734'))
  assert.ok(
    haloH200Bt.links.some(
      l => l.url === 'https://huggingface.co/spaces/abhinandanbuilds/halo-opt-inkling-writeup',
    ),
  )
  assert.equal(breakthroughBySlug('abhibuilds')?.slug, 'inkling-halo-h200')
  assert.equal(parseRoute('#c/inkling-halo-h200', { meta }).breakthrough, 'inkling-halo-h200')
  const museBt = breakthroughBySlug('muse-glimmer-halo-bf16')
  assert.ok(museBt && museBt.creator === '@clasher11102' && museBt.modelId === 'muse-glimmer-30b')
  assert.equal(museBt.primaryMetric.value, 2.034)
  assert.equal(breakthroughBySlug('clasher11102')?.slug, 'muse-glimmer-halo-bf16')
  assert.equal(parseRoute('#c/muse-glimmer-halo-bf16', { meta }).model, 'muse-glimmer-30b')
  assert.equal(parseRoute('#c/muse-glimmer-halo-bf16', { meta }).breakthrough, 'muse-glimmer-halo-bf16')
  const gMuseHalo = makeFamilyModelGraph(catalogById('muse-glimmer-30b'), null, {
    breakthrough: 'muse-glimmer-halo-bf16',
  })
  assert.ok(gMuseHalo.labels.some(l => l.title.includes('52L Knapsack')))
  const gRco = makeInklingModelGraph({ meta }, null, {
    unrolled: false,
    breakthrough: 'inkling-gsq-rco',
  })
  assert.ok(gRco.labels.some(l => l.title.includes('GSQ-RCO')))

  // 7 verified Inkling-2-Mini ecosystem breakthroughs & distinct 3D lenses
  for (const [slug, alias, expectedLabel] of [
    ['inkling-halo-cynoder', 'amw720386', 'Halo 9.72×'],
    ['inkling-halo-ihansel', 'ihansel', 'Halo B300'],
    ['inkling-hermes-adapted', 'harness-hub', 'Hermes AsyncGRPO'],
    ['inkling-harmonic-84', 'rapid-mlx', 'Period-3 Harmonic'],
    ['inkling-loop-surgery', 'natanfreeman', 'Block 17 · Heads 12–17'],
    ['inkling-selfspec', 'tarat122', 'Self-Spec'],
    ['inkling-dlsa', 'injaneity', 'D-LSA Sparse Router'],
  ]) {
    const bt = breakthroughBySlug(slug)
    assert.ok(bt && bt.modelId === 'inkling', `Missing breakthrough ${slug}`)
    assert.equal(breakthroughBySlug(alias)?.slug, slug, `Alias ${alias} must resolve to ${slug}`)
    assert.equal(parseRoute(`#c/${slug}`, { meta }).breakthrough, slug)
    assert.equal(parseRoute(`#c/${slug}`, { meta }).model, 'inkling')
    const g = makeInklingModelGraph({ meta }, null, { unrolled: false, breakthrough: slug })
    assert.ok(
      g.labels.some(l => l.title.includes(expectedLabel)),
      `3D lens for ${slug} missing expected label "${expectedLabel}"`,
    )
    const gUnrolled = makeInklingModelGraph({ meta }, null, { unrolled: true, breakthrough: slug })
    assert.equal(gUnrolled.plates.length, 50)
  }
  // Surgical loop patch specifically spotlights physical Block 17 & Block 23
  const gSurg = makeInklingModelGraph({ meta }, null, {
    unrolled: false,
    breakthrough: 'inkling-loop-surgery',
  })
  assert.ok(gSurg.labels.some(l => l.title.includes('Block 23 · Heads 12–17')))
  // Harmonic Period-3 lens adds double-orbit arcs (5 loop arcs vs 3 standard)
  const gBaseInk = makeInklingModelGraph({ meta }, null, { unrolled: false })
  const gHarm = makeInklingModelGraph({ meta }, null, {
    unrolled: false,
    breakthrough: 'inkling-harmonic-84',
  })
  assert.ok(gHarm.cables.length > gBaseInk.cables.length, 'Harmonic lens must add Orbit-2 loop arcs')

  // Public-safe Research Radar exporter strips internal lanes/IDs and deduplicates tracked breakthroughs
  const radarOut = extractPublicRadarCandidates({
    total_items: 1136,
    top_10: [
      {
        id: 'eee6995b',
        score: 90.75,
        lane: 't_39b69797 (inkling2_hardbench_climb)',
        title: 'harness-hub/Inkling-2-Mini-hermes-adapted · Hugging Face',
        url: 'https://huggingface.co/harness-hub/inkling-2-mini-hermes-adapted',
      },
      {
        id: '330f4b34',
        score: 86.58,
        lane: 't_39b69797',
        title: 'https://huggingface.co/spaces/ihansel/halo-opt-inkling/raw/main/index.html',
        url: 'https://huggingface.co/spaces/ihansel/halo-opt-inkling/raw/main/index.html',
      },
      {
        id: '012e58e4',
        score: 83.14,
        lane: 't_39b69797',
        title: 'kozhash/inkling2-dynamic-loop-router · Hugging Face',
        url: 'https://huggingface.co/kozhash/inkling2-dynamic-loop-router',
      },
      {
        id: 'bad1',
        score: 50,
        title: '/Users/secret/private t_12345678',
        url: 'http://127.0.0.1:11530/internal',
      },
    ],
  })
  assert.equal(radarOut.trackedCount, 2)
  assert.equal(radarOut.newCandidateCount, 1)
  assert.equal(radarOut.newCandidates[0].url, 'https://huggingface.co/kozhash/inkling2-dynamic-loop-router')
  assert.equal(radarOut.newCandidates[0].lane, undefined)
  assert.equal(normalizePublicUrl('http://127.0.0.1:8080/x'), null)
  assert.equal(cleanPublicTitle('/Users/kvn/secret'), null)

  // Edge crown NEVER compares HF download counts against measured tok/s
  assert.equal(crowns1g.edge.id, 'inkling-lamq-all')
  assert.equal(paretoCrownsForTier(4.0).edge.id, 'voltron-m5')

  // Preset-bound LookAtMyQuant command includes -p prompt & omits --memory-preset on default 1.6gb
  const cmd06 = commandForBreakthrough(lamq, '0.6gb')
  assert.ok(cmd06.includes('--memory-preset 0.6gb') && cmd06.includes('-p '))
  const cmd16 = commandForBreakthrough(lamq, '1.6gb')
  assert.ok(!cmd16.includes('--memory-preset') && cmd16.includes('-p '))
  const cmdAll = commandForBreakthrough(lamq, 'all')
  assert.ok(cmdAll.includes('--memory-preset all'))

  // Cross-model ?bt= mismatch is rejected cleanly
  const rMismatch = parseRoute('#voltron?bt=inkling-lookatmyquant', { meta })
  assert.equal(rMismatch.model, 'voltron')
  assert.equal(rMismatch.breakthrough, undefined)
})

test('100% color & directed-edge parity between 3D layer graphs and Level-3 component metadata across all 9 models', () => {
  const fleetStub = { meta }
  const fakeWeights = {
    layerMain: () => new Int8Array(24 * 16),
    layerSub: () => new Int8Array(24 * 16),
    layerGate: () => new Int8Array(16 * 16),
    derivedCrop: () => new Int8Array(24 * 16),
  }
  const cases = [
    ['voltron-conv', 'voltron', 1, false, makeVoltronLayerGraph(fleetStub, fakeWeights, 1)],
    ['voltron-full', 'voltron', 3, false, makeVoltronLayerGraph(fleetStub, fakeWeights, 3)],
    ['voltron-sliding', 'voltron', 5, false, makeVoltronLayerGraph(fleetStub, fakeWeights, 5)],
    [
      'inkling-24',
      'inkling',
      12,
      false,
      makeInklingLayerGraph(fleetStub, fakeWeights, 12, { unrolled: false }),
    ],
    [
      'inkling-48',
      'inkling',
      28,
      true,
      makeInklingLayerGraph(fleetStub, fakeWeights, 28, { unrolled: true }),
    ],
    [
      'hobbylm-embed-dense',
      'hobbylm-embed',
      1,
      false,
      makeFamilyLayerGraph(catalogById('hobbylm-embed'), fakeWeights, 1),
    ],
    [
      'hobbylm-embed-moe',
      'hobbylm-embed',
      7,
      false,
      makeFamilyLayerGraph(catalogById('hobbylm-embed'), fakeWeights, 7),
    ],
    ['hobbylm-1b', 'hobbylm-1b', 4, false, makeFamilyLayerGraph(catalogById('hobbylm-1b'), fakeWeights, 4)],
    ['cua-s1-l1', 'cua-s1', 1, false, makeFamilyLayerGraph(catalogById('cua-s1'), fakeWeights, 1)],
    ['cua-s1-l2', 'cua-s1', 2, false, makeFamilyLayerGraph(catalogById('cua-s1'), fakeWeights, 2)],
    ['zaya', 'zaya', 5, false, makeFamilyLayerGraph(catalogById('zaya'), fakeWeights, 5)],
    ['qwen-0.5b', 'qwen-0.5b', 3, false, makeFamilyLayerGraph(catalogById('qwen-0.5b'), fakeWeights, 3)],
    ['qwen3.5-4b', 'qwen3.5-4b', 6, false, makeFamilyLayerGraph(catalogById('qwen3.5-4b'), fakeWeights, 6)],
    [
      'qwen3.8-27b',
      'qwen3.8-27b',
      8,
      false,
      makeFamilyLayerGraph(catalogById('qwen3.8-27b'), fakeWeights, 8),
    ],
  ]

  for (const [label, activeModel, layerNum, unrolled, graph] of cases) {
    const comps = componentsForLayer({
      activeModel,
      fleetData: fleetStub,
      weights: fakeWeights,
      layerNum,
      inklingUnrolled: unrolled,
    })
    const plateById = new Map(graph.plates.map(p => [p.id, p]))
    assert.equal(comps.length, graph.plates.length, `${label}: component count mismatch vs 3D plates`)

    // 1. Exact 1:1 color parity for EVERY internal plate!
    for (const c of comps) {
      const p = plateById.get(c.id)
      assert.ok(p, `${label}: missing 3D plate for ${c.id}`)
      assert.equal(
        c.color.toLowerCase(),
        p.color.toLowerCase(),
        `${label} ${c.id}: component color ${c.color} !== 3D plate color ${p.color}`,
      )
    }

    // 2. Exact 1:1 directed edge parity between 3D cables and component feedsFrom/sendsTo!
    const graphEdges = new Set()
    for (const cable of graph.cables) {
      if (cable.source?.id && cable.target?.id) graphEdges.add(`${cable.source.id}->${cable.target.id}`)
    }
    const compOutEdges = new Set()
    const compInEdges = new Set()
    for (const c of comps) {
      for (const dst of c.sendsTo) compOutEdges.add(`${c.id}->${dst.id}`)
      for (const src of c.feedsFrom) compInEdges.add(`${src.id}->${c.id}`)
    }
    assert.deepEqual(
      [...compOutEdges].sort(),
      [...graphEdges].sort(),
      `${label}: sendsTo edges diverge from 3D graph cables`,
    )
    assert.deepEqual(
      [...compInEdges].sort(),
      [...graphEdges].sort(),
      `${label}: feedsFrom edges diverge from 3D graph cables`,
    )
  }

  // Verify specific physics/architecture wiring fixes:
  // - Voltron ShortConv C-gate (proj-2) bypasses ShortConv (memory) straight into conv.out_proj (attnOut)
  const vConv = componentsForLayer({
    activeModel: 'voltron',
    fleetData: fleetStub,
    weights: fakeWeights,
    layerNum: 1,
  })
  assert.deepEqual(
    findComponent(vConv, 'proj-2').sendsTo.map(x => x.id),
    ['attnOut'],
  )
  assert.deepEqual(
    findComponent(vConv, 'memory').feedsFrom.map(x => x.id),
    ['proj-0', 'proj-1'],
  )
  assert.deepEqual(
    findComponent(vConv, 'attnOut').feedsFrom.map(x => x.id),
    ['memory', 'proj-2'],
  )
  // - Inkling gate_attn (proj-3) bypasses GQA (memory) straight into wo_ud (attnOut) & uses 24Q/8KV
  const inkC = componentsForLayer({
    activeModel: 'inkling',
    fleetData: fleetStub,
    weights: fakeWeights,
    layerNum: 12,
  })
  assert.deepEqual(
    findComponent(inkC, 'proj-3').sendsTo.map(x => x.id),
    ['attnOut'],
  )
  assert.deepEqual(
    findComponent(inkC, 'memory').feedsFrom.map(x => x.id),
    ['proj-0', 'proj-1', 'proj-2'],
  )
  assert.deepEqual(
    findComponent(inkC, 'attnOut').feedsFrom.map(x => x.id),
    ['memory', 'proj-3'],
  )
  assert.deepEqual(findComponent(inkC, 'proj-0').shape, [3072, 2304])
})

test('first-time user discovery hints progress naturally, stay quiet on open sheets, and persist dismiss/reset', () => {
  const mem = new Map()
  const store = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) }

  let h = loadHintsState(store)
  assert.equal(hintsProgress(h).completed, 0)
  assert.equal(hintsProgress(h).total, HINT_STEPS.length)

  // Clean model peek shows initial orbit hint (tailored for desktop vs touch)
  const desk = selectActiveHint(h, { view: 'model', sheetSnap: 'peek', isTouch: false })
  const mob = selectActiveHint(h, { view: 'model', sheetSnap: 'peek', isTouch: true })
  assert.equal(desk.id, 'orbit')
  assert.ok(desk.text !== mob.text && mob.text.toLowerCase().includes('hold'))

  // Stays completely quiet when a breakthrough/records half or full sheet is already open in model view
  assert.equal(selectActiveHint(h, { view: 'model', sheetSnap: 'half' }), null)
  assert.equal(selectActiveHint(h, { view: 'scale', sheetSnap: 'peek' }), null)

  // Prioritizes X-ray component hint the moment user unfolds a layer
  const inLayer = selectActiveHint(h, { view: 'layer', sheetSnap: 'peek', hasPart: false })
  assert.equal(inLayer.id, 'component')
  assert.equal(selectActiveHint(h, { view: 'layer', sheetSnap: 'half', hasPart: true }), null)

  // Completing steps persists across reloads and advances cleanly
  h = markHintDone(h, 'orbit', store).state
  assert.equal(selectActiveHint(loadHintsState(store), { view: 'model', sheetSnap: 'peek' }).id, 'unfold')
  for (const s of HINT_STEPS) h = markHintDone(h, s.id, store).state
  assert.equal(hintsProgress(h).allDone, true)
  assert.equal(selectActiveHint(h, { view: 'model', sheetSnap: 'peek' }), null)

  // Resetting re-enables hints; dismissing silences permanently
  h = resetHints(store)
  assert.equal(hintsProgress(h).active, true)
  h = dismissHints(h, store)
  assert.equal(selectActiveHint(loadHintsState(store), { view: 'model', sheetSnap: 'peek' }), null)
})

test('minimal model organizer sorts by time/RAM/params/depth, filters by tech tags, and sticky timeline enforces dual-weight physics & DAG integrity', () => {
  // 1. Catalog metadata & minimal organizer
  assert.equal(MODEL_SORT_MODES.length, 5)
  assert.ok(MODEL_TECH_TAGS.length >= 8)
  const byTime = organizeModels(MODEL_CATALOG, { sort: 'time', minResidentGb: minResidentGbForModel })
  assert.equal(byTime[0].id, 'qwen-0.5b')
  assert.equal(byTime[byTime.length - 1].id, 'network')
  assert.equal(byTime[byTime.length - 2].id, 'synergy')

  const byRam = organizeModels(MODEL_CATALOG, { sort: 'ram', minResidentGb: minResidentGbForModel })
  assert.equal(byRam[0].id, 'cua-s1')
  assert.equal(byRam[1].id, 'hobbylm-embed')
  assert.equal(byRam[2].id, 'qwen-0.5b')
  assert.equal(byRam[3].id, 'inkling') // 617.6 MB @shinboson LookAtMyQuant!

  const byParams = organizeModels(MODEL_CATALOG, { sort: 'params' })
  assert.equal(byParams[0].id, 'cua-s1')
  assert.equal(byParams.filter(m => m.paramsB != null).at(-1).id, 'realtime1-mini')
  // Closed-weight refs publish no parameter count, so they sort after every open single-model entry
  assert.ok(byParams.filter(m => m.closedWeight).every(m => m.paramsB == null))

  const byDepth = organizeModels(MODEL_CATALOG, { sort: 'complexity' })
  assert.equal(byDepth[0].id, 'realtime1-mini')
  assert.equal(byDepth[1].id, 'muse-glimmer-30b')
  assert.equal(byDepth[2].id, 'inkling')

  const shortConv = organizeModels(MODEL_CATALOG, { tag: 'shortconv' }).map(m => m.id)
  assert.deepEqual(shortConv, ['voltron', 'inkling'])
  assert.deepEqual(
    organizeModels(MODEL_CATALOG, { tag: 'cca' }).map(m => m.id),
    ['zaya'],
  )
  assert.deepEqual(
    organizeModels(MODEL_CATALOG, { tag: 'byte-level' }).map(m => m.id),
    ['cua-s1'],
  )

  // 2. Timeline DAG integrity (chronological, acyclic parent links, verified paper URLs, valid exploreHash routes)
  assert.ok(TIMELINE_NODES.length >= 29, 'Expected >=29 NN & research milestones including AlexNet 2012')
  assert.ok(timelineNodeById('alexnet-2012'), 'Missing AlexNet 2012 milestone')
  assert.ok(timelineNodeById('lenet-1998'), 'Missing LeNet-5 1998 milestone')
  assert.ok(timelineNodeById('bahdanau-2014'), 'Missing Bahdanau Attention 2014 milestone')
  assert.ok(timelineNodeById('vit-scaling-2020'), 'Missing ViT & Scaling Laws 2020 milestone')
  assert.ok(timelineNodeById('ddpm-2020'), 'Missing DDPM Diffusion 2020 milestone')

  const domainsSeen = new Set()
  const rawLatex = /[\^_]\{|\\[a-zA-Z]+/
  const collectStrings = val => {
    if (typeof val === 'string') return [val]
    if (Array.isArray(val)) return val.flatMap(collectStrings)
    if (val && typeof val === 'object') return Object.values(val).flatMap(collectStrings)
    return []
  }
  const VALID_STRUCTURES = new Set(['single', 'pair', 'skip', 'lora', 'gated', 'moe', 'pyramid'])
  let prevPos = -1
  for (const n of TIMELINE_NODES) {
    assert.ok(n.pos > prevPos, `Timeline pos not strictly ascending at ${n.id}`)
    prevPos = n.pos
    domainsSeen.add(n.domain)
    assert.match(n.paperUrl || '', /^https:\/\//, `Missing verified HTTPS paperUrl on ${n.id}`)
    assert.ok(n.paperTitle && n.paperVenue, `Missing paperTitle/paperVenue on ${n.id}`)
    assert.ok(
      ['paper', 'model-card', 'repo'].includes(n.sourceKind),
      `Missing explicit sourceKind on ${n.id}`,
    )
    for (const ref of n.papers || []) {
      assert.match(ref.url || '', /^https:\/\//, `Invalid multi-paper URL on ${n.id}`)
      assert.ok(ref.venue && ref.title, `Missing multi-paper venue/title on ${n.id}`)
    }
    for (const txt of collectStrings(n)) {
      if (txt.startsWith('https://')) continue
      assert.equal(rawLatex.test(txt), false, `Raw LaTeX markup found in ${n.id}: ${txt}`)
    }
    for (const pid of n.parents) {
      const parent = timelineNodeById(pid)
      assert.ok(parent, `Missing parent ${pid} on ${n.id}`)
      assert.ok(parent.pos < n.pos, `Parent ${pid} must precede child ${n.id}`)
    }
    const parsedExplore = parseRoute(n.exploreHash, { meta })
    assert.ok(parsedExplore && typeof parsedExplore === 'object', `Invalid exploreHash on ${n.id}`)
    assert.equal(parsedExplore.view, 'concept', `Milestone ${n.id} must open a standalone #concept/ specimen`)
    assert.ok(
      n.concept && VALID_STRUCTURES.has(n.concept.structure),
      `Missing genuine concept spec on ${n.id}`,
    )
    assert.ok(Array.isArray(n.concept.supportedModels), `Missing explicit supportedModels on ${n.id}`)
    const gConcept = makeConceptSpecimenGraph(n, null)
    assert.ok(gConcept.plates.length >= 1, `Concept specimen ${n.id} must render at least 1 plate`)
    assert.equal(gConcept.conceptId, n.id)
  }
  for (const d of TIMELINE_DOMAINS) {
    if (d.id !== 'all') assert.ok(domainsSeen.has(d.id), `Missing timeline nodes for domain ${d.id}`)
  }
  assert.ok(timelineChildrenOf('transformer-2017').length >= 4)
  assert.ok(filterTimelineNodes('physics').every(n => n.domain === 'physics'))

  // 2b. Standalone #concept/<id> routing & truthful mechanism-to-model bridge (no false exact=true!)
  const rConcept = parseRoute('#concept/tensors-1900?from=inkling', { meta })
  assert.equal(rConcept.view, 'concept')
  assert.equal(rConcept.conceptId, 'tensors-1900')
  assert.equal(rConcept.fromModel, 'inkling')
  assert.equal(
    serializeRoute({
      view: 'concept',
      conceptId: 'tensors-1900',
      timelineReturnModel: 'inkling',
      sheetSnap: 'peek',
      sheetTab: 'primitive',
    }),
    '#concept/tensors-1900?from=inkling',
  )
  const tInk = resolveConceptModelTarget(timelineNodeById('tensors-1900'), 'inkling', MODEL_CATALOG)
  assert.equal(tInk.exact, true)
  assert.equal(tInk.modelId, 'inkling')
  assert.equal(tInk.modelName, 'Inkling-2-Mini')
  assert.ok(tInk.hash.startsWith('#inkling/layer/'))

  // AlexNet & DDPM are 2D CNN / diffusion ancestors — must report exact=false, isAnalogy=true!
  const tAlex = resolveConceptModelTarget(timelineNodeById('alexnet-2012'), 'muse-glimmer-30b', MODEL_CATALOG)
  assert.equal(tAlex.exact, false)
  assert.equal(tAlex.isAnalogy, true)
  assert.equal(tAlex.modelId, 'voltron')
  const tDdpm = resolveConceptModelTarget(timelineNodeById('ddpm-2020'), 'voltron', MODEL_CATALOG)
  assert.equal(tDdpm.exact, false)
  assert.equal(tDdpm.isAnalogy, true)
  // Inkling ShortConv maps to mix (Norm + attn_sconv k=4), NOT memory (Sliding Attention)!
  const tShortConvInk = resolveConceptModelTarget(
    timelineNodeById('hybrid-shortconv-2025'),
    'inkling',
    MODEL_CATALOG,
  )
  assert.equal(tShortConvInk.exact, true)
  assert.equal(tShortConvInk.part, 'mix')
  assert.equal(tShortConvInk.hash, '#inkling/layer/7/mix')
  // Stamp summary non-network denominator matches 17 explorable architectures (never 18 with network)
  const nonNetCount = MODEL_CATALOG.filter(m => m.id !== 'network').length
  assert.equal(nonNetCount, 17)
  assert.equal(stampSummary({}, nonNetCount).totalModels, 17)
  const tGqaMuse = resolveConceptModelTarget(timelineNodeById('gqa-2023'), 'muse-glimmer-30b', MODEL_CATALOG)
  assert.equal(tGqaMuse.exact, true)
  assert.ok(tGqaMuse.hash.startsWith('#muse-glimmer-30b/layer/'))

  const tMoeFallback = resolveConceptModelTarget(
    timelineNodeById('sparse-moe-2024'),
    'qwen-0.5b',
    MODEL_CATALOG,
  )
  assert.equal(tMoeFallback.exact, false)
  assert.equal(tMoeFallback.modelId, 'inkling')
  assert.equal(tMoeFallback.priorModelId, 'qwen-0.5b')

  // Evenly spaced display <-> authored round-trip stays strictly monotone
  for (const n of TIMELINE_NODES) {
    const rt = displayToAuthored(authoredToDisplay(n.pos))
    assert.ok(Math.abs(rt - n.pos) < 1e-6, `Display round-trip drift on ${n.id}`)
  }

  // 3. Dual-weight magnetic stickiness: major breakthroughs hard-lock wider & stronger than minor ones
  const tx = timelineNodeById('transformer-2017') // major
  const rms = timelineNodeById('rmsnorm-2019') // minor
  const hardLock = stickyTimelineSnap(tx.pos + 0.011)
  assert.equal(hardLock.activeNode.id, 'transformer-2017')
  assert.equal(hardLock.stickKind, 'hard')
  assert.equal(hardLock.locked, true)
  assert.equal(hardLock.visualPos, tx.pos)

  // Same 0.011 offset from minor node is NOT hard-locked (gentle soft pull instead!)
  const softPull = stickyTimelineSnap(rms.pos + 0.011)
  assert.equal(softPull.activeNode.id, 'rmsnorm-2019')
  assert.equal(softPull.stickKind, 'soft')
  assert.equal(softPull.locked, false)
  assert.ok(softPull.visualPos > rms.pos && softPull.visualPos < rms.pos + 0.011)

  // Close to minor node (0.004) softly locks
  const softLock = stickyTimelineSnap(rms.pos + 0.004)
  assert.equal(softLock.stickKind, 'soft')
  assert.equal(softLock.locked, true)
  assert.equal(softLock.visualPos, rms.pos)

  // 4. Deep-link route & share payload round-trip for #timeline/<slug>
  const rTl = parseRoute('#timeline/transformer-2017?domain=arch', { meta })
  assert.equal(rTl.timeline, true)
  assert.equal(rTl.timelineNode, 'transformer-2017')
  assert.equal(rTl.timelineDomain, 'arch')
  const serTl = serializeRoute({
    timelineOpen: true,
    timelineNodeId: 'transformer-2017',
    timelineDomain: 'arch',
  })
  assert.equal(serTl, '#timeline/transformer-2017?domain=arch')
  const shareTl = buildSharePayload({
    activeModel: 'voltron',
    timelineOpen: true,
    timelineNodeId: 'shannon-1948',
    timelineDomain: 'all',
  })
  assert.ok(shareTl.title.includes('1948'))
  assert.ok(shareTl.url.endsWith('#timeline/shannon-1948'))
})

test('mobile timeline display space is evenly spaced and round-trips authored pos', () => {
  const sorted = [...TL_ALL].sort((a, b) => a.pos - b.pos)
  const n = sorted.length
  sorted.forEach((node, i) => {
    assert.ok(Math.abs(authoredToDisplay(node.pos) - i / (n - 1)) < 1e-9)
    assert.ok(Math.abs(displayToAuthored(i / (n - 1)) - node.pos) < 1e-9)
  })
  for (const p of [sorted[0].pos, 0.2, 0.5, 0.77, sorted[n - 1].pos]) {
    assert.ok(Math.abs(displayToAuthored(authoredToDisplay(p)) - p) < 1e-9, 'round trip ' + p)
  }
  // monotone
  let prev = -1
  for (let p = 0; p <= 1; p += 0.01) {
    const d = authoredToDisplay(p)
    assert.ok(d >= prev)
    prev = d
  }
  // tape gap >= 50px on 1200px
  // 2520px tape spacing across all 43 milestones stays >= 50px (60px per tick)
  assert.ok(2520 / (n - 1) >= 50)
  const snap = stickyTimelineSnapDisplay(authoredToDisplay(sorted[10].pos), filterTimelineNodes('all'))
  assert.equal(snap.activeNode.id, sorted[10].id)
})

test('sweep-audit: colour, contrast, pixels, outcome, shift, repetition, overlap, recall', () => {
  const white = audit.parseColor('rgb(255, 255, 255)')
  const black = audit.parseColor('rgba(0,0,0,1)')
  assert.ok(Math.abs(audit.contrastRatio(white, black) - 21) < 0.01)
  assert.equal(audit.requiredContrast(14, 400), 4.5)
  assert.equal(audit.requiredContrast(24, 400), 3)
  assert.equal(audit.requiredContrast(19, 700), 3)
  const mix = audit.compositeColor({ r: 255, g: 0, b: 0, a: 0.5 }, { r: 0, g: 0, b: 0, a: 1 })
  assert.ok(Math.abs(mix.r - 127.5) < 0.01)
  assert.equal(audit.hasPixelVariation(new Uint8Array(4 * 5000).fill(9)), false)
  const noisy = new Uint8Array(4 * 5000).map((_, i) => (i * 37) % 251)
  assert.equal(audit.hasPixelVariation(noisy), true)
  assert.equal(audit.controlOutcome({ hash: '#a' }, { hash: '#a' }).ok, false)
  assert.deepEqual(audit.controlOutcome({ hash: '#a' }, { hash: '#b' }).changed, ['hash'])
  const mk = ys => ys.map(y => ({ rects: { head: { y } }, overlayH: 844, scrollH: 844 }))
  assert.equal(audit.checkLayoutShift(mk([0, 0, 0.4]), { tolerance: 0.5 }).ok, true)
  assert.equal(audit.checkLayoutShift(mk([0, 3]), { tolerance: 1 }).ok, false)
  assert.equal(audit.checkLayoutShift([], {}).ok, false)
  assert.equal(audit.checkGlobalRepetition(['Layer 3 · FooModel'], ['FooModel']).ok, false)
  assert.equal(audit.checkGlobalRepetition(['Layer 3 · local'], ['FooModel']).ok, true)
  assert.equal(
    audit.checkTickOverlap([
      { id: 'a', left: 0, right: 40 },
      { id: 'b', left: 30, right: 70 },
    ]).ok,
    false,
  )
  assert.equal(
    audit.checkTickOverlap([
      { id: 'a', left: 0, right: 40 },
      { id: 'b', left: 60, right: 90 },
    ]).ok,
    true,
  )
  const seeds = [{ seed: 's', detector: 'd', selector: '#x' }]
  assert.equal(audit.canaryRecall(seeds, [{ seed: 's', detector: 'd', selector: '#x' }]).ok, true)
  assert.equal(audit.canaryRecall(seeds, [{ seed: 's', detector: 'd', selector: '#y' }]).ok, false)
  assert.equal(typeof audit.auditDOM, 'function')
})

test('catalog tip text does not repeat model identity or install lines', () => {
  let testedProducers = 0
  for (const m of MODEL_CATALOG.filter(x => x.id !== 'network')) {
    const statFn = m.archSpec?.statAt || m.statAt
    const bodyFn = m.archSpec?.bodyAt || m.bodyAt
    const lines = [0, 1, 2, 3, 4, 5].flatMap(i => [statFn?.(i), bodyFn?.(i)].filter(Boolean))
    if (lines.length) testedProducers++
    for (const t of lines) {
      assert.ok(!String(t).toLowerCase().includes(String(m.name).toLowerCase()), m.id + ' repeats name: ' + t)
      if (m.tryCmd) assert.ok(!String(t).includes(m.tryCmd), m.id + ' repeats install')
    }
  }
  assert.ok(testedProducers >= 8, `Expected >= 8 archSpec producers tested, got ${testedProducers}`)
})

test('Fish Realtime-1 Mini (@pratikg), JEPA-Anything, Synergy Data Center of Geniuses & closed frontier refs stay honest and NaN-free', () => {
  const fish = catalogById('realtime1-mini')
  assert.equal(fish.family, 'voice')
  assert.equal(fish.paramsB, 36.0)
  const bt = breakthroughBySlug('fish-realtime1-mini-pratikg')
  assert.ok(bt && bt.modelId === 'realtime1-mini' && bt.creator === '@pratikg')
  assert.ok(bt.links.some(l => l.url.includes('2132582191402263000')))
  assert.ok(bt.links.some(l => l.url.includes('realtime1-mini-thinker-mlx-4bit')))
  assert.equal(
    parseRoute('#c/fish-realtime1-mini-pratikg', { meta }).breakthrough,
    'fish-realtime1-mini-pratikg',
  )

  const gVoice = makeFamilyModelGraph(fish, null, { breakthrough: 'fish-realtime1-mini-pratikg' })
  assert.equal(gVoice.fx?.mode, 'voice-duplex')

  // Synergy Wave (Data Center of Geniuses) exposes 6 tiers and real Wave 1 metrics
  const syn = catalogById('synergy')
  assert.equal(syn.family, 'fleet')
  assert.equal(syn.archSpec.layers, 6)
  assert.equal(parseRoute('#synergy/layer/3', { meta }).model, 'synergy')
  assert.equal(parseRoute('#synergy/layer/3', { meta }).layer, 3)

  // Closed-weight frontier models never fabricate params or internal matrix shapes
  for (const id of ['gpt-6.3-astra', 'claude-opus-5.5', 'gemini-4-neon']) {
    const m = catalogById(id)
    assert.equal(m.closedWeight, true)
    assert.equal(m.paramsB, null)
    const comps = componentsForLayer({ activeModel: id, fleetData: { meta }, weights: null, layerNum: 3 })
    assert.deepEqual(
      comps.map(c => c.id),
      ['mix', 'core', 'collect'],
    )
    assert.equal(/NaN|undefined/.test(JSON.stringify(comps)), false, `NaN/undefined in ${id} components`)
  }
  // Schematic OPF & Synergy components stay NaN-free
  for (const id of ['jepa-anything', 'synergy', 'realtime1-mini']) {
    const comps = componentsForLayer({ activeModel: id, fleetData: { meta }, weights: null, layerNum: 2 })
    assert.ok(comps.length >= 10)
    assert.equal(/NaN|undefined/.test(JSON.stringify(comps)), false, `NaN/undefined in ${id} components`)
  }
})

test('Kardashev Pareto frontier computes exact same-benchmark skyline across GPQA, LiveCodeBench, AA v5 & IPW + Commons card', () => {
  const synth = [
    { id: 'a', x: 1, y: 70 },
    { id: 'b', x: 2, y: 68 }, // dominated by a
    { id: 'c', x: 2, y: 80 }, // frontier
    { id: 'd', x: 2, y: 80 }, // tie with c (also non-dominated)
    { id: 'e', x: 5, y: 79 }, // dominated by c
    { id: 'f', x: 8, y: 92 }, // frontier
  ]
  const hull = computeParetoFrontier(synth, 'x', 'y').map(i => synth[i].id)
  assert.deepEqual(hull, ['a', 'c', 'f'])

  assert.deepEqual(
    PARETO_AXES.map(a => a.id),
    ['cost', 'joule', 'ram'],
  )
  assert.deepEqual(
    PARETO_BENCHMARKS.map(b => b.id),
    ['gpqa', 'lcb', 'aa'],
  )
  assert.equal(paretoBenchById('lcb').label, 'LiveCodeBench')
  assert.equal(fmtIpw(61.1, 35), '1.75 pts/W')
  assert.ok(PARETO_POINTS.some(p => p.id === 'synergy-l3a'))
  assert.ok(PARETO_POINTS.some(p => p.id === 'realtime1-mini'))
  assert.ok(PARETO_POINTS.some(p => p.id === 'gpt-6.3-astra' && p.closedWeight))

  for (const benchId of ['gpqa', 'lcb', 'aa']) {
    for (const axisId of ['cost', 'joule', 'ram']) {
      const layout = paretoLayout(axisId, benchId)
      assert.ok(layout.frontierIds.length >= 2, `bench ${benchId} axis ${axisId} frontier`)
      const html = renderParetoChartHtml({ axisId, benchId, selectedModelId: 'voltron' })
      assert.ok(html.includes('viewBox="0 0 560 220"'))
      assert.ok(html.includes('class="pareto-overlay"'))
      assert.ok(html.includes('data-pareto-model="'))
      assert.ok(html.includes(`data-pareto-bench-active="${benchId}"`))
    }
  }
  for (const axisId of ['cost', 'joule', 'ram']) {
    const r = parseRoute(`#pareto/${axisId}`, { meta })
    assert.equal(r.model, 'network')
    assert.equal(r.tab, 'fleet')
    assert.equal(r.paretoAxis, axisId)
    const ser = serializeRoute(
      { activeModel: 'network', view: 'model', sheetTab: 'fleet', paretoAxis: axisId, paretoBench: 'gpqa' },
      { meta },
    )
    assert.equal(ser, `#pareto/${axisId}`)
  }
  const rBench = parseRoute('#pareto/joule?bench=lcb', { meta })
  assert.equal(rBench.paretoAxis, 'joule')
  assert.equal(rBench.paretoBench, 'lcb')
  assert.equal(rBench.traceBench, undefined)
  assert.equal(
    serializeRoute(
      { activeModel: 'network', view: 'model', sheetTab: 'fleet', paretoAxis: 'joule', paretoBench: 'lcb' },
      { meta },
    ),
    '#pareto/joule?bench=lcb',
  )
  // Neural Commons group-experiments card renders inside #network Leaderboard
  const lbHtml = networkInspector({
    fleetData: { meta },
    selectedModelId: 'voltron-1.3',
    live: { mode: 'off', status: null },
    tab: 'fleet',
    paretoAxis: 'joule',
    paretoBench: 'lcb',
  })
  assert.ok(lbHtml.includes('kvnloo/neural-commons'))
  assert.ok(lbHtml.includes('@poetengineer__'))
  assert.ok(lbHtml.includes('#concept/poetengineer-culture-2026'))
})

test('Solar-system scale view builds cached 3D planets, honors #network?scale=solar, and stamps closed frontier refs', () => {
  const flat = makeSLMNetworkGraph({ meta }, null, 'voltron-1.3', { solarScale: false })
  const solar1 = makeSLMNetworkGraph({ meta }, null, 'voltron-1.3', { solarScale: true })
  const solar2 = makeSLMNetworkGraph({ meta }, null, 'gpt-6.3-astra', { solarScale: true })
  assert.equal(flat.extras?.length || 0, 0)
  assert.ok(solar1.extras.length > 0, 'solar view should provide 3D planet extras')
  assert.equal(solar1.solarScale, true)
  const closedLbls = solar1.labels.filter(l => /CLOSED/i.test(String(l.subtitle || '')))
  assert.ok(closedLbls.length >= 3, 'closed frontier planets must be explicitly stamped')
  // Module-level geometry/texture caching avoids leaking WebGL buffers across toggles
  const m1 = solar1.extras.find(o => o.isMesh && o.geometry?.type === 'SphereGeometry')
  const m2 = solar2.extras.find(o => o.isMesh && o.geometry?.type === 'SphereGeometry')
  assert.ok(m1 && m2 && m1.geometry === m2.geometry, 'solar sphere geometry must be cached')

  const r = parseRoute('#network?scale=solar', { meta })
  assert.equal(r.model, 'network')
  assert.equal(r.scale, 'solar')
  assert.equal(
    serializeRoute(
      { activeModel: 'network', view: 'model', netScale: 'solar', sheetTab: 'selected' },
      { meta },
    ),
    '#network?scale=solar',
  )
})

test('expanded 46-milestone timeline stays strictly monotonic with verified Voice, World/JEPA, IPW, Culture, RSI & Synergy nodes', () => {
  assert.equal(TIMELINE_NODES.length, 46)
  for (let i = 1; i < TIMELINE_NODES.length; i++) {
    assert.ok(
      TIMELINE_NODES[i].pos > TIMELINE_NODES[i - 1].pos,
      `non-monotonic pos at ${TIMELINE_NODES[i].id}`,
    )
  }
  for (const id of [
    'godel-machine-2003',
    'world-models-2018',
    'clip-2021',
    'ijepa-2023',
    'dreamerv3-2023',
    'llava-2023',
    'genie-2024',
    'moshi-2024',
    'dgm-alphaevolve-2025',
    'vjepa2-2025',
    'ipw-kardashev-2025',
    'jepa-anything-2026',
    'rsi-anything-2026',
    'fish-realtime-2026',
    'poetengineer-culture-2026',
    'synergy-wave-2026',
    'frontier-scale-2026',
  ]) {
    const n = timelineNodeById(id)
    assert.ok(n, `missing timeline milestone ${id}`)
    assert.match(n.paperUrl, /^https:\/\//)
    assert.ok(n.concept && n.concept.plateTitle, `missing 3D concept specimen for ${id}`)
    const g = makeConceptSpecimenGraph(n, null)
    assert.ok(g.plates.length >= 1)
  }
})

test('PostHog analytics proxy client stays strictly offline-safe and honors opt-out / DNT / event allowlist', () => {
  assert.equal(resolveTelemetryEndpoint({ protocol: 'file:', hostname: '' }), null)
  assert.equal(resolveTelemetryEndpoint({ protocol: 'http:', hostname: 'localhost' }), null)
  assert.equal(resolveTelemetryEndpoint({ protocol: 'http:', hostname: '127.0.0.1' }), null)
  assert.equal(
    resolveTelemetryEndpoint({ protocol: 'https:', hostname: 'tensor-atlas.vercel.app' }),
    '/api/telemetry',
  )
  assert.equal(
    resolveTelemetryEndpoint({ protocol: 'https:', hostname: 'kvnloo.github.io' }),
    'https://tensor-atlas.vercel.app/api/telemetry',
  )
  assert.equal(isTelemetryOptedOut({ nav: { doNotTrack: '1' } }), true)
  assert.equal(isTelemetryOptedOut({ nav: { globalPrivacyControl: true } }), true)
  assert.equal(sanitizeTelemetryPayload('unknown_evil_event', {}), null)
  const clean = sanitizeTelemetryPayload(
    'pareto_view',
    { axis: 'joule', bad$key: 'x', ok_num: 42 },
    's_test123456',
  )
  assert.deepEqual(clean, {
    event: 'pareto_view',
    distinct_id: 's_test123456',
    properties: { axis: 'joule', ok_num: 42 },
  })
  // Offline file:// makes zero network calls
  let calls = 0
  const offlineA = createAnalytics({
    loc: { protocol: 'file:', hostname: '' },
    nav: {},
    fetchImpl: () => {
      calls++
      return Promise.resolve({ ok: true })
    },
  })
  assert.equal(offlineA.track('model_switch', { to_model: 'voltron' }), false)
  assert.equal(calls, 0)
})
