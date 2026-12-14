import { scaleView } from './scale.js'
import { fillIcons, icon } from './icons.js'
import { SceneView } from './scene.js'
import { makeNetwork } from './network.js'
import {
  clean,
  esc,
  parts,
  clamp,
  two,
  examples,
  readPass,
  vectorFor,
  stageName,
  position,
  advance,
  maxTick,
  STAGES,
  FINAL,
  A,
  N,
  sparse,
  layerName,
} from './model.js'
import { wave, drawGrid, chanceRows } from './charts.js'
import { attachMenus } from './menus.js'
import { makeDialog } from './dialog.js'
import { layerInspector } from './inspect.js'
import { loadFleetData, OUTCOME_META } from './fleet/data.js'
import { loadVoltronWeights } from './fleet/weights.js'
import { createLiveBridge } from './fleet/live.js'
import {
  makeVoltronModelGraph,
  makeVoltronLayerGraph,
  makeInklingModelGraph,
  makeSLMNetworkGraph,
  makeSwarmTraceGraph,
  voltronLayerLabel,
} from './fleet/graphs.js'
import {
  MODEL_CATALOG,
  activeTraceContext,
  voltronInspector,
  inklingInspector,
  networkInspector,
  traceInspector,
  renderVoltronScale,
} from './fleet/panels.js'

const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
fillIcons()

const fleetData = loadFleetData()
const voltronWeights = loadVoltronWeights()

const state = {
  activeModel: 'voltron', // 'voltron' | 'inkling' | 'network' | 'qwen4'
  example: 'fox',
  view: 'model', // 'model' | 'layer' | 'scale' | 'trace'
  playing: false,
  tick: (examples.fox.count - 1) * STAGES,
  voltronTick: 3, // 0 = embed, 1..24 = layers, 25 = lm_head
  voltronStage: 3,
  speed: 1,
  step: 'token',
  collapsed: false,
  plain: false,
  grid: false,
  cursor: 1,
  cartridge: -1,
  showAudio: false,
  inklingUnrolled: false,
  netModelId: 'voltron-1.3',
  traceFrontier: 420.0,
  tracePlaying: false,
  traceSpeed: 1,
  traceBenchFilter: -1,
  traceSelectedItem: -1,
  traceSampleIndex: -1,
  traceMetrics: null,
  traceLastChapter: '',
  traceLastSampleKey: '',
}

let activeSwarmGraph = null
const trace = () => examples[state.example]
const scene = new SceneView($('#viewport'), selectPart)
let pass, frame, stamp, lastInspectorLayer
const read = () => ({ pass, frame, ex: trace(), layer: state.cursor, scene })
const inspector = $('#inspector')

const bridge = createLiveBridge(bs => {
  updateLiveChip(bs)
  if (state.activeModel === 'voltron' && bs.activeFrame >= 0 && bs.frames[bs.activeFrame]) {
    applyLiveFrameToVoltron(bs.frames[bs.activeFrame])
  }
  if (state.activeModel !== 'qwen4' && state.view !== 'scale') renderCustomInspector()
})

function applyLiveFrameToVoltron(lf) {
  if (!scene.model?.hasCustomWeights || state.activeModel !== 'voltron') return
  if (lf.layers) {
    for (const p of scene.model.plates) {
      if (p.layer && lf.layers[p.layer - 1]?.sample) {
        p.weights = Float32Array.from(lf.layers[p.layer - 1].sample)
      }
    }
    scene.refreshWeights()
  }
  const topPred = lf.top?.[0]?.token || '…'
  scene.labels.token(null, lf.token || 'token', topPred)
}

function updateLiveChip(bs) {
  const chip = $('#live-connect')
  const txt = $('#live-connect-text')
  if (!chip || !txt) return
  chip.dataset.mode = bs.mode
  if (bs.mode === 'offline') txt.textContent = 'Offline · :8749'
  else if (bs.mode === 'connecting') txt.textContent = 'Connecting…'
  else if (bs.mode === 'live') txt.textContent = 'Live · Voltron RT'
  else if (bs.mode === 'telemetry') {
    txt.textContent = bs.status?.mlx_admitted ? 'Telemetry · MLX ready' : 'Telemetry · MLX shed'
  }
}

function updateTitleChrome() {
  const isTrace = state.view === 'trace'
  const cat = MODEL_CATALOG.find(m => m.id === state.activeModel) || MODEL_CATALOG[0]
  $('#active-model-name').textContent = isTrace ? 'GCP Spot TPU Swarm' : cat.name
  $('#voltron-logo').hidden = !isTrace && state.activeModel === 'qwen4'
  $('#qwen-logo').hidden = isTrace || state.activeModel !== 'qwen4'
  $('#active-model-stats').innerHTML = isTrace ? traceStatsHtml() : cat.statsHtml

  const isVoltronModel = state.view === 'model' && state.activeModel === 'voltron'
  const isInklingModel = state.view === 'model' && state.activeModel === 'inkling'
  const isLayer = state.view === 'layer'

  $('#lora-btn').hidden = !isVoltronModel
  $('#audio-btn').hidden = !isVoltronModel
  $('#inkling-mode-btn').hidden = !isInklingModel
  $('#live-connect').hidden = state.activeModel === 'qwen4' && !isTrace
  $('#layers-menu').hidden = !isLayer

  const cartName =
    state.cartridge >= 0 && fleetData.meta.cartridges[state.cartridge]
      ? fleetData.meta.cartridges[state.cartridge].name.split(' ')[0] + ' ΔW'
      : 'LoRA'
  $('#lora-btn-label').textContent = cartName
  $('#audio-btn').classList.toggle('active', state.showAudio)
  $('#audio-btn').setAttribute('aria-pressed', String(state.showAudio))
  $('#inkling-mode-btn').textContent = state.inklingUnrolled ? '24 Physical' : '48 Unrolled'
  $('#inkling-mode-btn').classList.toggle('active', state.inklingUnrolled)

  // Show/hide trace player vs standard playback inside #player
  const traceFooter = $('#trace-player')
  traceFooter.hidden = !isTrace
  for (const sel of ['.sequence', '.timeline', '.transport']) {
    const el = $('#player ' + sel)
    if (el) el.hidden = isTrace
  }
  const isQwen = state.activeModel === 'qwen4'
  const unitBtn = $('#unit')
  if (unitBtn) unitBtn.hidden = !isQwen
  const fmtBtn = $('[data-action=format]')
  if (fmtBtn) fmtBtn.hidden = !isQwen
  if (isTrace) {
    $('#trace-legend').innerHTML = OUTCOME_META.map(
      o => `<span><i style="background:${o.color}"></i>${o.label}</span>`,
    ).join('')
  }
}

function computeLiveTraceMetrics(t) {
  const { items, meta } = fleetData
  let doneItems = 0,
    doneTokens = 0,
    liveRescues = 0
  for (let i = 0; i < items.count; i++) {
    if (items.initT[i] <= t + 0.001) {
      doneItems++
      doneTokens += items.tokens[i]
      if (items.outcome[i] === 2 && items.finalT[i] <= t + 0.001) liveRescues++
    }
  }
  let activeTokS = 0
  for (const ph of meta.phases || []) {
    if (t >= ph.t0 && t <= ph.t1 + 0.05 && ph.tokS > 0) activeTokS += ph.tokS
  }
  return { doneItems, doneTokens, activeTokS, liveRescues }
}

function traceStatsHtml() {
  const m = state.traceMetrics || computeLiveTraceMetrics(state.traceFrontier)
  const t = state.traceFrontier
  if (t >= 797.4) {
    return '<span><b>10,209</b> real items</span><i></i><span><b>18.76M</b> tokens</span><i></i><span><b>219</b> rescues</span><i></i><span><b>$2.76</b> Spot TPU</span><i></i><span><b>216k</b> tok/s<span class="optional"> engine peak</span></span>'
  }
  return `<span><b>${t.toFixed(1)}s</b> / 797.5s</span><i></i><span><b>${Math.round(m.activeTokS).toLocaleString('en-US')}</b> tok/s active</span><i></i><span><b>${m.doneItems.toLocaleString('en-US')}</b> / 10,209 items</span><i></i><span><b>${(m.doneTokens / 1e6).toFixed(2)}M</b> tok</span><i></i><span><b>${m.liveRescues}</b> rescues</span>`
}

function reflectTracePlay() {
  const btn = $('#trace-play')
  const atEnd = state.traceFrontier >= 797.4
  const label = state.tracePlaying ? 'Pause' : atEnd ? 'Replay' : 'Play'
  if (btn) {
    btn.innerHTML = icon(label === 'Replay' ? 'RefreshCw' : label, 18)
    btn.setAttribute('aria-label', label + ' GCP trace')
  }
  const mainBtn = $('.play:not(#trace-play)')
  if (mainBtn && state.activeModel !== 'qwen4') {
    mainBtn.innerHTML = icon(label === 'Replay' ? 'RefreshCw' : label, 20)
    mainBtn.setAttribute('aria-label', label)
    mainBtn.title = label + ' (Space)'
  }
}

function syncTraceState(renderPanel = false) {
  let m
  if (activeSwarmGraph) {
    m = activeSwarmGraph.updateSwarm({
      frontierS: state.traceFrontier,
      benchFilter: state.traceBenchFilter,
      selectedItem: state.traceSelectedItem,
      speed: state.traceSpeed,
    })
  } else {
    m = computeLiveTraceMetrics(state.traceFrontier)
  }
  state.traceMetrics = m
  const scrub = $('#trace-scrub')
  if (scrub) scrub.value = String(state.traceFrontier)
  const tEl = $('#trace-t')
  if (tEl) tEl.textContent = state.traceFrontier.toFixed(1) + 's'
  $$('[data-trace-spd]').forEach(b => b.classList.toggle('active', +b.dataset.traceSpd === state.traceSpeed))
  const spdSpan = $('#speed span')
  if (spdSpan && state.activeModel !== 'qwen4') spdSpan.textContent = state.traceSpeed + '×'

  if (state.view === 'trace') {
    $('#active-model-stats').innerHTML = traceStatsHtml()
  } else if (state.activeModel !== 'qwen4') {
    updateVoltronPlayer()
  }
  scene.dirty = true
  const ctx = activeTraceContext(fleetData, state.traceFrontier, state.traceSampleIndex)
  const chId = ctx.chapter?.id || ''
  const sKey = ctx.sample?.key || ''
  if (state.activeModel === 'voltron' && state.view === 'model') {
    const lf = bridge.state.activeFrame >= 0 ? bridge.state.frames[bridge.state.activeFrame] : null
    scene.labels.token(null, lf?.token || ctx.orbs[0], lf?.top?.[0]?.token || ctx.orbs[1])
  }
  if (renderPanel || chId !== state.traceLastChapter || sKey !== state.traceLastSampleKey) {
    if (chId !== state.traceLastChapter) state.traceSampleIndex = -1
    state.traceLastChapter = chId
    state.traceLastSampleKey = sKey
    renderCustomInspector()
  }
}

function mountActiveGraph({ keepLayer = false } = {}) {
  activeSwarmGraph = null
  if (state.view === 'trace') {
    const g = makeSwarmTraceGraph(fleetData, voltronWeights, {
      frontierS: state.traceFrontier,
      benchFilter: state.traceBenchFilter,
      selectedItem: state.traceSelectedItem,
    })
    activeSwarmGraph = g
    scene.setGraph(g, { homePose: { yaw: 0, pitch: 0.02, magnification: 1, x: 0, y: 0 }, instant: true })
    syncTraceState(true)
    reflectTracePlay()
    return
  }

  if (state.activeModel === 'voltron') {
    const g = makeVoltronModelGraph(fleetData, voltronWeights, {
      cartridge: state.cartridge,
      showAudio: state.showAudio,
    })
    scene.setGraph(g, {
      detailFactory: l => makeVoltronLayerGraph(fleetData, voltronWeights, l),
      homePose: { yaw: 0.5, pitch: 0.265, magnification: 1, x: 0, y: 0 },
      instant: true,
    })
    const lf = bridge.state.activeFrame >= 0 ? bridge.state.frames[bridge.state.activeFrame] : null
    const ctx = activeTraceContext(fleetData, state.traceFrontier, state.traceSampleIndex)
    scene.labels.token(null, lf?.token || ctx.orbs[0], lf?.top?.[0]?.token || ctx.orbs[1])
    if (keepLayer && state.view === 'layer') {
      const l = clamp(state.voltronStage, 1, 24)
      scene.set('layer', pass, l, false, false, trace())
    }
    return
  }

  if (state.activeModel === 'inkling') {
    const g = makeInklingModelGraph(fleetData, voltronWeights, { unrolled: state.inklingUnrolled })
    scene.setGraph(g, {
      homePose: { yaw: 0.44, pitch: 0.25, magnification: 1, x: 0, y: 0 },
      instant: true,
    })
    scene.labels.token(null, 'prompt', 'pass ×3')
    return
  }

  if (state.activeModel === 'network') {
    const g = makeSLMNetworkGraph(fleetData, voltronWeights, state.netModelId)
    scene.setGraph(g, {
      homePose: { yaw: 0.1, pitch: 0.16, magnification: 1, x: 0, y: 0 },
      instant: true,
    })
    return
  }

  // Qwen4-35B-A3B upstream 40-layer recorded reference
  scene.setGraph(makeNetwork('model'), {
    detailFactory: null,
    homePose: { yaw: 0.5, pitch: 0.265, magnification: 1, x: 0, y: 0 },
    instant: true,
  })
}

function updateVoltronPlayer() {
  const v = fleetData.meta.voltron
  const l = clamp(Math.round(state.voltronStage), 1, 24)
  const t = state.traceFrontier
  const m = state.traceMetrics || computeLiveTraceMetrics(t)
  const ctx = activeTraceContext(fleetData, t, state.traceSampleIndex)

  const scrub = $('#scrub')
  scrub.max = 797.5
  scrub.step = 0.5
  scrub.value = String(t)
  $('.timeline').style.setProperty('--pct', (t / 797.5) * 100 + '%')

  $('#now-text').textContent =
    `${t.toFixed(1)}s · ${ctx.chapter?.title?.split(' (')[0] || 'GCP Trace'} · ${Math.round(ctx.activeTokS).toLocaleString('en-US')} tok/s`
  $('#now-dot').style.background =
    ctx.chapter?.id === 'closure'
      ? 'var(--gold)'
      : ctx.chapter?.id === 'failover'
        ? 'var(--sky)'
        : 'var(--teal)'

  // Sequence strip shows the 6 clickable GCP Trace chapters directly on the main Model page!
  const sentence = $('#sentence')
  sentence.classList.remove('plain')
  const chapNames = [
    '1. Cold Load',
    '2. Fast Burst',
    '3. Spot Cut',
    '4. MATH Rescue',
    '5. Code & Med',
    '6. Failover',
  ]
  sentence.innerHTML = ctx.chapters
    .map(
      (ch, idx) =>
        `<button class="token ${ch.id === 'closure' ? 'gen' : ''}" data-trace-chap="${ch.t}" ${ch.id === ctx.chapter?.id ? 'aria-current="true"' : ''}>${chapNames[idx] || ch.id}</button>`,
    )
    .join('')
  revealToken()
  $('#token-count').textContent = `${m.doneItems.toLocaleString('en-US')} / 10,209`
  const unitEl = $('#token-unit')
  if (unitEl) unitEl.textContent = 'items'
  const exBtnSpan = $('[data-popup=examples] span')
  if (exBtnSpan) exBtnSpan.textContent = 'GCP Trace'
  const spdSpan = $('#speed span')
  if (spdSpan) spdSpan.textContent = state.traceSpeed + '×'
  const recBtn = $('#recording-label')
  if (recBtn) {
    recBtn.textContent =
      bridge.state.mode === 'live'
        ? 'Live Voltron MLX'
        : bridge.state.mode === 'telemetry'
          ? 'Live :8749 telemetry'
          : `${(m.doneTokens / 1e6).toFixed(2)}M / 18.76M tok`
  }
  $('#marks').innerHTML = ctx.chapters
    .map(ch => `<i style="left:${(100 * ch.t) / 797.5}%" class="${ch.t <= t ? 'before' : ''}"></i>`)
    .join('')

  // Sweep active layer smoothly across Voltron's 24 glowing sheets as GCP replay plays!
  const waveCycle = (t * 0.45) % 1
  const activeL = state.view === 'layer' ? l : 1 + Math.floor(waveCycle * 24)
  scene.current = state.view === 'layer' ? l : activeL
  if (state.view === 'model' && state.activeModel === 'voltron') scene.mark(activeL)
  scene.phase = state.view === 'layer' ? 0.5 : 0.04 + waveCycle * 0.92
  scene.dirty = true

  $('#layer-name').textContent = `Layer ${two(l)} · ${voltronLayerLabel(v.layerTypes[l - 1])}`
  $('#layer-stats').innerHTML =
    v.layerTypes[l - 1] === 'conv'
      ? '<span><b>ShortConv</b> k=7</span><i></i><span><b>2,048</b> hidden · <b>7,680</b> SwiGLU</span><i></i><span>Real BF16 weights</span>'
      : `<span><b>16Q / 4KV</b> GQA · head_dim 128</span><i></i><span>${v.layerTypes[l - 1] === 'full_attention' ? '<b>Full Attn</b> (C2C KV bridge)' : '<b>Sliding</b> w=256'}</span><i></i><span><b>7,680</b> SwiGLU</span>`

  $('[data-action=back]').disabled = t <= 0.1
  $('[data-action=next]').disabled = t >= 797.4
}

function renderCustomInspector() {
  if (state.collapsed) return
  if (state.view === 'trace') {
    inspector.innerHTML = traceInspector({
      fleetData,
      selectedItem: state.traceSelectedItem,
      benchFilter: state.traceBenchFilter,
      frontierS: state.traceFrontier,
      liveMetrics: state.traceMetrics,
      sampleIndex: state.traceSampleIndex,
    })
  } else if (state.activeModel === 'voltron') {
    inspector.innerHTML = voltronInspector({
      fleetData,
      weights: voltronWeights,
      stage: state.voltronStage,
      cursor: clamp(state.voltronStage, 1, 24),
      mode: state.view === 'layer' ? 'layer' : 'model',
      cartridge: state.cartridge,
      showAudio: state.showAudio,
      live: bridge.state,
      frontierS: state.traceFrontier,
      sampleIndex: state.traceSampleIndex,
      liveMetrics: state.traceMetrics || computeLiveTraceMetrics(state.traceFrontier),
    })
  } else if (state.activeModel === 'inkling') {
    inspector.innerHTML = inklingInspector({
      fleetData,
      unrolled: state.inklingUnrolled,
    })
  } else if (state.activeModel === 'network') {
    inspector.innerHTML = networkInspector({
      fleetData,
      selectedModelId: state.netModelId,
      live: bridge.state,
    })
  }
  bindInspectorEvents()
}

function bindInspectorEvents() {
  const form = inspector.querySelector('#voltron-rt-form')
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault()
      const val = inspector.querySelector('#voltron-rt-prompt')?.value?.trim()
      if (val) bridge.streamPrompt(val, 12)
    })
  }
}

function switchModel(modelId, { targetView = 'model' } = {}) {
  if (!MODEL_CATALOG.some(m => m.id === modelId)) return
  playing(false)
  state.activeModel = modelId
  if (targetView === 'layer' && (modelId === 'inkling' || modelId === 'network')) {
    state.view = 'model'
  } else {
    state.view = targetView
  }
  syncNavCurrent()
  updateTitleChrome()
  if (state.view === 'scale') {
    $('#explorer').hidden = true
    $('#parameters').hidden = false
    $('#player').hidden = true
    $('#app').classList.add('scale-view')
    renderActiveScale()
    return
  }
  $('#explorer').hidden = false
  $('#parameters').hidden = true
  $('#player').hidden = false
  $('#app').classList.remove('scale-view')
  $('#explorer').classList.toggle('is-layer', state.view === 'layer')
  $('#model-title').hidden = state.view === 'layer'
  $('#layer-title').hidden = state.view !== 'layer'
  $('#layer-alone').hidden = state.view !== 'layer'
  mountActiveGraph({ keepLayer: state.view === 'layer' })
  if (modelId === 'qwen4') {
    update(true)
  } else {
    updateVoltronPlayer()
    renderCustomInspector()
  }
  scene.resize()
}

function setVoltronStage(stage, openLayer = false) {
  state.voltronTick = clamp(stage, 0, 25)
  state.voltronStage = Math.round(state.voltronTick)
  updateVoltronPlayer()
  if (openLayer && state.voltronStage >= 1 && state.voltronStage <= 24) {
    if (state.view !== 'layer') {
      changeView('layer')
      return
    }
    scene.set('layer', pass, state.voltronStage, false, false, trace())
  } else if (state.view === 'layer' && state.voltronStage >= 1 && state.voltronStage <= 24) {
    scene.set('layer', pass, state.voltronStage, false, false, trace())
  }
  renderCustomInspector()
}

function renderActiveScale() {
  if (state.activeModel === 'qwen4') {
    renderQwenScale()
  } else {
    renderVoltronScale($('#parameters'), fleetData, state.activeModel, {
      onSelectLayer: l => {
        state.activeModel = 'voltron'
        state.voltronTick = l
        state.voltronStage = l
        switchModel('voltron', { targetView: 'layer' })
      },
    })
  }
}

const menus = attachMenus({
  state,
  playing,
  read,
  choose,
  seek,
  record: () => dialog.open('record'),
  join: () => {
    if (!state.plain) act('format')
  },
  fleetData,
  onModel: id => switchModel(id, { targetView: 'model' }),
  onLora: idx => {
    state.cartridge = idx
    updateTitleChrome()
    mountActiveGraph()
    renderCustomInspector()
  },
  onVoltronStage: st => setVoltronStage(st, state.view === 'layer' && st >= 1 && st <= 24),
  onTraceChapter: (t, sIdx = -1) => {
    state.traceFrontier = clamp(t, 0, 797.5)
    state.traceSampleIndex = sIdx
    syncTraceState(true)
    reflectTracePlay()
  },
})

const dialog = makeDialog({ scene, playing, seek, read, navigate: changeView, choose })

function tokenInspector() {
  const context = frame.index < trace().count
  return `<div class="ins-head"><h2>${icon('ScanSearch', 19)}Token inspector</h2>
    <button data-action="panel" class="square" aria-label="Hide inspector" title="Hide inspector">${icon('PanelRightClose', 17)}</button></div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Current token</span><span class="note">${context ? 'Prompt' : 'Generated'}</span></div>
      <div class="current-row"><strong class="focus-token ${clean(pass.text).length > 9 ? 'long' : ''}" title="${esc(parts(pass.text))}">${esc(clean(pass.text))}</strong><span class="token-meta">ID ${pass.id}</span></div>
      <button class="vector-preview" data-action="vector" aria-label="Explore all 2,048 vector dimensions">
        <span class="ins-line"><span class="ins-title">Token vector</span><span class="mini-link">2,048 dims ${icon('Maximize2', 13)}</span></span>
        <span class="wave">${state.grid ? '<canvas width="64" height="32" role="img" aria-label="64 by 32 signed activation grid"></canvas>' : wave(vectorFor(pass, frame.stage))}</span>
      </button>
      <div class="vec-legend">
        <span><i class="key"></i>Positive</span><span><i class="key negative"></i>Negative</span>
        <button data-action="grid" aria-pressed="${state.grid}" aria-label="Show all 2,048 values as a grid" title="${state.grid ? 'Switch to signed peaks' : 'Switch to the full 64 × 32 vector'}">
          ${state.grid ? icon('AudioLines', 14) + 'Peaks' : icon('Grid2x2', 13) + 'Grid'}
        </button>
      </div>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="ins-title">Next token probabilities</span>
      <button class="ins-row ins-action" data-action="probs" aria-label="Inspect the top 10 probabilities" title="Top 10 probabilities">${icon('ArrowUpRight', 16)}</button></div>
      <div class="predictions">${chanceRows(pass.choices.slice(0, 4))}</div>
      <div class="ins-bottom">${icon('Lightbulb', 15)}<span>${frame.index < trace().count - 1 ? 'The next token comes from the prompt.' : frame.index === trace().steps.length - 1 ? 'Recording complete. Scores preview a possible continuation.' : 'Greedy decoding picks the top score.'}</span></div>
    </div>`
}

function updateSentence() {
  const ex = trace()
  const n = Math.max(ex.count, frame.index + 1)
  let content = ''
  for (let i = 0; i < n; i++) {
    const s = ex.steps[i],
      active = i === frame.index
    if (!state.plain && i === ex.count) content += icon('ArrowRight', 18)
    content += `<button class="token ${i >= ex.count ? 'gen' : ''} ${i > frame.index ? 'after' : ''}" data-token="${i}" ${active ? 'aria-current="true"' : ''} title="${esc(parts(s.text))} · ID ${s.id}">${esc(state.plain ? s.text.replaceAll('\n', '↵') : clean(s.text))}</button>`
  }
  if (!state.plain && n === ex.count && n < ex.steps.length) content += icon('ArrowRight', 18)
  if (n < ex.steps.length) content += '<i class="caret"></i>'
  const sentence = $('#sentence')
  sentence.classList.toggle('plain', state.plain)
  sentence.innerHTML = content
  revealToken()
  $('#token-count').textContent = `${frame.index + 1} / ${ex.steps.length}`
  const unitEl = $('#token-unit')
  if (unitEl) unitEl.textContent = 'tokens'
  const exBtnSpan = $('[data-popup=examples] span')
  if (exBtnSpan) exBtnSpan.textContent = 'Example'
  const spdSpan = $('#speed span')
  if (spdSpan) spdSpan.textContent = state.speed + '×'
  const recBtn = $('#recording-label')
  if (recBtn) recBtn.textContent = 'Recorded inference'
  $('#marks').innerHTML = ex.steps
    .map(
      (_, i) =>
        `<i style="left:${(100 * i * STAGES) / maxTick(ex)}%" class="${i <= frame.index ? 'before' : ''}"></i>`,
    )
    .join('')
  $('#announce').textContent = ex.steps
    .slice(0, n)
    .map(s => s.text)
    .join('')
}

function revealToken() {
  const sentence = $('#sentence')
  const current = sentence.querySelector('button[aria-current]')
  if (!current || !sentence.offsetWidth) return
  const container = sentence.getBoundingClientRect(),
    cell = current.getBoundingClientRect()
  if (cell.right > container.right - 16) sentence.scrollLeft += cell.right - container.right + 40
  if (cell.left < container.left + 8) sentence.scrollLeft -= container.left - cell.left + 20
}
new ResizeObserver(revealToken).observe($('#sentence'))

function update(force = false) {
  const ex = trace()
  const next = position(state.tick, ex)
  const changed = !frame || next.index !== frame.index || stamp !== state.example
  const newStage = force || changed || next.stage !== frame.stage
  frame = next
  if (changed) {
    pass = readPass(state.example, frame.index)
    stamp = state.example
  }
  if ((changed || force) && state.activeModel === 'qwen4') updateSentence()
  if (state.activeModel !== 'qwen4') {
    if (state.view !== 'scale' && state.view !== 'trace') updateVoltronPlayer()
    return
  }
  const atLayer = frame.stage > 0 && frame.stage < FINAL
  state.cursor = frame.layer
  const scrub = $('#scrub')
  scrub.step = 1
  scrub.max = maxTick(ex)
  scrub.value = Math.floor(state.tick)
  $('.timeline').style.setProperty('--pct', (state.tick / maxTick(ex)) * 100 + '%')
  if (newStage) {
    scrub.setAttribute(
      'aria-valuetext',
      `Token ${frame.index + 1}, ${clean(pass.text)}, ${stageName(frame.stage)}`,
    )
    const ended = state.tick >= maxTick(ex)
    $('#now-text').textContent = ended ? 'Example complete' : stageName(frame.stage)
    if (!state.playing) reflectPlayback()
    $('#now-dot').style.background = ['var(--teal)', 'var(--sky)', 'var(--violet)', 'var(--gold)'][
      ['embed', 'attention', 'moe', 'output'].indexOf(frame.kind)
    ]
    if (state.view !== 'scale' && state.view !== 'trace') {
      scene.set(state.view, pass, state.cursor, frame.kind === 'moe', state.playing, ex)
      if (!state.collapsed) {
        if (
          force ||
          changed ||
          !inspector.querySelector('.wave') ||
          (state.view === 'layer' && state.cursor !== lastInspectorLayer)
        ) {
          inspector.innerHTML =
            state.view === 'layer' ? layerInspector(pass, frame, state.cursor) : tokenInspector()
          lastInspectorLayer = state.cursor
        } else {
          if (!state.grid || state.view === 'layer')
            inspector.querySelector('.wave').innerHTML = wave(
              vectorFor(pass, frame.stage),
              state.view === 'layer' ? 96 : 116,
            )
          const text = inspector.querySelector('.layer-vector .mini-link')
          if (text)
            text.innerHTML =
              (frame.kind === 'moe'
                ? 'Experts'
                : frame.kind === 'attention'
                  ? 'Attention'
                  : stageName(frame.stage)) +
              ' · 2,048 ' +
              icon('Maximize2', 12)
        }
        if (state.grid && state.view === 'model')
          drawGrid(inspector.querySelector('.wave canvas'), vectorFor(pass, frame.stage))
      }
    }
    $('#layer-name').textContent = `Layer ${two(state.cursor)} · ${layerName(state.cursor)}`
    $('#layer-stats').innerHTML =
      `<span>16 ${sparse(state.cursor) ? 'query' : 'QK'}<span class="layer-extra"> heads</span> · ${sparse(state.cursor) ? '2 KV' : '32 V'}<span class="layer-extra"> heads</span></span><i></i><span>8 <span class="layer-extra">routed </span>experts + 1 shared</span>`
    $('[data-action=back]').disabled = state.tick <= 0
    $('[data-action=next]').disabled = state.tick >= maxTick(ex)
    scene.dirty = true
  }
  scene.current = atLayer ? frame.layer : 0
  if (newStage && state.view === 'model') scene.mark(atLayer ? frame.layer : 0)
  const local = ((state.tick % 1) + (frame.kind === 'moe' ? 1 : 0)) * 0.5
  scene.phase =
    state.view === 'model'
      ? frame.stage === 0
        ? 0.02
        : frame.stage === FINAL
          ? 0.98
          : 0.08 + ((frame.layer - 1 + local) * 0.84) / N
      : frame.stage === 0
        ? 0
        : frame.stage === FINAL
          ? 1
          : local
}

function reflectPlayback() {
  if (state.activeModel !== 'qwen4') {
    reflectTracePlay()
    return
  }
  const atEnd = state.tick >= maxTick(trace())
  const label = state.playing ? 'Pause' : atEnd ? 'Replay' : 'Play'
  const node = $('.play:not(#trace-play)')
  if (!node || node.getAttribute('aria-label') === label) return
  node.innerHTML = icon(label === 'Replay' ? 'RefreshCw' : label, 20)
  node.setAttribute('aria-label', label)
  node.title = label + ' (Space)'
}

function playing(flag) {
  if (state.activeModel !== 'qwen4') {
    state.tracePlaying = flag
    reflectTracePlay()
    scene.dirty = true
    return
  }
  state.playing = flag
  reflectPlayback()
  scene.dirty = true
}

function seek(tick) {
  playing(false)
  if (state.activeModel !== 'qwen4') {
    state.tracePlaying = false
    state.traceFrontier = clamp(tick, 0, 797.5)
    reflectTracePlay()
    syncTraceState(true)
    return
  }
  state.tick = clamp(tick, 0, maxTick(trace()))
  update(true)
}

function choose(key) {
  if (state.activeModel !== 'qwen4') {
    switchModel('qwen4')
  }
  if (key === 'custom') stamp = null
  state.example = key
  state.cursor = 1
  seek((trace().count - 1) * STAGES + (state.view === 'layer' ? 1 : 0))
}

function stepBy(dir, unit = state.step) {
  if (state.activeModel !== 'qwen4') {
    const chaps = fleetData.meta.chapters || []
    let idx = chaps.findIndex(c => state.traceFrontier >= c.t && state.traceFrontier <= c.tEnd + 0.05)
    if (idx < 0) idx = 0
    const next = chaps[clamp(idx + dir, 0, chaps.length - 1)]
    if (next) {
      state.traceFrontier = next.t
      state.traceSampleIndex = -1
      syncTraceState(true)
      reflectTracePlay()
    }
    return
  }
  const dest = advance(state.tick, trace(), unit, dir)
  if (
    ['token', 'word'].includes(unit) &&
    state.view === 'layer' &&
    dest < maxTick(trace()) &&
    Math.floor(dest / STAGES) !== frame.index
  )
    return seek(dest + frame.stage)
  seek(dest)
}

function selectPart(id) {
  playing(false)
  if (state.view === 'trace') {
    if (id.startsWith('item:')) {
      state.traceSelectedItem = +id.slice(5)
      syncTraceState(true)
    }
    return
  }
  if (state.activeModel === 'network') {
    if (id.startsWith('model:')) {
      const mid = id.split(':')[1]
      state.netModelId = mid
      mountActiveGraph()
      renderCustomInspector()
    }
    return
  }
  if (state.activeModel === 'voltron') {
    if (id === 'overview') {
      changeView('model')
    } else if (id.startsWith('layer-')) {
      const n = +id.slice(6)
      state.voltronTick = n
      state.voltronStage = n
      if (state.view !== 'layer') changeView('layer')
      else setVoltronStage(n, true)
    } else if (id === 'stack') {
      if (state.voltronStage < 1 || state.voltronStage > 24) state.voltronStage = 3
      changeView('layer')
    } else if (id === 'embed') {
      setVoltronStage(0)
    } else if (id === 'output') {
      setVoltronStage(25)
    }
    return
  }
  if (state.activeModel === 'inkling') {
    return
  }

  // Upstream Qwen4 picking
  if (id === 'overview') {
    changeView('model')
  } else if (id.startsWith('layer-')) {
    const n = +id.slice(6)
    if (frame.layer !== n || frame.stage === 0 || frame.stage === FINAL) seek(frame.index * STAGES + A(n))
    if (state.view !== 'layer') changeView('layer')
  } else if (id === 'token') {
    seek(frame.index * STAGES)
    dialog.open('vector')
  } else if (id === 'stack') {
    changeView('layer')
  } else if (id.startsWith('expert-')) {
    dialog.open('experts', { rank: +id.slice(7) })
  } else if (id.startsWith('projection-')) {
    const i = +id.slice(-1)
    const key = sparse(state.cursor)
      ? ['self_attn.q_proj', 'self_attn.k_proj', 'self_attn.v_proj'][i]
      : [
          'linear_attn.in_proj_qkv',
          'linear_attn.in_proj_a',
          'linear_attn.in_proj_b',
          'linear_attn.in_proj_z',
        ][i]
    dialog.open('matrices', { key })
  } else if (id === 'ple') {
    seek(frame.index * STAGES + A(2))
    dialog.open('ple')
  } else if (id === 'attnOut') {
    dialog.open('matrices', { key: sparse(state.cursor) ? 'self_attn.o_proj' : 'linear_attn.out_proj' })
  } else {
    dialog.open(id)
  }
}

function syncNavCurrent() {
  for (const button of $$('[data-view]')) {
    if (button.dataset.view === state.view) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  }
}

function changeView(view) {
  const previous = state.view
  if (view === 'layer' && (state.activeModel === 'inkling' || state.activeModel === 'network')) {
    state.activeModel = 'voltron'
  }
  state.view = view
  playing(false)
  syncNavCurrent()
  updateTitleChrome()

  const scale = view === 'scale'
  const layer = view === 'layer'
  const isTrace = view === 'trace'

  $('#explorer').hidden = scale
  $('#parameters').hidden = !scale
  $('#player').hidden = scale
  $('#app').classList.toggle('scale-view', scale)
  $('#explorer').classList.toggle('is-layer', layer)

  if (scale) {
    renderActiveScale()
    scene.clearHover()
    return
  }

  $('#model-title').hidden = layer
  $('#layer-title').hidden = !layer
  $('#layers-menu').hidden = !layer
  $('#layer-alone').hidden = !layer
  scene.clearHover()

  if (isTrace) {
    mountActiveGraph()
    renderCustomInspector()
    scene.resize()
    return
  }

  if (previous === 'trace') {
    mountActiveGraph({ keepLayer: layer })
  }

  if (state.activeModel === 'qwen4') {
    if (layer && (frame.stage === 0 || frame.stage === FINAL))
      state.tick = frame.index * STAGES + A(state.cursor)
    update(true)
  } else if (state.activeModel === 'voltron') {
    if (layer && (state.voltronStage < 1 || state.voltronStage > 24)) {
      state.voltronTick = 3
      state.voltronStage = 3
    }
    scene.set(layer ? 'layer' : 'model', pass, clamp(state.voltronStage, 1, 24), false, false, trace())
    updateVoltronPlayer()
    renderCustomInspector()
  } else {
    renderCustomInspector()
  }

  revealToken()
  scene.resize()
}

const renderQwenScale = scaleView($('#parameters'), { read, seek, navigate: changeView, open: dialog.open })

function fullscreenState() {
  const full = !!document.fullscreenElement || document.body.classList.contains('focus-mode')
  const btn = $('[data-action=fullscreen]')
  btn.title = full ? 'Exit full screen (F)' : 'Full screen (F)'
  btn.setAttribute('aria-label', full ? 'Exit full screen' : 'Full screen')
  btn.innerHTML = icon(full ? 'Minimize' : 'Maximize', 17)
  scene.resize()
}
document.addEventListener('fullscreenchange', fullscreenState)
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.body.classList.contains('focus-mode')) document.body.classList.remove('focus-mode')
    else await document.documentElement.requestFullscreen()
  } catch {
    document.body.classList.toggle('focus-mode')
  }
  fullscreenState()
}

function act(action) {
  switch (action) {
    case 'isolate':
      scene.isolate(!scene.isolated)
      $('#layer-alone').setAttribute('aria-checked', scene.isolated)
      break
    case 'plus':
      scene.zoom(1.23)
      break
    case 'minus':
      scene.zoom(0.812)
      break
    case 'resetView':
      scene.reset()
      break
    case 'play':
      if (state.view === 'trace' || state.activeModel !== 'qwen4') {
        if (state.traceFrontier >= 797.4) state.traceFrontier = 0
        state.tracePlaying = !state.tracePlaying
        reflectTracePlay()
        syncTraceState(true)
        break
      }
      if (state.tick >= maxTick(trace())) seek(0)
      playing(!state.playing)
      break
    case 'grid': {
      state.grid = !state.grid
      update(true)
      inspector.querySelector('[data-action=grid]')?.focus({ preventScroll: true })
      break
    }
    case 'format': {
      state.plain = !state.plain
      const format = $('[data-action=format]')
      format.innerHTML = icon(state.plain ? 'Braces' : 'Type', 16)
      format.title = state.plain ? 'Show individual tokens' : 'Show joined text'
      format.setAttribute('aria-label', format.title)
      format.setAttribute('aria-pressed', state.plain)
      if (state.activeModel === 'qwen4') updateSentence()
      break
    }
    case 'restart':
      if (state.activeModel === 'qwen4') seek(0)
      else {
        state.tracePlaying = false
        state.traceFrontier = 0
        reflectTracePlay()
        syncTraceState(true)
      }
      break
    case 'back':
    case 'next':
      stepBy(action === 'next' ? 1 : -1)
      break
    case 'prevLayer':
    case 'nextLayer':
      if (state.activeModel === 'voltron') {
        setVoltronStage(clamp(state.voltronStage + (action === 'nextLayer' ? 1 : -1), 1, 24), true)
      } else {
        seek(frame.index * STAGES + A(state.cursor + (action === 'nextLayer' ? 1 : -1)))
      }
      break
    case 'fullscreen':
      fullscreen()
      break
    case 'guide':
    case 'settings':
    case 'about':
    case 'attention':
    case 'experts':
    case 'flow':
    case 'layerHelp':
    case 'vector':
    case 'probs':
    case 'matrices':
    case 'ple':
      dialog.open(action)
      break
    case 'panel':
      state.collapsed = !state.collapsed
      $('#show-panel').hidden = !state.collapsed
      inspector.hidden = state.collapsed
      $('#explorer').classList.toggle('wide', state.collapsed)
      if (state.activeModel === 'qwen4') update(true)
      else renderCustomInspector()
      scene.resize()
      break
  }
}

document.addEventListener('click', e => {
  const button = e.target.closest('button')
  if (!button) return
  if (button.id === 'live-connect') {
    if (bridge.state.mode === 'offline') bridge.connect()
    else bridge.disconnect()
    return
  }
  if (button.hasAttribute('data-toggle-audio')) {
    state.showAudio = !state.showAudio
    updateTitleChrome()
    mountActiveGraph()
    renderCustomInspector()
    return
  }
  if (button.hasAttribute('data-toggle-inkling')) {
    state.inklingUnrolled = !state.inklingUnrolled
    updateTitleChrome()
    mountActiveGraph()
    renderCustomInspector()
    return
  }
  if (button.dataset.inklingMode) {
    state.inklingUnrolled = button.dataset.inklingMode === 'unrolled'
    updateTitleChrome()
    mountActiveGraph()
    renderCustomInspector()
    return
  }
  if (button.dataset.cart != null) {
    const idx = +button.dataset.cart
    state.cartridge = state.cartridge === idx ? -1 : idx
    updateTitleChrome()
    mountActiveGraph()
    renderCustomInspector()
    return
  }
  if (button.dataset.atlasUnfold != null) {
    state.voltronStage = clamp(+button.dataset.atlasUnfold, 1, 24)
    state.voltronTick = state.voltronStage
    changeView('layer')
    return
  }
  if (button.dataset.vstage != null) {
    setVoltronStage(+button.dataset.vstage, state.view === 'layer')
    return
  }
  if (button.dataset.netModel) {
    state.netModelId = button.dataset.netModel
    mountActiveGraph()
    renderCustomInspector()
    return
  }
  if (button.dataset.switchModel) {
    switchModel(button.dataset.switchModel, { targetView: 'model' })
    return
  }
  if (button.id === 'trace-play') {
    act('play')
    return
  }
  if (button.id === 'trace-restart') {
    state.tracePlaying = false
    state.traceFrontier = 0
    reflectTracePlay()
    syncTraceState(true)
    return
  }
  if (button.dataset.traceSpd != null) {
    state.traceSpeed = +button.dataset.traceSpd
    $$('[data-trace-spd]').forEach(b =>
      b.classList.toggle('active', +b.dataset.traceSpd === state.traceSpeed),
    )
    syncTraceState(false)
    return
  }
  if (button.dataset.traceChap != null) {
    state.traceFrontier = +button.dataset.traceChap
    state.traceSampleIndex = -1
    reflectTracePlay()
    syncTraceState(true)
    return
  }
  if (button.dataset.traceSample != null) {
    state.traceSampleIndex = +button.dataset.traceSample
    syncTraceState(true)
    return
  }
  if (button.dataset.traceBf != null) {
    state.traceBenchFilter = +button.dataset.traceBf
    $$('#trace-player [data-trace-bf]').forEach(b =>
      b.classList.toggle('active', +b.dataset.traceBf === state.traceBenchFilter),
    )
    syncTraceState(true)
    return
  }

  const { action, view, token, popup } = button.dataset
  if (popup) return menus.open(button)
  if (action) act(action)
  if (view) changeView(view)
  if (token != null) seek(+token * STAGES + (state.view === 'layer' ? frame.stage : 0))
})

$('#scrub').addEventListener('input', e => seek(+e.target.value))
$('#trace-scrub').addEventListener('input', e => {
  state.tracePlaying = false
  state.traceFrontier = +e.target.value
  reflectTracePlay()
  syncTraceState(true)
})

document.addEventListener('keydown', e => {
  if (dialog.isOpen() || !$('#popover').hidden || e.metaKey || e.altKey || e.ctrlKey) return
  if (e.target.matches('select,textarea,input:not(#scrub),[contenteditable]')) return
  if (e.key === '?' && !e.repeat) {
    e.preventDefault()
    return dialog.open('guide')
  }
  if (state.view === 'scale') return
  if (
    e.key === ' ' &&
    e.target.closest('button') &&
    e.target.matches(':focus-visible') &&
    !e.target.classList.contains('play')
  )
    return
  const key = e.key.toLowerCase()
  const action = {
    ' ': 'play',
    home: 'restart',
    '+': 'plus',
    '=': 'plus',
    '-': 'minus',
    r: 'resetView',
    i: 'panel',
    f: 'fullscreen',
  }[key]
  if (action) {
    if (!e.repeat || ['plus', 'minus'].includes(action)) act(action)
  } else if (key === 'arrowleft' || key === 'arrowright') {
    stepBy(key === 'arrowleft' ? -1 : 1, e.shiftKey ? 'layer' : state.step)
  } else if (key === 'o' && state.view === 'layer') act('isolate')
  else if (
    key === 'escape' &&
    state.view === 'layer' &&
    !document.body.classList.contains('focus-mode') &&
    !document.fullscreenElement
  )
    changeView('model')
  else if (key === 'l') scene.setLabels(!scene.showLabels)
  else if (key === 'escape' && document.body.classList.contains('focus-mode')) fullscreen()
  else if (key === 'end') seek(state.activeModel === 'qwen4' ? maxTick(trace()) : 797.5)
  else return
  e.preventDefault()
})

let prev = performance.now()
function loop(now) {
  const dt = Math.min(0.12, (now - prev) / 1000)
  prev = now
  if (state.view !== 'scale' && !dialog.isOpen()) {
    if (state.view === 'trace' || state.activeModel !== 'qwen4') {
      if (state.tracePlaying) {
        state.traceFrontier = Math.min(797.5, state.traceFrontier + dt * state.traceSpeed)
        if (state.traceFrontier >= 797.5) {
          state.tracePlaying = false
          reflectTracePlay()
        }
        syncTraceState(false)
      }
      const sparkSpeed = state.tracePlaying
        ? Math.max(0.08, Math.min(2.6, Math.sqrt(state.traceSpeed) * 0.65))
        : 0.3
      scene.tick(dt, now, state.tracePlaying, sparkSpeed)
    } else {
      if (state.playing) {
        state.tick = Math.min(maxTick(trace()), state.tick + (dt * state.speed * STAGES) / 4.6)
        if (state.tick >= maxTick(trace())) playing(false)
        update()
      }
      scene.tick(dt, now, state.playing, state.speed)
    }
  }
  requestAnimationFrame(loop)
}

function applyRouteHash() {
  const hash = (location.hash || '').replace(/^#/, '')
  if (hash === 'qwen4') {
    switchModel('qwen4', { targetView: 'model' })
  } else if (hash === 'inkling') {
    switchModel('inkling', { targetView: 'model' })
  } else if (hash === 'network') {
    switchModel('network', { targetView: 'model' })
  } else if (hash === 'trace' || hash === 'fleet/swarm') {
    changeView('trace')
  } else if (hash === 'layer' || hash === 'scale' || hash === 'model') {
    changeView(hash)
  } else {
    switchModel('voltron', { targetView: 'model' })
  }
}

update()
applyRouteHash()
window.addEventListener('hashchange', applyRouteHash)
requestAnimationFrame(loop)
