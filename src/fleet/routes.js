// Canonical deep-link router for Neural Atlas:
// Supports direct links to any model, layer, internal matrix plate, LoRA/Audio/loop experiment,
// SLM Network node, Parameters map, or GCP Trace chapter / timestamp / benchmark / sample / item.
// Pure ES module — zero DOM dependencies so it is unit-tested directly in Node.

import { MODEL_CATALOG } from './catalog.js'
import { breakthroughBySlug, RAM_TIERS, TASK_CLASSES } from './community.js'
import { TIMELINE_DOMAINS, timelineNodeById } from './timeline.js'

const VALID_MODELS = new Set(MODEL_CATALOG.map(m => m.id))
const VALID_TIERS = new Set(RAM_TIERS.map(t => t.id))
const VALID_LANES = new Set(Object.keys(TASK_CLASSES))
const VALID_TL_DOMAINS = new Set(TIMELINE_DOMAINS.map(d => d.id))
export const PARETO_AXIS_IDS = Object.freeze(['cost', 'joule', 'ram'])
export const PARETO_BENCH_IDS = Object.freeze(['gpqa', 'lcb', 'aa'])

export const LORA_SLUGS = ['shield', 'stoa', 'math', 'policy']

export const EXPERIMENT_PRESETS = Object.freeze({
  'gcp-216k': { view: 'trace', traceChapter: 'burst', traceT: 21.8, tab: 'story', snap: 'half' },
  'math500-rescue': {
    view: 'trace',
    traceChapter: 'closure',
    traceT: 348.4,
    traceSpeed: 0.125,
    traceBench: 'MATH-500',
    traceSample: 'math500_rescue',
    tab: 'story',
    snap: 'half',
  },
  'spot-preempt': { view: 'trace', traceChapter: 'math_spot', traceT: 178.4, tab: 'story', snap: 'half' },
  'rarebench-failover': {
    view: 'trace',
    traceChapter: 'failover',
    traceT: 727.0,
    traceBench: 'RareBench',
    tab: 'story',
    snap: 'half',
  },
  'audio-c2c': {
    model: 'voltron',
    view: 'model',
    layer: 3,
    audio: true,
    tab: 'layer',
    snap: 'half',
  },
  'stoa-lora': {
    model: 'voltron',
    view: 'model',
    layer: 3,
    lora: 1,
    tab: 'layer',
    snap: 'half',
  },
  'shield-lora': {
    model: 'voltron',
    view: 'model',
    layer: 1,
    lora: 0,
    tab: 'layer',
    snap: 'half',
  },
  'math-lora': {
    model: 'voltron',
    view: 'model',
    layer: 10,
    lora: 2,
    tab: 'layer',
    snap: 'half',
  },
  'inkling-48': {
    model: 'inkling',
    view: 'model',
    unrolled: true,
    layer: 19,
    tab: 'layer',
    snap: 'half',
  },
})

function resolveLora(val) {
  if (val == null || val === '' || val === 'none' || val === '-1') return -1
  const n = Number(val)
  if (Number.isInteger(n) && n >= 0 && n < LORA_SLUGS.length) return n
  const s = String(val).toLowerCase()
  const idx = LORA_SLUGS.findIndex(slug => s.includes(slug))
  return idx >= 0 ? idx : -1
}

function parseBool(v) {
  return v === '1' || v === 'true' || v === 'yes' || v === 'on'
}

function safeDecode(s) {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export function parseRoute(rawHash, fleetData = null) {
  const cleaned = String(rawHash || '')
    .trim()
    .replace(/^#\/?/, '')
  if (!cleaned) return { model: 'voltron', view: 'model' }

  const [pathPart, queryPart = ''] = cleaned.split('?')
  const segs = pathPart
    .split('/')
    .map(s => safeDecode(s).trim())
    .filter(Boolean)
  const q = new URLSearchParams(queryPart)

  const out = {}

  // Legacy hashes
  if (pathPart === 'fleet/swarm') {
    out.view = 'trace'
  } else if (segs[0] === 'timeline') {
    out.timeline = true
    const node = segs[1] ? timelineNodeById(segs[1]) : null
    out.timelineNode = node ? node.id : 'transformer-2017'
    if (q.has('domain') && VALID_TL_DOMAINS.has(q.get('domain').toLowerCase())) {
      out.timelineDomain = q.get('domain').toLowerCase()
    }
  } else if (segs[0] === 'concept' && segs[1]) {
    const node = timelineNodeById(segs[1])
    if (node) {
      out.view = 'concept'
      out.conceptId = node.id
      if (q.has('from') && VALID_MODELS.has(q.get('from'))) out.fromModel = q.get('from')
      out.tab = 'primitive'
      out.snap = 'peek'
    }
  } else if (segs[0] === 'c' && segs[1]) {
    const bt = breakthroughBySlug(segs[1])
    if (bt) {
      out.model = bt.modelId
      out.view = 'model'
      out.breakthrough = bt.slug
      out.tab = bt.modelId === 'voltron' ? 'try' : 'bench'
      out.snap = 'half'
      if (bt.fx?.cartridge != null) out.lora = bt.fx.cartridge
      if (bt.fx?.showAudio) out.audio = true
    }
  } else if (segs[0] === 'leaderboard') {
    out.model = 'network'
    out.view = 'model'
    out.tab = 'fleet'
    out.snap = 'half'
    if (segs[1] && VALID_TIERS.has(segs[1].toLowerCase())) out.ramTier = segs[1].toLowerCase()
    else if (segs[1] && VALID_LANES.has(segs[1].toLowerCase())) out.lbLane = segs[1].toLowerCase()
  } else if (segs[0] === 'pareto') {
    out.model = 'network'
    out.view = 'model'
    out.tab = 'fleet'
    out.snap = 'half'
    const axis = String(segs[1] || 'cost').toLowerCase()
    out.paretoAxis = PARETO_AXIS_IDS.includes(axis) ? axis : 'cost'
    const pb = String(q.get('bench') || '').toLowerCase()
    if (PARETO_BENCH_IDS.includes(pb)) out.paretoBench = pb
  } else if (segs[0] === 'exp' && segs[1] && EXPERIMENT_PRESETS[segs[1].toLowerCase()]) {
    Object.assign(out, EXPERIMENT_PRESETS[segs[1].toLowerCase()])
  } else if (segs[0] === 'trace') {
    out.view = 'trace'
    if (segs[1] === 'item' && segs[2] != null && Number.isFinite(+segs[2])) {
      out.traceItem = Math.max(0, Math.floor(+segs[2]) - 1) // 1-based in URL, 0-based internal
      out.tab = 'items'
      out.snap = 'half'
    } else if (segs[1]) {
      out.traceChapter = segs[1]
      out.tab = 'story'
      out.snap = 'half'
    }
  } else if (segs[0] === 'scale' || segs[0] === 'params') {
    out.view = 'scale'
  } else if (segs[0] === 'layer' || /^l\d+$/i.test(segs[0] || '')) {
    out.model = 'voltron'
    out.view = 'layer'
    const num = segs[0] === 'layer' ? +segs[1] : +segs[0].slice(1)
    if (Number.isFinite(num) && num >= 1) out.layer = Math.floor(num)
    if (segs[0] === 'layer' && segs[2]) out.part = segs[2]
    out.snap = 'half'
    out.tab = 'layer'
  } else if (segs[0] === 'model') {
    out.view = 'model'
  } else if (VALID_MODELS.has(segs[0])) {
    out.model = segs[0]
    out.view = 'model'
    let idx = 1
    if (out.model === 'inkling' && (segs[idx] === 'unrolled' || segs[idx] === '48')) {
      out.unrolled = true
      idx++
    } else if (out.model === 'inkling' && (segs[idx] === 'physical' || segs[idx] === '24')) {
      out.unrolled = false
      idx++
    }
    if (segs[idx] === 'params' || segs[idx] === 'scale') {
      out.view = 'scale'
    } else if (segs[idx] === 'breakthrough' && segs[idx + 1]) {
      const bt = breakthroughBySlug(segs[idx + 1])
      if (bt) {
        out.breakthrough = bt.slug
        out.tab = out.model === 'voltron' ? 'try' : 'bench'
        out.snap = 'half'
        if (bt.fx?.cartridge != null) out.lora = bt.fx.cartridge
        if (bt.fx?.showAudio) out.audio = true
      }
    } else if (segs[idx] === 'leaderboard' && out.model === 'network') {
      out.tab = 'fleet'
      out.snap = 'half'
    } else if (segs[idx] === 'layer' || /^l\d+$/i.test(segs[idx] || '')) {
      const n = segs[idx] === 'layer' ? +segs[idx + 1] : +segs[idx].slice(1)
      const partSeg = segs[idx] === 'layer' ? segs[idx + 2] : segs[idx + 1]
      if (Number.isFinite(n) && n >= 1) out.layer = Math.floor(n)
      // Every architecture model except SLM Network constellation supports true 3D layer unfold!
      out.view = out.model === 'network' ? 'model' : 'layer'
      if (partSeg) out.part = partSeg
      out.tab = 'layer'
      out.snap = 'half'
    } else if (out.model === 'network' && segs[idx]) {
      out.netModel = segs[idx]
      out.tab = 'selected'
      out.snap = 'half'
    }
  }

  // Query parameter overrides (can be combined with any model, layer, or trace path!)
  if (q.has('model') && VALID_MODELS.has(q.get('model'))) out.model = q.get('model')
  if (q.has('view') && ['model', 'layer', 'scale', 'trace'].includes(q.get('view'))) out.view = q.get('view')
  if (q.has('layer')) {
    const n = +q.get('layer')
    if (Number.isFinite(n) && n >= 1) out.layer = Math.floor(n)
  }
  if (q.has('part')) out.part = q.get('part')
  if (q.has('lora')) out.lora = resolveLora(q.get('lora'))
  if (q.has('audio')) out.audio = parseBool(q.get('audio'))
  if (q.has('unrolled')) out.unrolled = parseBool(q.get('unrolled'))
  if (q.has('t') && Number.isFinite(+q.get('t'))) out.traceT = Math.max(0, Math.min(797.5, +q.get('t')))
  if (q.has('chapter')) out.traceChapter = q.get('chapter')
  if (q.has('speed') && Number.isFinite(+q.get('speed')) && +q.get('speed') > 0)
    out.traceSpeed = +q.get('speed')
  if (q.has('bench')) {
    const rawBench = String(q.get('bench') || '')
    if (
      segs[0] === 'pareto' ||
      (out.model === 'network' && PARETO_BENCH_IDS.includes(rawBench.toLowerCase()))
    ) {
      if (PARETO_BENCH_IDS.includes(rawBench.toLowerCase())) out.paretoBench = rawBench.toLowerCase()
    } else {
      out.traceBench = rawBench
    }
  }
  if (q.has('sample')) out.traceSample = q.get('sample')
  if (q.has('item') && Number.isFinite(+q.get('item')))
    out.traceItem = Math.max(0, Math.floor(+q.get('item')) - 1)
  if (q.has('tab')) out.tab = q.get('tab')
  if (q.has('snap') && ['peek', 'half', 'full'].includes(q.get('snap'))) out.snap = q.get('snap')
  if (q.has('bt')) {
    const bt = breakthroughBySlug(q.get('bt'))
    if (bt && (!out.model || out.model === bt.modelId)) out.breakthrough = bt.slug
  }
  if (
    q.has('btTier') &&
    ['0.6gb', '1.6gb', '3.4gb', 'all', '4bit', '8bit', 'bf16'].includes(q.get('btTier'))
  ) {
    out.btTier = q.get('btTier')
  }
  if (q.has('tier') && VALID_TIERS.has(q.get('tier').toLowerCase())) out.ramTier = q.get('tier').toLowerCase()
  if (q.has('lane') && VALID_LANES.has(q.get('lane').toLowerCase())) out.lbLane = q.get('lane').toLowerCase()
  if (q.has('exp') && EXPERIMENT_PRESETS[q.get('exp').toLowerCase()]) {
    Object.assign(out, EXPERIMENT_PRESETS[q.get('exp').toLowerCase()])
  }
  // Solar-system scale lens is a #network-only view option
  if (q.get('scale') === 'solar' && (!out.model || out.model === 'network') && out.view !== 'trace') {
    out.model = 'network'
    if (!out.view) out.view = 'model'
    out.scale = 'solar'
  }

  // Resolve named chapter / bench / sample against fleetData when provided
  if (fleetData?.meta) {
    if (out.traceChapter && out.traceT == null) {
      const ch = (fleetData.meta.chapters || []).find(
        c => c.id.toLowerCase() === String(out.traceChapter).toLowerCase(),
      )
      if (ch) out.traceT = ch.t
    }
    if (out.traceBench != null) {
      const n = Number(out.traceBench)
      if (Number.isInteger(n) && n >= -1 && n < (fleetData.meta.benches || []).length) {
        out.traceBenchIdx = n
      } else {
        const needle = String(out.traceBench).toLowerCase()
        const idx = (fleetData.meta.benches || []).findIndex(b => b.name.toLowerCase().includes(needle))
        if (idx >= 0) out.traceBenchIdx = idx
      }
    }
    if (out.traceSample != null) {
      const idx = (fleetData.meta.samples || []).findIndex(
        s => s.key.toLowerCase() === String(out.traceSample).toLowerCase(),
      )
      if (idx >= 0) out.traceSampleIdx = idx
    }
  }

  return out
}

export function serializeRoute(state, fleetData = null) {
  const params = new URLSearchParams()
  if (state.timelineOpen) {
    const slug = state.timelineNodeId || 'transformer-2017'
    if (state.timelineDomain && state.timelineDomain !== 'all') {
      params.set('domain', state.timelineDomain)
    }
    const qs = params.toString()
    return `#timeline/${slug}${qs ? '?' + qs : ''}`
  }
  if (state.view === 'concept' && state.conceptId) {
    if (
      state.timelineReturnModel &&
      state.timelineReturnModel !== 'voltron' &&
      state.timelineReturnModel !== 'network'
    ) {
      params.set('from', state.timelineReturnModel)
    }
    if (state.sheetTab && state.sheetTab !== 'primitive' && state.sheetSnap !== 'peek') {
      params.set('tab', state.sheetTab)
    }
    if (state.sheetSnap && state.sheetSnap !== 'peek') {
      params.set('snap', state.sheetSnap)
    }
    const qs = params.toString()
    return `#concept/${state.conceptId}${qs ? '?' + qs : ''}`
  }
  let path = ''
  let defaultTab = 'layer'
  let defaultSnap = 'peek'

  if (state.view === 'trace') {
    defaultTab = 'story'
    if (state.traceSelectedItem >= 0) {
      path = `trace/item/${state.traceSelectedItem + 1}`
      defaultTab = 'items'
      defaultSnap = 'half'
    } else {
      const ch = (fleetData?.meta?.chapters || []).find(
        c => state.traceFrontier >= c.t && state.traceFrontier <= c.tEnd + 0.05,
      )
      path = ch ? `trace/${ch.id}` : 'trace'
      if (ch) defaultSnap = 'half'
    }
    if (Math.abs(state.traceFrontier - 420.0) > 0.25) {
      params.set('t', state.traceFrontier.toFixed(1))
    }
    if (state.traceSpeed !== 1) params.set('speed', String(state.traceSpeed))
    if (state.traceBenchFilter >= 0) {
      const b = fleetData?.meta?.benches?.[state.traceBenchFilter]
      params.set('bench', b ? b.name : String(state.traceBenchFilter))
    }
    if (state.traceSampleIndex >= 0) {
      const s = fleetData?.meta?.samples?.[state.traceSampleIndex]
      if (s?.key) params.set('sample', s.key)
    }
  } else if (state.view === 'scale') {
    path = `${state.activeModel}/params`
  } else if (state.activeModel === 'network') {
    defaultTab = 'selected'
    if (state.sheetTab === 'fleet') {
      path = PARETO_AXIS_IDS.includes(state.paretoAxis) ? `pareto/${state.paretoAxis}` : 'network/leaderboard'
      defaultTab = 'fleet'
      defaultSnap = 'half'
      if (PARETO_AXIS_IDS.includes(state.paretoAxis) && state.paretoBench && state.paretoBench !== 'gpqa') {
        params.set('bench', state.paretoBench)
      }
      if (state.lbLane && state.lbLane !== 'reasoning') params.set('lane', state.lbLane)
      if (state.ramTier && state.ramTier !== 'all') params.set('tier', state.ramTier)
    } else {
      path = state.netModelId ? `network/${state.netModelId}` : 'network'
      if (state.netModelId) defaultSnap = 'half'
    }
    if (state.netScale === 'solar') params.set('scale', 'solar')
  } else {
    if (state.view === 'model' && state.activeBreakthrough && !state.inklingUnrolled) {
      const bt = breakthroughBySlug(state.activeBreakthrough)
      if (bt && bt.modelId === state.activeModel) {
        path = `c/${bt.slug}`
        defaultTab = state.activeModel === 'voltron' ? 'try' : 'bench'
        defaultSnap = 'half'
        if (state.btTier && state.btTier !== '0.6gb') params.set('btTier', state.btTier)
        if (state.sheetTab && state.sheetTab !== defaultTab && state.sheetSnap !== 'peek') {
          params.set('tab', state.sheetTab)
        }
        if (state.sheetSnap && state.sheetSnap !== defaultSnap) {
          params.set('snap', state.sheetSnap)
        }
        const qs = params.toString()
        return '#' + path + (qs ? '?' + qs : '')
      }
    }
    path = state.activeModel
    if (state.activeModel === 'inkling' && state.inklingUnrolled) {
      path += '/unrolled'
    }
    const selLayer =
      state.activeModel === 'voltron'
        ? state.voltronStage >= 1 && state.voltronStage <= 24
          ? state.voltronStage
          : null
        : state.activeModel === 'qwen4'
          ? state.cursor || null
          : state.sel?.layer || null

    if (state.view === 'layer' && selLayer >= 1) {
      path += `/layer/${selLayer}`
      if (state.sel?.part) path += `/${encodeURIComponent(state.sel.part)}`
      defaultSnap = 'half'
    } else if (selLayer >= 1 && state.sheetSnap !== 'peek') {
      params.set('layer', String(selLayer))
      if (state.sel?.part) params.set('part', state.sel.part)
    }

    if (state.activeModel === 'voltron') {
      if (state.cartridge >= 0 && LORA_SLUGS[state.cartridge]) {
        params.set('lora', LORA_SLUGS[state.cartridge])
      }
      if (state.showAudio) params.set('audio', '1')
    }
    if (state.activeBreakthrough) {
      params.set('bt', state.activeBreakthrough)
      if (state.btTier && state.btTier !== '0.6gb') params.set('btTier', state.btTier)
    }
  }
  if (state.ramTier && state.ramTier !== 'all' && !params.has('tier')) {
    params.set('tier', state.ramTier)
  }

  if (state.view !== 'scale') {
    if (state.sheetTab && state.sheetTab !== defaultTab && state.sheetSnap !== 'peek') {
      params.set('tab', state.sheetTab)
    }
    if (state.sheetSnap && state.sheetSnap !== defaultSnap) {
      params.set('snap', state.sheetSnap)
    }
  }

  const qs = params.toString()
  return '#' + path + (qs ? '?' + qs : '')
}
