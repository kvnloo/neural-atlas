import { icon } from '../icons.js'
import { wave } from '../charts.js'
import { clean, esc, layerName, N, num, short, sparse, two } from '../model.js'
import { palette } from '../network.js'
import { OUTCOME_META } from './data.js'
import {
  TIMELINE_DOMAINS,
  TIMELINE_NODES,
  resolveConceptModelTarget,
  timelineChildrenOf,
  timelineNodeById,
} from './timeline.js'
import { voltronLayerLabel } from './graphs.js'
import { LM_FAMILIES, MODEL_CATALOG, ATLAS_REPOS, catalogById, allNetworkModels } from './catalog.js'
import { componentsForLayer, findComponent, cropStats } from './components.js'
import {
  COMMUNITY_BREAKTHROUGHS,
  LEADERBOARD_ROWS,
  PROVENANCE_META,
  RAM_TIERS,
  REPORT_CORRECTION_URL,
  SUBMIT_BREAKTHROUGH_URL,
  TASK_CLASSES,
  breakthroughBySlug,
  breakthroughsForModel,
  commandForBreakthrough,
  paretoCrownsForTier,
  stampSummary,
} from './community.js'
import { renderParetoChartHtml } from './pareto.js'

const { mint, cyan, blue, indigo, violet, pink, gold, amber } = palette

export { LM_FAMILIES, MODEL_CATALOG, ATLAS_REPOS, catalogById, allNetworkModels }

const fmt = n => (n == null ? '—' : Math.round(n).toLocaleString('en-US'))

const VOLTRON_KIND_COLOR = {
  conv: mint,
  sliding_attention: blue,
  full_attention: violet,
}

export function repoButtonsHtml(repos = [], tryCmd = '') {
  if (!repos?.length && !tryCmd) return ''
  const links = repos
    .map(
      r =>
        `<a class="atlas-repo-btn" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer"><span>${esc(r.label)}</span>${icon('ExternalLink', 12)}</a>`,
    )
    .join('')
  const copy = tryCmd
    ? `<button type="button" class="atlas-copy-cmd" data-copy-cmd="${esc(tryCmd)}" title="Copy local run command"><code>${esc(tryCmd)}</code><span class="copy-tag">Copy</span></button>`
    : ''
  return `<div class="atlas-repo-row">${links}</div>${copy}`
}

export const EXAM_ORB_LABELS = {
  ifeval: ['riddle', 'no commas ✓'],
  pubmedqa: ['prostate', 'yes ✓'],
  medqa: ['IgA dimer?', 'IgA ✓'],
  dev_aime: ['17_b|97_b', '70 ✓'],
  dev_lcb: ['repeat N', 'str(n)*n ✓'],
  math500_rescue: ['(1+2i)6-3i', '6+9i ★'],
  humaneval: ['strlen(s)', 'len(s) ✓'],
  gpqa: ['no UV reg?', '(C) ✓'],
  medxpertqa: ['64F itch', '(C) ✓'],
}

export function activeTraceContext(fleetData, frontierS = 420.0, sampleIndex = -1) {
  const chapters = fleetData.meta.chapters || []
  const samples = fleetData.meta.samples || []
  let chapter = chapters[chapters.length - 1]
  for (const ch of chapters) {
    if (frontierS >= ch.t && frontierS <= ch.tEnd + 0.05) {
      chapter = ch
      break
    }
  }
  const activePhases = (fleetData.meta.phases || []).filter(
    p => frontierS >= p.t0 && frontierS <= p.t1 + 0.05 && p.kind !== 'preempted',
  )
  let activeTokS = 0
  for (const p of activePhases) if (p.tokS > 0) activeTokS += p.tokS

  let autoIdx = samples.findIndex(s => s.key === chapter?.sampleKey)
  for (let i = 0; i < samples.length; i++) {
    if (samples[i].t <= frontierS + 0.5) autoIdx = i
  }
  if (autoIdx < 0) autoIdx = 0
  const sIdx = sampleIndex >= 0 && sampleIndex < samples.length ? sampleIndex : autoIdx
  const sample = samples[sIdx] || samples[0]
  const orbs = (sample && EXAM_ORB_LABELS[sample.key]) || ['prompt', 'output']
  return { chapter, activePhases, activeTokS, sample, sIdx, samples, chapters, orbs }
}

// Strict per-model tab sets so every model showcases ONLY its own architecture & verified experiments!
export function sheetTabsFor(activeModel, view) {
  if (view === 'concept') {
    return [
      { id: 'primitive', label: 'Primitive' },
      { id: 'models', label: 'In Models' },
      { id: 'lineage', label: 'Lineage' },
    ]
  }
  if (view === 'trace') {
    return [
      { id: 'story', label: 'Story' },
      { id: 'items', label: 'Items' },
      { id: 'totals', label: 'Totals' },
    ]
  }
  if (activeModel === 'voltron') {
    return [
      { id: 'layer', label: 'Layer' },
      { id: 'trace', label: 'GCP Trace' },
      { id: 'try', label: 'Try & Live' },
    ]
  }
  if (activeModel === 'network') {
    return [
      { id: 'selected', label: 'Selected' },
      { id: 'fleet', label: 'Leaderboard' },
      { id: 'try', label: 'Repos' },
    ]
  }
  if (activeModel === 'qwen4') {
    return [
      { id: 'layer', label: 'Inspect' },
      { id: 'trace', label: 'Playback' },
    ]
  }
  return [
    { id: 'layer', label: 'Layer' },
    { id: 'bench', label: 'Records' },
    { id: 'try', label: 'Try & Repo' },
  ]
}

export function layerCountFor(activeModel, inklingUnrolled = false) {
  if (activeModel === 'voltron') return 24
  if (activeModel === 'inkling') return inklingUnrolled ? 48 : 24
  if (activeModel === 'qwen4') return N
  const cat = catalogById(activeModel)
  return cat?.archSpec?.layers || 0
}

// Universal interactive Depth Reel inside the Music Glide dock header!
export function renderDepthReel({
  activeModel,
  view,
  fleetData,
  selectedLayer = 1,
  previewLayer = null,
  diffLayers = null,
  inklingUnrolled = false,
  netModelId = 'voltron-1.3',
  frontierS = 420.0,
  conceptId = null,
}) {
  if (view === 'concept') {
    return TIMELINE_NODES.filter(n => !!n.concept)
      .map(n => {
        const active = n.id === conceptId
        const dom = TIMELINE_DOMAINS.find(d => d.id === n.domain) || TIMELINE_DOMAINS[0]
        const h = n.weight === 'major' ? 96 : 56
        return `<button type="button" class="reel-bar ${active ? 'is-active' : ''}" data-reel-concept="${n.id}" style="--rc:${n.concept?.accent || dom.color};--rh:${h}%" title="${esc(n.yearLabel)} · ${esc(n.title)}" aria-label="${esc(n.yearLabel)} ${esc(n.title)}" aria-current="${active ? 'step' : 'false'}"></button>`
      })
      .join('')
  }
  if (view === 'trace') {
    const chaps = fleetData.meta.chapters || []
    return chaps
      .map((ch, idx) => {
        const active = frontierS >= ch.t && frontierS <= ch.tEnd + 0.05
        const c = ch.id === 'closure' ? '#ffd580' : ch.id === 'math_spot' ? '#ff9c59' : '#46f5de'
        const h = ch.id === 'burst' ? 96 : ch.id === 'closure' ? 88 : 66
        return `<button type="button" class="reel-bar ${active ? 'is-active' : ''}" data-reel-chap="${ch.t}" style="--rc:${c};--rh:${h}%" title="${idx + 1}. ${esc(ch.title)}" aria-label="${esc(ch.title)}"></button>`
      })
      .join('')
  }
  if (activeModel === 'network') {
    const models = allNetworkModels(fleetData)
    return models
      .map(m => {
        const active = m.id === netModelId
        const h = m.paramsB
          ? Math.max(30, Math.min(98, 28 + Math.log10(Math.max(0.001, m.paramsB) * 1200) * 16))
          : 54
        return `<button type="button" class="reel-bar ${active ? 'is-active' : ''}" data-reel-net="${m.id}" style="--rc:${m.familyColor || '#46f5de'};--rh:${h.toFixed(0)}%" title="${esc(m.name)} (${esc(m.familyLabel)})" aria-label="${esc(m.name)}"></button>`
      })
      .join('')
  }

  const total = layerCountFor(activeModel, inklingUnrolled)
  if (!total) return ''
  const diffSet = new Set(diffLayers || [])
  const bars = []
  for (let i = 0; i < total; i++) {
    const l = i + 1
    let color = '#46f5de'
    let height = 56
    let kind = 'dense'
    let title = `Layer ${two(l)} / ${total}`
    if (activeModel === 'voltron') {
      kind = fleetData.meta.voltron.layerTypes[i]
      color = VOLTRON_KIND_COLOR[kind] || '#46f5de'
      height = kind === 'full_attention' ? 98 : kind === 'sliding_attention' ? 68 : 40
      title = `L${two(l)} · ${voltronLayerLabel(kind)}`
    } else if (activeModel === 'inkling') {
      const isPrelude = i < 6
      const isEpi = inklingUnrolled ? i >= 42 : i >= 18
      const isGlobal = i % 6 === 5
      kind = isGlobal ? 'global' : isPrelude ? 'prelude' : isEpi ? 'epilogue' : 'core'
      color = isGlobal ? '#ffd580' : isPrelude ? '#46f5de' : isEpi ? '#c28bff' : '#53a8ff'
      height = isGlobal ? 96 : isPrelude || isEpi ? 52 : 72
      title = `${inklingUnrolled ? 'Visit' : 'Block'} ${two(l)} · ${isGlobal ? 'Global Attn' : kind}`
    } else if (activeModel === 'qwen4') {
      const isSp = sparse(l)
      kind = isSp ? 'sparse' : 'delta'
      color = isSp ? '#b17aff' : '#53a8ff'
      height = isSp ? 96 : 52
      title = `L${two(l)} · ${layerName(l)}`
    } else {
      const cat = catalogById(activeModel)
      const a = cat.archSpec
      kind = a.kindAt(i)
      const hi = kind === 'full' || kind === 'option' || (kind === 'moe' && i % 4 === 0)
      color = hi ? a.accent : i % 2 === 0 ? a.colA : a.colB
      height = hi ? 94 : kind === 'moe' ? 68 : 54
      title = `L${two(l)} · ${a.labelAt(i)}`
    }
    const cls = [
      'reel-bar',
      l === selectedLayer ? 'is-active' : '',
      l === previewLayer ? 'is-preview' : '',
      diffSet.has(l) ? 'is-diff' : '',
    ]
      .filter(Boolean)
      .join(' ')
    bars.push(
      `<button type="button" class="${cls}" data-reel-layer="${l}" data-kind="${kind}" style="--rc:${color};--rh:${height}%" title="${esc(title)}" aria-label="${esc(title)}"></button>`,
    )
  }
  return bars.join('')
}

// Header "Now Inspecting" bar metadata for #deck-dot / #deck-title / #deck-sub / #deck-status-text
export function layerHeaderInfo({
  activeModel,
  view,
  fleetData,
  weights = null,
  selectedLayer = 1,
  selectedPart = null,
  activeBreakthrough = null,
  btTier = '0.6gb',
  inklingUnrolled = false,
  netModelId = 'voltron-1.3',
  frontierS = 420.0,
  sampleIndex = -1,
  frame = null,
  pass = null,
  conceptId = null,
  timelineReturnModel = 'voltron',
}) {
  if (view === 'concept' && conceptId) {
    const node = timelineNodeById(conceptId)
    if (node) {
      const dom = TIMELINE_DOMAINS.find(d => d.id === node.domain) || TIMELINE_DOMAINS[0]
      const target = resolveConceptModelTarget(node, timelineReturnModel, MODEL_CATALOG)
      return {
        color: node.concept?.accent || dom.color,
        title: `${node.yearLabel} · ${node.concept?.plateTitle || node.title}`,
        sub: node.equation,
        status: `See in ${target.modelName} ↗`,
      }
    }
  }
  const bt = activeBreakthrough ? breakthroughBySlug(activeBreakthrough) : null
  if (view === 'layer' && selectedPart && activeModel !== 'qwen4' && activeModel !== 'network') {
    const comps = componentsForLayer({
      activeModel,
      fleetData,
      weights,
      layerNum: selectedLayer,
      inklingUnrolled,
    })
    const comp = findComponent(comps, selectedPart)
    if (comp) {
      const cat = catalogById(activeModel)
      return {
        color: comp.color,
        title: `L${two(selectedLayer)} · ${comp.title}`,
        sub: `${comp.shapeText} · ${comp.paramsText} · ${comp.provenance}`,
        status: `Component ${comp.index + 1}/${comp.total}`,
      }
    }
  }
  if (view === 'trace') {
    const ctx = activeTraceContext(fleetData, frontierS, sampleIndex)
    return {
      color: ctx.chapter?.id === 'closure' ? '#ffd580' : '#46f5de',
      title: `${frontierS.toFixed(1)}s · ${ctx.chapter?.title?.split(' (')[0] || 'GCP Spot Trace'}`,
      sub: `${fmt(ctx.activeTokS)} tok/s · 10,209 items · $2.76 Spot`,
      status: `${frontierS.toFixed(1)}s / 797.5s · 216k peak`,
    }
  }
  if (activeModel === 'network') {
    const models = allNetworkModels(fleetData)
    const m = models.find(x => x.id === netModelId) || models[0]
    const famCount = LM_FAMILIES.filter(f => f.id !== 'fleet').length
    return {
      color: m.familyColor || '#46f5de',
      title: m.name,
      sub: `${m.familyLabel} · ${m.arch}`,
      status: `${models.length} models · ${famCount} families`,
    }
  }
  if (activeModel === 'voltron') {
    const v = fleetData.meta.voltron
    const ctx = activeTraceContext(fleetData, frontierS, sampleIndex)
    if (selectedLayer === 0) {
      return {
        color: '#46f5de',
        title: 'Token embedding · Voltron-1.3-mini',
        sub: `model.embed_tokens.weight [128,000 × 2,048] · Real BF16`,
        status: `GCP ${frontierS.toFixed(1)}s · ${fmt(ctx.activeTokS)} tok/s`,
      }
    }
    if (selectedLayer === 25) {
      return {
        color: '#ffd580',
        title: 'LM head readout · Voltron-1.3-mini',
        sub: `lm_head.weight [128,000 × 2,048] · Real BF16`,
        status: `GCP ${frontierS.toFixed(1)}s · ${fmt(ctx.activeTokS)} tok/s`,
      }
    }
    const l = Math.max(1, Math.min(24, selectedLayer || 3))
    const kind = v.layerTypes[l - 1]
    return {
      color: VOLTRON_KIND_COLOR[kind] || '#46f5de',
      title: `Layer ${two(l)} / 24 · ${voltronLayerLabel(kind)}`,
      sub:
        kind === 'conv'
          ? 'ShortConv k=7 · O(1) state · Real BF16'
          : kind === 'full_attention'
            ? '16Q/4KV Full Attn · C2C Audio KV · Real BF16'
            : '16Q/4KV Sliding w=256 · Real BF16',
      status: `GCP ${frontierS.toFixed(1)}s · ${fmt(ctx.activeTokS)} tok/s`,
    }
  }
  if (activeModel === 'qwen4') {
    const l = Math.max(1, Math.min(N, selectedLayer || frame?.layer || 1))
    return {
      color: sparse(l) ? '#b17aff' : '#53a8ff',
      title: `Layer ${two(l)} / ${N} · ${layerName(l)}`,
      sub: pass ? `Token "${clean(pass.text)}" · ID ${pass.id} · 256 experts` : '40L Sparse MoE Reference',
      status: pass ? `"${clean(pass.text)}" · recorded trace` : 'Recorded trace',
    }
  }
  if (activeModel === 'inkling') {
    const total = inklingUnrolled ? 48 : 24
    const l = Math.max(1, Math.min(total, selectedLayer || 1))
    const isGlobal = (l - 1) % 6 === 5
    const phase =
      l <= 6
        ? 'Prelude'
        : l > (inklingUnrolled ? 42 : 18)
          ? 'Epilogue'
          : inklingUnrolled
            ? `Core Pass ${Math.floor((l - 7) / 12) + 1}/3`
            : 'Looped Core ×3'
    const tierObj = bt?.tiers?.find(t => t.id === btTier) || bt?.tiers?.[0]
    return {
      color:
        bt?.slug === 'inkling-halo-bf16'
          ? amber
          : bt?.slug === 'inkling-halo-h200'
            ? '#4fd69a'
            : bt?.slug === 'inkling-lookatmyquant'
              ? gold
              : isGlobal
                ? gold
                : '#74b9ff',
      title:
        bt && bt.modelId === 'inkling' && view === 'model'
          ? `${bt.creator} · ${bt.title}`
          : `${inklingUnrolled ? 'Visit' : 'Block'} ${two(l)} / ${total} · ${phase}`,
      sub:
        bt && bt.modelId === 'inkling' && view === 'model'
          ? tierObj
            ? `${tierObj.label} · ${tierObj.m5TokS} M5 · ${tierObj.macro} BF16`
            : bt.deltaPill
          : `${isGlobal ? 'Global Attn' : 'Sliding w=1024 + Sink'}`,
      status:
        bt && bt.modelId === 'inkling'
          ? `◆ ${bt.creator} · ${bt.fx?.badge || bt.deltaPill}`
          : catalogById('inkling').statusPill,
    }
  }
  const cat = catalogById(activeModel)
  const a = cat.archSpec
  const l = Math.max(1, Math.min(a.layers, selectedLayer || 1))
  const btMatch = bt && bt.modelId === activeModel
  const isClosed = !!(cat.closedWeight || a.closedWeight)
  const isSynergy = cat.id === 'synergy'
  const isSchematic = !!a.schematicDim || typeof a.dim !== 'number'
  return {
    color: btMatch ? (bt.slug === 'muse-glimmer-halo-bf16' ? amber : '#ffd580') : cat.familyColor,
    title:
      btMatch && view === 'model'
        ? `${bt.creator} · ${bt.title}`
        : isClosed
          ? `Stage ${two(l)} / ${a.layers} · ${a.labelAt(l - 1)}`
          : isSynergy
            ? `Tier ${two(l)} / ${a.layers} · ${a.labelAt(l - 1)}`
            : `Layer ${two(l)} / ${a.layers} · ${a.labelAt(l - 1)}`,
    sub:
      btMatch && view === 'model'
        ? bt.deltaPill
        : isClosed
          ? 'CLOSED-WEIGHT · ESTIMATED SCALE · Public API ref'
          : isSynergy
            ? '6-Tier Synergy Cascade · Chunk · Verify · Cache'
            : isSchematic
              ? 'Domain-agnostic OPF · Latent world state'
              : `d=${a.dim} · ${a.kindAt(l - 1) === 'moe' ? 'sparse MoE' : 'dense block'}`,
    status: btMatch
      ? `◆ ${bt.creator} · ${bt.fx?.badge || bt.title}`
      : isClosed
        ? 'Closed-weight ref'
        : isSynergy
          ? 'Synergy Cascade'
          : isSchematic
            ? 'OPF World Model'
            : 'Config schematic',
  }
}

function metersHtml(meters) {
  return `<div class="deck-meters">${meters
    .map(
      m =>
        `<div class="deck-meter"><span class="dm-k">${esc(m.k)}</span><span class="dm-v">${esc(m.v)}</span><div class="dm-track"><div class="dm-fill" style="--pct:${m.pct}%;--mc:${m.c}"></div></div></div>`,
    )
    .join('')}</div>`
}

// Seat 2's 4-line credit-first Breakthrough Card (credit first -> trick <=9w -> named-baseline delta -> copyable cmd)
function breakthroughCardHtml(bt, { active = false, btTier = '0.6gb', compact = false } = {}) {
  const prov = PROVENANCE_META[bt.provenance] || PROVENANCE_META['self-reported']
  const links = (bt.links || [])
    .map(
      l =>
        `<a class="bt-ext" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`,
    )
    .join('')
  const activeTierObj = bt.tiers?.find(t => t.id === btTier) || bt.tiers?.[0]
  const cmdText = commandForBreakthrough(bt, activeTierObj?.id || btTier)
  const btHash =
    bt.tiers?.length && activeTierObj && activeTierObj.id !== '0.6gb'
      ? `#c/${bt.slug}?btTier=${activeTierObj.id}`
      : `#c/${bt.slug}`
  const tierBar =
    !compact && bt.tiers?.length
      ? `<div class="bt-tier-row" role="group" aria-label="Memory tier presets">
          ${bt.tiers
            .map(
              t =>
                `<button type="button" class="bt-tier-chip ${activeTierObj?.id === t.id ? 'active' : ''}" data-bt-tier="${esc(t.id)}" data-bt-for="${esc(bt.slug)}">${esc(t.shortLabel || t.label)}</button>`,
            )
            .join('')}
        </div>
        ${
          activeTierObj
            ? `<div class="bt-tier-stats">
                <span><b>${esc(activeTierObj.m5TokS)}</b> ${esc(activeTierObj.speedLabel || 'M5 Max')}</span>
                <span><b>${esc(activeTierObj.nvmeMbTok)}</b> ${esc(activeTierObj.nvmeLabel || 'NVMe')}</span>
                <span><b>${esc(activeTierObj.macro)}</b></span>
              </div>`
            : ''
        }`
      : ''
  const corrHref = `${REPORT_CORRECTION_URL.replace('Entry+slug%3A+', 'Entry+slug%3A+' + encodeURIComponent(bt.slug))}`
  return `<div class="bt-card ${active ? 'is-active' : ''}" data-bt-card="${esc(bt.slug)}">
      <div class="bt-credit-row">
        <span class="bt-who"><b>${esc(bt.creator)}</b>${links}</span>
        <span class="deck-prov ${prov.tone === 'schematic' ? 'schematic' : ''}" title="${esc(bt.harness)} · Retrieved ${bt.retrieved}">${esc(prov.label)}</span>
      </div>
      <div class="bt-trick">${esc(bt.trick)}</div>
      <div class="bt-delta-row">
        <span class="bt-delta-pill">${esc(bt.deltaPill)}</span>
        <button type="button" class="bt-lens-btn ${active ? 'active' : ''}" data-bt-slug="${esc(bt.slug)}" title="Toggle 3D Breakthrough Lens">${active ? '3D Lens ON' : '3D Lens'}</button>
      </div>
      ${tierBar}
      ${
        !compact && cmdText
          ? `<button type="button" class="atlas-copy-cmd" data-copy-cmd="${esc(cmdText)}" title="Copy exact run command"><code>${esc(cmdText)}</code><span class="copy-tag">Copy</span></button>`
          : ''
      }
      <div class="bt-foot">
        <button type="button" class="bt-share-mini" data-copy-hash="${esc(btHash)}" title="Copy direct link to ${esc(bt.creator)}’s breakthrough">${icon('Link2', 11)} ${esc(btHash)}</button>
        <a class="bt-report" href="${corrHref}" target="_blank" rel="noopener noreferrer">Wrong? Report</a>
      </div>
    </div>`
}

function communityListCardHtml(modelId, { activeBreakthrough = null, btTier = '0.6gb', stamps = null } = {}) {
  const baseList = breakthroughsForModel(modelId)
  const list = activeBreakthrough
    ? [
        ...baseList.filter(b => b.slug === activeBreakthrough),
        ...baseList.filter(b => b.slug !== activeBreakthrough),
      ]
    : baseList
  const sum = stampSummary(stamps, MODEL_CATALOG.filter(m => m.id !== 'network').length)
  return `<div class="deck-card">
      <div class="ins-line">
        <span class="eyebrow">Community Breakthroughs</span>
        <span class="note">${sum.seenBreakthroughs}/${sum.totalBreakthroughs} explored</span>
      </div>
      <div class="bt-list">
        ${list
          .map(bt =>
            breakthroughCardHtml(bt, {
              active: activeBreakthrough === bt.slug,
              btTier,
              compact: list.length > 2 && activeBreakthrough !== bt.slug,
            }),
          )
          .join('')}
      </div>
      <div class="bt-submit-row">
        <a class="bt-submit-link" href="${SUBMIT_BREAKTHROUGH_URL}" target="_blank" rel="noopener noreferrer">Beat this · Submit a finetune or quant ↗</a>
      </div>
    </div>`
}

function liveBlockHtml(live) {
  const bs = live.status
  if (live.mode === 'offline') {
    return `<div class="ins-bottom" style="margin-top:8px">${icon('Activity', 14)}<span>Offline with real BF16 checkpoint crops. Run <code>npm run rt</code> and click <b>Offline · :8749</b> above for live local telemetry & MLX activations.</span></div>`
  }
  return `<dl class="atlas-kv">
      <dt>functional-sr :8749</dt><dd>${bs?.connected ? (bs.healthy ? 'OK' : 'Degraded') : 'Unreachable'}</dd>
      <dt>Voltron Shield MLX</dt><dd>${bs?.loaded ? 'Loaded' : 'Idle'}</dd>
      <dt>Local SLM / Peer Live</dt><dd>${bs?.local ? 'UP' : 'DOWN'} / ${bs?.peer ? 'UP' : 'DOWN'}</dd>
      <dt>Shield p50 / p99</dt><dd>${bs?.lat_p50_ms != null ? `${bs.lat_p50_ms.toFixed(1)}ms / ${bs.lat_p99_ms.toFixed(1)}ms` : '—'}</dd>
      <dt>MLX stream gate</dt><dd>${bs?.mlx_admitted ? 'Admitted' : esc(bs?.mlx_reason || 'Refused')}</dd>
    </dl>
    ${
      bs?.mlx_admitted
        ? `<form class="atlas-prompt-form" id="voltron-rt-form">
            <input type="text" id="voltron-rt-prompt" value="The quick brown fox" maxlength="128" aria-label="Live Voltron prompt" />
            <button type="submit" class="inline-button">${live.streaming ? 'Streaming…' : 'Stream MLX'}</button>
          </form>`
        : `<p class="note" style="margin-top:6px">${esc(bs?.mlx_reason || 'llm_gate refused MLX load')} — real static checkpoint weights stay displayed.</p>`
    }`
}

// =========================================================================
// 1. Voltron-1.3-mini Bottom Deck (Tabs: Layer | GCP Trace | Try & Live)
// =========================================================================
export function voltronInspector({
  fleetData,
  weights,
  stage,
  cursor,
  mode,
  tab = 'layer',
  selectedPart = null,
  activeBreakthrough = null,
  btTier = '0.6gb',
  stamps = null,
  diffOn = false,
  cartridge,
  showAudio,
  live,
  frontierS = 420.0,
  sampleIndex = -1,
  liveMetrics = null,
}) {
  const v = fleetData.meta.voltron
  const lNum = Math.max(1, Math.min(24, cursor || 3))
  const lIdx = lNum - 1
  const st = v.layerStats[lIdx]
  const kind = st.kind
  const isConv = kind === 'conv'
  const isFull = kind === 'full_attention'
  const spec = catalogById('voltron')

  if (tab === 'try') {
    return `<div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Run Voltron locally</span><span class="deck-prov">1.50 GB Q4+Q3w2</span></div>
        <div class="trace-beat-title">${esc(spec.headline)}</div>
        <p class="trace-beat-body">${esc(spec.whySpecial)}</p>
        <div style="margin-top:10px">${repoButtonsHtml(spec.repos, spec.tryCmd)}</div>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Live local network (:8749)</span><span class="note">${live.mode.toUpperCase()}</span></div>
        ${liveBlockHtml(live)}
      </div>
      ${communityListCardHtml('voltron', { activeBreakthrough, btTier, stamps })}`
  }

  if (tab === 'trace') {
    const ctx = activeTraceContext(fleetData, frontierS, sampleIndex)
    const sample = ctx.sample
    const sampleCard = sample
      ? `<div class="trace-sample">
          <div class="trace-sample-meta">
            <span class="trace-tag">${esc(sample.bench)}</span>
            <span class="mono">${esc(sample.slice)} · ${fmt(sample.tokens)} tok</span>
            <span class="trace-out-pill" data-code="${sample.outcomeCode}">${esc(sample.outcome)}</span>
          </div>
          <div class="trace-io-box"><span class="trace-io-lbl">INPUT</span><p>${esc(sample.prompt)}</p></div>
          ${
            sample.rawTail
              ? `<div class="trace-io-box warn"><span class="trace-io-lbl">RAW PASS (NO &lt;/think&gt; → 0%)</span><p>${esc(sample.rawTail)}</p></div>`
              : ''
          }
          <div class="trace-io-box out"><span class="trace-io-lbl">${sample.rawTail ? 'CLOSURE REPAIR (RESCUED)' : 'VOLTRON OUTPUT'}</span><p>${esc(sample.output)}</p></div>
        </div>`
      : ''

    return `<div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Voltron GCP Eval · ${frontierS.toFixed(1)}s</span><span class="note">${fmt(ctx.activeTokS)} tok/s · ${liveMetrics ? fmt(liveMetrics.doneItems) : '10,209'} items</span></div>
        <div class="trace-beat-title">${esc(ctx.chapter?.title || '')}</div>
        <p class="trace-beat-body">${esc(ctx.chapter?.decision || '')}</p>
        <div class="trace-chapters">
          ${ctx.chapters
            .map(
              (ch, idx) =>
                `<button type="button" class="trace-chap-btn ${ch.id === ctx.chapter?.id ? 'active' : ''}" data-trace-chap="${ch.t}">${idx + 1}. ${esc(ch.id === 'load' ? 'Load' : ch.id === 'burst' ? 'Burst' : ch.id === 'math_spot' ? 'Spot Cut' : ch.id === 'closure' ? 'Rescue' : ch.id === 'code_rare' ? 'Code/Med' : 'Failover')}</button>`,
            )
            .join('')}
        </div>
        <div class="deck-cta-row">
          <button type="button" class="wide-action" data-view="trace">Open Full 10,209-Item Dual Galaxies ${icon('Waypoints', 14)}</button>
        </div>
      </div>
      <div class="deck-card">
        <div class="ins-line">
          <span class="eyebrow">Real exam I/O (${ctx.sIdx + 1}/${ctx.samples.length})</span>
          <span class="trace-sample-nav">
            <button type="button" class="inline-mini" data-trace-sample="${(ctx.sIdx - 1 + ctx.samples.length) % Math.max(1, ctx.samples.length)}">‹ Prev</button>
            <button type="button" class="inline-mini" data-trace-sample="${(ctx.sIdx + 1) % Math.max(1, ctx.samples.length)}">Next ›</button>
          </span>
        </div>
        ${sampleCard}
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Voltron verified benchmarks</span><span class="note">$2.76 Spot</span></div>
        <div class="exp-metric-list">
          ${spec.experiments.metrics
            .map(
              m =>
                `<div class="exp-metric"><div class="exp-metric-top"><span>${esc(m.k)}</span><b>${esc(m.v)}</b></div><div class="atlas-ladder-track"><div class="atlas-ladder-fill" style="width:${m.pct}%"></div></div><span class="exp-metric-sub">${esc(m.sub)}</span></div>`,
            )
            .join('')}
        </div>
      </div>`
  }

  // Default TAB === 'layer' — rich educational Music Glide layer card + interactive 3D matrix remote!
  const liveFrame = live.activeFrame >= 0 ? live.frames[live.activeFrame] : null
  const liveLayer = liveFrame?.layers?.[lIdx]
  let waveArr = weights ? weights.asWave(weights.layerMain(lIdx)) : new Float32Array(128)
  let detailSub = `Real ${st.mainKey.split('.').slice(-2).join('.')} · RMS ${st.rms}`
  if (mode === 'model' && stage === 0) {
    waveArr = weights ? weights.asWave(weights.embed) : waveArr
    detailSub = `model.embed_tokens.weight [128,000 × 2,048] · RMS ${v.embedStats.rms}`
  } else if (mode === 'model' && stage === 25) {
    waveArr = weights ? weights.asWave(weights.head) : waveArr
    detailSub = `lm_head.weight [128,000 × 2,048] · RMS ${v.headStats.rms}`
  } else if (liveLayer?.sample) {
    waveArr = Float32Array.from(liveLayer.sample)
    detailSub = `Live MLX norm ${Number(liveLayer.norm || 0).toFixed(2)} · "${esc(liveFrame.token)}"`
  }

  const whatItDoes = isConv
    ? 'Runs a 7-tap depthwise causal convolution gated by B and C channels. Constant O(1) memory per token — zero KV cache growth even at 128k context.'
    : isFull
      ? 'One of only 6 global 16Q/4KV attention layers in Voltron. Every token attends across the full prompt, and its KV cache bridges directly to LFM3-Audio-2B (98.3% linear).'
      : 'Local 256-token sliding-window GQA (16Q/4KV) keeping memory tightly bounded while sharpening local syntax and math notation.'

  const meters = [
    {
      k: 'Reach',
      v: isConv ? '7 tokens' : isFull ? 'Full N' : '256 tok',
      pct: isConv ? 14 : isFull ? 100 : 48,
      c: VOLTRON_KIND_COLOR[kind],
    },
    {
      k: 'KV Mem',
      v: isConv ? 'O(1) state' : isFull ? 'Grows O(N)' : 'Capped 256',
      pct: isConv ? 8 : isFull ? 96 : 38,
      c: isFull ? '#c28bff' : '#46f5de',
    },
    { k: 'Awake', v: '100% dense', pct: 100, c: '#53a8ff' },
  ]

  // "What changes here?" differential vs previous layer (or next layer for L01)
  const prevNum = lNum > 1 ? lNum - 1 : 2
  const prevKind = v.layerTypes[prevNum - 1]
  const diffTitle =
    prevKind === kind
      ? `L${two(prevNum)} → L${two(lNum)} · Same mixer (${voltronLayerLabel(kind)})`
      : `L${two(prevNum)} ${voltronLayerLabel(prevKind)} → L${two(lNum)} ${voltronLayerLabel(kind)}`
  const diffBody =
    prevKind === kind
      ? `Stacks deeper ${voltronLayerLabel(kind)} features without changing KV memory class. Click to spotlight both layers in 3D.`
      : isFull
        ? `Switches from bounded local mixing into global Full Attention (+KV cache & Audio C2C bridge). Click to compare both in 3D.`
        : prevKind === 'full_attention'
          ? `Drops back from global attention to ${voltronLayerLabel(kind)} so KV cache stays lean across the rest of the stack.`
          : `Transitions between ${voltronLayerLabel(prevKind)} and ${voltronLayerLabel(kind)} to balance local speed with token lookback.`

  // Exact mapping from matrix row -> 3D plate ID inside Layer View (+ sub-matrix crop index for Model View hover preview!)
  const matRows = isConv
    ? [
        {
          plate: 'proj-0',
          sub: 0,
          label: 'conv.in_proj (B·X·C)',
          shape: st.subs[0].shape,
          params: st.subs[0].params,
          rms: st.subs[0].rms,
          c: cyan,
        },
        {
          plate: 'memory',
          sub: 1,
          label: 'conv.conv (k=7)',
          shape: st.subs[1].shape,
          params: st.subs[1].params,
          rms: st.subs[1].rms,
          c: mint,
        },
        {
          plate: 'attnOut',
          sub: 2,
          label: 'conv.out_proj',
          shape: st.subs[2].shape,
          params: st.subs[2].params,
          rms: st.subs[2].rms,
          c: indigo,
        },
        {
          plate: 'ffn-w1',
          sub: 3,
          label: 'SwiGLU w1 (gate)',
          shape: st.subs[3].shape,
          params: st.subs[3].params,
          rms: st.subs[3].rms,
          c: violet,
        },
        {
          plate: 'ffn-w3',
          sub: 4,
          label: 'SwiGLU w3 (up)',
          shape: st.subs[4].shape,
          params: st.subs[4].params,
          rms: st.subs[4].rms,
          c: pink,
        },
        {
          plate: 'ffn-w2',
          sub: 5,
          label: 'SwiGLU w2 (down)',
          shape: st.subs[5].shape,
          params: st.subs[5].params,
          rms: st.subs[5].rms,
          c: amber,
        },
      ]
    : [
        {
          plate: 'proj-0',
          sub: 0,
          label: 'self_attn.q_proj',
          shape: st.subs[0].shape,
          params: st.subs[0].params,
          rms: st.subs[0].rms,
          c: cyan,
        },
        {
          plate: 'proj-1',
          sub: 1,
          label: 'self_attn.k_proj',
          shape: st.subs[1].shape,
          params: st.subs[1].params,
          rms: st.subs[1].rms,
          c: blue,
        },
        {
          plate: 'proj-2',
          sub: 2,
          label: 'self_attn.v_proj',
          shape: st.subs[2].shape,
          params: st.subs[2].params,
          rms: st.subs[2].rms,
          c: blue,
        },
        {
          plate: 'proj-3',
          sub: -1,
          label: 'self_attn.gate_proj',
          shape: st.gateStats.shape,
          params: st.gateStats.params,
          rms: st.gateStats.rms,
          c: indigo,
        },
        {
          plate: 'attnOut',
          sub: 3,
          label: 'self_attn.o_proj',
          shape: st.subs[3].shape,
          params: st.subs[3].params,
          rms: st.subs[3].rms,
          c: indigo,
        },
        {
          plate: 'ffn-w1',
          sub: 4,
          label: 'SwiGLU w1 (gate)',
          shape: st.subs[4].shape,
          params: st.subs[4].params,
          rms: st.subs[4].rms,
          c: violet,
        },
        {
          plate: 'ffn-w2',
          sub: 5,
          label: 'SwiGLU w2 (down)',
          shape: st.subs[5].shape,
          params: st.subs[5].params,
          rms: st.subs[5].rms,
          c: amber,
        },
      ]

  const totalLayerParams = st.subs.reduce((a, b) => a + b.params, 0) + (isConv ? 0 : st.gateStats.params)

  return `<div class="deck-card">
      <div class="ins-line">
        <span class="eyebrow">Layer ${two(lNum)} / 24 · ${short(totalLayerParams)}</span>
        <span class="deck-prov">Real BF16 · safetensors</span>
      </div>
      <div class="trace-beat-title">${esc(voltronLayerLabel(kind))}</div>
      <p class="trace-beat-body">${whatItDoes}</p>
      ${metersHtml(meters)}
      <button type="button" class="deck-diff ${diffOn ? 'active' : ''}" data-diff-layers="${prevNum},${lNum}">
        <span class="dd-head"><span>What changes here?</span><span>Compare in 3D ↗</span></span>
        <span class="dd-body"><b>${esc(diffTitle)}</b> — ${esc(diffBody)}</span>
      </button>
      <div class="deck-cta-row">
        ${
          mode === 'layer'
            ? `<button type="button" class="wide-action" data-view="model">Back to 24L stack</button>
               <button type="button" class="atlas-chip" data-action="nextLayer" ${lNum >= 24 ? 'disabled' : ''}>Next L${two(Math.min(24, lNum + 1))} ›</button>`
            : `<button type="button" class="wide-action" data-atlas-unfold="${lNum}">Unfold Layer ${two(lNum)} in 3D ${icon('ArrowUpRight', 14)}</button>`
        }
        <button type="button" class="atlas-chip" data-copy-hash="#voltron/layer/${lNum}" title="Copy direct link to Layer ${two(lNum)}">${icon('Link2', 13)} L${two(lNum)}</button>
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">3D Matrix Remote</span><span class="note">Hover to spotlight · Tap to expand</span></div>
      <div class="atlas-matrix-list">
        ${matRows
          .map(
            r =>
              `<button type="button" class="atlas-mat-btn ${selectedPart === r.plate ? 'is-picked' : ''}" data-plate-id="${r.plate}" data-sub-idx="${r.sub}" data-layer-num="${lNum}" style="--mc:${r.c}">
                <span class="mat-l"><i class="mat-pip"></i><span><b>${esc(r.label)}</b><small>[${r.shape.join('×')}]</small></span></span>
                <span class="mat-r"><span class="mono">${short(r.params)} · ${r.rms}</span><i class="mat-expand-ic" aria-hidden="true">${icon('ArrowUpRight', 12)}</i></span>
              </button>`,
          )
          .join('')}
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">Weight Profile & Shared LoRA</span><span class="note">1.50 GB base</span></div>
      <div class="vector-preview" style="margin-top:6px">
        <span class="ins-line"><span class="ins-title">${liveLayer ? 'Live MLX activation' : 'Real BF16 crop'}</span><span class="mini-link">2,048 dims</span></span>
        <span class="wave" style="height:54px;margin-top:6px">${wave(waveArr, 92)}</span>
      </div>
      <span class="note" style="display:block;margin-top:4px">${detailSub}</span>
      <div class="atlas-cart-list" style="margin-top:8px">
        ${fleetData.meta.cartridges
          .map(
            (c, idx) =>
              `<button type="button" class="atlas-row-btn ${cartridge === idx ? 'active' : ''}" data-cart="${idx}"><span>${esc(c.name)}</span><span class="mono">${c.sizeMb} MB</span></button>`,
          )
          .join('')}
      </div>
      <button type="button" class="atlas-row-btn ${showAudio ? 'active' : ''}" data-toggle-audio style="margin-top:5px">
        <span>Audio C2C KV (6 Full-Attn)</span><span class="mono">98.3% linear</span>
      </button>
    </div>`
}

// =========================================================================
// 2. Inkling-2-Mini Bottom Deck (Tabs: Layer | Experiments | Try & Repo)
//    Strictly Inkling data — ZERO Voltron MedXpertQA / GCP trace bleed!
// =========================================================================
export function inklingInspector({
  fleetData,
  weights,
  unrolled,
  selectedLayer = 1,
  selectedPart = null,
  activeBreakthrough = null,
  btTier = '0.6gb',
  stamps = null,
  mode = 'model',
  tab = 'layer',
  diffOn = false,
}) {
  const ink = fleetData.meta.inkling
  const spec = catalogById('inkling')
  const total = unrolled ? ink.visits : ink.uniqueBlocks
  const lNum = Math.max(1, Math.min(total, selectedLayer || 1))
  const i = lNum - 1
  const isPrelude = i < 6
  const isEpi = unrolled ? i >= 42 : i >= 18
  const isCore = !isPrelude && !isEpi
  const isGlobal = i % 6 === 5
  const passIdx = !isCore ? 0 : unrolled ? Math.floor((i - 6) / 12) + 1 : 0
  const physNum = !unrolled ? lNum : isPrelude ? lNum : isEpi ? lNum - 24 : 7 + ((i - 6) % 12)

  if (tab === 'bench') {
    const activeBt = activeBreakthrough ? breakthroughBySlug(activeBreakthrough) : null
    const benchMetrics =
      activeBt && activeBt.modelId === 'inkling' && activeBt.metrics?.length
        ? activeBt.metrics.map(m => ({ k: m.k, v: m.v, sub: m.sub || '', pct: m.pct }))
        : spec.experiments.metrics
    return `<div class="deck-card span-2">
        <div class="ins-line">
          <span class="eyebrow">${activeBt && activeBt.modelId === 'inkling' ? `${esc(activeBt.creator)} · ${esc(activeBt.title)}` : 'Inkling-2-Mini · Verified Records'}</span>
          <span class="deck-prov schematic">26.4B MoE · 5.4B active · 48 visits</span>
        </div>
        <div class="trace-beat-title">${esc(activeBt && activeBt.modelId === 'inkling' ? activeBt.deltaPill : spec.experiments.headline)}</div>
        <p class="trace-beat-body">${esc(activeBt && activeBt.modelId === 'inkling' ? activeBt.harness : spec.experiments.summary)}</p>
        <div class="exp-metric-list">
          ${benchMetrics
            .map(
              m =>
                `<div class="exp-metric"><div class="exp-metric-top"><span>${esc(m.k)}</span><b>${esc(m.v)}</b></div><div class="atlas-ladder-track"><div class="atlas-ladder-fill" style="width:${m.pct}%"></div></div><span class="exp-metric-sub">${esc(m.sub)}</span></div>`,
            )
            .join('')}
        </div>
        <div class="exp-link-row" style="margin-top:10px">
          ${spec.experiments.links
            .map(l => `<a class="exp-link-chip" href="${esc(l.hash)}">${esc(l.label)}</a>`)
            .join('')}
          <a class="exp-link-chip pareto-chip" href="#pareto/cost" data-pareto-chip="${esc(spec.netId || spec.id)}">Pareto IQ/$</a>
        </div>
      </div>
      ${communityListCardHtml('inkling', { activeBreakthrough, btTier, stamps })}`
  }

  if (tab === 'try') {
    return `<div class="deck-card span-2">
        <div class="ins-line"><span class="eyebrow">Run Inkling-2-Mini locally</span><span class="note">617.6 MB LAMQ → 18.89 GB BF16</span></div>
        <div class="trace-beat-title">${esc(spec.headline)}</div>
        <p class="trace-beat-body">${esc(spec.whySpecial)}</p>
        <div style="margin-top:10px">${repoButtonsHtml(spec.repos, spec.tryCmd)}</div>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Loop Schedule & Board</span><span class="note">${unrolled ? '48 visits' : '24 blocks'}</span></div>
        <div class="atlas-cart-list">
          <button type="button" class="atlas-row-btn ${!unrolled ? 'active' : ''}" data-inkling-mode="physical"><span>24 Physical Blocks (3× Loops)</span><span class="mono">weights</span></button>
          <button type="button" class="atlas-row-btn ${unrolled ? 'active' : ''}" data-inkling-mode="unrolled"><span>48 Unrolled Visits</span><span class="mono">compute</span></button>
        </div>
        <button type="button" class="wide-action" data-open-leaderboard style="margin-top:10px">Open SLM Leaderboard ${icon('Waypoints', 14)}</button>
      </div>`
  }

  // Layer tab
  const phaseLabel = isPrelude
    ? 'Prelude (1× pass)'
    : isEpi
      ? 'Epilogue (1× pass)'
      : unrolled
        ? `Core Pass ${passIdx} / 3 (Physical Block ${two(physNum)})`
        : 'Looped Core (reused ×3 passes)'
  const meters = [
    {
      k: 'Reach',
      v: isGlobal ? 'Global N' : '1,024 + Sink',
      pct: isGlobal ? 100 : 48,
      c: isGlobal ? '#ffd580' : '#53a8ff',
    },
    { k: 'Reuse', v: isCore ? '3× visits' : '1× pass', pct: isCore ? 100 : 33, c: '#46f5de' },
    { k: 'KV Heads', v: '8 KV × 128', pct: 62, c: '#c28bff' },
  ]
  const prevNum = lNum > 1 ? lNum - 1 : 2
  const rows = [
    { plate: 'mix', label: 'Norm + attn_sconv (k=4)', shape: '2304×4', c: mint },
    { plate: 'proj-0', label: 'Query proj (wq_du)', shape: '24Q × 128', c: cyan },
    {
      plate: 'memory',
      label: isGlobal ? 'Global GQA Attn' : 'Sliding-1024 + Sink',
      shape: '24Q / 8KV',
      c: isGlobal ? gold : blue,
    },
    { plate: 'attnOut', label: 'attn.wo_ud (+ gate)', shape: '2304×3072', c: indigo },
    {
      plate: 'moeMix',
      label: 'MoE Router (128 exp)',
      shape: isCore ? 'top-8 · ×3' : 'top-8 · 1×',
      c: isCore ? gold : violet,
    },
    { plate: 'ffn-w1', label: 'MoE SwiGLU w1 · w3', shape: '128×1152', c: violet },
    { plate: 'ffn-w2', label: 'Expert Down w2', shape: '→ 2,304', c: amber },
  ]
  const waveArr = weights
    ? weights.asWave(weights.derivedCrop(10 + (physNum % 24), 24, 16))
    : new Float32Array(64)

  return `<div class="deck-card">
      <div class="ins-line">
        <span class="eyebrow">${unrolled ? 'Visit' : 'Block'} ${two(lNum)} / ${total}</span>
        <span class="deck-prov schematic">Config schematic · exact shapes</span>
      </div>
      <div class="trace-beat-title">${esc(phaseLabel)}</div>
      <p class="trace-beat-body">${
        isCore
          ? `Uses physical weight Block ${two(physNum)} inside the 12-layer looped reasoning core, executed 3 times sequentially to double depth without doubling RAM.`
          : 'Single-pass boundary block preparing or reading out representations around the 3× looped core.'
      }</p>
      ${metersHtml(meters)}
      <button type="button" class="deck-diff ${diffOn ? 'active' : ''}" data-diff-layers="${prevNum},${lNum}">
        <span class="dd-head"><span>Compare neighbor</span><span>Spotlight in 3D ↗</span></span>
        <span class="dd-body">${unrolled ? `Visit ${two(prevNum)} → Visit ${two(lNum)}` : `Block ${two(prevNum)} → Block ${two(lNum)}`} · ${isGlobal ? 'Global attention sync checkpoint.' : 'Sliding-1024 sink window.'}</span>
      </button>
      <div class="deck-cta-row">
        ${
          mode === 'layer'
            ? `<button type="button" class="wide-action" data-view="model">Back to ${total}L stack</button>`
            : `<button type="button" class="wide-action" data-atlas-unfold="${lNum}">Unfold ${unrolled ? 'Visit' : 'Block'} ${two(lNum)} in 3D ${icon('ArrowUpRight', 14)}</button>`
        }
        <button type="button" class="atlas-chip" data-copy-hash="#inkling${unrolled ? '/unrolled' : ''}/layer/${lNum}">${icon('Link2', 13)} L${two(lNum)}</button>
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">3D Block Internals</span><span class="note">Hover to spotlight · Tap to expand</span></div>
      <div class="atlas-matrix-list">
        ${rows
          .map(
            r =>
              `<button type="button" class="atlas-mat-btn ${selectedPart === r.plate ? 'is-picked' : ''}" data-plate-id="${r.plate}" data-layer-num="${lNum}" style="--mc:${r.c}">
                <span class="mat-l"><i class="mat-pip"></i><b>${esc(r.label)}</b></span>
                <span class="mat-r"><span class="mono">${esc(r.shape)}</span><i class="mat-expand-ic" aria-hidden="true">${icon('ArrowUpRight', 12)}</i></span>
              </button>`,
          )
          .join('')}
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">Loop Mode Toggle</span><span class="note">2× depth reuse</span></div>
      <div class="atlas-cart-list">
        <button type="button" class="atlas-row-btn ${!unrolled ? 'active' : ''}" data-inkling-mode="physical"><span>24 Physical Blocks (3× Arcs)</span><span class="mono">weights</span></button>
        <button type="button" class="atlas-row-btn ${unrolled ? 'active' : ''}" data-inkling-mode="unrolled"><span>48 Unrolled Visits</span><span class="mono">compute</span></button>
      </div>
      <div class="vector-preview" style="margin-top:8px">
        <span class="ins-line"><span class="ins-title">Illustrative profile</span><span class="mini-link">d = 2,304</span></span>
        <span class="wave" style="height:46px;margin-top:5px">${wave(waveArr, 82)}</span>
      </div>
    </div>`
}

// =========================================================================
// 3. Universal LM Family Bottom Deck (HobbyLM, CUA-S1, ZAYA1-8B, Qwen 0.5/4/27B)
//    Strictly scoped to THAT model's OWN benchmarks & architecture!
// =========================================================================
export function familyModelInspector({
  spec,
  weights,
  selectedLayer = 1,
  selectedPart = null,
  activeBreakthrough = null,
  btTier = '0.6gb',
  stamps = null,
  mode = 'model',
  tab = 'layer',
  diffOn = false,
}) {
  const a = spec.archSpec
  const lNum = Math.max(1, Math.min(a.layers, selectedLayer || 1))
  const i = lNum - 1
  const kind = a.kindAt(i)
  const siblings = MODEL_CATALOG.filter(m => m.family === spec.family && m.id !== spec.id)

  if (tab === 'bench') {
    const exp = spec.experiments
    const bts = breakthroughsForModel(spec.id)
    const activeBt = activeBreakthrough ? breakthroughBySlug(activeBreakthrough) : null
    const btFocused = activeBt && activeBt.modelId === spec.id
    const extraMetrics =
      btFocused && activeBt.metrics?.length
        ? activeBt.metrics.map(m => ({ k: m.k, v: m.v, sub: m.sub || '', pct: m.pct }))
        : exp?.metrics || []
    return `<div class="deck-card span-2">
        <div class="ins-line"><span class="eyebrow">${esc(btFocused ? `${activeBt.creator} · ${activeBt.title}` : 'Verified records')}</span><span class="deck-prov schematic">${esc(btFocused ? activeBt.provenance : spec.status)}</span></div>
        <div class="trace-beat-title">${esc(btFocused ? activeBt.deltaPill : exp?.headline || spec.headline)}</div>
        <p class="trace-beat-body">${esc(btFocused ? activeBt.harness : exp?.summary || spec.whySpecial)}</p>
        <div class="exp-metric-list">
          ${extraMetrics
            .map(
              m =>
                `<div class="exp-metric"><div class="exp-metric-top"><span>${esc(m.k)}</span><b>${esc(m.v)}</b></div><div class="atlas-ladder-track"><div class="atlas-ladder-fill" style="width:${m.pct}%"></div></div><span class="exp-metric-sub">${esc(m.sub)}</span></div>`,
            )
            .join('')}
        </div>
        <div class="exp-link-row" style="margin-top:10px">${(exp?.links || [])
          .map(l => `<a class="exp-link-chip" href="${esc(l.hash)}">${esc(l.label)}</a>`)
          .join(
            '',
          )}<a class="exp-link-chip pareto-chip" href="#pareto/cost" data-pareto-chip="${esc(spec.netId || spec.id)}">Pareto IQ/$</a></div>
      </div>
      ${
        bts.length
          ? communityListCardHtml(spec.id, { activeBreakthrough, btTier, stamps })
          : `<div class="deck-card">
              <div class="ins-line"><span class="eyebrow">Same family</span><span class="note">${siblings.length + 1} models</span></div>
              <div class="atlas-cart-list">
                ${siblings
                  .map(
                    s =>
                      `<button type="button" class="atlas-row-btn" data-switch-model="${s.id}"><span>${esc(s.name)}</span><span class="mono">${esc(s.badge.split('·')[0].trim())}</span></button>`,
                  )
                  .join('')}
              </div>
            </div>`
      }`
  }

  if (tab === 'try') {
    return `<div class="deck-card span-2">
        <div class="ins-line"><span class="eyebrow">Play with it</span><span class="note">Local run</span></div>
        <div class="trace-beat-title">${esc(spec.headline)}</div>
        <p class="trace-beat-body">${esc(spec.whySpecial)}</p>
        <div style="margin-top:10px">${repoButtonsHtml(spec.repos, spec.tryCmd)}</div>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Compare & Family</span><span class="note">${siblings.length ? siblings.length + 1 + ' models' : 'Leaderboard'}</span></div>
        ${
          siblings.length
            ? `<div class="atlas-cart-list" style="margin-bottom:8px">
                 ${siblings
                   .map(
                     s =>
                       `<button type="button" class="atlas-row-btn" data-switch-model="${s.id}"><span>${esc(s.name)}</span><span class="mono">${esc(s.badge.split('·')[0].trim())}</span></button>`,
                   )
                   .join('')}
               </div>`
            : ''
        }
        <button type="button" class="wide-action" data-open-leaderboard>Open SLM Leaderboard ${icon('Waypoints', 14)}</button>
      </div>`
  }

  // Layer tab
  const isCua = spec.id === 'cua-s1'
  const isZaya = spec.id === 'zaya'
  const isHobbyEmbed = spec.id === 'hobbylm-embed'
  const isMoe = kind === 'moe' || isZaya

  const isClosed = !!(spec.closedWeight || a.closedWeight)
  const isSynergy = spec.id === 'synergy'
  const isSchematic = !!a.schematicDim || typeof a.dim !== 'number'
  const meters = isClosed
    ? [
        { k: 'Weights', v: 'Closed (API)', pct: 100, c: '#f6b756' },
        { k: 'Pricing', v: spec.pricing?.out || 'Public API', pct: 72, c: spec.familyColor },
        { k: 'Scale', v: 'Est. frontier', pct: 95, c: '#c28bff' },
      ]
    : isSynergy
      ? [
          { k: 'Cascade', v: '6 tiers', pct: 100, c: '#ffd580' },
          { k: 'Certified', v: '+11.78 pp', pct: 94, c: '#46f5de' },
          { k: 'Savings', v: '−84.3% tok', pct: 84, c: '#74b9ff' },
        ]
      : isSchematic
        ? [
            { k: 'Latent', v: 'OPF factors', pct: 86, c: spec.familyColor },
            { k: 'Depth', v: `${a.layers} stages`, pct: 64, c: '#53a8ff' },
            { k: 'Loop', v: 'World + RSI', pct: 92, c: '#46f5de' },
          ]
        : isCua
          ? [
              { k: 'Reach', v: '224 UTF-8 B', pct: 40, c: spec.familyColor },
              { k: 'Memory', v: '2.8 MB total', pct: 6, c: '#46f5de' },
              { k: 'Passes', v: '1 forward', pct: 100, c: '#ffd580' },
            ]
          : isHobbyEmbed
            ? [
                { k: 'Reach', v: 'Bidirectional', pct: 100, c: '#46f5de' },
                { k: 'Memory', v: '84 MB Q4', pct: 14, c: '#4fd69a' },
                {
                  k: 'Awake',
                  v: kind === 'dense' ? '100% dense' : '36M / 140M',
                  pct: kind === 'dense' ? 100 : 26,
                  c: '#c28bff',
                },
              ]
            : isZaya
              ? [
                  { k: 'Reach', v: 'Latent CCA', pct: 85, c: '#ff7aa8' },
                  { k: 'Memory', v: 'Compressed KV', pct: 32, c: '#46f5de' },
                  { k: 'Awake', v: '760M / 8.3B', pct: 10, c: '#ffd580' },
                ]
              : [
                  {
                    k: 'Width',
                    v: `d = ${a.dim}`,
                    pct: Math.min(100, Math.round((a.dim / 5120) * 100)),
                    c: spec.familyColor,
                  },
                  {
                    k: 'Depth',
                    v: `${a.layers} layers`,
                    pct: Math.min(100, Math.round((a.layers / 40) * 100)),
                    c: '#53a8ff',
                  },
                  { k: 'Awake', v: isMoe ? 'Sparse MoE' : '100% dense', pct: isMoe ? 35 : 100, c: '#c28bff' },
                ]

  const prevNum = lNum > 1 ? lNum - 1 : Math.min(a.layers, 2)
  const prevLabel = a.labelAt(prevNum - 1)
  const curLabel = a.labelAt(i)
  const diffBody = isClosed
    ? `Macro pipeline transition from ${prevLabel} to ${curLabel}. Internal layer topology is undisclosed.`
    : prevLabel === curLabel
      ? `Continues refining ${curLabel} features across depth. Tap to spotlight L${two(prevNum)} and L${two(lNum)} together in 3D.`
      : `Transitions from ${prevLabel} into ${curLabel}. Tap to compare both plates side by side in 3D.`

  const matRows = isClosed
    ? [
        { plate: 'mix', label: 'Public API Input', shape: 'boundary', c: a.colA },
        {
          plate: 'core',
          label: curLabel.replace(' [Closed Weights]', ''),
          shape: 'closed',
          c: i === 2 ? '#ffe6b0' : a.colB,
        },
        {
          plate: 'collect',
          label: lNum === a.layers ? 'Public API Reply' : 'Next Macro Stage',
          shape: 'order only',
          c: gold,
        },
      ]
    : isSchematic
      ? [
          { plate: 'proj-0', label: 'Context Factor Query', shape: 'OPF factor', c: a.colA },
          { plate: 'proj-1', label: 'Intervention Keys', shape: 'latent KV', c: a.colB },
          { plate: 'memory', label: 'Orthogonal Predictor', shape: kind, c: a.colB },
          { plate: 'attnOut', label: 'Factor Recombination', shape: 'world state', c: indigo },
          { plate: 'ffn-w1', label: 'Pathway Gate · Up', shape: 'SiLU gate', c: violet },
          { plate: 'ffn-w2', label: 'Latent Projection', shape: '→ d_world', c: amber },
        ]
      : isCua
        ? [
            { plate: 'mix', label: 'UTF-8 Byte Norm', shape: 'd=128', c: a.colA },
            {
              plate: 'proj-0',
              label: i === 0 ? 'Byte Query (4H)' : 'Action Query (4 opts)',
              shape: '4H × 32',
              c: a.colA,
            },
            {
              plate: 'memory',
              label: i === 0 ? 'Byte Self-Attn' : 'Option-Attn Scorer',
              shape: 'fill/check/click/skip',
              c: a.colB,
            },
            { plate: 'ffn-w1', label: 'Compact MLP Expand', shape: '128 → 512', c: violet },
            { plate: 'ffn-w2', label: 'Compact MLP Down', shape: '512 → 128', c: amber },
          ]
        : [
            {
              plate: 'proj-0',
              label: isZaya ? 'Latent Conv Down-Proj' : 'Query proj (q_proj)',
              shape: `d=${a.dim}`,
              c: a.colA,
            },
            {
              plate: 'proj-1',
              label: isZaya ? 'Compressed K/V' : 'Key / Value GQA',
              shape: 'grouped KV',
              c: a.colB,
            },
            {
              plate: 'memory',
              label: isZaya ? 'CCA Latent Mixer' : isHobbyEmbed ? 'Bi-GQA (QK-Norm)' : 'GQA Mixer',
              shape: kind,
              c: a.colB,
            },
            {
              plate: 'moeMix',
              label: isMoe ? 'Sparse MoE Router' : 'Post-Attn RMSNorm',
              shape: isMoe ? 'sparse' : 'dense',
              c: isMoe ? a.accent : indigo,
            },
            {
              plate: 'ffn-w1',
              label: isMoe ? 'Active Expert Bank' : 'SwiGLU w1 · w3',
              shape: 'SiLU gate',
              c: violet,
            },
            { plate: 'ffn-w2', label: 'Down projection (w2)', shape: `→ ${a.dim}`, c: amber },
          ]

  const crop = isClosed
    ? new Float32Array(64)
    : weights
      ? weights.asWave(weights.derivedCrop(((a.seed || 11) + i) % 23, 32, 16))
      : new Float32Array(64)

  return `<div class="deck-card">
      <div class="ins-line">
        <span class="eyebrow">${isClosed ? `Macro envelope · S${two(lNum)}/${a.layers}` : isSynergy ? `Synergy tier · T${two(lNum)}/${a.layers}` : `Layer stack · L${two(lNum)}/${a.layers}`}</span>
        <span class="deck-prov schematic">${isClosed ? 'CLOSED-WEIGHT · ESTIMATED SCALE' : isSynergy ? 'Measured Wave 1 cascade' : isSchematic ? 'Domain-agnostic OPF · schematic' : 'Config schematic · exact shapes'}</span>
      </div>
      <div class="trace-beat-title">${esc(curLabel)}</div>
      <p class="trace-beat-body">${esc(a.bodyAt(i))}</p>
      ${metersHtml(meters)}
      ${
        a.layers >= 2
          ? `<button type="button" class="deck-diff ${diffOn ? 'active' : ''}" data-diff-layers="${prevNum},${lNum}">
              <span class="dd-head"><span>What changes here?</span><span>Compare in 3D ↗</span></span>
              <span class="dd-body"><b>L${two(prevNum)} → L${two(lNum)}</b> — ${esc(diffBody)}</span>
            </button>`
          : ''
      }
      <div class="deck-cta-row">
        ${
          mode === 'layer'
            ? `<button type="button" class="wide-action" data-view="model">Back to ${a.layers}L stack</button>`
            : `<button type="button" class="wide-action" data-atlas-unfold="${lNum}">Unfold Layer ${two(lNum)} in 3D ${icon('ArrowUpRight', 14)}</button>`
        }
        <button type="button" class="atlas-chip" data-copy-hash="#${spec.id}/layer/${lNum}">${icon('Link2', 13)} L${two(lNum)}</button>
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">3D Block Remote</span><span class="note">Hover to spotlight · Tap to expand</span></div>
      <div class="atlas-matrix-list">
        ${matRows
          .map(
            r =>
              `<button type="button" class="atlas-mat-btn ${selectedPart === r.plate ? 'is-picked' : ''}" data-plate-id="${r.plate}" data-layer-num="${lNum}" style="--mc:${r.c}">
                <span class="mat-l"><i class="mat-pip"></i><b>${esc(r.label)}</b></span>
                <span class="mat-r"><span class="mono">${esc(r.shape)}</span><i class="mat-expand-ic" aria-hidden="true">${icon('ArrowUpRight', 12)}</i></span>
              </button>`,
          )
          .join('')}
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">Overview</span><span class="note">${esc(spec.status)}</span></div>
      <p class="trace-beat-body">${esc(spec.whySpecial)}</p>
      ${
        isClosed
          ? ''
          : `<div class="vector-preview" style="margin-top:8px">
        <span class="ins-line"><span class="ins-title">${isSynergy ? 'Cascade envelope' : 'Illustrative layer texture'}</span><span class="mini-link">${typeof a.dim === 'number' ? `d = ${a.dim}` : isSynergy ? '6-tier cascade' : 'latent factors'}</span></span>
        <span class="wave" style="height:46px;margin-top:5px">${wave(crop, 82)}</span>
      </div>`
      }
      <div style="margin-top:8px">${repoButtonsHtml(spec.repos.slice(0, 2))}</div>
    </div>`
}

// =========================================================================
// 3b. Level-3 Expanded Component Deep-Dive Bottom Deck (ALL 9 Custom Models)
// =========================================================================
export function componentDetailInspector({
  activeModel,
  fleetData,
  weights,
  layerNum = 1,
  partId,
  inklingUnrolled = false,
}) {
  const comps = componentsForLayer({ activeModel, fleetData, weights, layerNum, inklingUnrolled })
  const comp = findComponent(comps, partId)
  if (!comp) return null

  const cat = catalogById(activeModel)
  const stats = cropStats(comp.crop, comp.realWeights ? comp.rms : null)
  const fmtSigned = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(comp.realWeights && comp.rms ? 4 : 2)
  const unitTag = comp.realWeights && comp.rms ? 'BF16 scale' : 'norm. units'
  const linkPrefix = activeModel === 'inkling' && inklingUnrolled ? '#inkling/unrolled' : '#' + activeModel
  const compHash = `${linkPrefix}/layer/${layerNum}/${comp.id}`
  const layerLbl =
    activeModel === 'inkling' && inklingUnrolled ? `Visit ${two(layerNum)}` : `Layer ${two(layerNum)}`

  const flowChips = (items, emptyText) =>
    items.length
      ? items
          .map(
            n =>
              `<button type="button" class="comp-flow-chip" data-plate-id="${esc(n.id)}" data-layer-num="${layerNum}" style="--mc:${n.color}"><i class="mat-pip"></i><span>${esc(n.label)}</span></button>`,
          )
          .join('')
      : `<span class="note">${esc(emptyText)}</span>`

  return `<div class="deck-card">
      <div class="comp-top-bar">
        <div class="comp-crumb">
          <button type="button" class="crumb-link" data-view="model">${esc(cat.name)}</button>
          <span aria-hidden="true">›</span>
          <button type="button" class="crumb-link" data-collapse-component>${layerLbl}</button>
          <span aria-hidden="true">›</span>
          <strong style="color:${comp.color}">${esc(comp.shortName)}</strong>
        </div>
        <div class="comp-stepper">
          <button type="button" class="inline-mini" data-plate-id="${esc(comp.prevId)}" data-layer-num="${layerNum}" title="Previous component in pipeline" aria-label="Previous component">‹</button>
          <span class="mono">${comp.index + 1}/${comp.total}</span>
          <button type="button" class="inline-mini" data-plate-id="${esc(comp.nextId)}" data-layer-num="${layerNum}" title="Next component in pipeline" aria-label="Next component">›</button>
        </div>
      </div>
      <div class="ins-line" style="margin-top:6px">
        <span class="eyebrow" style="color:${comp.color}">${esc(comp.stageTag)}</span>
        <span class="deck-prov ${comp.realWeights ? '' : 'schematic'}">${esc(comp.provenance)}</span>
      </div>
      <div class="trace-beat-title">${esc(comp.title)}</div>
      <div class="comp-eq"><code>${esc(comp.equation)}</code></div>
      <dl class="atlas-kv" style="margin-top:8px">
        <dt>Tensor shape</dt><dd>${esc(comp.shapeText)}</dd>
        <dt>Parameters</dt><dd>${esc(comp.paramsText)}</dd>
        <dt>Footprint</dt><dd>${esc(comp.memText)}</dd>
        <dt>Tensor flow</dt><dd>${esc(comp.inShape)} → ${esc(comp.outShape)}</dd>
      </dl>
    </div>
    <div class="deck-card">
      <div class="ins-line">
        <span class="eyebrow">Interactive Weight Matrix</span>
        <span class="mono" id="comp-cell-readout" style="font-size:11px;color:var(--teal);white-space:nowrap">Hover / tap cell</span>
      </div>
      <div class="comp-heat-wrap" data-no-sheet-drag>
        <canvas
          id="comp-heat"
          class="comp-heat"
          data-no-sheet-drag
          data-comp-rows="${comp.rows}"
          data-comp-cols="${comp.cols}"
          aria-label="Interactive weight matrix heatmap for ${esc(comp.title)}"
        ></canvas>
      </div>
      <div class="comp-heat-legend">
        <span><i class="swatch neg"></i>Negative</span>
        <span><i class="swatch pos"></i>Positive</span>
        <span><i class="swatch peak"></i>Peak</span>
        <span class="mono" style="margin-left:auto">${comp.rows}×${comp.cols} sample · ${unitTag}</span>
      </div>
      <div class="comp-stats-grid">
        <div><span>Min</span><b>${fmtSigned(stats.min)}</b></div>
        <div><span>RMS</span><b>${stats.rms.toFixed(comp.realWeights && comp.rms ? 4 : 2)}</b></div>
        <div><span>Max</span><b>${fmtSigned(stats.max)}</b></div>
        <div><span>Pos %</span><b>${stats.posPct}%</b></div>
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">Pipeline Neighbors</span><span class="note">Tap to pan 3D</span></div>
      <div class="comp-flow-group">
        <span class="comp-flow-lbl">Feeds from</span>
        <div class="comp-flow-chips">${flowChips(comp.feedsFrom, 'Residual stream entry')}</div>
      </div>
      <div class="comp-flow-group" style="margin-top:7px">
        <span class="comp-flow-lbl">Sends to</span>
        <div class="comp-flow-chips">${flowChips(comp.sendsTo, layerNum === layerCountFor(activeModel, inklingUnrolled) ? 'Model output head' : `Next layer (#${two(layerNum + 1)})`)}</div>
      </div>
      <p class="trace-beat-body" style="margin-top:9px">${esc(comp.why)}</p>
      <div class="deck-cta-row">
        <button type="button" class="wide-action" data-collapse-component>${icon('ChevronLeft', 14)} All ${layerLbl} components</button>
        <button type="button" class="atlas-chip" data-copy-hash="${esc(compHash)}" title="Copy direct link to ${esc(comp.shortName)}">${icon('Link2', 13)} Copy link</button>
      </div>
    </div>`
}

// =========================================================================
// 4. SLM Network Bottom Deck (Tabs: Selected | Leaderboard | Repos)
// =========================================================================
export function networkInspector({
  fleetData,
  selectedModelId,
  live,
  tab = 'selected',
  lbLane = 'reasoning',
  ramTier = 'all',
  stamps = null,
  paretoAxis = 'cost',
  paretoBench = 'gpqa',
  paretoPointId = null,
}) {
  const models = allNetworkModels(fleetData)
  const m = models.find(x => x.id === selectedModelId) || models[0]
  const sizeStr =
    m.paramsB != null
      ? `${m.paramsB < 0.01 ? Math.round(m.paramsB * 1e6).toLocaleString('en-US') : m.paramsB < 1 ? Math.round(m.paramsB * 1000) + 'M' : m.paramsB + 'B'} · ${m.sizeGb < 0.05 ? Math.round(m.sizeGb * 1000) + ' MB' : m.sizeGb + ' GB'}`
      : ''

  if (tab === 'try') {
    const netSpec = catalogById('network')
    return `<div class="deck-card span-2">
        <div class="ins-line"><span class="eyebrow">Zer0 Multi-Family SLM Stack</span><span class="note">${live.status?.connected ? 'LIVE :8749' : 'OFFLINE'}</span></div>
        <div class="trace-beat-title">${esc(netSpec.headline)}</div>
        <p class="trace-beat-body">${esc(netSpec.whySpecial)}</p>
        <div style="margin-top:10px">${repoButtonsHtml(netSpec.repos, netSpec.tryCmd)}</div>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Live Router (:8749)</span><span class="note">${live.mode.toUpperCase()}</span></div>
        ${liveBlockHtml(live)}
      </div>`
  }

  if (tab === 'fleet') {
    const activeTier = RAM_TIERS.find(t => t.id === ramTier) || RAM_TIERS[0]
    const laneKey = TASK_CLASSES[lbLane] ? lbLane : 'reasoning'
    const allRows = LEADERBOARD_ROWS[laneKey] || []
    const crownHolder = paretoCrownsForTier(activeTier.gb)[laneKey]
    const sum = stampSummary(stamps, MODEL_CATALOG.filter(m => m.id !== 'network').length)
    const rows = [...allRows].sort((a, b) => {
      const aFit = activeTier.gb == null || a.ramGb <= activeTier.gb
      const bFit = activeTier.gb == null || b.ramGb <= activeTier.gb
      if (aFit !== bFit) return aFit ? -1 : 1
      const aScore = a.scoreNum == null ? -1 : a.scoreNum
      const bScore = b.scoreNum == null ? -1 : b.scoreNum
      return bScore - aScore || a.ramGb - b.ramGb
    })
    return `<div class="deck-card span-2 pareto-card" id="pareto-card">
        <div class="ins-line">
          <span class="eyebrow">Kardashev Pareto Frontier</span>
          <span class="note">${esc(activeTier.label)}</span>
        </div>
        ${renderParetoChartHtml({ axisId: paretoAxis || 'cost', benchId: paretoBench || 'gpqa', selectedModelId: paretoPointId || selectedModelId, ramTierGb: activeTier.gb ?? null })}
      </div>
      <div class="deck-card span-2">
        <div class="ins-line">
          <span class="eyebrow">SLM Leaderboard · ${esc(TASK_CLASSES[laneKey].label)}</span>
          <span class="note">${sum.exploredModels}/${sum.totalModels} explored · ${sum.seenBreakthroughs}/${sum.totalBreakthroughs} breakthroughs</span>
        </div>
        <div class="lb-controls">
          <div class="lb-lanes" role="group" aria-label="Task class">
            ${Object.values(TASK_CLASSES)
              .map(
                tc =>
                  `<button type="button" class="atlas-chip ${tc.id === laneKey ? 'active' : ''}" data-lb-lane="${tc.id}">${esc(tc.short)}</button>`,
              )
              .join('')}
          </div>
          <div class="lb-tiers" role="group" aria-label="Hardware RAM budget">
            ${RAM_TIERS.map(
              t =>
                `<button type="button" class="pop-tier-btn ${t.id === activeTier.id ? 'active' : ''}" data-lb-tier="${t.id}">${t.label}</button>`,
            ).join('')}
          </div>
        </div>
        <div class="lb-list">
          ${rows
            .map(r => {
              const fits = activeTier.gb == null || r.ramGb <= activeTier.gb
              const isCrown = crownHolder && crownHolder.id === r.id
              const prov = PROVENANCE_META[r.provenance] || PROVENANCE_META['self-reported']
              const ramStr =
                r.ramLabel ??
                (r.ramGb < 0.1 ? `${Math.round(r.ramGb * 1000)} MB` : `${r.ramGb.toFixed(2)} GB`)
              return `<button type="button" class="lb-row ${isCrown ? 'is-crown' : ''} ${!fits ? 'is-dim' : ''}" ${r.breakthroughSlug ? `data-open-bt="${esc(r.breakthroughSlug)}"` : r.modelHash ? `data-open-hash="${esc(r.modelHash)}"` : ''} title="${esc(r.harness)}">
                  <span class="lb-main">
                    <span class="lb-rank">${isCrown ? '<b class="crown-mark">◆</b>' : '·'}</span>
                    <span class="lb-info">
                      <b>${esc(r.name)}</b>
                      <small>${esc(r.creator)} · ${esc(r.scoreLabel)}</small>
                    </span>
                  </span>
                  <span class="lb-right">
                    <span class="mono">${ramStr}</span>
                    <span class="deck-prov ${prov.tone === 'schematic' ? 'schematic' : ''}">${esc(prov.label)}</span>
                  </span>
                </button>`
            })
            .join('')}
        </div>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Pareto Crown · ${esc(activeTier.label)}</span><span class="note">Within task class</span></div>
        ${
          crownHolder
            ? `<div class="crown-spotlight">
                <div class="crown-badge"><b class="crown-mark">◆</b> ${esc(TASK_CLASSES[laneKey].short)} Leader</div>
                <div class="trace-beat-title">${esc(crownHolder.name)}</div>
                <p class="trace-beat-body">${esc(crownHolder.scoreLabel)} — ${esc(crownHolder.harness)}</p>
                <div class="deck-cta-row">
                  <button type="button" class="wide-action" data-open-bt="${esc(crownHolder.breakthroughSlug)}">Inspect in 3D ${icon('ArrowUpRight', 14)}</button>
                </div>
              </div>`
            : `<p class="note">No ${esc(TASK_CLASSES[laneKey].short)} entry fits under ${esc(activeTier.label)} yet.</p>`
        }
        <p class="note" style="margin-top:10px">Models are ranked strictly within their own task class — embedders and GUI classifiers never mix with reasoning LMs, and every number cites its harness.</p>
        <div class="bt-submit-row">
          <a class="bt-submit-link" href="${SUBMIT_BREAKTHROUGH_URL}" target="_blank" rel="noopener noreferrer">Beat this · Submit a community result ↗</a>
        </div>
      </div>
      <div class="deck-card span-2 commons-card">
        <div class="ins-line">
          <span class="eyebrow">Neural Commons · Group Experiments</span>
          <span class="deck-prov">Inspired by @poetengineer__</span>
        </div>
        <div class="trace-beat-title">Open community fine-tuning lab &amp; collective cultivation</div>
        <p class="trace-beat-body">Supplementary to GitHub &amp; Hugging Face: plant seeds in a collective alphabet-to-SLM model (inspired by <b>The Culture</b> Codex), share 32–96 MB LoRA cartridges, log reproducible Kardashev IPW runs, or publish 3-minute micro-classes.</p>
        <div class="commons-exp-grid">
          <div class="commons-exp"><b>EXP-001 · Collective Alphabet SLM</b><span>6 live readings (surprise · entropy · cadence · novelty · focus · shift)</span></div>
          <div class="commons-exp"><b>EXP-002 · Shared LoRA Cartridges</b><span>Plug-in 96 MB adapters over stationary SLMs</span></div>
          <div class="commons-exp"><b>EXP-003 · Kardashev Pareto Runs</b><span>Same-benchmark GPQA · LiveCodeBench · IPW logs</span></div>
        </div>
        <div class="deck-cta-row">
          <button type="button" class="wide-action" data-open-hash="#concept/poetengineer-culture-2026">Inspect The Culture 3D ${icon('ArrowUpRight', 14)}</button>
          <button type="button" class="atlas-chip" data-open-hash="#synergy">Synergy Lab ${icon('ArrowUpRight', 13)}</button>
          <a class="bt-ext" href="https://github.com/kvnloo/neural-commons" target="_blank" rel="noopener noreferrer">kvnloo/neural-commons ↗</a>
          <a class="bt-ext" href="https://culture.poet.engineer/codex" target="_blank" rel="noopener noreferrer">The Culture Codex ↗</a>
        </div>
      </div>`
  }

  // Selected tab (Seat 1 Cut #2: replaced duplicate Quick Switch with this model's Community Breakthroughs!)
  const modelBts = m.atlas ? breakthroughsForModel(m.atlas) : []
  const cat = m.atlas ? catalogById(m.atlas) : null
  const closed = !!(m.closedWeight || cat?.closedWeight)
  const pricing = m.pricing || cat?.pricing
  const usd = v => (typeof v === 'number' && Number.isFinite(v) ? `$${v.toFixed(2)}` : '—')
  return `<div class="deck-card span-2">
      <div class="ins-line"><span class="eyebrow" style="color:${m.familyColor || 'var(--teal)'}">${esc(m.familyLabel || m.status || '')}</span>${
        closed
          ? `<span class="deck-prov schematic closed-stamp">CLOSED-WEIGHT · ESTIMATED SCALE</span>`
          : `<span class="note">${esc(sizeStr)}</span>`
      }</div>
      <div class="current-row"><strong class="focus-token long">${esc(m.name)}</strong></div>
      <dl class="atlas-kv" style="margin-top:6px">
        <dt>Architecture</dt><dd>${esc(m.arch || '—')}</dd>
        ${
          closed && pricing
            ? `<dt>Public API</dt><dd>${usd(pricing.inPerM)} in · ${usd(pricing.outPerM)} out / 1M</dd>`
            : `<dt>Measured speed</dt><dd>${esc(m.speed || '—')}</dd>`
        }
        <dt>Route</dt><dd>${esc(m.route || '—')}</dd>
        <dt>Reuse class</dt><dd>${esc(m.reuse || '—')}</dd>
      </dl>
      <div class="deck-cta-row">
        ${
          closed
            ? `<button type="button" class="wide-action" data-open-pareto="cost" data-pareto-focus="${esc(m.id)}">Compare on Pareto Frontier ${icon('ArrowUpRight', 15)}</button>`
            : m.atlas
              ? `<button type="button" class="wide-action" data-switch-model="${m.atlas}">Explore ${esc(m.name)} 3D stack ${icon('ArrowUpRight', 15)}</button>`
              : ''
        }
        <button type="button" class="atlas-chip" data-open-leaderboard>Leaderboard ${icon('Waypoints', 13)}</button>
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">Community Breakthroughs</span><span class="note">${modelBts.length} featured</span></div>
      ${
        modelBts.length
          ? `<div class="bt-list">${modelBts
              .slice(0, 2)
              .map(bt => breakthroughCardHtml(bt, { compact: true }))
              .join('')}</div>`
          : `<p class="note">Click Leaderboard above to compare verified breakthroughs and IQ/$/Joule Pareto frontiers across all families.</p>`
      }
      ${m.repos?.length ? `<div style="margin-top:8px">${repoButtonsHtml(m.repos.slice(0, 2))}</div>` : ''}
    </div>`
}

// =========================================================================
// 5. GCP Trace Bottom Deck (Tabs: Story | Items | Totals)
// =========================================================================
export function traceInspector({
  fleetData,
  selectedItem,
  benchFilter,
  frontierS = 797.5,
  liveMetrics = null,
  sampleIndex = -1,
  tab = 'story',
}) {
  const acc = fleetData.meta.accounting
  const ep = fleetData.meta.enginePeak
  const chapters = fleetData.meta.chapters || []
  const samples = fleetData.meta.samples || []
  const ctx = activeTraceContext(fleetData, frontierS, sampleIndex)
  const chapter = ctx.chapter
  const sample = ctx.sample

  const sampleHtml = sample
    ? `<div class="trace-sample">
        <div class="trace-sample-meta">
          <span class="trace-tag">${esc(sample.bench)}</span>
          <span class="mono">${esc(sample.slice)} · ${fmt(sample.tokens)} tok</span>
          <span class="trace-out-pill" data-code="${sample.outcomeCode}">${esc(sample.outcome)}</span>
        </div>
        <div class="trace-io-box"><span class="trace-io-lbl">INPUT</span><p>${esc(sample.prompt)}</p></div>
        ${
          sample.rawTail
            ? `<div class="trace-io-box warn"><span class="trace-io-lbl">RAW PASS (STALLED BEFORE &lt;/think&gt; → 0%)</span><p>${esc(sample.rawTail)}</p></div>`
            : ''
        }
        <div class="trace-io-box out"><span class="trace-io-lbl">${sample.rawTail ? 'CLOSURE REPAIR (RESCUED)' : 'VOLTRON OUTPUT'}</span><p>${esc(sample.output)}</p></div>
      </div>`
    : ''

  let itemHtml = `<p class="note">Click any of the 10,209 real points in the dual galaxies to pin its exact provenance & share its item link.</p>`
  if (selectedItem >= 0) {
    const { items } = fleetData
    const bi = items.bench[selectedItem]
    const sl = items.slice[selectedItem]
    const out = items.outcome[selectedItem]
    const nt = items.tokens[selectedItem]
    const it = items.initT[selectedItem]
    const ft = items.finalT[selectedItem]
    const bench = fleetData.meta.benches[bi]
    const slice = fleetData.meta.slices[sl]
    itemHtml = `<dl class="atlas-kv">
      <dt>Item #</dt><dd>${num(selectedItem + 1)} / ${num(acc.totalItems)}</dd>
      <dt>Benchmark</dt><dd>${esc(bench.name)}</dd>
      <dt>Outcome</dt><dd>${esc(OUTCOME_META[out].label)}</dd>
      <dt>Item tokens</dt><dd>${fmt(nt)} tok</dd>
      <dt>Phase window</dt><dd>${ft > it + 0.1 ? `${it.toFixed(1)}s → rescue ${ft.toFixed(1)}s` : `${it.toFixed(1)}s`}</dd>
      <dt>TPU replica</dt><dd>${esc(slice.name)} (${slice.hash})</dd>
    </dl>
    <button type="button" class="atlas-chip" data-copy-hash="#trace/item/${selectedItem + 1}" style="margin-top:8px">${icon('Link2', 13)} Copy Item #${selectedItem + 1} link</button>`
  }

  if (tab === 'items') {
    return `<div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Selected item provenance</span><span class="note">${liveMetrics ? fmt(liveMetrics.doneItems) : '10,209'} done</span></div>
        ${itemHtml}
      </div>
      <div class="deck-card span-2">
        <div class="ins-line"><span class="eyebrow">Voltron 16 Benchmarks (${benchFilter < 0 ? 'All 16' : 'Filtered'})</span><button type="button" class="inline-mini" data-trace-bf="-1">Reset</button></div>
        <div class="atlas-cart-list" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:5px">
          ${fleetData.meta.benches
            .map(
              (b, i) =>
                `<button type="button" class="atlas-row-btn ${benchFilter === i ? 'active' : ''}" data-trace-bf="${i}"><span>${esc(b.name)}</span><span class="mono">${b.pct == null ? '250 rub' : b.pct.toFixed(1) + '%'}</span></button>`,
            )
            .join('')}
        </div>
      </div>`
  }

  if (tab === 'totals') {
    return `<div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Reconciled eval totals</span><span class="note">$${acc.spotUsdTotal.toFixed(2)} Spot</span></div>
        <dl class="atlas-kv">
          <dt>Eval peak (12-chip OE)</dt><dd>${fmt(acc.evalPeakOeConcurrentTokS)} tok/s</dd>
          <dt>Eval peak (Core v6e-4)</dt><dd>${fmt(acc.evalPeakCoreTokS)} tok/s</dd>
          <dt>Item + closure tokens</dt><dd><b>${fmt(acc.grandTotalTokens)}</b></dd>
          <dt>MATH-500 closures</dt><dd>${acc.math500Rescues} rescued (39.8%→83.4%)</dd>
          <dt>OE closures</dt><dd>1 PubMedQA · 9 MedCalc miss</dd>
          <dt>HealthBench / RareBench</dt><dd>${acc.healthbenchRubric} rubric · 0.0% (2.96M tok)</dd>
        </dl>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Engine peak (v6e-4)</span><span class="note">Separate</span></div>
        <dl class="atlas-kv">
          <dt>v6e-4 JAX BF16 (B=2048)</dt><dd><b>${fmt(ep.v6e4TokS)} tok/s</b></dd>
          <dt>v6e-1 per-chip (B=512)</dt><dd>${fmt(ep.v6e1TokS)} tok/s</dd>
          <dt>Economics · Parity</dt><dd>401.7M tok/$ · KL ${ep.meanKl}</dd>
          <dt>A100 / L4 / Apple M5</dt><dd>24.1k / 6.4k / 6.1k tok/s</dd>
        </dl>
        <div class="atlas-ladder">
          ${ep.ladder
            .map(
              r =>
                `<div class="atlas-ladder-row"><span>${r.label}</span><div class="atlas-ladder-track"><div class="atlas-ladder-fill" style="width:${Math.max(2, (r.jax / ep.v6e4TokS) * 100).toFixed(1)}%"></div></div><span style="text-align:right">${fmt(r.jax)}</span></div>`,
            )
            .join('')}
        </div>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Open repos & links</span><span class="note">Voltron GCP</span></div>
        ${repoButtonsHtml([ATLAS_REPOS.lfm3Mlx, ATLAS_REPOS.z0int, ATLAS_REPOS.soundAtlas, ATLAS_REPOS.atlas])}
        <div class="exp-link-row" style="margin-top:8px">
          <a class="exp-link-chip" href="#exp/math500-rescue">MATH-500 Rescue</a>
          <a class="exp-link-chip" href="#exp/spot-preempt">Spot Preemption</a>
          <a class="exp-link-chip" href="#exp/rarebench-failover">RareBench Failover</a>
        </div>
      </div>`
  }

  // Story tab (default for GCP Trace)
  return `<div class="deck-card">
      <div class="ins-line"><span class="eyebrow">What’s happening · ${frontierS.toFixed(1)}s</span><span class="note">${liveMetrics ? fmt(liveMetrics.activeTokS) + ' tok/s' : '797.5s'}</span></div>
      <div class="trace-beat-title">${esc(chapter?.title || 'Full 10,209-Item Reconciliation')}</div>
      <p class="trace-beat-body">${esc(chapter?.decision || '')}</p>
      <div class="trace-chapters">
        ${chapters
          .map(
            (ch, idx) =>
              `<button type="button" class="trace-chap-btn ${ch.id === chapter?.id ? 'active' : ''}" data-trace-chap="${ch.t}">${idx + 1}. ${esc(ch.id === 'load' ? 'Load' : ch.id === 'burst' ? 'Burst' : ch.id === 'math_spot' ? 'Spot Cut' : ch.id === 'closure' ? 'Rescue' : ch.id === 'code_rare' ? 'Code/Med' : 'Failover')}</button>`,
          )
          .join('')}
      </div>
      <div class="deck-cta-row">
        <button type="button" class="atlas-chip" data-copy-hash="#trace/${esc(chapter?.id || 'closure')}?t=${frontierS.toFixed(1)}">${icon('Link2', 13)} Copy beat link</button>
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line">
        <span class="eyebrow">Real exam I/O (${ctx.sIdx + 1}/${samples.length})</span>
        <span class="trace-sample-nav">
          <button type="button" class="inline-mini" data-trace-sample="${(ctx.sIdx - 1 + samples.length) % Math.max(1, samples.length)}" aria-label="Previous exam sample">‹ Prev</button>
          <button type="button" class="inline-mini" data-trace-sample="${(ctx.sIdx + 1) % Math.max(1, samples.length)}" aria-label="Next exam sample">Next ›</button>
        </span>
      </div>
      ${sampleHtml}
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">Pinned Item & Totals</span><span class="note">$${acc.spotUsdTotal.toFixed(2)} Spot</span></div>
      ${itemHtml}
      <dl class="atlas-kv" style="margin-top:8px">
        <dt>Reconciled tokens</dt><dd><b>${fmt(acc.grandTotalTokens)}</b></dd>
        <dt>MATH-500 rescues</dt><dd>${acc.math500Rescues} (39.8%→83.4%)</dd>
        <dt>v6e-4 engine peak</dt><dd><b>${fmt(ep.v6e4TokS)} tok/s</b></dd>
      </dl>
    </div>`
}

export function renderVoltronScale(root, fleetData, activeModel, { onSelectLayer }) {
  if (activeModel === 'inkling') {
    const ink = fleetData.meta.inkling
    root.innerHTML = `<div class="scale-inner">
      <div class="scale-heading">
        <div><h1>Parameter map</h1>
        <p>Inkling-2-Mini <span>·</span> 24 unique physical blocks executed across 48 visits (2× effective depth per stored weight).</p></div>
      </div>
      <div class="scale-layout">
        <section class="panel map-panel">
          <div class="map-top"><div><span class="eyebrow">Physical vs unrolled compute</span><h2>3.20B physical · 48 visits</h2></div></div>
          <div class="mass-map" style="display:flex;flex-direction:column;gap:8px;padding:12px">
            <div style="display:flex;gap:6px;flex:1">
              <div style="flex:6;background:#15363a;border:1px solid #46f5de;border-radius:10px;padding:12px"><b>6 Prelude Blocks</b><br/><small>1× pass · hidden 2,304</small></div>
              <div style="flex:12;background:#162845;border:1px solid #508eff;border-radius:10px;padding:12px"><b>12 Looped Core Blocks × 3 Passes = 36 Visits</b><br/><small>ShortConv k=4 + Sink/Window KV (w=1024, 8 KV×128) + MoE</small></div>
              <div style="flex:6;background:#2a1d42;border:1px solid #b17aff;border-radius:10px;padding:12px"><b>6 Epilogue Blocks</b><br/><small>1× pass · readout</small></div>
            </div>
          </div>
          <div class="map-caption"><span>40 sliding-window visits (w=1024)</span><span>8 global-attention visits</span><span>3.70 GB quantized · 47.5 tok/s M5 MLX</span></div>
        </section>
        <aside class="panel breakdown">
          <div class="break-title"><h2>Loop schedule</h2></div>
          <p class="note">${esc(ink.summary)}</p>
        </aside>
      </div>
    </div>`
    return
  }

  const v = fleetData.meta.voltron
  const pg = v.paramGroups
  const total = pg.total
  const groups = [
    ['ffn', 'SwiGLU FFN (24 layers)', pg.ffn, '#b17aff', '24 × 3 × 2,048 × 7,680 dense SwiGLU projections'],
    ['embed', 'Token embedding', pg.embed, '#46f5de', '128,000 × 2,048 shared LFM3 vocabulary table'],
    ['lmHead', 'LM output head', pg.lmHead, '#ffc36b', '128,000 × 2,048 untied logit projection'],
    [
      'shortConv',
      '13 ShortConv k=7 layers',
      pg.shortConv,
      '#35d9ff',
      '13 × (in_proj 6144×2048 + conv 2048×7 + out_proj 2048×2048)',
    ],
    [
      'fullAttn',
      '6 Full-Attn layers (C2C KV)',
      pg.fullAttn,
      '#e292ff',
      '6 × GQA (16Q/4KV, partial RoPE 0.5) — bridged to LFM3-Audio-2B',
    ],
    ['slidingAttn', '5 Sliding-256 Attn layers', pg.slidingAttn, '#508eff', '5 × GQA (16Q/4KV, window=256)'],
    ['norms', 'RMSNorm & QK-Norms', pg.norms, '#90d889', 'Operator, FFN, Q/K, and final embedding norms'],
  ]

  root.innerHTML = `<div class="scale-inner">
    <div class="scale-heading">
      <div><h1>Parameter map</h1>
      <p>Voltron-1.3-mini (e764b6c2) <span>·</span> Exact counts read from <code>model.safetensors</code> + shared-backbone LoRA cartridges.</p></div>
    </div>
    <div class="scale-layout">
      <section class="panel map-panel">
        <div class="map-top"><div><span class="eyebrow">Exact checkpoint parameters</span><h2>${num(total)}</h2></div>
        <span class="note">1.50 GB (Q4+Q3w2) · 3.98 GB (BF16)</span></div>
        <div class="mass-map" style="display:flex;flex-direction:column;gap:8px">
          <div style="display:flex;gap:4px;flex:1.2">
            ${groups
              .slice(0, 3)
              .map(
                ([, name, val, col]) =>
                  `<div style="flex:${val};background:color-mix(in srgb, ${col} 18%, #0c1220);border:1px solid color-mix(in srgb, ${col} 55%, transparent);border-radius:10px;padding:12px;display:flex;flex-direction:column;justify-content:space-between">
                    <span style="color:${col};font:600 12px var(--mono)">${short(val)} (${((val / total) * 100).toFixed(1)}%)</span>
                    <strong>${name}</strong>
                  </div>`,
              )
              .join('')}
          </div>
          <div style="display:flex;gap:4px;flex:0.65">
            ${groups
              .slice(3, 6)
              .map(
                ([, name, val, col]) =>
                  `<div style="flex:${val};background:color-mix(in srgb, ${col} 16%, #0c1220);border:1px solid color-mix(in srgb, ${col} 45%, transparent);border-radius:10px;padding:10px;display:flex;flex-direction:column;justify-content:space-between;min-width:0">
                    <span style="color:${col};font:600 11px var(--mono)">${short(val)}</span>
                    <small style="color:var(--sub)">${name}</small>
                  </div>`,
              )
              .join('')}
          </div>
        </div>
        <div class="map-caption">
          <span>24 layers: click any layer chip below to unfold in 3D</span>
        </div>
        <div class="atlas-scale-layers">
          ${v.layerTypes
            .map(
              (k, i) =>
                `<button type="button" class="atlas-lchip" data-voltron-layer="${i + 1}" data-kind="${k}">L${two(i + 1)}</button>`,
            )
            .join('')}
        </div>
      </section>
      <aside class="panel breakdown">
        <div class="break-title"><h2>Weight groups & LoRA</h2></div>
        <div class="groups">
          ${groups
            .map(
              ([, name, val, col]) =>
                `<div class="atlas-group-row" style="--mass:${col}"><i></i><span>${name}</span><b>${short(val)}</b><small>${((val / total) * 100).toFixed(1)}%</small></div>`,
            )
            .join('')}
        </div>
        <section class="group-info" style="--mass:#ffc36b">
          <h3>Shared-Backbone LoRA Cartridges</h3>
          <span class="exact-count">32–96 MB (2.1%–6.4% of 1.50 GB base)</span>
          <p>Four task specialists (Shield 48 MB, Stoa Clinical 96 MB, Math/Code Closure 64 MB, Personal Policy 32 MB) attach as low-rank ΔW sheets without reloading the stationary 24-layer backbone.</p>
        </section>
      </aside>
    </div>
  </div>`

  root.querySelectorAll('[data-voltron-layer]').forEach(btn => {
    btn.addEventListener('click', () => onSelectLayer(+btn.dataset.voltronLayer))
  })
}

export function conceptInspector({ node, previousModelId = 'voltron', tab = 'primitive' }) {
  if (!node) return ''
  const dom = TIMELINE_DOMAINS.find(d => d.id === node.domain) || TIMELINE_DOMAINS[0]
  const c = node.concept || {}
  const target = resolveConceptModelTarget(node, previousModelId, MODEL_CATALOG)
  const parents = (node.parents || []).map(timelineNodeById).filter(Boolean)
  const children = timelineChildrenOf(node.id)
  const refs =
    Array.isArray(node.papers) && node.papers.length
      ? node.papers
      : node.paperUrl
        ? [
            {
              venue: node.paperVenue || 'Source',
              title: node.paperTitle || node.title,
              url: node.paperUrl,
              kind: node.sourceKind || 'paper',
            },
          ]
        : []
  const sourceEyebrow =
    node.sourceKind === 'repo'
      ? 'Source Repository'
      : node.sourceKind === 'model-card'
        ? 'Model Card & Release'
        : refs.length > 1
          ? 'Original Papers'
          : 'Original Paper'
  const sourceBtnLabel =
    node.sourceKind === 'repo'
      ? 'Open Repository'
      : node.sourceKind === 'model-card'
        ? 'Open Model Card'
        : 'Read Original Paper'

  const supportedIds = Array.isArray(c.supportedModels) ? c.supportedModels : []
  const eligibleModels = MODEL_CATALOG.filter(m => m.id !== 'network' && supportedIds.includes(m.id))
  const sortedModels = [...eligibleModels].sort((a, b) =>
    a.id === target.modelId ? -1 : b.id === target.modelId ? 1 : 0,
  )

  if (tab === 'models') {
    return `<div class="deck-card span-2">
        <div class="ins-line"><span class="eyebrow">${target.isAnalogy ? `Closest descendant to ${esc(node.yearLabel)}` : `Where ${esc(node.yearLabel)} lives today`}</span><span class="note">${target.isAnalogy ? 'Analogy only' : `${sortedModels.length} models`}</span></div>
        <div class="trace-beat-title">${target.isAnalogy ? esc(target.analogyNote) : 'Jump directly into any live 3D model layer using this mechanism'}</div>
        <div class="atlas-cart-list" style="margin-top:8px">
          ${
            sortedModels.length
              ? sortedModels
                  .map(m => {
                    const t = resolveConceptModelTarget(node, m.id, MODEL_CATALOG)
                    const isPrior = m.id === target.priorModelId
                    return `<button type="button" class="atlas-row-btn ${isPrior ? 'active' : ''}" data-concept-goto="${esc(t.hash)}">
                      <span>${esc(m.name)}${isPrior ? ' · previous model' : ''}</span>
                      <span class="mono">L${two(t.layer)} ↗</span>
                    </button>`
                  })
                  .join('')
              : `<button type="button" class="atlas-row-btn active" data-concept-goto="${esc(target.hash)}">
                  <span>Compare closest descendant in ${esc(target.modelName)}</span>
                  <span class="mono">Analogy · L${two(target.layer)} ↗</span>
                </button>`
          }
        </div>
      </div>
      <div class="deck-card">
        <div class="ins-line"><span class="eyebrow">${esc(sourceEyebrow)}</span><span class="note">${esc(node.paperVenue || node.yearLabel)}</span></div>
        <div class="trace-beat-title">${esc(node.paperTitle || node.title)}</div>
        <p class="trace-beat-body">${esc(node.who)}</p>
        ${refs
          .map(
            ref =>
              `<a class="wide-action" style="margin-top:8px;text-decoration:none" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer" title="${esc(ref.title)}">${esc(refs.length > 1 ? ref.venue : sourceBtnLabel)} ${icon('ExternalLink', 14)}</a>`,
          )
          .join('')}
        ${
          node.secondaryHash
            ? `<button type="button" class="wide-action" style="margin-top:6px" data-concept-goto="${esc(node.secondaryHash)}">${esc(node.secondaryLabel || 'Open live view')} ↗</button>`
            : ''
        }
        <button type="button" class="wide-action" style="margin-top:6px" data-concept-timeline="${esc(node.id)}">Back to Research Timeline</button>
      </div>`
  }

  if (tab === 'lineage') {
    return `<div class="deck-card">
        <div class="ins-line"><span class="eyebrow">Built On ←</span><span class="note">${parents.length} ancestors</span></div>
        <div class="atlas-cart-list">
          ${
            parents.length
              ? parents
                  .map(
                    p =>
                      `<button type="button" class="atlas-row-btn" data-tl-explore="${esc(p.exploreHash)}"><span>${esc(p.title.split(' (')[0])}</span><span class="mono">${esc(p.yearLabel)}</span></button>`,
                  )
                  .join('')
              : `<p class="trace-beat-body">Foundational mathematical axiom.</p>`
          }
        </div>
      </div>
      <div class="deck-card span-2">
        <div class="ins-line"><span class="eyebrow">Unlocked →</span><span class="note">${children.length} descendants</span></div>
        <div class="atlas-cart-list">
          ${
            children.length
              ? children
                  .map(
                    ch =>
                      `<button type="button" class="atlas-row-btn" data-tl-explore="${esc(ch.exploreHash)}"><span>${esc(ch.title.split(' (')[0])}</span><span class="mono">${esc(ch.yearLabel)} ↗</span></button>`,
                  )
                  .join('')
              : `<p class="trace-beat-body">Active frontier milestone.</p>`
          }
        </div>
      </div>`
  }

  return `<div class="deck-card span-2">
      <div class="ins-line"><span class="eyebrow">${esc(dom.fullLabel || dom.label)} · ${esc(node.yearLabel)}</span><span class="note">${esc(c.dims || node.paperVenue || '')}</span></div>
      <div class="trace-beat-title">${esc(node.title)}</div>
      <div class="tl-eq" style="margin:6px 0 8px"><code>${esc(node.equation)}</code></div>
      <p class="trace-beat-body">${esc(c.role || node.summary)}</p>
      <div class="exp-link-row" style="margin-top:10px">
        <button type="button" class="exp-link-chip" data-concept-goto="${esc(target.hash)}">${target.isAnalogy ? `Compare in ${esc(target.modelName)} (analogy)` : `See in ${esc(target.modelName)}`} ↗</button>
        ${
          node.secondaryHash
            ? `<button type="button" class="exp-link-chip" data-concept-goto="${esc(node.secondaryHash)}">${esc(node.secondaryLabel || 'Open live view')} ↗</button>`
            : ''
        }
        ${refs
          .map(
            ref =>
              `<a class="exp-link-chip" href="${esc(ref.url)}" target="_blank" rel="noopener noreferrer" title="${esc(ref.title)}">${esc(ref.venue)} ↗</a>`,
          )
          .join('')}
        <button type="button" class="exp-link-chip" data-concept-timeline="${esc(node.id)}">← Timeline</button>
      </div>
    </div>
    <div class="deck-card">
      <div class="ins-line"><span class="eyebrow">${esc(sourceEyebrow)}</span><span class="note">${esc(node.paperVenue || '')}</span></div>
      <div class="trace-beat-title">${esc(node.paperTitle || node.title)}</div>
      <p class="trace-beat-body">${esc(node.who)}</p>
      <div class="deck-meters" style="margin-top:8px">
        <div class="deck-meter"><span class="dm-k">Year</span><span class="dm-v">${esc(node.yearLabel)}</span><div class="dm-track"><div class="dm-fill" style="--pct:${Math.round((node.pos || 0.5) * 100)}%;--mc:${dom.color}"></div></div></div>
        <div class="deck-meter"><span class="dm-k">Impact</span><span class="dm-v">${node.weight === 'major' ? 'Major paradigm' : 'Breakthrough'}</span><div class="dm-track"><div class="dm-fill" style="--pct:${node.weight === 'major' ? 100 : 64}%;--mc:${c.accent || dom.color}"></div></div></div>
      </div>
    </div>`
}
