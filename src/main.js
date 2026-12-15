import { scaleView } from './scale.js'
import { fillIcons, icon } from './icons.js'
import { SceneView } from './scene.js'
import { mountPuzzles } from './fleet/puzzles.js'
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
  makeInklingLayerGraph,
  makeFamilyModelGraph,
  makeFamilyLayerGraph,
  makeSLMNetworkGraph,
  makeSwarmTraceGraph,
  makeConceptSpecimenGraph,
  voltronLayerLabel,
} from './fleet/graphs.js'
import {
  MODEL_CATALOG,
  catalogById,
  allNetworkModels,
  activeTraceContext,
  sheetTabsFor,
  layerCountFor,
  renderDepthReel,
  layerHeaderInfo,
  voltronInspector,
  inklingInspector,
  familyModelInspector,
  componentDetailInspector,
  networkInspector,
  traceInspector,
  conceptInspector,
  renderVoltronScale,
} from './fleet/panels.js'
import { componentsForLayer, findComponent, drawComponentHeatmap, cellInfoAt } from './fleet/components.js'
import { breakthroughBySlug, loadStamps, recordStamp } from './fleet/community.js'
import {
  HINT_STEPS,
  dismissHints,
  hintsProgress,
  loadHintsState,
  markHintDone,
  resetHints,
  selectActiveHint,
} from './fleet/hints.js'
import { createGlideSheet, flyDotToHeader, snapOnSelect } from './fleet/sheet.js'
import { parseRoute, serializeRoute } from './fleet/routes.js'
import { paretoPointById } from './fleet/pareto.js'
import { buildSharePayload, initVisitorCounter, resolvePublicUrl } from './fleet/share.js'
import { createAnalytics } from './fleet/analytics.js'
import {
  TIMELINE_DOMAINS,
  TIMELINE_NODES,
  filterTimelineNodes,
  resolveConceptModelTarget,
  stickyTimelineSnap,
  stickyTimelineSnapDisplay,
  authoredToDisplay,
  displayToAuthored,
  timelineChildrenOf,
  timelineNodeById,
} from './fleet/timeline.js'
import { haptic, stickySnap, getSoundFeel, setSoundFeel, onSoundChange } from './fleet/haptics.js'

const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
fillIcons()

const fleetData = loadFleetData()
const voltronWeights = loadVoltronWeights()
const analytics = createAnalytics()

const state = {
  activeModel: 'voltron',
  example: 'fox',
  view: 'model', // 'model' | 'layer' | 'scale' | 'trace'
  playing: false,
  tourPlaying: false,
  tourAccum: 0,
  tick: (examples.fox.count - 1) * STAGES,
  voltronTick: 3, // 0 = embed, 1..24 = layers, 25 = lm_head
  voltronStage: 3,
  sel: { layer: 3, part: null, diffLayers: null },
  sheetSnap: 'peek',
  sheetTab: 'layer',
  speed: 1,
  step: 'token',
  plain: false,
  grid: false,
  cursor: 1,
  cartridge: -1,
  showAudio: false,
  inklingUnrolled: false,
  activeBreakthrough: null,
  btTier: '0.6gb',
  ramTier: 'all',
  pickerSort: 'family',
  pickerTag: 'all',
  timelineOpen: false,
  timelineDomain: 'all',
  timelineNodeId: 'transformer-2017',
  timelinePos: 0.52,
  timelineRawPos: 0.52,
  timelineStick: 'hard',
  timelineLocked: true,
  conceptId: null,
  timelineReturnModel: 'voltron',
  lbLane: 'reasoning',
  stamps: loadStamps(),
  hints: loadHintsState(),
  netModelId: 'voltron-1.3',
  netScale: 'flat', // 'flat' | 'solar' (#network?scale=solar)
  paretoAxis: null, // null = default 'cost'; set by #pareto/<axis> or the axis pills
  paretoBench: 'gpqa', // 'gpqa' | 'lcb' | 'aa' (same-benchmark Y-axis on Kardashev Pareto chart)
  paretoPointId: null, // selected Pareto point (point id; several points can share one netId)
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
let hasMountedOnce = false
let voltronStripReady = false
let lastChapHighlight = ''
let lastMarkMask = -1
let suppressHashSync = false
let previewingSubPlate = null // { plateId, origWeights }
let reelDragActive = false
const trace = () => examples[state.example]
const scene = new SceneView($('#viewport'), selectPart)
let pass, frame, stamp, lastInspectorLayer
const read = () => ({
  pass,
  frame,
  ex: trace(),
  layer: state.cursor,
  scene,
  activeModel: state.activeModel,
  hints: state.hints,
})
const inspector = $('#inspector')
const stageFoot = $('#stage-foot')
const firstTimeHintEl = $('#first-time-hint')
let hintCelebrateTimer = null
let hintCelebrateText = ''
let hintAnchorEl = null
let lastHintOcc = 0

function clearHintAnchor() {
  if (hintAnchorEl) {
    hintAnchorEl.classList.remove('hint-pulse')
    hintAnchorEl = null
  }
}

function renderFirstTimeHint() {
  if (!firstTimeHintEl) return
  clearHintAnchor()
  if (state.view === 'concept' && state.conceptId) {
    const node = timelineNodeById(state.conceptId)
    if (node) {
      const target = resolveConceptModelTarget(node, state.timelineReturnModel, MODEL_CATALOG)
      const dom = TIMELINE_DOMAINS.find(d => d.id === node.domain) || TIMELINE_DOMAINS[0]
      const msg = target.exact
        ? `See this technology in ${target.modelName}`
        : target.isAnalogy
          ? target.analogyNote || `Analogy · compare in ${target.modelName}`
          : `Not in ${target.priorModelName} · see in ${target.modelName}`
      const actionLabel = target.isAnalogy ? `Compare ${target.modelName} ↗` : `Open ${target.modelName} ↗`
      firstTimeHintEl.hidden = false
      firstTimeHintEl.classList.remove('is-celebrate')
      firstTimeHintEl.dataset.hintStep = 'concept-bridge'
      $('#explorer')?.classList.add('has-active-hint')
      firstTimeHintEl.style.transform = `translate3d(-50%, ${-Math.round(lastHintOcc)}px, 0)`
      firstTimeHintEl.innerHTML = `<i class="fth-beacon" style="background:${node.concept?.accent || dom.color}" aria-hidden="true"></i>
        <div class="fth-body"><span class="fth-text">${esc(msg)}</span></div>
        <button type="button" class="fth-action" data-concept-goto="${esc(target.hash)}">${esc(actionLabel)}</button>
        <button type="button" class="fth-secondary" data-concept-timeline="${esc(node.id)}">← Timeline</button>`
      return
    }
  }
  if (hintCelebrateText) {
    firstTimeHintEl.hidden = false
    $('#explorer')?.classList.add('has-active-hint')
    firstTimeHintEl.classList.add('is-celebrate')
    firstTimeHintEl.style.transform = `translate3d(-50%, ${-Math.round(lastHintOcc)}px, 0)`
    firstTimeHintEl.innerHTML = `<i class="fth-beacon" aria-hidden="true"></i><span class="fth-text">${esc(hintCelebrateText)}</span>`
    return
  }
  const isTouch = matchMedia('(pointer: coarse)').matches || innerWidth <= 680
  const active = selectActiveHint(state.hints, {
    view: state.view,
    activeModel: state.activeModel,
    sheetSnap: state.sheetSnap,
    hasPart: !!state.sel.part,
    isTouch,
  })
  firstTimeHintEl.classList.remove('is-celebrate')
  if (!active) {
    firstTimeHintEl.hidden = true
    $('#explorer')?.classList.remove('has-active-hint')
    return
  }
  $('#explorer')?.classList.add('has-active-hint')
  const doneMap = state.hints.done || {}
  const dots = HINT_STEPS.map(
    s => `<i class="${doneMap[s.id] ? 'is-done' : s.id === active.id ? 'is-cur' : ''}"></i>`,
  ).join('')
  firstTimeHintEl.hidden = false
  firstTimeHintEl.dataset.hintStep = active.id
  firstTimeHintEl.style.transform = `translate3d(-50%, ${-Math.round(lastHintOcc)}px, 0)`
  firstTimeHintEl.innerHTML = `<i class="fth-beacon" aria-hidden="true"></i>
    <div class="fth-body">
      <span class="fth-dots" aria-hidden="true">${dots}</span>
      <span class="fth-text">${esc(active.text)}</span>
    </div>
    <button type="button" class="fth-action" data-hint-action="${esc(active.actionKind)}">${esc(active.actionLabel)} ›</button>
    <button type="button" class="fth-close" data-hint-dismiss aria-label="Dismiss hints" title="Dismiss hints (re-enable in Settings)">${icon('X', 13)}</button>`
  if (active.anchor) {
    hintAnchorEl = $(active.anchor)
    hintAnchorEl?.classList.add('hint-pulse')
  }
}

function completeHint(stepId, { celebrate = true } = {}) {
  const res = markHintDone(state.hints, stepId)
  if (!res.changed) return
  state.hints = res.state
  const prog = hintsProgress(state.hints)
  if (!state.hints.dismissed && celebrate) {
    haptic('keep')
    if (prog.allDone) {
      hintCelebrateText = 'All 5 spatial gestures explored · Replay anytime in Settings'
      clearTimeout(hintCelebrateTimer)
      renderFirstTimeHint()
      hintCelebrateTimer = setTimeout(() => {
        hintCelebrateText = ''
        renderFirstTimeHint()
      }, 2400)
      return
    }
  }
  renderFirstTimeHint()
}

scene.onOrbit = () => completeHint('orbit', { celebrate: false })

const canUnfoldModel = id => id !== 'network'
const usesVoltronTrace = () => state.view === 'trace' || state.activeModel === 'voltron'

// Unified Music Glide floating bottom deck (single-rAF lockstep with 3D orthographic frustum!)
const glideSheet = createGlideSheet({
  sheetEl: $('#sheet'),
  chromeEl: $('#sheet-chrome'),
  grabEl: $('#sheet-grab'),
  headerEl: $('#deck-header'),
  bodyEl: $('#sheet-body'),
  viewportEl: $('#viewport'),
  isReduced: () => scene.reduce,
  onOcclusion(occ, settle) {
    lastHintOcc = occ
    scene.setBottomOcclusion(occ, settle)
    if (stageFoot) {
      stageFoot.style.transform = `translate3d(0, ${-Math.round(occ)}px, 0)`
    }
    if (firstTimeHintEl && !firstTimeHintEl.hidden) {
      firstTimeHintEl.style.transform = `translate3d(-50%, ${-Math.round(occ)}px, 0)`
    }
  },
  onSnapChange(snap) {
    state.sheetSnap = snap
    const btn = $('#deck-snap-btn')
    if (btn) {
      btn.setAttribute('aria-label', snap === 'peek' ? 'Expand layer details' : 'Collapse layer details')
    }
    if (hasMountedOnce && !suppressHashSync && snap !== 'peek') completeHint('sheet', { celebrate: false })
    renderFirstTimeHint()
    syncUrlHash()
  },
  onSwipe(dir) {
    if (state.view === 'trace') {
      stepBy(dir)
      animateDeckTitle(dir)
      return
    }
    if (state.view === 'concept') {
      stepConcept(dir)
      animateDeckTitle(dir)
      return
    }
    if (state.activeModel === 'network') {
      const models = allNetworkModels(fleetData)
      const idx = Math.max(
        0,
        models.findIndex(m => m.id === state.netModelId),
      )
      const next = models[(idx + dir + models.length) % models.length]
      if (next) selectNetworkModel(next.id)
      animateDeckTitle(dir)
      return
    }
    stepLayer(dir)
    animateDeckTitle(dir)
  },
})

// Honest provenance for the Bars & Sinks 3D terrain: only components carrying a
// real extracted checkpoint crop say so; closed-weight & schematic plates stay labeled.
const terrainProvCache = new Map()
scene.terrainProvenance = id => {
  const lNum = state.activeModel === 'voltron' ? clamp(state.voltronStage || 3, 1, 24) : state.sel.layer || 1
  const key = `${state.activeModel}|${lNum}|${id}`
  if (!terrainProvCache.has(key)) {
    let comp = null
    try {
      comp = findComponent(
        componentsForLayer({
          activeModel: state.activeModel,
          fleetData,
          weights: voltronWeights,
          layerNum: lNum,
          inklingUnrolled: state.inklingUnrolled,
        }),
        id,
      )
    } catch {
      comp = null
    }
    const cat = catalogById(state.activeModel)
    terrainProvCache.set(
      key,
      cat?.closedWeight
        ? 'Closed-weight reference (opaque)'
        : comp?.realWeights && comp?.crop
          ? 'Real BF16 crop'
          : 'Spectral crop (synthetic)',
    )
  }
  return terrainProvCache.get(key)
}
scene.onPlanetDive = mid => selectNetworkModel(mid)
scene.isNetworkModel = () => state.activeModel === 'network'
scene.isSolarScaleActive = () => state.activeModel === 'network' && state.netScale === 'solar'
scene.onOpenSolarScale = () => setNetScale('solar')
// One quiet whisper star per scene: distilled lessons + 30-second interactive puzzles.
mountPuzzles(scene, $('#viewport'))

scene.onEmptyTap = () => {
  if (glideSheet.snap === 'full') glideSheet.to('half')
  else if (glideSheet.snap === 'half') glideSheet.to('peek')
}

function animateDeckTitle(dir) {
  const el = $('#deck-title')
  if (!el) return
  el.classList.remove('sw-l', 'sw-r')
  void el.offsetWidth
  el.classList.add(dir > 0 ? 'sw-l' : 'sw-r')
}

function syncUrlHash() {
  if (suppressHashSync) return
  const next = serializeRoute(state, fleetData)
  if (location.hash === next) return
  try {
    history.replaceState(null, '', next)
  } catch {
    // file:// sandboxes may restrict replaceState on opaque origins
  }
}

function copyDeepLink(explicitHash = null, feedbackBtn = null) {
  const hash = explicitHash || serializeRoute(state, fleetData)
  const fullUrl = resolvePublicUrl(hash)
  haptic('keep')
  navigator.clipboard?.writeText(fullUrl).catch(() => {})
  $('#announce').textContent = `Copied link ${hash}`
  const btn = feedbackBtn || $('#share-link-btn')
  if (btn) {
    btn.classList.add('copied')
    const lbl = btn.id === 'share-link-btn' ? $('#share-link-label') : null
    const orig = lbl ? lbl.textContent : null
    if (lbl) lbl.textContent = 'Copied ✓'
    setTimeout(() => {
      btn.classList.remove('copied')
      if (lbl && orig) lbl.textContent = orig
    }, 1600)
  }
}

function handleShareAction(kind) {
  const payload = buildSharePayload(state, fleetData)
  const shareBtn = $('#share-link-btn')
  const lbl = $('#share-link-label')
  const flash = msg => {
    if (!shareBtn || !lbl) return
    shareBtn.classList.add('copied')
    lbl.textContent = msg
    setTimeout(() => {
      shareBtn.classList.remove('copied')
      lbl.textContent = 'Share'
    }, 1600)
  }
  if (kind === 'copy-url') {
    copyDeepLink(payload.hash, shareBtn)
  } else if (kind === 'copy-md') {
    haptic('keep')
    navigator.clipboard?.writeText(payload.markdown).catch(() => {})
    $('#announce').textContent = 'Copied Markdown link'
    flash('MD copied ✓')
  } else if (kind === 'share-x') {
    haptic('keep')
    window.open(payload.xIntentUrl, '_blank', 'noopener,noreferrer')
  } else if (kind === 'native-share' && typeof navigator?.share === 'function') {
    haptic('keep')
    navigator
      .share({ title: payload.title, text: payload.text, url: payload.url })
      .then(() => flash('Shared ✓'))
      .catch(() => {})
  }
}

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

function ensureValidSheetTab() {
  const tabs = sheetTabsFor(state.activeModel, state.view)
  if (!tabs.some(t => t.id === state.sheetTab)) {
    state.sheetTab = tabs[0].id
  }
  return tabs
}

function syncDeckChrome(previewLayer = null) {
  const tabs = ensureValidSheetTab()
  const nav = $('#sheet-tabs')
  if (nav) {
    const activeIdx = Math.max(
      0,
      tabs.findIndex(t => t.id === state.sheetTab),
    )
    const sig = tabs.map(t => t.id + ':' + t.label).join('|')
    if (nav.dataset.sig !== sig) {
      nav.dataset.sig = sig
      nav.innerHTML =
        tabs
          .map(
            (t, idx) =>
              `<button type="button" role="tab" data-sheet-tab="${t.id}" aria-selected="${idx === activeIdx}">${esc(t.label)}</button>`,
          )
          .join('') + '<i class="vk" aria-hidden="true"></i>'
    } else {
      nav.querySelectorAll('[data-sheet-tab]').forEach((b, idx) => {
        b.setAttribute('aria-selected', String(idx === activeIdx))
      })
    }
    nav.style.setProperty('--n', String(tabs.length))
    nav.style.setProperty('--k', String(activeIdx))
  }

  const selLayer =
    previewLayer != null
      ? previewLayer
      : state.activeModel === 'qwen4'
        ? state.cursor
        : state.activeModel === 'voltron'
          ? state.view === 'model' && (state.voltronStage === 0 || state.voltronStage === 25)
            ? state.voltronStage
            : clamp(state.voltronStage || 3, 1, 24)
          : state.sel.layer || 1

  const info = layerHeaderInfo({
    activeModel: state.activeModel,
    view: state.view,
    fleetData,
    weights: voltronWeights,
    selectedLayer: selLayer,
    selectedPart: state.sel.part,
    activeBreakthrough: state.activeBreakthrough,
    btTier: state.btTier,
    inklingUnrolled: state.inklingUnrolled,
    netModelId: state.netModelId,
    frontierS: state.traceFrontier,
    sampleIndex: state.traceSampleIndex,
    frame,
    pass,
    conceptId: state.conceptId,
    timelineReturnModel: state.timelineReturnModel,
  })

  const dot = $('#deck-dot')
  if (dot) dot.style.setProperty('--dc', info.color)
  const titleEl = $('#deck-title')
  if (titleEl) titleEl.textContent = info.title
  const subEl = $('#deck-sub')
  if (subEl) subEl.textContent = info.sub
  const stEl = $('#deck-status-text')
  if (stEl) stEl.textContent = info.status

  const reel = $('#depth-reel')
  if (reel && !reelDragActive) {
    reel.innerHTML = renderDepthReel({
      activeModel: state.activeModel,
      view: state.view,
      fleetData,
      selectedLayer: selLayer,
      previewLayer,
      diffLayers: state.sel.diffLayers,
      inklingUnrolled: state.inklingUnrolled,
      netModelId: state.netModelId,
      frontierS: state.traceFrontier,
      conceptId: state.conceptId,
    })
  }

  // Show #player ONLY for models/tabs that genuinely own a playback trace!
  const player = $('#player')
  const showPlayer =
    state.view === 'trace' ||
    (state.activeModel === 'voltron' && state.sheetTab === 'trace') ||
    (state.activeModel === 'qwen4' && state.sheetTab === 'trace')
  if (player) player.hidden = !showPlayer

  // Sync compact mini play button in deck header
  const miniPlay = $('#deck-play-mini')
  if (miniPlay) {
    const isPlaying =
      state.activeModel === 'qwen4'
        ? state.playing
        : usesVoltronTrace()
          ? state.tracePlaying
          : state.tourPlaying
    miniPlay.innerHTML = icon(isPlaying ? 'Pause' : 'Play', 15)
    miniPlay.setAttribute('aria-label', isPlaying ? 'Pause' : 'Play')
    miniPlay.setAttribute('aria-pressed', String(!!isPlaying))
    miniPlay.classList.toggle('active', !!isPlaying)
    miniPlay.title = usesVoltronTrace()
      ? isPlaying
        ? 'Pause GCP trace (Space)'
        : 'Play GCP trace (Space)'
      : state.activeModel === 'qwen4'
        ? isPlaying
          ? 'Pause token trace (Space)'
          : 'Play token trace (Space)'
        : isPlaying
          ? 'Pause layer tour (Space)'
          : 'Auto-tour layers (Space)'
  }

  const totalL = layerCountFor(state.activeModel, state.inklingUnrolled)
  const prevBtn = $('[data-deck-step="-1"]')
  const nextBtn = $('[data-deck-step="1"]')
  if (prevBtn && nextBtn) {
    const hasSteps =
      totalL > 1 || state.view === 'trace' || state.view === 'concept' || state.activeModel === 'network'
    prevBtn.hidden = nextBtn.hidden = !hasSteps
    if (totalL > 1 && state.view !== 'trace' && state.view !== 'concept' && state.activeModel !== 'network') {
      prevBtn.disabled = selLayer <= 1
      nextBtn.disabled = selLayer >= totalL
    } else {
      prevBtn.disabled = nextBtn.disabled = false
    }
  }
}

function updateLayerHeader() {
  const nameEl = $('#layer-name')
  const statsEl = $('#layer-stats')
  if (!nameEl || !statsEl) return
  if (state.activeModel === 'voltron') {
    const v = fleetData.meta.voltron
    const l = clamp(Math.round(state.voltronStage || 3), 1, 24)
    nameEl.textContent = `Layer ${two(l)} · ${voltronLayerLabel(v.layerTypes[l - 1])}`
    statsEl.innerHTML =
      v.layerTypes[l - 1] === 'conv'
        ? '<span><b>ShortConv</b> k=7</span><i></i><span><b>2,048</b> hidden · <b>7,680</b> SwiGLU</span><i></i><span>Real BF16 weights</span>'
        : `<span><b>16Q / 4KV</b> GQA · head_dim 128</span><i></i><span>${v.layerTypes[l - 1] === 'full_attention' ? '<b>Full Attn</b> (C2C KV bridge)' : '<b>Sliding</b> w=256'}</span><i></i><span><b>7,680</b> SwiGLU</span>`
  } else if (state.activeModel === 'qwen4') {
    nameEl.textContent = `Layer ${two(state.cursor)} · ${layerName(state.cursor)}`
    statsEl.innerHTML = `<span>16 ${sparse(state.cursor) ? 'query' : 'QK'}<span class="layer-extra"> heads</span> · ${sparse(state.cursor) ? '2 KV' : '32 V'}<span class="layer-extra"> heads</span></span><i></i><span>8 <span class="layer-extra">routed </span>experts + 1 shared</span>`
  } else if (state.activeModel === 'inkling') {
    const total = state.inklingUnrolled ? 48 : 24
    const l = clamp(state.sel.layer || 1, 1, total)
    const isGlobal = (l - 1) % 6 === 5
    nameEl.textContent = `${state.inklingUnrolled ? 'Visit' : 'Block'} ${two(l)} / ${total}`
    statsEl.innerHTML = `<span><b>${isGlobal ? 'Global Attn' : 'Sliding w=1024'}</b></span><i></i><span><b>ShortConv</b> k=4</span><i></i><span><b>2,304</b> hidden · <b>3×</b> looped core</span>`
  } else {
    const cat = catalogById(state.activeModel)
    const a = cat?.archSpec
    if (a) {
      const l = clamp(state.sel.layer || 1, 1, a.layers)
      const isClosed = !!(cat.closedWeight || a.closedWeight)
      const isSynergy = cat.id === 'synergy'
      const isSchematic = !!a.schematicDim || typeof a.dim !== 'number'
      nameEl.textContent = isClosed
        ? `Stage ${two(l)} / ${a.layers} · ${a.labelAt(l - 1)}`
        : isSynergy
          ? `Tier ${two(l)} / ${a.layers} · ${a.labelAt(l - 1)}`
          : `Layer ${two(l)} / ${a.layers} · ${a.labelAt(l - 1)}`
      statsEl.innerHTML = isClosed
        ? '<span><b>CLOSED-WEIGHT · ESTIMATED SCALE</b></span><i></i><span>Public API specs only</span>'
        : isSynergy
          ? '<span><b>Synergy Wave Cascade</b></span><i></i><span>Chunk · Verify · Cache · Escalate</span>'
          : isSchematic
            ? '<span><b>Domain-agnostic OPF</b></span><i></i><span>Factorized latent world state</span>'
            : `<span><b>d = ${a.dim}</b></span><i></i><span>Config schematic · exact shapes</span>`
    }
  }
}

function updateTitleChrome() {
  const isTrace = state.view === 'trace'
  const isConcept = state.view === 'concept' && !!state.conceptId
  const conceptNode = isConcept ? timelineNodeById(state.conceptId) : null
  const conceptDom = conceptNode
    ? TIMELINE_DOMAINS.find(d => d.id === conceptNode.domain) || TIMELINE_DOMAINS[0]
    : null
  const cat = catalogById(state.activeModel)
  $('#active-model-name').textContent =
    isConcept && conceptNode ? conceptNode.title : isTrace ? 'GCP Spot TPU Swarm' : cat.name
  const famPill = $('#active-family-pill')
  if (famPill) {
    famPill.textContent =
      isConcept && conceptNode
        ? `${conceptNode.yearLabel} · ${conceptDom.label}`
        : isTrace
          ? 'GCP Spot TPU'
          : cat.familyLabel
    famPill.style.setProperty(
      '--fc',
      isConcept && conceptNode
        ? conceptNode.concept?.accent || conceptDom.color
        : isTrace
          ? '#46f5de'
          : cat.familyColor,
    )
  }
  const repoLink = $('#repo-link')
  const repoLabel = $('#repo-link-label')
  if (repoLink) {
    const primaryRepo =
      isConcept && conceptNode?.paperUrl
        ? { label: conceptNode.paperVenue || 'Original Paper', url: conceptNode.paperUrl }
        : isTrace
          ? { label: 'lfm3-mlx', url: 'https://github.com/kvnloo/lfm3-mlx' }
          : cat.repos?.[0] || { label: 'GitHub', url: 'https://github.com/kvnloo/neural-atlas' }
    repoLink.href = primaryRepo.url
    repoLink.title = `Open ${primaryRepo.label}`
    if (repoLabel) repoLabel.textContent = isConcept && conceptNode?.paperUrl ? 'Paper' : 'Repo'
  }
  $('#voltron-logo').hidden = !isTrace && !isConcept && state.activeModel === 'qwen4'
  $('#qwen-logo').hidden = isTrace || isConcept || state.activeModel !== 'qwen4'
  const activeBt = state.activeBreakthrough ? breakthroughBySlug(state.activeBreakthrough) : null
  if (isConcept && conceptNode) {
    $('#active-model-stats').innerHTML =
      `<span><b>${esc(conceptNode.equation)}</b></span><i></i><span>${esc(conceptNode.who)}</span>${conceptNode.paperVenue ? `<i></i><span>${esc(conceptNode.paperVenue)}</span>` : ''}`
  } else if (
    !isTrace &&
    activeBt &&
    activeBt.modelId === state.activeModel &&
    activeBt.slug === 'inkling-lookatmyquant' &&
    activeBt.tiers?.length
  ) {
    const tObj = activeBt.tiers.find(t => t.id === state.btTier) || activeBt.tiers[0]
    $('#active-model-stats').innerHTML =
      `<span><b>${esc(activeBt.creator)}</b> LookAtMyQuant</span><i></i><span><b>${esc(tObj.shortLabel || tObj.label)}</b> GPU RAM (0.5b+2b)</span><i></i><span><b>${esc(tObj.macro)}</b> BF16</span><i></i><span><b>${esc(tObj.m5TokS)}</b> M5 Max</span>`
  } else if (!isTrace && activeBt && activeBt.modelId === state.activeModel && activeBt.tiers?.length) {
    const tObj = activeBt.tiers.find(t => t.id === state.btTier) || activeBt.tiers[0]
    const parts = [
      `<span><b>${esc(activeBt.creator)}</b> ${esc(activeBt.title)}</span>`,
      `<span><b>${esc(tObj.label || tObj.shortLabel)}</b></span>`,
      tObj.m5TokS ? `<span><b>${esc(tObj.m5TokS)}</b></span>` : '',
      tObj.nvmeMbTok ? `<span>${esc(tObj.nvmeMbTok)}</span>` : '',
    ].filter(Boolean)
    $('#active-model-stats').innerHTML = parts.join('<i></i>')
  } else if (!isTrace && activeBt && activeBt.modelId === state.activeModel && activeBt.fx?.badge) {
    $('#active-model-stats').innerHTML =
      `<span><b>${esc(activeBt.creator)}</b></span><i></i><span><b>${esc(activeBt.title)}</b></span><i></i><span>${esc(activeBt.deltaPill)}</span>`
  } else {
    $('#active-model-stats').innerHTML = isTrace ? traceStatsHtml() : cat.statsHtml
  }

  const isVoltronModel = state.view === 'model' && state.activeModel === 'voltron'
  const isInkling = state.activeModel === 'inkling' && !isTrace && !isConcept
  const isLayer = state.view === 'layer'

  $('#lora-btn').hidden = !isVoltronModel
  $('#audio-btn').hidden = !isVoltronModel
  $('#inkling-mode-btn').hidden = !isInkling
  const solarBtn = $('#solar-scale-btn')
  if (solarBtn) {
    solarBtn.hidden = !(state.activeModel === 'network' && !isTrace && !isConcept)
    solarBtn.classList.toggle('active', state.netScale === 'solar')
    solarBtn.setAttribute('aria-pressed', String(state.netScale === 'solar'))
  }
  $('#live-connect').hidden =
    isConcept || (state.activeModel !== 'voltron' && state.activeModel !== 'network' && !isTrace)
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
  updateLayerHeader()
  syncDeckChrome()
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
  if (mainBtn && state.activeModel === 'voltron') {
    mainBtn.innerHTML = icon(label === 'Replay' ? 'RefreshCw' : label, 20)
    mainBtn.setAttribute('aria-label', label)
    mainBtn.title = label + ' (Space)'
  }
  syncDeckChrome()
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
  $$('#trace-player [data-trace-bf]').forEach(b =>
    b.classList.toggle('active', +b.dataset.traceBf === state.traceBenchFilter),
  )
  const spdSpan = $('#speed span')
  if (spdSpan && state.activeModel === 'voltron') spdSpan.textContent = state.traceSpeed + '×'

  if (state.view === 'trace') {
    $('#active-model-stats').innerHTML = traceStatsHtml()
  } else if (state.activeModel === 'voltron') {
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
  syncDeckChrome()
  if (renderPanel || chId !== state.traceLastChapter || sKey !== state.traceLastSampleKey) {
    if (chId !== state.traceLastChapter && !suppressHashSync) state.traceSampleIndex = -1
    state.traceLastChapter = chId
    state.traceLastSampleKey = sKey
    if (usesVoltronTrace()) renderCustomInspector()
  }
}

function mountActiveGraph({ keepLayer = false, preserveView = false } = {}) {
  activeSwarmGraph = null
  previewingSubPlate = null
  const instant = !hasMountedOnce || keepLayer
  hasMountedOnce = true
  if (state.view === 'concept' && state.conceptId) {
    const node = timelineNodeById(state.conceptId)
    if (node) {
      const g = makeConceptSpecimenGraph(node, voltronWeights)
      scene.setGraph(g, {
        homePose: { yaw: 0.34, pitch: 0.2, magnification: 1, x: 0, y: 0 },
        instant,
        preserveView,
      })
      scene.labels.token(null, node.concept?.inLabel || 'Input', node.concept?.outLabel || 'Output')
      return
    }
  }
  if (state.view === 'trace') {
    const g = makeSwarmTraceGraph(fleetData, voltronWeights, {
      frontierS: state.traceFrontier,
      benchFilter: state.traceBenchFilter,
      selectedItem: state.traceSelectedItem,
    })
    activeSwarmGraph = g
    scene.setGraph(g, {
      homePose: { yaw: 0, pitch: 0.02, magnification: 1, x: 0, y: 0 },
      instant,
      preserveView,
    })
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
      instant,
      preserveView,
    })
    const lf = bridge.state.activeFrame >= 0 ? bridge.state.frames[bridge.state.activeFrame] : null
    const ctx = activeTraceContext(fleetData, state.traceFrontier, state.traceSampleIndex)
    scene.labels.token(null, lf?.token || ctx.orbs[0], lf?.top?.[0]?.token || ctx.orbs[1])
    if (keepLayer && state.view === 'layer') {
      const l = clamp(state.voltronStage || 3, 1, 24)
      scene.set('layer', pass, l, false, false, trace())
    }
    return
  }

  if (state.activeModel === 'inkling') {
    const unrolled = state.inklingUnrolled
    const btSlug =
      state.activeBreakthrough && breakthroughBySlug(state.activeBreakthrough)?.modelId === 'inkling'
        ? state.activeBreakthrough
        : null
    const g = makeInklingModelGraph(fleetData, voltronWeights, {
      unrolled,
      breakthrough: btSlug,
      btTier: state.btTier,
    })
    scene.setGraph(g, {
      detailFactory: l => makeInklingLayerGraph(fleetData, voltronWeights, l, { unrolled }),
      homePose: { yaw: 0.44, pitch: 0.25, magnification: 1, x: 0, y: 0 },
      instant,
      preserveView,
    })
    const orbOut =
      btSlug === 'inkling-lookatmyquant'
        ? '0.5b+2b'
        : btSlug === 'inkling-halo-bf16'
          ? '5.09× B200'
          : btSlug === 'inkling-halo-h200'
            ? '3.20× H200'
            : btSlug === 'inkling-gsq-rco'
              ? '3.50 bpw'
              : 'pass ×3'
    scene.labels.token(null, 'prompt', orbOut)
    if (keepLayer && state.view === 'layer') {
      const l = clamp(state.sel.layer || 1, 1, unrolled ? 48 : 24)
      scene.set('layer', pass, l, false, false, trace())
    }
    return
  }

  if (state.activeModel === 'network') {
    const g = makeSLMNetworkGraph(fleetData, voltronWeights, state.netModelId, {
      solarScale: state.netScale === 'solar',
    })
    scene.setGraph(g, {
      homePose: { yaw: 0.08, pitch: 0.14, magnification: 1, x: 0, y: 0 },
      instant,
      preserveView,
    })
    return
  }

  const cat = catalogById(state.activeModel)
  if (cat?.archSpec) {
    const btSlug =
      state.activeBreakthrough && breakthroughBySlug(state.activeBreakthrough)?.modelId === state.activeModel
        ? state.activeBreakthrough
        : null
    const g = makeFamilyModelGraph(cat, voltronWeights, { breakthrough: btSlug })
    scene.setGraph(g, {
      detailFactory: l => makeFamilyLayerGraph(cat, voltronWeights, l),
      homePose: { yaw: 0.48, pitch: 0.25, magnification: 1, x: 0, y: 0 },
      instant,
      preserveView,
    })
    const orbOut = btSlug === 'muse-glimmer-halo-bf16' ? '2.03× B200' : cat.orbs?.[1]
    if (cat.orbs) scene.labels.token(null, cat.orbs[0], orbOut)
    if (keepLayer && state.view === 'layer') {
      const l = clamp(state.sel.layer || 1, 1, cat.archSpec.layers)
      scene.set('layer', pass, l, false, false, trace())
    }
    return
  }

  // Qwen4-35B-A3B upstream 40-layer recorded reference
  scene.setGraph(makeNetwork('model'), {
    detailFactory: null,
    homePose: { yaw: 0.5, pitch: 0.265, magnification: 1, x: 0, y: 0 },
    instant,
    preserveView,
  })
}

function updateVoltronPlayer() {
  if (state.activeModel !== 'voltron') return
  const l = clamp(Math.round(state.voltronStage || 3), 1, 24)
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

  const sentence = $('#sentence')
  const marks = $('#marks')
  const curChapId = ctx.chapter?.id || ''
  if (!voltronStripReady) {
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
          `<button class="token ${ch.id === 'closure' ? 'gen' : ''}" data-trace-chap="${ch.t}" data-chap-id="${ch.id}" ${ch.id === curChapId ? 'aria-current="true"' : ''}>${chapNames[idx] || ch.id}</button>`,
      )
      .join('')
    marks.innerHTML = ctx.chapters
      .map(ch => `<i style="left:${(100 * ch.t) / 797.5}%" class="${ch.t <= t ? 'before' : ''}"></i>`)
      .join('')
    voltronStripReady = true
    lastChapHighlight = curChapId
    lastMarkMask = -1
    revealToken()
  } else if (curChapId !== lastChapHighlight) {
    lastChapHighlight = curChapId
    for (const btn of sentence.querySelectorAll('button[data-chap-id]')) {
      if (btn.dataset.chapId === curChapId) btn.setAttribute('aria-current', 'true')
      else btn.removeAttribute('aria-current')
    }
    revealToken()
  }

  let markMask = 0
  ctx.chapters.forEach((ch, idx) => {
    if (ch.t <= t) markMask |= 1 << idx
  })
  if (markMask !== lastMarkMask) {
    lastMarkMask = markMask
    const nodes = marks.children
    for (let idx = 0; idx < nodes.length; idx++) {
      nodes[idx].classList.toggle('before', !!(markMask & (1 << idx)))
    }
  }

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

  // Strict visual priority: selected/inspected layer stays primary; playback wave sweeps when playing
  const waveCycle = (t * 0.45) % 1
  const activeL = state.view === 'layer' || !state.tracePlaying ? l : 1 + Math.floor(waveCycle * 24)
  scene.current = activeL
  scene.setSelected(state.view === 'model' ? 'layer-' + l : state.sel.part)
  if (state.view === 'model' && !reelDragActive) scene.mark(activeL)
  scene.phase = state.view === 'layer' ? 0.5 : 0.04 + waveCycle * 0.92
  scene.dirty = true

  updateLayerHeader()
  $('[data-action=back]').disabled = t <= 0.1
  $('[data-action=next]').disabled = t >= 797.4
}

function renderCustomInspector() {
  ensureValidSheetTab()
  inspector.classList.remove('deck-cols-2')
  const compLayerNum =
    state.activeModel === 'voltron' ? clamp(state.voltronStage || 3, 1, 24) : state.sel.layer || 1
  if (
    state.view === 'layer' &&
    state.sel.part &&
    state.sheetTab === 'layer' &&
    state.activeModel !== 'qwen4' &&
    state.activeModel !== 'network'
  ) {
    const compHtml = componentDetailInspector({
      activeModel: state.activeModel,
      fleetData,
      weights: voltronWeights,
      layerNum: compLayerNum,
      partId: state.sel.part,
      inklingUnrolled: state.inklingUnrolled,
    })
    if (compHtml) {
      inspector.innerHTML = compHtml
      syncDeckChrome()
      bindInspectorEvents()
      return
    }
  }
  if (state.view === 'concept' && state.conceptId) {
    const node = timelineNodeById(state.conceptId)
    inspector.innerHTML = conceptInspector({
      node,
      previousModelId: state.timelineReturnModel,
      tab: state.sheetTab,
    })
    syncDeckChrome()
    bindInspectorEvents()
    return
  }
  if (state.view === 'trace') {
    inspector.innerHTML = traceInspector({
      fleetData,
      selectedItem: state.traceSelectedItem,
      benchFilter: state.traceBenchFilter,
      frontierS: state.traceFrontier,
      liveMetrics: state.traceMetrics,
      sampleIndex: state.traceSampleIndex,
      tab: state.sheetTab,
    })
  } else if (state.activeModel === 'voltron') {
    inspector.innerHTML = voltronInspector({
      fleetData,
      weights: voltronWeights,
      stage: state.voltronStage,
      cursor: clamp(state.voltronStage || 3, 1, 24),
      mode: state.view === 'layer' ? 'layer' : 'model',
      tab: state.sheetTab,
      selectedPart: state.sel.part,
      activeBreakthrough: state.activeBreakthrough,
      btTier: state.btTier,
      stamps: state.stamps,
      diffOn: !!state.sel.diffLayers,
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
      weights: voltronWeights,
      unrolled: state.inklingUnrolled,
      selectedLayer: state.sel.layer,
      selectedPart: state.sel.part,
      activeBreakthrough: state.activeBreakthrough,
      btTier: state.btTier,
      stamps: state.stamps,
      mode: state.view === 'layer' ? 'layer' : 'model',
      tab: state.sheetTab,
      diffOn: !!state.sel.diffLayers,
    })
  } else if (state.activeModel === 'network') {
    inspector.innerHTML = networkInspector({
      fleetData,
      selectedModelId: state.netModelId,
      live: bridge.state,
      tab: state.sheetTab,
      lbLane: state.lbLane,
      ramTier: state.ramTier,
      stamps: state.stamps,
      paretoAxis: state.paretoAxis || 'cost',
      paretoBench: state.paretoBench || 'gpqa',
      paretoPointId: state.paretoPointId,
    })
  } else {
    const cat = catalogById(state.activeModel)
    if (cat?.archSpec) {
      inspector.innerHTML = familyModelInspector({
        spec: cat,
        weights: voltronWeights,
        selectedLayer: state.sel.layer,
        selectedPart: state.sel.part,
        activeBreakthrough: state.activeBreakthrough,
        btTier: state.btTier,
        stamps: state.stamps,
        mode: state.view === 'layer' ? 'layer' : 'model',
        tab: state.sheetTab,
        diffOn: !!state.sel.diffLayers,
      })
    }
  }
  syncDeckChrome()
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
  const heat = inspector.querySelector('#comp-heat')
  if (heat && state.sel.part) {
    const lNum =
      state.activeModel === 'voltron' ? clamp(state.voltronStage || 3, 1, 24) : state.sel.layer || 1
    const comps = componentsForLayer({
      activeModel: state.activeModel,
      fleetData,
      weights: voltronWeights,
      layerNum: lNum,
      inklingUnrolled: state.inklingUnrolled,
    })
    const comp = findComponent(comps, state.sel.part)
    if (comp?.crop) {
      const readout = inspector.querySelector('#comp-cell-readout')
      const targetRms = comp.realWeights ? comp.rms : null
      let lastIdx = -1
      const paint = (hoverIdx = -1) => {
        drawComponentHeatmap(heat, {
          crop: comp.crop,
          rows: comp.rows,
          cols: comp.cols,
          hoverIdx,
        })
      }
      requestAnimationFrame(() => paint(-1))
      const inspectAt = e => {
        const r = heat.getBoundingClientRect()
        if (!r.width || !r.height) return
        const c = clamp(Math.floor(((e.clientX - r.left) / r.width) * comp.cols), 0, comp.cols - 1)
        const row = clamp(Math.floor(((e.clientY - r.top) / r.height) * comp.rows), 0, comp.rows - 1)
        const idx = row * comp.cols + c
        if (idx === lastIdx) return
        lastIdx = idx
        haptic('micro')
        paint(idx)
        const info = cellInfoAt(comp.crop, comp.rows, comp.cols, idx, targetRms)
        if (readout && info) {
          const sign = info.value >= 0 ? '+' : '−'
          const numStr = Math.abs(info.value).toFixed(info.calibrated ? 4 : 3)
          readout.textContent = `[r${two(info.row)}, c${two(info.col)}] · ${sign}${numStr}`
        }
      }
      heat.addEventListener('pointerdown', e => {
        heat.setPointerCapture?.(e.pointerId)
        inspectAt(e)
      })
      heat.addEventListener('pointermove', e => {
        if (e.pointerType === 'mouse' || e.buttons > 0) inspectAt(e)
      })
      heat.addEventListener('pointerleave', () => {
        if (lastIdx === -1) return
        lastIdx = -1
        paint(-1)
        if (readout) readout.textContent = 'Hover / tap cell'
      })
    }
  }
}

function expandComponent(plateId, { layerNum = null, from3D = false, openSheet = true } = {}) {
  if (!plateId || state.activeModel === 'qwen4' || state.activeModel === 'network') return
  restoreSubPreview()
  const lNum =
    layerNum != null
      ? layerNum
      : state.activeModel === 'voltron'
        ? clamp(state.voltronStage || 3, 1, 24)
        : state.sel.layer || 1
  const comps = componentsForLayer({
    activeModel: state.activeModel,
    fleetData,
    weights: voltronWeights,
    layerNum: lNum,
    inklingUnrolled: state.inklingUnrolled,
  })
  const comp = findComponent(comps, plateId)
  if (!comp) return

  state.sel.part = plateId
  state.sheetTab = 'layer'
  if (hasMountedOnce && !suppressHashSync) completeHint('component')
  if (state.view === 'layer') {
    haptic('drillIn')
    scene.setSelected(plateId)
    scene.setSpotlight(plateId, { pulse: true, strong: true })
    scene.focusPart(plateId, { zoom: 1.66, faceOn: true })
    if (from3D) {
      const pt = scene.screenOf(plateId)
      if (pt) flyDotToHeader(pt, comp.color, $('#deck-dot'), scene.reduce)
    }
    if (openSheet) glideSheet.to(snapOnSelect(glideSheet.snap))
    renderCustomInspector()
    const sb = $('#sheet-body')
    if (sb) sb.scrollTop = 0
  } else if (canUnfoldModel(state.activeModel)) {
    scene.focusAfterMotion = { id: plateId, opts: { zoom: 1.66, faceOn: true } }
    selectLayer(lNum, { unfold: true, openSheet, part: plateId })
    scene.setSelected(plateId)
    scene.setSpotlight(plateId, { pulse: true, strong: true })
  }
  syncUrlHash()
}

function collapseComponent({ refocusLayer = true } = {}) {
  if (!state.sel.part) return
  haptic('drillOut')
  state.sel.part = null
  scene.focusAfterMotion = null
  scene.setSelected(null)
  scene.clearSpotlight()
  if (refocusLayer && state.view === 'layer') scene.reset()
  renderCustomInspector()
  const sb = $('#sheet-body')
  if (sb) sb.scrollTop = 0
  syncUrlHash()
}

function selectNetworkModel(mid, { openSheet = true } = {}) {
  state.netModelId = mid
  mountActiveGraph({ preserveView: true })
  scene.focusPart('model:' + mid, { zoom: 1.12 })
  state.sheetTab = 'selected'
  if (openSheet) glideSheet.to(snapOnSelect(glideSheet.snap))
  renderCustomInspector()
  syncUrlHash()
}

// Unified zero-glitch layer selection & smooth fold->glide->unfold across ALL 10 architecture models!
function selectLayer(layerNum, { unfold = false, openSheet = true, flyFrom3D = false, part = null } = {}) {
  const total = layerCountFor(state.activeModel, state.inklingUnrolled)
  if (!total) return
  const n = clamp(Math.round(layerNum), 1, total)
  const prevLayer = state.sel.layer
  state.sel.layer = n
  state.sel.part = part
  state.sel.diffLayers = null
  state.stamps = recordStamp({ modelId: state.activeModel, stage: 'layer' })
  if (!part) {
    scene.focusAfterMotion = null
    scene.clearSpotlight()
  }

  if (flyFrom3D) {
    const pt = scene.screenOf('layer-' + n)
    if (pt) flyDotToHeader(pt, pt.color, $('#deck-dot'), scene.reduce)
  }

  if (state.activeModel === 'voltron') {
    state.voltronTick = n
    state.voltronStage = n
  } else if (state.activeModel === 'qwen4') {
    if (frame.layer !== n || frame.stage === 0 || frame.stage === FINAL) {
      state.tick = frame.index * STAGES + A(n)
    }
    state.cursor = n
  }

  state.sheetTab = 'layer'
  scene.current = n
  scene.layer = n

  if (unfold && canUnfoldModel(state.activeModel)) {
    if (hasMountedOnce && !suppressHashSync) completeHint('unfold', { celebrate: false })
    if (state.view !== 'layer') {
      changeView('layer', { part, tab: 'layer' })
    } else if (state.activeModel === 'qwen4') {
      if (n !== prevLayer) scene.follow = true
      update(true)
    } else {
      if (n !== prevLayer) scene.follow = true
      scene.setSelected(part)
      scene.set('layer', pass, n, false, false, trace())
      updateLayerHeader()
      if (state.activeModel === 'voltron') updateVoltronPlayer()
      renderCustomInspector()
    }
  } else {
    scene.setSelected(state.view === 'layer' ? part : 'layer-' + n)
    if (state.view === 'model') scene.mark(n)
    if (state.view === 'layer') {
      if (state.activeModel === 'qwen4') {
        if (n !== prevLayer) scene.follow = true
        update(true)
      } else {
        if (n !== prevLayer) scene.follow = true
        scene.set('layer', pass, n, false, false, trace())
        updateLayerHeader()
      }
    } else if (state.activeModel === 'qwen4') {
      update(true)
    }
    if (state.activeModel === 'voltron') updateVoltronPlayer()
    if (state.activeModel !== 'qwen4') renderCustomInspector()
    else syncDeckChrome()
  }

  if (openSheet) glideSheet.to(snapOnSelect(glideSheet.snap))
  if (!part) {
    const sb = $('#sheet-body')
    if (sb) sb.scrollTop = 0
  }
  syncUrlHash()
}

function stepLayer(dir) {
  const total = layerCountFor(state.activeModel, state.inklingUnrolled)
  if (!total) return
  const cur =
    state.activeModel === 'qwen4'
      ? state.cursor
      : state.activeModel === 'voltron'
        ? clamp(state.voltronStage || 3, 1, 24)
        : state.sel.layer || 1
  const next = clamp(cur + dir, 1, total)
  if (next === cur) {
    haptic('boundary')
    return
  }
  haptic('detent')
  selectLayer(next, { unfold: state.view === 'layer', openSheet: false })
}

function activateBreakthrough(slug, { toggle = true, openSheet = true, btTier = null } = {}) {
  const bt = breakthroughBySlug(slug)
  if (!bt) return
  const alreadyOn = state.activeBreakthrough === bt.slug && state.activeModel === bt.modelId
  if (toggle && alreadyOn && !btTier) {
    haptic('release')
    state.activeBreakthrough = null
    if (bt.fx?.mode === 'voltron-lora') {
      state.cartridge = -1
      state.showAudio = false
    }
    updateTitleChrome()
    mountActiveGraph({ keepLayer: state.view === 'layer', preserveView: true })
    renderCustomInspector()
    syncUrlHash()
    return
  }
  haptic('keep')
  if (btTier) state.btTier = btTier
  else if (bt.tiers?.length && !bt.tiers.some(t => t.id === state.btTier)) state.btTier = bt.tiers[0].id
  state.stamps = recordStamp({ modelId: bt.modelId, stage: 'bench', breakthroughSlug: bt.slug })

  const targetTab = bt.modelId === 'voltron' ? 'try' : bt.modelId === 'qwen4' ? 'layer' : 'bench'
  if (state.activeModel !== bt.modelId || state.view === 'trace' || state.view === 'scale') {
    state.activeBreakthrough = bt.slug
    if (bt.fx?.mode === 'voltron-lora') {
      state.cartridge = bt.fx.cartridge ?? 1
      state.showAudio = !!bt.fx.showAudio
    }
    switchModel(bt.modelId, {
      targetView: 'model',
      snap: openSheet ? 'half' : null,
      tab: targetTab,
      keepBreakthrough: true,
    })
    return
  }
  state.activeBreakthrough = bt.slug
  if (bt.fx?.mode === 'voltron-lora') {
    state.cartridge = bt.fx.cartridge ?? 1
    state.showAudio = !!bt.fx.showAudio
  }
  updateTitleChrome()
  mountActiveGraph({ keepLayer: state.view === 'layer', preserveView: true })
  if (bt.modelId !== 'qwen4') renderCustomInspector()
  if (openSheet) glideSheet.to(snapOnSelect(glideSheet.snap))
  syncUrlHash()
}

function switchModel(
  modelId,
  { targetView = 'model', layer = null, snap = null, tab = null, keepBreakthrough = false } = {},
) {
  if (!MODEL_CATALOG.some(m => m.id === modelId)) return
  const prevModel = state.activeModel
  const changedModel = hasMountedOnce && modelId !== state.activeModel && !suppressHashSync
  playing(false)
  state.activeModel = modelId
  if (changedModel) {
    completeHint('models', { celebrate: false })
    analytics.track('model_switch', { from_model: prevModel, to_model: modelId, view: targetView })
  }
  state.sel.part = null
  state.sel.diffLayers = null
  if (!keepBreakthrough) state.activeBreakthrough = null
  state.stamps = recordStamp({ modelId, stage: targetView === 'layer' ? 'layer' : 'model' })
  const total = layerCountFor(modelId, state.inklingUnrolled)
  const defaultLayer =
    layer != null
      ? clamp(layer, 1, Math.max(1, total))
      : modelId === 'voltron'
        ? clamp(state.voltronStage || 3, 1, 24)
        : modelId === 'qwen4'
          ? state.cursor || 1
          : 1
  state.sel.layer = defaultLayer
  if (modelId === 'voltron') {
    state.voltronStage = defaultLayer
    state.voltronTick = defaultLayer
  }
  if (targetView === 'layer' && !canUnfoldModel(modelId)) {
    state.view = 'model'
  } else {
    state.view = targetView
  }
  if (tab) state.sheetTab = tab
  else state.sheetTab = sheetTabsFor(state.activeModel, state.view)[0].id

  const cat = catalogById(modelId)
  $('#announce').textContent = `Switched to ${cat.name} (${cat.familyLabel})`
  syncNavCurrent()
  updateTitleChrome()
  renderFirstTimeHint()
  if (state.view === 'scale') {
    $('#explorer').hidden = true
    $('#parameters').hidden = false
    $('#sheet').hidden = true
    $('#app').classList.add('scale-view')
    renderActiveScale()
    syncUrlHash()
    return
  }
  $('#explorer').hidden = false
  $('#parameters').hidden = true
  $('#sheet').hidden = false
  $('#app').classList.remove('scale-view')
  $('#explorer').classList.toggle('is-layer', state.view === 'layer')
  $('#model-title').hidden = state.view === 'layer'
  $('#layer-title').hidden = state.view !== 'layer'
  $('#layer-alone').hidden = state.view !== 'layer'
  mountActiveGraph({ keepLayer: state.view === 'layer' })
  if (modelId === 'qwen4') {
    if (layer != null && state.view === 'layer') {
      state.tick = (frame?.index ?? trace().count - 1) * STAGES + A(defaultLayer)
    }
    update(true)
  } else {
    if (modelId === 'voltron') updateVoltronPlayer()
    else if (total > 0) {
      scene.current = defaultLayer
      scene.layer = defaultLayer
      scene.setSelected(state.view === 'model' ? 'layer-' + defaultLayer : null)
      if (state.view === 'model') scene.mark(defaultLayer)
    }
    renderCustomInspector()
  }
  if (snap) glideSheet.to(snap, 0, { silent: true })
  glideSheet.measure(true)
  scene.resize()
  syncUrlHash()
}

function setVoltronStage(stage, openLayer = false) {
  state.voltronTick = clamp(stage, 0, 25)
  state.voltronStage = Math.round(state.voltronTick)
  if (state.voltronStage >= 1 && state.voltronStage <= 24) {
    selectLayer(state.voltronStage, { unfold: openLayer || state.view === 'layer', openSheet: true })
  } else {
    // Explicit non-layer endpoint (0 = Token embedding, 25 = LM head readout)
    state.sel.part = null
    state.sel.diffLayers = null
    const endId = state.voltronStage === 0 ? 'embed' : 'output'
    if (state.view === 'layer') changeView('model')
    scene.setSelected(endId)
    scene.setSpotlight(endId, { pulse: true })
    updateVoltronPlayer()
    renderCustomInspector()
    glideSheet.to(snapOnSelect(glideSheet.snap))
    syncUrlHash()
  }
}

function renderActiveScale() {
  if (state.activeModel === 'qwen4') {
    renderQwenScale()
  } else {
    renderVoltronScale($('#parameters'), fleetData, state.activeModel, {
      onSelectLayer: l => {
        const target = state.activeModel === 'network' ? 'voltron' : state.activeModel
        if (target === 'voltron') {
          state.voltronTick = l
          state.voltronStage = l
        }
        switchModel(target, { targetView: 'layer', layer: l, snap: 'half' })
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
  onModel: id => switchModel(id, { targetView: 'model', snap: 'peek' }),
  onLora: idx => {
    state.cartridge = idx
    updateTitleChrome()
    mountActiveGraph({ preserveView: true })
    renderCustomInspector()
    syncUrlHash()
  },
  onVoltronStage: st => setVoltronStage(st, state.view === 'layer' && st >= 1 && st <= 24),
  onSelectLayer: l => selectLayer(l, { unfold: state.view === 'layer', openSheet: true }),
  onTraceChapter: (t, sIdx = -1) => {
    state.traceFrontier = clamp(t, 0, 797.5)
    state.traceSampleIndex = sIdx
    syncTraceState(true)
    reflectTracePlay()
    syncUrlHash()
  },
  onShare: handleShareAction,
  onRamTier: tierId => {
    state.ramTier = tierId || 'all'
    if (state.activeModel === 'network') renderCustomInspector()
    syncUrlHash()
  },
  onPickerSort: sortId => {
    state.pickerSort = sortId || 'family'
  },
  onPickerTag: tagId => {
    state.pickerTag = tagId || 'all'
  },
  onOpenTimeline: () => openTimeline(),
})

const dialog = makeDialog({
  scene,
  playing,
  seek,
  read,
  navigate: changeView,
  choose,
  onHintsToggle: () => {
    const active = hintsProgress(state.hints).active
    clearTimeout(hintCelebrateTimer)
    hintCelebrateText = ''
    state.hints = active ? dismissHints(state.hints) : resetHints()
    renderFirstTimeHint()
    return !active
  },
})

function tokenInspector() {
  const context = frame.index < trace().count
  return `<div class="deck-card">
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
    <div class="deck-card">
      <div class="ins-line"><span class="ins-title">Next token probabilities</span>
      <button class="ins-row ins-action" data-action="probs" aria-label="Inspect the top 10 probabilities" title="Top 10 probabilities">${icon('ArrowUpRight', 16)}</button></div>
      <div class="predictions">${chanceRows(pass.choices.slice(0, 4))}</div>
      <div class="ins-bottom">${icon('Lightbulb', 15)}<span>${frame.index < trace().count - 1 ? 'The next token comes from the prompt.' : frame.index === trace().steps.length - 1 ? 'Recording complete. Scores preview a possible continuation.' : 'Greedy decoding picks the top score.'}</span></div>
    </div>`
}

function updateSentence() {
  voltronStripReady = false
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
    if (state.activeModel === 'voltron' && state.view !== 'scale' && state.view !== 'trace')
      updateVoltronPlayer()
    return
  }
  const atLayer = frame.stage > 0 && frame.stage < FINAL
  state.cursor = frame.layer
  state.sel.layer = frame.layer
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
      inspector.classList.toggle('deck-cols-2', state.view === 'model')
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
    updateLayerHeader()
    syncDeckChrome()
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
  if (node && node.getAttribute('aria-label') !== label) {
    node.innerHTML = icon(label === 'Replay' ? 'RefreshCw' : label, 20)
    node.setAttribute('aria-label', label)
    node.title = label + ' (Space)'
  }
  syncDeckChrome()
}

function playing(flag) {
  if (state.activeModel === 'qwen4') {
    state.playing = flag
    reflectPlayback()
  } else if (usesVoltronTrace()) {
    state.tracePlaying = flag
    reflectTracePlay()
  } else {
    state.tourPlaying = flag
    state.tourAccum = 0
    syncDeckChrome()
  }
  scene.dirty = true
}

function seek(tick) {
  playing(false)
  if (usesVoltronTrace()) {
    state.tracePlaying = false
    state.traceFrontier = clamp(tick, 0, 797.5)
    reflectTracePlay()
    syncTraceState(true)
    return
  }
  if (state.activeModel === 'qwen4') {
    state.tick = clamp(tick, 0, maxTick(trace()))
    update(true)
  }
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
  if (usesVoltronTrace()) {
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
  if (state.activeModel !== 'qwen4') {
    stepLayer(dir)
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
  if (!id) return
  if (state.view === 'trace') {
    if (id.startsWith('item:')) {
      state.traceSelectedItem = +id.slice(5)
      state.sheetTab = 'items'
      glideSheet.to(snapOnSelect(glideSheet.snap))
      syncTraceState(true)
      syncUrlHash()
    }
    return
  }
  if (state.activeModel === 'network') {
    if (id.startsWith('model:')) {
      selectNetworkModel(id.split(':')[1], { openSheet: true })
    }
    return
  }

  // Upstream Qwen4 picking (preserves all upstream dialogs + springs bottom deck!)
  if (state.activeModel === 'qwen4') {
    if (id === 'overview') {
      changeView('model')
    } else if (id.startsWith('layer-')) {
      const n = +id.slice(6)
      selectLayer(n, { unfold: true, openSheet: true, flyFrom3D: true })
    } else if (id === 'token') {
      seek(frame.index * STAGES)
      dialog.open('vector')
    } else if (id === 'stack') {
      changeView('layer')
      glideSheet.to(snapOnSelect(glideSheet.snap))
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
    return
  }

  // ALL 9 custom neural architectures (Voltron, Inkling, HobbyLM, CUA-S1, ZAYA, Qwen 0.5B/4B/27B)
  if (id === 'overview') {
    changeView('model')
    return
  }
  if (id === 'layer-reset') {
    collapseComponent({ refocusLayer: true })
    return
  }
  if (id.startsWith('layer-')) {
    const n = +id.slice(6)
    selectLayer(n, { unfold: true, openSheet: true, flyFrom3D: true })
    return
  }
  if (id === 'stack') {
    selectLayer(state.sel.layer || 1, { unfold: true, openSheet: true, flyFrom3D: false })
    return
  }
  if (id === 'embed' && state.activeModel === 'voltron') {
    setVoltronStage(0)
    return
  }
  if (id === 'output' && state.activeModel === 'voltron') {
    setVoltronStage(25)
    return
  }

  // Level-3 Component Expand: tapping ANY internal matrix plate inside Layer View zooms face-on & opens Deep-Dive!
  expandComponent(id, { from3D: true, openSheet: true })
}

function syncNavCurrent() {
  for (const button of $$('[data-view]')) {
    if (button.dataset.view === state.view) button.setAttribute('aria-current', 'page')
    else button.removeAttribute('aria-current')
  }
}

function changeView(view, { part = null, tab = null } = {}) {
  const previous = state.view
  if (view === 'layer' && !canUnfoldModel(state.activeModel)) {
    return switchModel('voltron', {
      targetView: 'layer',
      layer: clamp(state.voltronStage || 3, 1, 24),
      snap: snapOnSelect(glideSheet.snap),
      tab: tab || 'layer',
    })
  }
  state.view = view
  state.sel.part = part
  state.sel.diffLayers = null
  if (!part) scene.clearSpotlight()
  haptic(view === 'layer' ? 'drillIn' : previous === 'layer' ? 'drillOut' : 'touch')
  playing(false)
  if (tab) state.sheetTab = tab
  else if (view === 'layer') state.sheetTab = 'layer'
  else if (view === 'trace') state.sheetTab = 'story'
  syncNavCurrent()
  updateTitleChrome()
  renderFirstTimeHint()

  const scale = view === 'scale'
  const layer = view === 'layer'
  const isTrace = view === 'trace'

  $('#explorer').hidden = scale
  $('#parameters').hidden = !scale
  $('#sheet').hidden = scale
  $('#app').classList.toggle('scale-view', scale)
  $('#explorer').classList.toggle('is-layer', layer)

  if (scale) {
    renderActiveScale()
    scene.clearHover()
    syncUrlHash()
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
    glideSheet.measure(true)
    scene.resize()
    syncUrlHash()
    return
  }

  if (previous === 'trace' || previous === 'scale' || !hasMountedOnce) {
    mountActiveGraph({ keepLayer: layer })
  }

  if (state.activeModel === 'qwen4') {
    if (layer && (frame.stage === 0 || frame.stage === FINAL))
      state.tick = frame.index * STAGES + A(state.cursor)
    update(true)
  } else {
    const total = layerCountFor(state.activeModel, state.inklingUnrolled)
    if (total > 0) {
      const targetL =
        state.activeModel === 'voltron'
          ? clamp(state.voltronStage >= 1 && state.voltronStage <= 24 ? state.voltronStage : 3, 1, 24)
          : clamp(state.sel.layer || 1, 1, total)
      state.sel.layer = targetL
      if (state.activeModel === 'voltron') {
        state.voltronStage = targetL
        state.voltronTick = targetL
      }
      scene.current = targetL
      scene.layer = targetL
      scene.set(layer ? 'layer' : 'model', pass, targetL, false, false, trace())
      scene.setSelected(layer ? part : 'layer-' + targetL)
      if (part && layer) scene.setSpotlight(part, { pulse: true, strong: true })
      if (state.activeModel === 'voltron') updateVoltronPlayer()
      else if (!layer) scene.mark(targetL)
    }
    updateLayerHeader()
    renderCustomInspector()
  }

  revealToken()
  glideSheet.measure(true)
  scene.resize()
  syncUrlHash()
}

const renderQwenScale = scaleView($('#parameters'), { read, seek, navigate: changeView, open: dialog.open })

function fullscreenState() {
  const full = !!document.fullscreenElement || document.body.classList.contains('focus-mode')
  const btn = $('[data-action=fullscreen]')
  btn.title = full ? 'Exit full screen (F)' : 'Full screen (F)'
  btn.setAttribute('aria-label', full ? 'Exit full screen' : 'Full screen')
  btn.innerHTML = icon(full ? 'Minimize2' : 'Maximize2', 17)
  glideSheet.measure(true)
  scene.resize()
}

function syncSoundToggle(on = getSoundFeel()) {
  const btn = $('#sound-toggle-btn')
  if (!btn) return
  btn.setAttribute('aria-pressed', String(!!on))
  btn.classList.toggle('is-muted', !on)
  btn.title = on ? 'Mute tactile sound' : 'Enable tactile sound'
  btn.setAttribute('aria-label', btn.title)
  btn.innerHTML = icon(on ? 'Volume2' : 'VolumeX', 17)
}
onSoundChange(syncSoundToggle)
syncSoundToggle()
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
      if (state.view === 'layer' && state.sel.part) collapseComponent({ refocusLayer: true })
      else scene.reset()
      break
    case 'toggleSound': {
      const next = !getSoundFeel()
      setSoundFeel(next)
      if (next) haptic('keep')
      break
    }
    case 'shareLink':
      copyDeepLink()
      break
    case 'play':
      if (usesVoltronTrace()) {
        if (state.traceFrontier >= 797.4) state.traceFrontier = 0
        state.tracePlaying = !state.tracePlaying
        reflectTracePlay()
        syncTraceState(true)
        break
      }
      if (state.activeModel === 'qwen4') {
        if (state.tick >= maxTick(trace())) seek(0)
        playing(!state.playing)
        break
      }
      playing(!state.tourPlaying)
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
      else if (usesVoltronTrace()) {
        state.tracePlaying = false
        state.traceFrontier = 0
        reflectTracePlay()
        syncTraceState(true)
      } else {
        selectLayer(1, { unfold: state.view === 'layer', openSheet: false })
      }
      break
    case 'back':
    case 'next':
      stepBy(action === 'next' ? 1 : -1)
      break
    case 'prevLayer':
    case 'nextLayer':
      stepLayer(action === 'nextLayer' ? 1 : -1)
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
      glideSheet.to(glideSheet.snap === 'peek' ? 'half' : 'peek')
      break
  }
}

// =========================================================================
// Interactive Depth Reel Pointer Drag (Live 3D Preview + Commit on Release)
// =========================================================================
{
  const reel = $('#depth-reel')
  let dragId = null
  let lastReelLayer = null
  let lastReelKind = null

  const barAt = clientX => {
    const r = reel.getBoundingClientRect()
    const bars = reel.querySelectorAll('.reel-bar')
    if (!bars.length || r.width <= 0) return null
    const idx = clamp(Math.floor(((clientX - r.left) / r.width) * bars.length), 0, bars.length - 1)
    return bars[idx]
  }

  const previewBar = bar => {
    if (!bar) return
    reel.querySelectorAll('.reel-bar.is-preview').forEach(b => b.classList.remove('is-preview'))
    bar.classList.add('is-preview')
    if (bar.dataset.reelLayer) {
      const l = +bar.dataset.reelLayer
      const kind = bar.dataset.kind || ''
      if (l !== lastReelLayer) {
        haptic(lastReelKind && kind !== lastReelKind ? 'boundary' : 'micro')
        lastReelLayer = l
        lastReelKind = kind
        scene.setSpotlight('layer-' + l, { pulse: true })
        scene.mark(l)
        syncDeckChrome(l)
      }
    } else if (bar.dataset.reelConcept && bar.dataset.reelConcept !== lastReelLayer) {
      haptic('micro')
      lastReelLayer = bar.dataset.reelConcept
    }
  }

  reel?.addEventListener('contextmenu', e => e.preventDefault())
  reel?.addEventListener('selectstart', e => e.preventDefault())
  reel?.addEventListener('touchstart', e => e.preventDefault(), { passive: false })
  reel?.addEventListener('pointerdown', e => {
    if (e.button > 0) return
    dragId = e.pointerId
    reelDragActive = true
    lastReelLayer = null
    lastReelKind = null
    document.body.classList.add('is-canvas-touch')
    window.getSelection?.()?.removeAllRanges?.()
    reel.setPointerCapture?.(e.pointerId)
    previewBar(barAt(e.clientX))
  })
  reel?.addEventListener('pointermove', e => {
    if (dragId !== e.pointerId) return
    previewBar(barAt(e.clientX))
  })
  const commitReel = e => {
    if (dragId !== e.pointerId) return
    dragId = null
    reelDragActive = false
    document.body.classList.remove('is-canvas-touch')
    const bar = barAt(e.clientX)
    scene.clearSpotlight()
    if (!bar) return
    haptic('land')
    if (bar.dataset.reelLayer) {
      selectLayer(+bar.dataset.reelLayer, { unfold: state.view === 'layer', openSheet: true })
    } else if (bar.dataset.reelChap != null) {
      state.traceFrontier = +bar.dataset.reelChap
      state.traceSampleIndex = -1
      syncTraceState(true)
      reflectTracePlay()
      glideSheet.to(snapOnSelect(glideSheet.snap))
      syncUrlHash()
    } else if (bar.dataset.reelNet) {
      selectNetworkModel(bar.dataset.reelNet, { openSheet: true })
    } else if (bar.dataset.reelConcept) {
      openConceptSpecimen(bar.dataset.reelConcept, {
        fromModel: state.timelineReturnModel,
        snap: state.sheetSnap,
        tab: state.sheetTab,
        syncHash: true,
      })
    }
  }
  reel?.addEventListener('pointerup', commitReel)
  reel?.addEventListener('pointercancel', () => {
    dragId = null
    reelDragActive = false
    document.body.classList.remove('is-canvas-touch')
    scene.clearSpotlight()
    syncDeckChrome()
  })
}

// =========================================================================
// Bidirectional Matrix Remote Control (Hover/Focus -> 3D Spotlight + Crop!)
// =========================================================================
function restoreSubPreview() {
  if (!previewingSubPlate) return
  const { plateId, origWeights } = previewingSubPlate
  const p = scene.model?.byId?.get(plateId)
  if (p && origWeights) {
    p.weights = origWeights
    scene.refreshPlate(plateId, false)
  }
  previewingSubPlate = null
}

function spotlightFromMatrixBtn(btn) {
  const plateId = btn?.dataset?.plateId
  if (!plateId) return
  if (state.view === 'layer') {
    scene.setSpotlight(plateId, { pulse: true })
  } else {
    const lNum = +(btn.dataset.layerNum || state.sel.layer || 1)
    const targetLayerId = 'layer-' + lNum
    scene.setSpotlight(targetLayerId, { pulse: true })
    // On Voltron Model view, preview the exact real BF16 sub-matrix crop on the 3D sheet (<0.04ms)!
    if (state.activeModel === 'voltron' && btn.dataset.subIdx != null) {
      const subIdx = +btn.dataset.subIdx
      const p = scene.model?.byId?.get(targetLayerId)
      if (p) {
        restoreSubPreview()
        const origWeights = p.weights
        const crop =
          subIdx >= 0 ? voltronWeights.layerSub(lNum - 1, subIdx) : voltronWeights.layerGate(lNum - 1)
        if (crop) {
          previewingSubPlate = { plateId: targetLayerId, origWeights }
          p.weights = crop
          scene.refreshPlate(targetLayerId, false)
        }
      }
    }
  }
}

inspector.addEventListener('pointerover', e => {
  const mat = e.target.closest('[data-plate-id]')
  if (mat) {
    spotlightFromMatrixBtn(mat)
    return
  }
  const diff = e.target.closest('[data-diff-layers]')
  if (diff) {
    const ids = diff.dataset.diffLayers.split(',').map(n => 'layer-' + n.trim())
    scene.setSpotlight(ids, { pulse: true })
  }
})
inspector.addEventListener('pointerout', e => {
  if (
    !e.relatedTarget ||
    !inspector.contains(e.relatedTarget) ||
    !e.relatedTarget.closest('[data-plate-id],[data-diff-layers]')
  ) {
    restoreSubPreview()
    if (state.view === 'layer' && state.sel.part) {
      scene.setSpotlight(state.sel.part, { pulse: false, strong: true })
    } else if (!state.sel.diffLayers) {
      scene.clearSpotlight()
    }
  }
})
inspector.addEventListener('focusin', e => {
  const mat = e.target.closest('[data-plate-id]')
  if (mat) spotlightFromMatrixBtn(mat)
})
inspector.addEventListener('focusout', () => {
  restoreSubPreview()
  if (state.view === 'layer' && state.sel.part) {
    scene.setSpotlight(state.sel.part, { pulse: false, strong: true })
  } else if (!state.sel.diffLayers) {
    scene.clearSpotlight()
  }
})

// =========================================================================
// Minimal Maximized Research & Model Timeline ("Singularity Engine" X-Axis)
// Dual-weight magnetic stickiness: soft sticky on minor, hard sticky on major
// =========================================================================
const timelineOverlay = $('#timeline-overlay')
let tlWheelTimer = null
let tlDragId = null
let tlLastNodeId = null

function defaultTimelineNodeForModel(modelId) {
  if (modelId === 'voltron') return 'voltron-2026'
  if (modelId === 'inkling') return 'inkling-frontier-2026'
  if (modelId === 'qwen4') return 'ssm-deltanet-2023'
  if (modelId === 'qwen-0.5b') return 'transformer-2017'
  if (modelId === 'qwen3.5-4b' || modelId === 'qwen3.8-27b') return 'gqa-2023'
  if (modelId === 'realtime1-mini') return 'fish-realtime-2026'
  if (modelId === 'jepa-anything') return 'jepa-anything-2026'
  if (modelId === 'gpt-6.3-astra' || modelId === 'claude-opus-5.5' || modelId === 'gemini-4-neon') {
    return 'frontier-scale-2026'
  }
  if (
    modelId === 'hobbylm-embed' ||
    modelId === 'hobbylm-1b' ||
    modelId === 'cua-s1' ||
    modelId === 'zaya' ||
    modelId === 'network'
  ) {
    return 'specialists-2025'
  }
  return 'transformer-2017'
}

function tlDomainMeta(id) {
  return TIMELINE_DOMAINS.find(d => d.id === id) || TIMELINE_DOMAINS[0]
}

// <900px: evenly spaced 2520px tape (60px/tick across 43 milestones); authored pos <-> display pos conversions live in fleet/timeline.js
const TL_TAPE_PX = 2520
const tlMobileMQ = window.matchMedia ? window.matchMedia('(max-width: 899px)') : { matches: false }
const isTlMobile = () => !!tlMobileMQ.matches
const tlX = pos => (isTlMobile() ? authoredToDisplay(pos) : pos)

function renderTimelineArcsSvg(activeNode) {
  const activeId = activeNode?.id
  const parentSet = new Set(activeNode?.parents || [])
  const childSet = new Set(activeNode ? timelineChildrenOf(activeNode.id).map(c => c.id) : [])
  const byId = new Map(TIMELINE_NODES.map(n => [n.id, n]))
  const baseY = 104
  let bgPaths = ''
  let fgPaths = ''
  const domCol = tlDomainMeta(activeNode?.domain).color

  for (const child of TIMELINE_NODES) {
    for (const pid of child.parents) {
      const parent = byId.get(pid)
      if (!parent) continue
      const x1 = +(tlX(parent.pos) * 1000).toFixed(1)
      const x2 = +(tlX(child.pos) * 1000).toFixed(1)
      const span = Math.abs(x2 - x1)
      const lift = clamp(24 + span * 0.24, 26, 94)
      const cx1 = +(x1 + (x2 - x1) * 0.28).toFixed(1)
      const cx2 = +(x1 + (x2 - x1) * 0.72).toFixed(1)
      const cy = +(baseY - lift).toFixed(1)
      const d = `M ${x1} ${baseY} C ${cx1} ${cy}, ${cx2} ${cy}, ${x2} ${baseY}`
      const isParentEdge = child.id === activeId && parentSet.has(parent.id)
      const isChildEdge = parent.id === activeId && childSet.has(child.id)
      if (isParentEdge) {
        fgPaths += `<path class="tl-arc is-parent" d="${d}" style="stroke:${tlDomainMeta(parent.domain).color}" />`
      } else if (isChildEdge) {
        fgPaths += `<path class="tl-arc is-child" d="${d}" style="stroke:${domCol}" />`
      } else {
        bgPaths += `<path class="tl-arc is-bg" d="${d}" />`
      }
    }
  }
  return `<svg class="tl-arcs" viewBox="0 0 1000 112" preserveAspectRatio="none" aria-hidden="true">${bgPaths}${fgPaths}</svg>`
}

function renderTimelineCardHtml(node) {
  if (!node) return ''
  const dom = tlDomainMeta(node.domain)
  const parents = node.parents.map(timelineNodeById).filter(Boolean)
  const children = timelineChildrenOf(node.id)
  const maxChips = isTlMobile() ? 2 : 3
  const shownParents = parents.slice(0, maxChips)
  const shownChildren = children.slice(0, maxChips)
  const moreParents = parents.length - shownParents.length
  const moreChildren = children.length - shownChildren.length
  return `<div class="tl-card-main">
      <div class="tl-card-badges">
        <span class="tl-year-badge">${esc(node.yearLabel)}</span>
        <span class="tl-dom-pill" style="--dc:${dom.color}"><i aria-hidden="true"></i>${esc(dom.label)}</span>
      </div>
      <h2 class="tl-title">${esc(node.title)}</h2>
      <div class="tl-who">${esc(node.who)}</div>
      <div class="tl-eq"><code>${esc(node.equation)}</code></div>
      <p class="tl-summary">${esc(node.summary)}</p>
    </div>
    <div class="tl-card-side">
      <div class="tl-lineage-group">
        <span class="tl-lineage-lbl">Built on ←${moreParents > 0 ? ` (+${moreParents})` : ''}</span>
        <div class="tl-lineage-chips">
          ${
            shownParents.length
              ? shownParents
                  .map(
                    p =>
                      `<button type="button" class="tl-node-chip" data-tl-jump="${p.id}" style="--dc:${tlDomainMeta(p.domain).color}"><b>${esc(p.yearLabel)}</b><span>${esc(p.title.split(' (')[0])}</span></button>`,
                  )
                  .join('')
              : `<span class="tl-lineage-empty">Foundational axiom</span>`
          }
        </div>
      </div>
      <div class="tl-lineage-group">
        <span class="tl-lineage-lbl">Unlocked →${moreChildren > 0 ? ` (+${moreChildren})` : ''}</span>
        <div class="tl-lineage-chips">
          ${
            shownChildren.length
              ? shownChildren
                  .map(
                    c =>
                      `<button type="button" class="tl-node-chip" data-tl-jump="${c.id}" style="--dc:${tlDomainMeta(c.domain).color}"><b>${esc(c.yearLabel)}</b><span>${esc(c.title.split(' (')[0])}</span></button>`,
                  )
                  .join('')
              : `<span class="tl-lineage-empty">Active frontier</span>`
          }
        </div>
      </div>
      <div class="tl-card-cta">
        <button type="button" class="tl-explore-btn" data-tl-explore="${esc(node.exploreHash)}">
          <span>${esc(node.exploreLabel)}</span>${icon('ArrowUpRight', 15)}
        </button>
        ${
          node.secondaryHash
            ? `<button type="button" class="tl-copy-btn" data-tl-explore="${esc(node.secondaryHash)}" title="${esc(node.secondaryLabel || 'Open live view')}">${icon('ArrowUpRight', 13)}<span>${esc(node.secondaryLabel || 'Live')}</span></button>`
            : ''
        }
        ${(Array.isArray(node.papers) && node.papers.length
          ? node.papers
          : node.paperUrl
            ? [
                {
                  venue: node.paperVenue || 'Paper',
                  title: node.paperTitle || 'Read original source',
                  url: node.paperUrl,
                },
              ]
            : []
        )
          .map(
            ref =>
              `<a class="tl-paper-btn" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer" title="${esc(ref.title)}">${icon('ExternalLink', 13)}<span>${esc(ref.venue)}</span></a>`,
          )
          .join('')}
        <button type="button" class="tl-copy-btn" data-copy-hash="#timeline/${esc(node.id)}" title="Copy link to this milestone">
          ${icon('Link2', 14)}<span>Link</span>
        </button>
      </div>
    </div>`
}

function updateTimelineLive({ rebuildCard = true } = {}) {
  if (!timelineOverlay || !state.timelineOpen) return
  const visible = filterTimelineNodes(state.timelineDomain)
  const visibleIds = new Set(visible.map(n => n.id))
  const active = timelineNodeById(state.timelineNodeId) || visible[0] || TIMELINE_NODES[0]
  if (!active) return
  state.timelineNodeId = active.id
  const dom = tlDomainMeta(active.domain)
  const pct = (clamp(tlX(state.timelinePos), 0, 1) * 100).toFixed(3) + '%'

  const rail = timelineOverlay.querySelector('.tl-rail')
  if (rail) {
    const stage = timelineOverlay.querySelector('.tl-stage')
    if (stage && isTlMobile()) {
      const tapeX = rail.clientWidth / 2 - clamp(tlX(state.timelinePos), 0, 1) * TL_TAPE_PX
      stage.style.setProperty('--tape-x', tapeX.toFixed(1) + 'px')
    } else stage?.style.removeProperty('--tape-x')
    rail.style.setProperty('--tl-pos', pct)
    rail.style.setProperty('--tl-col', dom.color)
    rail.setAttribute('aria-valuenow', String(Math.round(active.year || 2017)))
    rail.setAttribute('aria-valuetext', `${active.yearLabel} · ${active.title}`)
  }
  const cursor = timelineOverlay.querySelector('.tl-cursor')
  if (cursor) {
    cursor.classList.toggle('is-hard', state.timelineStick === 'hard')
    cursor.classList.toggle('is-soft', state.timelineStick === 'soft')
    cursor.classList.toggle('is-locked', !!state.timelineLocked)
  }
  const parentSet = new Set(active.parents)
  const childSet = new Set(timelineChildrenOf(active.id).map(c => c.id))
  timelineOverlay.querySelectorAll('.tl-tick').forEach(btn => {
    const id = btn.dataset.tlTick
    btn.classList.toggle('is-active', id === active.id)
    btn.classList.toggle('is-parent', parentSet.has(id))
    btn.classList.toggle('is-child', childSet.has(id))
    btn.classList.toggle('is-dim', !visibleIds.has(id))
    btn.setAttribute('aria-current', id === active.id ? 'step' : 'false')
  })

  const stickEl = timelineOverlay.querySelector('#tl-stick-state')
  if (stickEl) {
    const idx = Math.max(
      0,
      visible.findIndex(n => n.id === active.id),
    )
    stickEl.textContent =
      state.timelineStick === 'hard'
        ? `◆ Hard stick · ${idx + 1}/${visible.length}`
        : state.timelineStick === 'soft'
          ? `· Soft stick · ${idx + 1}/${visible.length}`
          : `Scrubbing · ${idx + 1}/${visible.length}`
    stickEl.classList.toggle('is-hard', state.timelineStick === 'hard')
  }

  if (rebuildCard) {
    const arcsWrap = timelineOverlay.querySelector('#tl-arcs-wrap')
    if (arcsWrap) arcsWrap.innerHTML = renderTimelineArcsSvg(active)
    const card = timelineOverlay.querySelector('#tl-card')
    if (card) card.innerHTML = renderTimelineCardHtml(active)
  }
}

function renderTimelineOverlay() {
  if (!timelineOverlay) return
  const visible = filterTimelineNodes(state.timelineDomain)
  const active = timelineNodeById(state.timelineNodeId) || visible[0] || TIMELINE_NODES[0]
  if (active) state.timelineNodeId = active.id
  const dom = tlDomainMeta(active?.domain)
  const pct = (clamp(tlX(state.timelinePos), 0, 1) * 100).toFixed(3) + '%'

  timelineOverlay.innerHTML = `<div class="tl-shell">
      <header class="tl-head">
        <div class="tl-brand">
          <span class="tl-brand-dot" aria-hidden="true"></span>
          <b>Research &amp; Model Timeline</b>
          <span class="tl-span">1900 → Dec 2026</span>
        </div>
        <div class="tl-domains" role="group" aria-label="Filter research domain">
          ${TIMELINE_DOMAINS.map(
            d =>
              `<button type="button" class="tl-dom-btn ${d.id === state.timelineDomain ? 'active' : ''}" data-tl-domain="${d.id}" style="--dc:${d.color}" aria-pressed="${d.id === state.timelineDomain}">${esc(d.label)}</button>`,
          ).join('')}
        </div>
        <button type="button" class="tl-close-btn" data-close-timeline title="Close timeline (Esc)" aria-label="Close timeline">
          ${icon('Minimize2', 15)}<span>Close</span>
        </button>
      </header>
      <div class="tl-stage" id="tl-stage">
        <div class="tl-arcs-wrap" id="tl-arcs-wrap">${renderTimelineArcsSvg(active)}</div>
        <div class="tl-rail" id="tl-rail" style="--tl-pos:${pct};--tl-col:${dom.color}" role="slider" tabindex="0" aria-label="Chronological breakthrough scrubber" aria-valuemin="1900" aria-valuemax="2026" aria-valuenow="${Math.round(active?.year || 2017)}">
          <div class="tl-track">
            <div class="tl-track-fill"></div>
          </div>
          <div class="tl-ticks">
            ${TIMELINE_NODES.map(n => {
              const nd = tlDomainMeta(n.domain)
              const anchorSet = new Set([
                'tensors-1900',
                'shannon-1948',
                'hopfield-1982',
                'backprop-1986',
                'transformer-2017',
                'lora-2021',
                'sparse-moe-2024',
                'frontier-scale-2026',
              ])
              const mobileAnchorSet = new Set([
                'tensors-1900',
                'shannon-1948',
                'backprop-1986',
                'transformer-2017',
                'frontier-scale-2026',
              ])
              const isAnchor = anchorSet.has(n.id)
              const isMobAnchor = mobileAnchorSet.has(n.id)
              const shortYr = n.id === 'frontier-scale-2026' ? "'26" : n.yearLabel
              return `<button type="button" class="tl-tick ${n.weight === 'major' ? 'is-major' : 'is-minor'}${isAnchor ? ' is-anchor' : ''}${isMobAnchor ? ' is-mob-anchor' : ''}" data-tl-tick="${n.id}" style="left:${(tlX(n.pos) * 100).toFixed(2)}%;--dc:${nd.color}" title="${esc(n.yearLabel)} · ${esc(n.title)}">
                <i class="tl-stem" aria-hidden="true"></i>
                <i class="tl-node-dot" aria-hidden="true"></i>
                <span class="tl-tick-yr">${esc(shortYr)}</span>
              </button>`
            }).join('')}
          </div>
          <div class="tl-cursor ${state.timelineStick === 'hard' ? 'is-hard' : 'is-soft'} ${state.timelineLocked ? 'is-locked' : ''}" aria-hidden="true">
            <i class="tl-cursor-halo"></i>
            <i class="tl-cursor-core"></i>
          </div>
        </div>
        <div class="tl-rail-meta">
          <span class="tl-hint">Drag X-axis, scroll, or use ← / → · Hard sticky on major shifts</span>
          <span class="tl-stick-pill" id="tl-stick-state"></span>
          <div class="tl-step-btns">
            <button type="button" class="square" data-tl-step="-1" title="Previous milestone (←)" aria-label="Previous milestone">${icon('ChevronLeft', 15)}</button>
            <button type="button" class="square" data-tl-step="1" title="Next milestone (→)" aria-label="Next milestone">${icon('ChevronRight', 15)}</button>
          </div>
        </div>
      </div>
      <article class="tl-card" id="tl-card">${renderTimelineCardHtml(active)}</article>
    </div>`

  updateTimelineLive({ rebuildCard: false })
  bindTimelineRail()
}

function setTimelineNode(nodeId, { sound = true, syncHash = true, ensureVisible = false } = {}) {
  const node = timelineNodeById(nodeId)
  if (!node) return
  if (ensureVisible && state.timelineDomain !== 'all' && node.domain !== state.timelineDomain) {
    state.timelineDomain = 'all'
    state.timelineNodeId = node.id
    state.timelinePos = node.pos
    state.timelineRawPos = node.pos
    state.timelineStick = node.weight === 'major' ? 'hard' : 'soft'
    state.timelineLocked = true
    tlLastNodeId = node.id
    if (sound) haptic(node.weight === 'major' ? 'boundary' : 'detent')
    renderTimelineOverlay()
    if (syncHash) syncUrlHash()
    return
  }
  const changed = state.timelineNodeId !== node.id
  state.timelineNodeId = node.id
  state.timelinePos = node.pos
  state.timelineRawPos = node.pos
  state.timelineStick = node.weight === 'major' ? 'hard' : 'soft'
  state.timelineLocked = true
  tlLastNodeId = node.id
  if (sound && changed) haptic(node.weight === 'major' ? 'boundary' : 'micro')
  updateTimelineLive({ rebuildCard: true })
  if (syncHash) syncUrlHash()
}

function stepTimeline(dir) {
  const visible = filterTimelineNodes(state.timelineDomain)
  if (!visible.length) return
  const idx = visible.findIndex(n => n.id === state.timelineNodeId)
  const nextIdx = clamp((idx < 0 ? 0 : idx) + dir, 0, visible.length - 1)
  if (nextIdx === idx) {
    haptic('boundary')
    return
  }
  setTimelineNode(visible[nextIdx].id, { sound: true, syncHash: true })
}

function scrubTimelineToRaw(rawPos) {
  const visible = filterTimelineNodes(state.timelineDomain)
  const clamped = clamp(rawPos, 0, 1)
  const snap = isTlMobile()
    ? stickyTimelineSnapDisplay(authoredToDisplay(clamped), visible)
    : stickyTimelineSnap(clamped, visible)
  state.timelineRawPos = clamped
  state.timelinePos = snap.visualPos
  state.timelineStick = snap.stickKind
  state.timelineLocked = snap.locked
  const nextId = snap.activeNode?.id || state.timelineNodeId
  const changed = nextId !== tlLastNodeId
  if (changed && snap.activeNode) {
    tlLastNodeId = nextId
    state.timelineNodeId = nextId
    haptic(snap.activeNode.weight === 'major' ? 'boundary' : 'micro')
  }
  updateTimelineLive({ rebuildCard: changed })
}

function bindTimelineRail() {
  const rail = timelineOverlay?.querySelector('#tl-rail')
  const stage = timelineOverlay?.querySelector('#tl-stage')
  if (!rail || rail.dataset.bound) return
  rail.dataset.bound = '1'

  const posFromEvent = e => {
    const r = rail.getBoundingClientRect()
    return r.width > 0 ? clamp((e.clientX - r.left) / r.width, 0, 1) : state.timelineRawPos
  }

  let dragStartX = 0
  let dragStartDisp = 0
  let didDrag = false
  let downTickId = null

  rail.addEventListener('contextmenu', e => e.preventDefault())
  rail.addEventListener('selectstart', e => e.preventDefault())
  rail.addEventListener('touchstart', e => e.preventDefault(), { passive: false })
  rail.addEventListener('pointerdown', e => {
    if (e.button > 0) return
    tlDragId = e.pointerId
    dragStartX = e.clientX
    dragStartDisp = authoredToDisplay(state.timelineRawPos)
    didDrag = false
    downTickId = e.target.closest('[data-tl-tick]')?.dataset?.tlTick || null
    document.body.classList.add('is-canvas-touch')
    window.getSelection?.()?.removeAllRanges?.()
    rail.setPointerCapture?.(e.pointerId)
    if (!downTickId && !isTlMobile()) {
      rail.classList.add('is-dragging')
      scrubTimelineToRaw(posFromEvent(e))
    }
  })
  rail.addEventListener('pointermove', e => {
    if (tlDragId !== e.pointerId) return
    if (!didDrag && Math.abs(e.clientX - dragStartX) > 4) {
      didDrag = true
      rail.classList.add('is-dragging')
    }
    if (isTlMobile()) {
      // left drag advances time, right drag reverses it
      if (didDrag) {
        const disp = clamp(dragStartDisp - (e.clientX - dragStartX) / TL_TAPE_PX, 0, 1)
        scrubTimelineToRaw(displayToAuthored(disp))
      }
    } else if (didDrag || !downTickId) {
      scrubTimelineToRaw(posFromEvent(e))
    }
  })
  const finishDrag = e => {
    if (tlDragId !== e.pointerId) return
    tlDragId = null
    rail.classList.remove('is-dragging')
    document.body.classList.remove('is-canvas-touch')
    if (!didDrag && downTickId) {
      setTimelineNode(downTickId, { sound: true, syncHash: true, ensureVisible: true })
      downTickId = null
      return
    }
    downTickId = null
    const active = timelineNodeById(state.timelineNodeId)
    if (active) {
      state.timelineRawPos = active.pos
      state.timelinePos = active.pos
      state.timelineLocked = true
      state.timelineStick = active.weight === 'major' ? 'hard' : 'soft'
      haptic('land')
      updateTimelineLive({ rebuildCard: false })
      syncUrlHash()
    }
  }
  rail.addEventListener('pointerup', finishDrag)
  rail.addEventListener('pointercancel', finishDrag)

  stage?.addEventListener(
    'wheel',
    e => {
      if (!state.timelineOpen) return
      e.preventDefault()
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      // Dual-weight physical wheel resistance: hard-sticky on major shifts, gentle on minor
      const resist = state.timelineLocked ? (state.timelineStick === 'hard' ? 0.42 : 0.74) : 1.0
      if (isTlMobile()) {
        const disp = authoredToDisplay(state.timelineRawPos) + delta * 0.0004 * resist
        scrubTimelineToRaw(displayToAuthored(clamp(disp, 0, 1)))
      } else scrubTimelineToRaw(state.timelineRawPos + delta * 0.00058 * resist)
      clearTimeout(tlWheelTimer)
      tlWheelTimer = setTimeout(() => {
        const active = timelineNodeById(state.timelineNodeId)
        if (active && state.timelineOpen) {
          state.timelineRawPos = active.pos
          state.timelinePos = active.pos
          state.timelineLocked = true
          state.timelineStick = active.weight === 'major' ? 'hard' : 'soft'
          updateTimelineLive({ rebuildCard: false })
          syncUrlHash()
        }
      }, 170)
    },
    { passive: false },
  )
}

function stepConcept(dir) {
  const nodes = TIMELINE_NODES.filter(n => !!n.concept)
  if (!nodes.length) return
  const idx = Math.max(
    0,
    nodes.findIndex(n => n.id === state.conceptId),
  )
  const next = nodes[(idx + dir + nodes.length) % nodes.length]
  if (next) {
    openConceptSpecimen(next.id, {
      fromModel: state.timelineReturnModel,
      snap: state.sheetSnap,
      tab: state.sheetTab,
      syncHash: true,
    })
  }
}

function navigateFromTimelineExplore(rawHash) {
  let targetHash = rawHash
  if (!targetHash) return
  haptic('keep')
  clearTimeout(tlWheelTimer)
  state.timelineOpen = false
  if (timelineOverlay) timelineOverlay.hidden = true
  if (
    targetHash.startsWith('#concept/') &&
    state.timelineReturnModel &&
    state.timelineReturnModel !== 'voltron' &&
    state.timelineReturnModel !== 'network' &&
    !targetHash.includes('?')
  ) {
    targetHash += `?from=${encodeURIComponent(state.timelineReturnModel)}`
  }
  if (location.hash === targetHash) {
    applyRouteHash()
  } else {
    location.hash = targetHash
  }
}

function openConceptSpecimen(
  conceptId,
  { fromModel = null, snap = 'peek', tab = 'primitive', syncHash = true } = {},
) {
  const node = timelineNodeById(conceptId)
  if (!node) return
  playing(false)
  state.tourPlaying = false
  state.timelineOpen = false
  if (timelineOverlay) timelineOverlay.hidden = true
  if (fromModel && fromModel !== 'network') state.timelineReturnModel = fromModel
  else if (state.view !== 'concept' && state.activeModel && state.activeModel !== 'network') {
    state.timelineReturnModel = state.activeModel
  }
  state.view = 'concept'
  state.conceptId = node.id
  state.timelineNodeId = node.id
  state.sel.part = null
  state.sel.diffLayers = null
  state.sheetTab = tab || 'primitive'
  $('#explorer').hidden = false
  $('#parameters').hidden = true
  $('#sheet').hidden = false
  $('#app').classList.remove('scale-view')
  $('#explorer').classList.remove('is-layer')
  $('#model-title').hidden = false
  $('#layer-title').hidden = true
  $('#layer-alone').hidden = true
  $('#announce').textContent = `Isolated component view: ${node.title} (${node.yearLabel})`
  syncNavCurrent()
  updateTitleChrome()
  mountActiveGraph()
  renderCustomInspector()
  renderFirstTimeHint()
  if (snap) glideSheet.to(snap, 0, { silent: true })
  glideSheet.measure(true)
  scene.resize()
  if (syncHash) syncUrlHash()
}

function openTimeline(nodeId = null, { domain = null, syncHash = true } = {}) {
  if (!timelineOverlay) return
  playing(false)
  if (state.view !== 'concept' && state.activeModel && state.activeModel !== 'network') {
    state.timelineReturnModel = state.activeModel
  }
  if (domain) state.timelineDomain = domain
  const chosenId =
    nodeId || (state.view === 'concept' && state.conceptId) || defaultTimelineNodeForModel(state.activeModel)
  const node = timelineNodeById(chosenId) || TIMELINE_NODES[0]
  state.timelineOpen = true
  state.timelineNodeId = node.id
  state.timelinePos = node.pos
  state.timelineRawPos = node.pos
  state.timelineStick = node.weight === 'major' ? 'hard' : 'soft'
  state.timelineLocked = true
  tlLastNodeId = node.id
  timelineOverlay.hidden = false
  renderTimelineOverlay()
  timelineOverlay.querySelector('#tl-rail')?.focus({ preventScroll: true })
  if (syncHash) syncUrlHash()
}

function closeTimeline({ syncHash = true } = {}) {
  if (!state.timelineOpen) return
  clearTimeout(tlWheelTimer)
  state.timelineOpen = false
  if (timelineOverlay) timelineOverlay.hidden = true
  haptic('drillOut')
  if (syncHash) syncUrlHash()
}

timelineOverlay?.addEventListener('click', e => {
  if (e.target === timelineOverlay) closeTimeline({ syncHash: true })
})
tlMobileMQ.addEventListener?.('change', () => {
  if (state.timelineOpen) renderTimelineOverlay()
})

// =========================================================================
// Unified Delegated Click Handler
// =========================================================================
function selectParetoPoint(pointId) {
  const p = paretoPointById(pointId)
  if (!p) return
  haptic('detent')
  state.paretoPointId = p.id
  if (state.activeModel !== 'network') {
    switchModel('network', { targetView: 'model', snap: 'half', tab: 'fleet' })
  }
  const netKnown = allNetworkModels(fleetData).some(m => m.id === p.netId)
  if (netKnown && p.netId !== state.netModelId) {
    state.netModelId = p.netId
    mountActiveGraph({ preserveView: true })
    scene.focusPart('model:' + p.netId, { zoom: 1.12 })
  }
  state.sheetTab = 'fleet'
  renderCustomInspector()
  $('#announce').textContent = `Pareto point: ${p.label}`
  analytics.track('pareto_view', { axis: state.paretoAxis, point: p.id, model: p.netId })
  syncUrlHash()
  requestAnimationFrame(() => document.querySelector(`[data-pareto-model="${CSS.escape(p.id)}"]`)?.focus?.())
}

function setNetScale(next) {
  state.netScale = next === 'solar' ? 'solar' : 'flat'
  haptic('detent')
  if (state.activeModel === 'network') mountActiveGraph({ preserveView: false })
  updateTitleChrome()
  $('#announce').textContent = state.netScale === 'solar' ? 'Solar scale on' : 'Solar scale off'
  analytics.track('solar_scale_toggle', { enabled: state.netScale === 'solar' })
  syncUrlHash()
}

// Pareto Records chip (<a href="#pareto/cost">): remember which model to focus before the route applies
document.addEventListener(
  'click',
  e => {
    const chip = e.target.closest?.('a[data-pareto-chip]')
    if (chip) {
      const focus = paretoPointById(chip.dataset.paretoChip)
      state.paretoPointId = focus ? focus.id : null
      if (focus) state.netModelId = focus.netId
    }
  },
  true,
)

window.addEventListener(
  'keydown',
  e => {
    const node = e.target?.closest?.('[data-pareto-model]')
    if (!node || node.tagName === 'BUTTON') return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      e.stopImmediatePropagation()
      selectParetoPoint(node.dataset.paretoModel)
    }
  },
  true,
)

document.addEventListener('click', e => {
  const paretoNode = e.target.closest?.('[data-pareto-model]')
  if (paretoNode && paretoNode.tagName !== 'BUTTON') {
    selectParetoPoint(paretoNode.dataset.paretoModel)
    return
  }
  const button = e.target.closest('button')
  if (!button) return

  if (button.hasAttribute('data-toggle-solar')) {
    setNetScale(state.netScale === 'solar' ? 'flat' : 'solar')
    return
  }
  if (button.dataset.paretoAxis) {
    haptic('detent')
    state.paretoAxis = button.dataset.paretoAxis
    renderCustomInspector()
    analytics.track('pareto_view', { axis: state.paretoAxis, bench: state.paretoBench || 'gpqa' })
    syncUrlHash()
    return
  }
  if (button.dataset.paretoBench) {
    haptic('detent')
    state.paretoBench = button.dataset.paretoBench
    if (!state.paretoAxis) state.paretoAxis = 'cost'
    renderCustomInspector()
    analytics.track('pareto_view', { axis: state.paretoAxis, bench: state.paretoBench })
    syncUrlHash()
    return
  }
  if (button.dataset.paretoBt) {
    haptic('keep')
    const target = `#c/${button.dataset.paretoBt}`
    if (location.hash === target) applyRouteHash()
    else location.hash = target
    return
  }
  if (button.dataset.openHash) {
    haptic('keep')
    const target = button.dataset.openHash
    if (location.hash === target) applyRouteHash()
    else location.hash = target
    return
  }
  if (button.dataset.openPareto) {
    haptic('keep')
    const focus = paretoPointById(button.dataset.paretoFocus || '')
    state.paretoPointId = focus ? focus.id : null
    state.paretoAxis = button.dataset.openPareto
    switchModel('network', { targetView: 'model', snap: 'half', tab: 'fleet' })
    return
  }

  if (button.hasAttribute('data-close-timeline')) {
    closeTimeline({ syncHash: true })
    return
  }
  if (button.dataset.tlDomain) {
    haptic('detent')
    state.timelineDomain = button.dataset.tlDomain
    const visible = filterTimelineNodes(state.timelineDomain)
    if (visible.length && !visible.some(n => n.id === state.timelineNodeId)) {
      const nearest = stickyTimelineSnap(state.timelinePos, visible).activeNode || visible[0]
      state.timelineNodeId = nearest.id
      state.timelinePos = nearest.pos
      state.timelineRawPos = nearest.pos
      state.timelineStick = nearest.weight === 'major' ? 'hard' : 'soft'
      state.timelineLocked = true
      tlLastNodeId = nearest.id
    }
    renderTimelineOverlay()
    syncUrlHash()
    return
  }
  if (button.dataset.tlStep != null) {
    stepTimeline(+button.dataset.tlStep)
    return
  }
  if (button.dataset.tlJump) {
    setTimelineNode(button.dataset.tlJump, { sound: true, syncHash: true, ensureVisible: true })
    return
  }
  if (button.dataset.tlTick && e.detail === 0) {
    setTimelineNode(button.dataset.tlTick, { sound: true, syncHash: true, ensureVisible: true })
    return
  }
  if (button.dataset.tlExplore) {
    navigateFromTimelineExplore(button.dataset.tlExplore)
    return
  }
  if (button.dataset.conceptGoto) {
    haptic('keep')
    const targetHash = button.dataset.conceptGoto
    state.conceptId = null
    if (location.hash === targetHash) applyRouteHash()
    else location.hash = targetHash
    return
  }
  if (button.dataset.conceptTimeline) {
    haptic('detent')
    openTimeline(button.dataset.conceptTimeline, { syncHash: true })
    return
  }
  if (button.dataset.reelConcept && e.detail === 0) {
    haptic('detent')
    openConceptSpecimen(button.dataset.reelConcept, {
      fromModel: state.timelineReturnModel,
      snap: state.sheetSnap,
      tab: state.sheetTab,
      syncHash: true,
    })
    return
  }

  if (button.id === 'deck-now') {
    haptic('touch')
    glideSheet.to(glideSheet.snap === 'peek' ? 'half' : 'peek')
    return
  }
  if (button.id === 'deck-status-pill') {
    haptic('touch')
    if (state.view === 'concept' && state.conceptId) {
      const node = timelineNodeById(state.conceptId)
      if (node) {
        const target = resolveConceptModelTarget(node, state.timelineReturnModel, MODEL_CATALOG)
        state.conceptId = null
        location.hash = target.hash
        return
      }
    }
    const tabs = sheetTabsFor(state.activeModel, state.view)
    const targetTab = tabs.find(t => t.id === 'trace' || t.id === 'bench' || t.id === 'story') || tabs[0]
    const alreadyOnTarget = state.sheetTab === targetTab.id
    state.sheetTab = targetTab.id
    glideSheet.to(alreadyOnTarget && glideSheet.snap !== 'peek' ? 'peek' : snapOnSelect(glideSheet.snap))
    if (state.activeModel === 'qwen4') syncDeckChrome()
    else renderCustomInspector()
    syncUrlHash()
    return
  }
  if (button.dataset.sheetTab) {
    haptic('detent')
    const nextTab = button.dataset.sheetTab
    const same = state.sheetTab === nextTab
    state.sheetTab = nextTab
    if (nextTab === 'bench' || nextTab === 'try' || nextTab === 'layer') {
      state.stamps = recordStamp({ modelId: state.activeModel, stage: nextTab })
    }
    const sb = $('#sheet-body')
    if (sb) sb.scrollTop = 0
    if (glideSheet.snap === 'peek') glideSheet.to('half')
    else if (same && glideSheet.snap === 'half') glideSheet.to('full')
    if (state.activeModel === 'qwen4') {
      syncDeckChrome()
    } else {
      renderCustomInspector()
    }
    syncUrlHash()
    return
  }
  if (button.hasAttribute('data-hint-dismiss')) {
    haptic('release')
    clearTimeout(hintCelebrateTimer)
    hintCelebrateText = ''
    state.hints = dismissHints(state.hints)
    renderFirstTimeHint()
    return
  }
  if (button.dataset.hintAction) {
    const kind = button.dataset.hintAction
    haptic('keep')
    if (kind === 'unfold') {
      const targetL =
        state.activeModel === 'voltron' ? clamp(state.voltronStage || 3, 1, 24) : state.sel.layer || 1
      selectLayer(targetL, { unfold: true, openSheet: false })
      completeHint('orbit', { celebrate: false })
      completeHint('unfold', { celebrate: false })
    } else if (kind === 'component') {
      const lNum =
        state.activeModel === 'voltron' ? clamp(state.voltronStage || 3, 1, 24) : state.sel.layer || 1
      const isConv = state.activeModel === 'voltron' && fleetData.meta.voltron.layerTypes[lNum - 1] === 'conv'
      expandComponent(isConv ? 'proj-2' : 'proj-0', { layerNum: lNum, from3D: false, openSheet: true })
    } else if (kind === 'sheet') {
      glideSheet.to('half')
      completeHint('sheet')
    } else if (kind === 'models') {
      $('#model-picker')?.click()
    }
    return
  }
  if (button.dataset.btSlug) {
    activateBreakthrough(button.dataset.btSlug, { toggle: true, openSheet: true })
    return
  }
  if (button.dataset.btTier) {
    const slug = button.dataset.btFor || state.activeBreakthrough || 'inkling-lookatmyquant'
    activateBreakthrough(slug, { toggle: false, openSheet: false, btTier: button.dataset.btTier })
    return
  }
  if (button.dataset.openBt) {
    activateBreakthrough(button.dataset.openBt, { toggle: false, openSheet: true })
    return
  }
  if (button.hasAttribute('data-open-leaderboard')) {
    haptic('keep')
    switchModel('network', { targetView: 'model', snap: 'half', tab: 'fleet' })
    return
  }
  if (button.dataset.lbLane) {
    haptic('detent')
    state.lbLane = button.dataset.lbLane
    renderCustomInspector()
    syncUrlHash()
    return
  }
  if (button.dataset.lbTier) {
    haptic('detent')
    state.ramTier = button.dataset.lbTier
    renderCustomInspector()
    syncUrlHash()
    return
  }
  if (button.dataset.deckStep != null) {
    const dir = +button.dataset.deckStep
    if (state.view === 'trace') stepBy(dir)
    else if (state.view === 'concept') stepConcept(dir)
    else if (state.activeModel === 'network') {
      const models = allNetworkModels(fleetData)
      const idx = Math.max(
        0,
        models.findIndex(m => m.id === state.netModelId),
      )
      selectNetworkModel(models[(idx + dir + models.length) % models.length].id, { openSheet: false })
    } else stepLayer(dir)
    animateDeckTitle(dir)
    return
  }
  if (button.hasAttribute('data-collapse-component')) {
    collapseComponent({ refocusLayer: true })
    return
  }
  if (button.dataset.plateId) {
    const plateId = button.dataset.plateId
    const lNum = +(button.dataset.layerNum || state.sel.layer || 1)
    expandComponent(plateId, { layerNum: lNum, from3D: false, openSheet: true })
    return
  }
  if (button.dataset.diffLayers) {
    haptic('detent')
    const nums = button.dataset.diffLayers.split(',').map(Number)
    const active = state.sel.diffLayers && state.sel.diffLayers.join(',') === nums.join(',')
    state.sel.diffLayers = active ? null : nums
    if (state.sel.diffLayers) {
      scene.setSpotlight(
        nums.map(n => 'layer-' + n),
        { pulse: true },
      )
    } else {
      scene.clearSpotlight()
    }
    renderCustomInspector()
    return
  }
  if (button.dataset.copyHash) {
    copyDeepLink(button.dataset.copyHash, button)
    return
  }
  if (button.dataset.copyCmd) {
    const cmd = button.dataset.copyCmd
    haptic('keep')
    navigator.clipboard?.writeText(cmd).catch(() => {})
    const tag = button.querySelector('.copy-tag')
    if (tag) {
      tag.textContent = 'Copied ✓'
      setTimeout(() => {
        if (tag.isConnected) tag.textContent = 'Copy'
      }, 1600)
    }
    return
  }
  if (button.id === 'live-connect') {
    haptic(bridge.state.mode === 'offline' ? 'keep' : 'release')
    if (bridge.state.mode === 'offline') bridge.connect()
    else bridge.disconnect()
    return
  }
  if (button.hasAttribute('data-toggle-audio')) {
    state.showAudio = !state.showAudio
    haptic(state.showAudio ? 'keep' : 'release')
    updateTitleChrome()
    mountActiveGraph({ preserveView: true })
    renderCustomInspector()
    syncUrlHash()
    return
  }
  if (button.hasAttribute('data-toggle-inkling')) {
    state.inklingUnrolled = !state.inklingUnrolled
    haptic(state.inklingUnrolled ? 'drillIn' : 'drillOut')
    state.sel.layer = clamp(state.sel.layer, 1, state.inklingUnrolled ? 48 : 24)
    updateTitleChrome()
    mountActiveGraph({ keepLayer: state.view === 'layer', preserveView: true })
    renderCustomInspector()
    syncUrlHash()
    return
  }
  if (button.dataset.inklingMode) {
    state.inklingUnrolled = button.dataset.inklingMode === 'unrolled'
    haptic(state.inklingUnrolled ? 'drillIn' : 'drillOut')
    state.sel.layer = clamp(state.sel.layer, 1, state.inklingUnrolled ? 48 : 24)
    updateTitleChrome()
    mountActiveGraph({ keepLayer: state.view === 'layer', preserveView: true })
    renderCustomInspector()
    syncUrlHash()
    return
  }
  if (button.dataset.cart != null) {
    const idx = +button.dataset.cart
    state.cartridge = state.cartridge === idx ? -1 : idx
    haptic(state.cartridge >= 0 ? 'keep' : 'release')
    updateTitleChrome()
    mountActiveGraph({ preserveView: true })
    renderCustomInspector()
    syncUrlHash()
    return
  }
  if (button.dataset.atlasUnfold != null) {
    selectLayer(+button.dataset.atlasUnfold, { unfold: true, openSheet: true })
    return
  }
  if (button.dataset.vstage != null) {
    haptic('detent')
    setVoltronStage(+button.dataset.vstage, state.view === 'layer')
    return
  }
  if (button.dataset.netModel) {
    haptic('touch')
    selectNetworkModel(button.dataset.netModel, { openSheet: true })
    return
  }
  if (button.dataset.switchModel) {
    haptic('keep')
    switchModel(button.dataset.switchModel, { targetView: 'model' })
    return
  }
  if (button.id === 'trace-play') {
    haptic(state.tracePlaying ? 'release' : 'keep')
    act('play')
    return
  }
  if (button.id === 'trace-restart') {
    haptic('land')
    state.tracePlaying = false
    state.traceFrontier = 0
    reflectTracePlay()
    syncTraceState(true)
    return
  }
  if (button.dataset.traceSpd != null) {
    haptic('detent')
    state.traceSpeed = +button.dataset.traceSpd
    $$('[data-trace-spd]').forEach(b =>
      b.classList.toggle('active', +b.dataset.traceSpd === state.traceSpeed),
    )
    syncTraceState(false)
    syncUrlHash()
    return
  }
  if (button.dataset.traceChap != null) {
    haptic('detent')
    state.traceFrontier = +button.dataset.traceChap
    state.traceSampleIndex = -1
    reflectTracePlay()
    syncTraceState(true)
    syncUrlHash()
    return
  }
  if (button.dataset.traceSample != null) {
    haptic('micro')
    state.traceSampleIndex = +button.dataset.traceSample
    syncTraceState(true)
    syncUrlHash()
    return
  }
  if (button.dataset.traceBf != null) {
    haptic('touch')
    state.traceBenchFilter = +button.dataset.traceBf
    $$('#trace-player [data-trace-bf]').forEach(b =>
      b.classList.toggle('active', +b.dataset.traceBf === state.traceBenchFilter),
    )
    syncTraceState(true)
    syncUrlHash()
    return
  }

  const { action, view, token, popup } = button.dataset
  if (popup) {
    haptic('touch')
    return menus.open(button)
  }
  if (action) {
    if (action === 'play')
      haptic(state.tracePlaying || state.playing || state.tourPlaying ? 'release' : 'keep')
    else if (action === 'back' || action === 'next') haptic('detent')
    else if (action === 'restart' || action === 'resetView') haptic('land')
    else if (action !== 'toggleSound') haptic('touch')
    act(action)
  }
  if (view) changeView(view)
  if (token != null) {
    haptic('detent')
    seek(+token * STAGES + (state.view === 'layer' ? frame.stage : 0))
  }
})

// Magnetic sticky-notch scrubbers (pointer drag only — keyboard stays unconstrained!)
const chapterNotches = (fleetData.meta.chapters || []).map(c => c.t)
function bindMagneticScrub(el, onValue) {
  if (!el) return
  let pointerDragging = false
  let lastNotch = null
  let lastBucket = -1
  el.addEventListener('pointerdown', () => {
    pointerDragging = true
    lastNotch = null
  })
  const doneDrag = () => {
    if (!pointerDragging) return
    pointerDragging = false
    haptic('land')
  }
  el.addEventListener('pointerup', doneDrag)
  el.addEventListener('pointercancel', doneDrag)
  el.addEventListener('input', e => {
    let val = +e.target.value
    if (pointerDragging && usesVoltronTrace()) {
      const snap = stickySnap(val, chapterNotches, 8.5)
      if (snap.snapped) {
        val = snap.value
        el.value = String(val)
        if (lastNotch !== snap.notch) {
          lastNotch = snap.notch
          haptic('detent')
        }
      } else {
        lastNotch = null
        const bucket = Math.floor((val / 797.5) * 20)
        if (bucket !== lastBucket) {
          lastBucket = bucket
          haptic('micro')
        }
      }
    }
    onValue(val)
  })
}
bindMagneticScrub($('#scrub'), val => seek(val))
bindMagneticScrub($('#trace-scrub'), val => {
  state.tracePlaying = false
  state.traceFrontier = val
  reflectTracePlay()
  syncTraceState(true)
})

document.addEventListener('keydown', e => {
  if (dialog.isOpen() || !$('#popover').hidden || e.metaKey || e.altKey || e.ctrlKey) return
  if (e.target.matches('select,textarea,input:not(#scrub),[contenteditable]')) return
  if (state.timelineOpen) {
    const k = e.key.toLowerCase()
    if (k === 'escape' || k === 't') {
      closeTimeline({ syncHash: true })
      e.preventDefault()
    } else if (k === 'arrowleft') {
      stepTimeline(-1)
      e.preventDefault()
    } else if (k === 'arrowright') {
      stepTimeline(1)
      e.preventDefault()
    } else if (k === 'home') {
      const vis = filterTimelineNodes(state.timelineDomain)
      if (vis[0]) setTimelineNode(vis[0].id, { sound: true, syncHash: true })
      e.preventDefault()
    } else if (k === 'end') {
      const vis = filterTimelineNodes(state.timelineDomain)
      if (vis.length) setTimelineNode(vis[vis.length - 1].id, { sound: true, syncHash: true })
      e.preventDefault()
    } else if (k === 'enter' && !e.target.closest('button')) {
      const node = timelineNodeById(state.timelineNodeId)
      if (node?.exploreHash) {
        navigateFromTimelineExplore(node.exploreHash)
        e.preventDefault()
      }
    }
    return
  }
  if (e.key === '?' && !e.repeat) {
    e.preventDefault()
    return dialog.open('guide')
  }
  if (e.key.toLowerCase() === 't' && !e.repeat) {
    e.preventDefault()
    haptic('drillIn')
    return openTimeline()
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
    const dir = key === 'arrowleft' ? -1 : 1
    if (state.view === 'concept') {
      stepConcept(dir)
      animateDeckTitle(dir)
    } else if (state.activeModel === 'qwen4' || usesVoltronTrace()) {
      stepBy(dir, e.shiftKey ? 'layer' : state.step)
    } else {
      stepLayer(dir)
    }
  } else if (key === 'o' && state.view === 'layer') act('isolate')
  else if (key === 'escape') {
    if (document.body.classList.contains('focus-mode')) fullscreen()
    else if (glideSheet.snap === 'full') glideSheet.to('half')
    else if (state.view === 'layer' && state.sel.part) collapseComponent({ refocusLayer: true })
    else if (state.view === 'layer') changeView('model')
    else if (glideSheet.snap === 'half') glideSheet.to('peek')
    else return
  } else if (key === 'l') scene.setLabels(!scene.showLabels)
  else if (key === 'end') seek(state.activeModel === 'qwen4' ? maxTick(trace()) : 797.5)
  else return
  e.preventDefault()
})

// Single-rAF Lockstep: Music Glide sheet spring ticks right BEFORE scene.tick on the EXACT same frame!
let prev = performance.now()
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) prev = performance.now()
})
function loop(now) {
  if (!document.hidden) {
    const dt = Math.min(0.12, (now - prev) / 1000)
    prev = now
    if (state.view !== 'scale' && !dialog.isOpen()) {
      glideSheet.tick(dt)
      if (usesVoltronTrace()) {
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
      } else if (state.activeModel === 'qwen4') {
        if (state.playing) {
          state.tick = Math.min(maxTick(trace()), state.tick + (dt * state.speed * STAGES) / 4.6)
          if (state.tick >= maxTick(trace())) playing(false)
          update()
        }
        scene.tick(dt, now, state.playing, state.speed)
      } else {
        // Gentle calm auto-tour across concepts, network models, or layers
        if (state.tourPlaying) {
          state.tourAccum += dt
          if (state.view === 'concept') {
            scene.phase = (state.tourAccum % 1.4) / 1.4
            if (state.tourAccum >= 2.2) {
              state.tourAccum = 0
              stepConcept(1)
              animateDeckTitle(1)
            }
          } else if (state.activeModel === 'network') {
            scene.phase = (state.tourAccum % 1.4) / 1.4
            if (state.tourAccum >= 2.0) {
              state.tourAccum = 0
              const models = allNetworkModels(fleetData)
              const idx = Math.max(
                0,
                models.findIndex(m => m.id === state.netModelId),
              )
              if (models.length)
                selectNetworkModel(models[(idx + 1) % models.length].id, { openSheet: false })
            }
          } else {
            const total = layerCountFor(state.activeModel, state.inklingUnrolled)
            if (total > 0) {
              scene.phase = 0.06 + ((state.sel.layer - 1 + (state.tourAccum % 1)) / Math.max(1, total)) * 0.88
              if (state.tourAccum >= 1.15) {
                state.tourAccum = 0
                const next = (state.sel.layer % total) + 1
                selectLayer(next, { unfold: state.view === 'layer', openSheet: false })
              }
            }
          }
        }
        scene.tick(dt, now, state.tourPlaying, state.tourPlaying ? 0.85 : 0.32)
      }
    }
  }
  requestAnimationFrame(loop)
}

function applyRouteHash() {
  const r = parseRoute(location.hash, fleetData)
  suppressHashSync = true
  try {
    // Always reset transient experiment/trace overlays before hydrating an explicit deep link!
    state.cartridge = r.lora != null ? r.lora : -1
    state.showAudio = r.audio != null ? r.audio : false
    state.inklingUnrolled = r.unrolled != null ? r.unrolled : false
    state.activeBreakthrough = r.breakthrough || null
    state.btTier = r.btTier || '0.6gb'
    state.ramTier = r.ramTier || 'all'
    state.lbLane = r.lbLane || 'reasoning'
    if (state.activeBreakthrough) {
      const btObj = breakthroughBySlug(state.activeBreakthrough)
      if (btObj) {
        state.stamps = recordStamp({
          modelId: btObj.modelId,
          stage: 'bench',
          breakthroughSlug: btObj.slug,
        })
      }
    }
    state.traceFrontier = r.traceT != null ? r.traceT : 420.0
    state.traceSpeed = r.traceSpeed != null ? r.traceSpeed : 1
    state.traceBenchFilter = r.traceBenchIdx != null ? r.traceBenchIdx : -1
    state.traceSampleIndex = r.traceSampleIdx != null ? r.traceSampleIdx : -1
    state.traceSelectedItem = r.traceItem != null ? r.traceItem : -1
    state.sel.part = r.part || null
    state.sel.diffLayers = null
    if (r.netModel) state.netModelId = r.netModel
    state.netScale = r.scale === 'solar' ? 'solar' : 'flat'
    state.paretoAxis = r.paretoAxis || null
    state.paretoBench = r.paretoBench || 'gpqa'

    if (r.timeline) {
      if (!hasMountedOnce) {
        switchModel('voltron', { targetView: 'model', snap: 'peek' })
      }
      openTimeline(r.timelineNode || 'transformer-2017', {
        domain: r.timelineDomain || 'all',
        syncHash: false,
      })
      return
    }
    if (state.timelineOpen) {
      state.timelineOpen = false
      if (timelineOverlay) timelineOverlay.hidden = true
    }

    if (r.view === 'concept' && r.conceptId) {
      openConceptSpecimen(r.conceptId, {
        fromModel: r.fromModel || state.timelineReturnModel || 'voltron',
        snap: r.snap || 'peek',
        tab: r.tab || 'primitive',
        syncHash: false,
      })
      return
    }
    state.conceptId = null

    if (r.view === 'trace') {
      const tab = r.tab || (state.traceSelectedItem >= 0 ? 'items' : 'story')
      changeView('trace', { tab })
      glideSheet.to(r.snap || 'half', 0, { silent: true })
      return
    }

    const targetModel = r.model || 'voltron'
    const targetView = r.view || 'model'
    switchModel(targetModel, {
      targetView,
      layer: r.layer ?? null,
      snap: r.snap ?? 'peek',
      tab: r.tab ?? null,
      keepBreakthrough: !!state.activeBreakthrough,
    })

    if (r.part) {
      state.sel.part = r.part
      scene.setSelected(r.part)
      scene.setSpotlight(r.part, { pulse: true, strong: targetView === 'layer' })
      if (targetView === 'layer') {
        if (scene.motion || scene.open < 0.99) {
          scene.focusAfterMotion = { id: r.part, opts: { zoom: 1.66, faceOn: true } }
        } else {
          scene.focusPart(r.part, { zoom: 1.66, faceOn: true })
        }
      }
      renderCustomInspector()
    } else if (r.layer != null && targetView === 'model' && targetModel !== 'network') {
      scene.focusPart('layer-' + state.sel.layer, { zoom: 1.1 })
    }
  } finally {
    suppressHashSync = false
  }
}

update()
applyRouteHash()
renderFirstTimeHint()
initVisitorCounter({ pillEl: $('#visitor-pill'), countEl: $('#visitor-count') })
window.addEventListener('hashchange', applyRouteHash)
window.addEventListener('resize', renderFirstTimeHint)
requestAnimationFrame(loop)
