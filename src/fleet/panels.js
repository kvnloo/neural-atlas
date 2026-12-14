import { icon } from '../icons.js'
import { wave } from '../charts.js'
import { esc, num, short, two } from '../model.js'
import { OUTCOME_META } from './data.js'
import { voltronLayerLabel } from './graphs.js'
import { LM_FAMILIES, MODEL_CATALOG, ATLAS_REPOS, catalogById, allNetworkModels } from './catalog.js'

export { LM_FAMILIES, MODEL_CATALOG, ATLAS_REPOS, catalogById, allNetworkModels }

const fmt = n => (n == null ? '—' : Math.round(n).toLocaleString('en-US'))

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

  // Pick closest real sample at or before frontierS (or chapter default)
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

export function voltronInspector({
  fleetData,
  weights,
  stage,
  cursor,
  mode,
  cartridge,
  showAudio,
  live,
  frontierS = 420.0,
  sampleIndex = -1,
  liveMetrics = null,
}) {
  const v = fleetData.meta.voltron
  const lIdx = Math.max(0, Math.min(23, cursor - 1))
  const st = v.layerStats[lIdx]
  const liveFrame = live.activeFrame >= 0 ? live.frames[live.activeFrame] : null
  const liveLayer = liveFrame?.layers?.[lIdx]

  let title = `Layer ${two(cursor)} · ${voltronLayerLabel(st.kind)}`
  let metaTag = `${short(st.subs.reduce((a, b) => a + b.params, 0))} weights`
  let waveArr = weights ? weights.asWave(weights.layerMain(lIdx)) : new Float32Array(128)
  let detailSub = `Real ${st.mainKey.split('.').slice(-2).join('.')} · RMS ${st.rms}`

  if (mode === 'model' && stage === 0) {
    title = 'Token embedding'
    metaTag = `${short(v.embedStats.params)} weights`
    waveArr = weights ? weights.asWave(weights.embed) : waveArr
    detailSub = `model.embed_tokens.weight [128,000 × 2,048] · RMS ${v.embedStats.rms}`
  } else if (mode === 'model' && stage === 25) {
    title = 'LM head readout'
    metaTag = `${short(v.headStats.params)} weights`
    waveArr = weights ? weights.asWave(weights.head) : waveArr
    detailSub = `lm_head.weight [128,000 × 2,048] · RMS ${v.headStats.rms}`
  } else if (liveLayer?.sample) {
    waveArr = Float32Array.from(liveLayer.sample)
    detailSub = `Live MLX norm ${Number(liveLayer.norm || 0).toFixed(2)} · "${esc(liveFrame.token)}"`
  }

  const bs = live.status
  const liveBlock =
    live.mode === 'offline'
      ? `<div class="ins-bottom">${icon('Activity', 14)}<span>Offline with real BF16 checkpoint crops. Run <code>npm run rt</code> and click <b>Connect :8749</b> for live Studio telemetry & MLX activations.</span></div>`
      : `<dl class="atlas-kv">
          <dt>functional-sr :8749</dt><dd>${bs?.connected ? (bs.healthy ? 'OK' : 'Degraded') : 'Unreachable'}</dd>
          <dt>Voltron Shield MLX</dt><dd>${bs?.loaded ? 'Loaded' : 'Idle'}</dd>
          <dt>Studio :11530 / mbp_live</dt><dd>${bs?.local ? 'UP' : 'DOWN'} / ${bs?.mbp_live ? 'UP' : 'DOWN'}</dd>
          <dt>Shield p50 / p99</dt><dd>${bs?.lat_p50_ms != null ? `${bs.lat_p50_ms.toFixed(1)}ms / ${bs.lat_p99_ms.toFixed(1)}ms` : '—'}</dd>
          <dt>MLX stream gate</dt><dd>${bs?.mlx_admitted ? 'Admitted' : esc(bs?.mlx_reason || 'Refused')}</dd>
        </dl>
        ${
          bs?.mlx_admitted
            ? `<form class="atlas-prompt-form" id="voltron-rt-form">
                <input type="text" id="voltron-rt-prompt" value="The quick brown fox" maxlength="128" aria-label="Live Voltron prompt" />
                <button type="submit" class="inline-button">${live.streaming ? 'Streaming…' : 'Stream MLX'}</button>
              </form>`
            : `<p class="note">${esc(bs?.mlx_reason || 'llm_gate refused MLX load')} — real static checkpoint weights stay displayed (zero synthetic activations).</p>`
        }`

  if (mode === 'layer') {
    return `<div class="ins-head"><h2>${icon('Layers', 18)}Voltron layer</h2>
      <button data-action="panel" class="square" aria-label="Hide inspector" title="Hide inspector">${icon('PanelRightClose', 17)}</button></div>
      <div class="ins-block layer-block">
        <div class="layer-step">
          <button data-action="prevLayer" aria-label="Previous layer" class="square" ${cursor === 1 ? 'disabled' : ''}>${icon('ChevronLeft', 16)}</button>
          <button data-popup="layers" class="layer-index" aria-label="Choose layer" aria-expanded="false">Layer ${two(cursor)} <span>/ 24</span> ${icon('ChevronDown', 15)}</button>
          <button data-action="nextLayer" aria-label="Next layer" class="square" ${cursor === 24 ? 'disabled' : ''}>${icon('ChevronRight', 16)}</button>
        </div>
        <div class="vector-preview layer-vector">
          <span class="ins-line"><span class="ins-title">${esc(voltronLayerLabel(st.kind))}</span><span class="mini-link">${metaTag}</span></span>
          <span class="wave">${wave(waveArr, 96)}</span>
        </div>
        <span class="note">${detailSub}</span>
      </div>
      <div class="ins-block">
        <div class="ins-line"><span class="eyebrow">Real checkpoint matrices</span><span class="note">BF16</span></div>
        <div class="atlas-matrix-list">
          ${st.subs
            .map(
              s =>
                `<div class="atlas-mat-row"><span><b>${esc(s.label)}</b><small>[${s.shape.join(' × ')}]</small></span><span class="mono">${short(s.params)} · RMS ${s.rms}</span></div>`,
            )
            .join('')}
          <div class="atlas-mat-row"><span><b>${st.kind === 'conv' ? 'conv_k7' : 'gate_proj'}</b><small>[${st.gateStats.shape.join(' × ')}]</small></span><span class="mono">${short(st.gateStats.params)} · RMS ${st.gateStats.rms}</span></div>
        </div>
      </div>
      <div class="ins-block">
        <div class="ins-line"><span class="eyebrow">Live SLM Network</span><span class="note">${live.mode.toUpperCase()}</span></div>
        ${liveBlock}
      </div>`
  }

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

  return `<div class="ins-head"><h2>${icon('ScanSearch', 18)}Voltron inspector</h2>
    <button data-action="panel" class="square" aria-label="Hide inspector" title="Hide inspector">${icon('PanelRightClose', 17)}</button></div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">GCP · ${frontierS.toFixed(1)}s</span><span class="note">${fmt(ctx.activeTokS)} tok/s · ${liveMetrics ? fmt(liveMetrics.doneItems) : '10,209'} items</span></div>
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
    </div>
    <div class="ins-block">
      <div class="ins-line">
        <span class="eyebrow">Real exam I/O (${ctx.sIdx + 1}/${ctx.samples.length})</span>
        <span class="trace-sample-nav">
          <button type="button" class="inline-mini" data-trace-sample="${(ctx.sIdx - 1 + ctx.samples.length) % Math.max(1, ctx.samples.length)}">‹ Prev</button>
          <button type="button" class="inline-mini" data-trace-sample="${(ctx.sIdx + 1) % Math.max(1, ctx.samples.length)}">Next ›</button>
        </span>
      </div>
      ${sampleCard}
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">${esc(title)}</span><span class="note">${metaTag}</span></div>
      <div class="vector-preview">
        <span class="ins-line"><span class="ins-title">${liveLayer ? 'Live activation' : 'Real BF16 weights'}</span><span class="mini-link">2,048 dims</span></span>
        <span class="wave">${wave(waveArr, 104)}</span>
      </div>
      <div class="vec-legend">
        <span><i class="key"></i>Positive</span><span><i class="key negative"></i>Negative</span>
        <button data-atlas-unfold="${cursor}" class="inline-mini">Unfold L${two(cursor)} ${icon('ArrowUpRight', 13)}</button>
      </div>
      <span class="note">${detailSub}</span>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Shared backbone reuse</span><span class="note">1.50 GB base</span></div>
      <div class="atlas-cart-list">
        ${fleetData.meta.cartridges
          .map(
            (c, idx) =>
              `<button type="button" class="atlas-row-btn ${cartridge === idx ? 'active' : ''}" data-cart="${idx}"><span>${esc(c.name)}</span><span class="mono">${c.sizeMb} MB</span></button>`,
          )
          .join('')}
      </div>
      <button type="button" class="atlas-row-btn ${showAudio ? 'active' : ''}" data-toggle-audio style="margin-top:6px">
        <span>Audio C2C KV (6 Full-Attn)</span><span class="mono">98.3% linear</span>
      </button>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Live Studio network (:8749)</span><span class="note">${live.mode.toUpperCase()}</span></div>
      ${liveBlock}
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Try Voltron locally</span><span class="note">Liquid · LFM3</span></div>
      ${repoButtonsHtml(catalogById('voltron').repos, catalogById('voltron').tryCmd)}
    </div>`
}

export function inklingInspector({ fleetData, unrolled }) {
  const ink = fleetData.meta.inkling
  const spec = catalogById('inkling')
  return `<div class="ins-head"><h2>${icon('RefreshCw', 17)}Inkling-2-Mini</h2>
    <button data-action="panel" class="square" aria-label="Hide inspector" title="Hide inspector">${icon('PanelRightClose', 17)}</button></div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Family · Inkling</span><span class="note">2× depth reuse</span></div>
      <p class="trace-beat-body">${esc(spec.whySpecial)}</p>
      <dl class="atlas-kv" style="margin-top:8px">
        <dt>Physical blocks</dt><dd>${ink.uniqueBlocks} unique layers</dd>
        <dt>Unrolled schedule</dt><dd>${ink.prelude} + (${ink.coreEnd - ink.coreStart} × ${ink.corePasses}) + ${ink.epilogue} = ${ink.visits}</dd>
        <dt>Attention mix</dt><dd>${ink.slidingVisits} sliding (w=${ink.slidingWindow}) + ${ink.globalVisits} global</dd>
        <dt>Hidden / KV</dt><dd>${ink.hidden} / ${ink.kvHeads} KV × ${ink.headDim}</dd>
        <dt>ShortConv kernel</dt><dd>k = ${ink.convK}</dd>
        <dt>Measured speed</dt><dd>47.5 M5 · 113–126 3090/4090</dd>
      </dl>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Execution view</span><span class="note">${unrolled ? '48 visits' : '24 physical'}</span></div>
      <div class="atlas-cart-list">
        <button type="button" class="atlas-row-btn ${!unrolled ? 'active' : ''}" data-inkling-mode="physical"><span>24 Physical Blocks (3× Loop Arcs)</span><span class="mono">weights</span></button>
        <button type="button" class="atlas-row-btn ${unrolled ? 'active' : ''}" data-inkling-mode="unrolled"><span>48 Unrolled Visits</span><span class="mono">compute</span></button>
      </div>
      <p class="note" style="margin-top:8px">${esc(spec.howItWorks)}</p>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Try & open repos</span><span class="note">Public</span></div>
      ${repoButtonsHtml(spec.repos, spec.tryCmd)}
    </div>`
}

export function familyModelInspector({ spec, weights }) {
  const siblings = MODEL_CATALOG.filter(m => m.family === spec.family && m.id !== spec.id)
  const crop = weights
    ? weights.asWave(weights.derivedCrop((spec.archSpec?.seed || 11) % 23, 32, 16))
    : new Float32Array(64)
  return `<div class="ins-head"><h2><span class="fam-dot" style="--fc:${spec.familyColor}"></span>${esc(spec.name)}</h2>
    <button data-action="panel" class="square" aria-label="Hide inspector" title="Hide inspector">${icon('PanelRightClose', 17)}</button></div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">${esc(spec.familyLabel)}</span><span class="note">${esc(spec.status)}</span></div>
      <div class="trace-beat-title">${esc(spec.headline)}</div>
      <p class="trace-beat-body">${esc(spec.whySpecial)}</p>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">How it works</span><span class="note">${spec.archSpec?.layers || '—'} layers · d=${spec.archSpec?.dim || '—'}</span></div>
      <p class="trace-beat-body">${esc(spec.howItWorks)}</p>
      <div class="vector-preview" style="margin-top:8px">
        <span class="ins-line"><span class="ins-title">Layer activation profile</span><span class="mini-link">Hold any sheet to inspect</span></span>
        <span class="wave">${wave(crop, 86)}</span>
      </div>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Play with this model</span><span class="note">Open repo</span></div>
      ${repoButtonsHtml(spec.repos, spec.tryCmd)}
    </div>
    ${
      siblings.length
        ? `<div class="ins-block">
            <div class="ins-line"><span class="eyebrow">More in ${esc(spec.familyLabel)}</span><span class="note">${siblings.length + 1} models</span></div>
            <div class="atlas-cart-list">
              ${siblings
                .map(
                  s =>
                    `<button type="button" class="atlas-row-btn" data-switch-model="${s.id}"><span>${esc(s.name)}</span><span class="mono">${esc(s.badge.split('·')[0].trim())}</span></button>`,
                )
                .join('')}
            </div>
          </div>`
        : ''
    }
    <div class="ins-block">
      <button type="button" class="wide-action" data-switch-model="network">Compare all 6 LM families in SLM Network ${icon('Waypoints', 15)}</button>
    </div>`
}

export function networkInspector({ fleetData, selectedModelId, live }) {
  const models = allNetworkModels(fleetData)
  const m = models.find(x => x.id === selectedModelId) || models[0]
  const sizeStr =
    m.paramsB != null
      ? `${m.paramsB < 0.01 ? Math.round(m.paramsB * 1e6).toLocaleString('en-US') : m.paramsB < 1 ? Math.round(m.paramsB * 1000) + 'M' : m.paramsB + 'B'} · ${m.sizeGb < 0.05 ? Math.round(m.sizeGb * 1000) + ' MB' : m.sizeGb + ' GB'}`
      : ''
  const grouped = LM_FAMILIES.filter(f => f.id !== 'fleet')
    .map(fam => ({ fam, items: models.filter(x => x.family === fam.id) }))
    .filter(g => g.items.length)
  return `<div class="ins-head"><h2>${icon('Waypoints', 18)}SLM Network</h2>
    <button data-action="panel" class="square" aria-label="Hide inspector" title="Hide inspector">${icon('PanelRightClose', 17)}</button></div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow" style="color:${m.familyColor || 'var(--teal)'}">${esc(m.familyLabel || m.status)}</span><span class="note">${esc(sizeStr)}</span></div>
      <div class="current-row"><strong class="focus-token long">${esc(m.name)}</strong></div>
      <dl class="atlas-kv" style="margin-top:6px">
        <dt>Architecture</dt><dd>${esc(m.arch)}</dd>
        <dt>Measured speed</dt><dd>${esc(m.speed)}</dd>
        <dt>Route</dt><dd>${esc(m.route)}</dd>
        <dt>Reuse class</dt><dd>${esc(m.reuse)}</dd>
      </dl>
      ${
        m.atlas
          ? `<button type="button" class="wide-action" data-switch-model="${m.atlas}" style="margin-top:10px">Explore ${esc(m.name)} 3D stack ${icon('ArrowUpRight', 15)}</button>`
          : ''
      }
      ${m.repos?.length ? `<div style="margin-top:8px">${repoButtonsHtml(m.repos)}</div>` : ''}
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">6 LM families · ${models.length} models</span><span class="note">${live.status?.connected ? 'LIVE :8749' : 'OFFLINE'}</span></div>
      <div class="atlas-fam-list">
        ${grouped
          .map(
            ({ fam, items }) =>
              `<div class="atlas-fam-head"><i style="background:${fam.color}"></i><span>${esc(fam.name)}</span></div>` +
              items
                .map(
                  x =>
                    `<button type="button" class="atlas-row-btn ${x.id === m.id ? 'active' : ''}" data-net-model="${x.id}"><span>${esc(x.name)}</span><span class="mono">${x.status}</span></button>`,
                )
                .join(''),
          )
          .join('')}
      </div>
      <p class="note" style="margin-top:8px">Connected by routing & disagreement fibers through <code>functional-sr :8749</code> — zero cross-family base weight sharing.</p>
    </div>`
}

export function traceInspector({
  fleetData,
  selectedItem,
  benchFilter,
  frontierS = 797.5,
  liveMetrics = null,
  sampleIndex = -1,
}) {
  const acc = fleetData.meta.accounting
  const ep = fleetData.meta.enginePeak
  const chapters = fleetData.meta.chapters || []
  const samples = fleetData.meta.samples || []

  // Current decision chapter synced to playback clock t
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
  const activeSliceText =
    frontierS >= acc.tMaxS - 0.1
      ? 'All 6 slices reconciled · 10,209 items complete'
      : activePhases.length
        ? activePhases
            .map(p => p.label.split(' (')[0])
            .slice(0, 3)
            .join(' · ')
        : 'Cold weight load'

  // Pick curated real public exam Input -> Voltron Output sample (manual override or synced to active chapter)
  const autoIdx = Math.max(
    0,
    samples.findIndex(s => s.key === chapter?.sampleKey),
  )
  const sIdx = sampleIndex >= 0 && sampleIndex < samples.length ? sampleIndex : autoIdx
  const sample = samples[sIdx] || samples[0]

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

  let itemHtml = `<p class="note">Click any of the 10,209 real points in the dual galaxies to pin its exact provenance.</p>`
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
      <dt>Item #</dt><dd>${selectedItem + 1} / ${num(acc.totalItems)}</dd>
      <dt>Benchmark</dt><dd>${esc(bench.name)}</dd>
      <dt>Outcome</dt><dd>${esc(OUTCOME_META[out].label)}</dd>
      <dt>Item tokens</dt><dd>${fmt(nt)} tok</dd>
      <dt>Phase window</dt><dd>${ft > it + 0.1 ? `${it.toFixed(1)}s → rescue ${ft.toFixed(1)}s` : `${it.toFixed(1)}s`}</dd>
      <dt>TPU replica</dt><dd>${esc(slice.name)} (${slice.hash})</dd>
    </dl>`
  }

  return `<div class="ins-head"><h2>${icon('Activity', 18)}GCP Spot Trace</h2>
    <button data-action="panel" class="square" aria-label="Hide inspector" title="Hide inspector">${icon('PanelRightClose', 17)}</button></div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">What’s happening · ${frontierS.toFixed(1)}s</span><span class="note">${liveMetrics ? fmt(liveMetrics.activeTokS) + ' tok/s' : '797.5s'}</span></div>
      <div class="trace-beat-title">${esc(chapter?.title || 'Full 10,209-Item Reconciliation')}</div>
      <p class="trace-beat-body">${esc(chapter?.decision || '')}</p>
      <div class="note" style="margin-top:5px">${esc(activeSliceText)}</div>
      <div class="trace-chapters">
        ${chapters
          .map(
            (ch, idx) =>
              `<button type="button" class="trace-chap-btn ${ch.id === chapter?.id ? 'active' : ''}" data-trace-chap="${ch.t}">${idx + 1}. ${esc(ch.id === 'load' ? 'Load' : ch.id === 'burst' ? 'Burst' : ch.id === 'math_spot' ? 'Spot Cut' : ch.id === 'closure' ? 'Rescue' : ch.id === 'code_rare' ? 'Code/Med' : 'Failover')}</button>`,
          )
          .join('')}
      </div>
    </div>
    <div class="ins-block">
      <div class="ins-line">
        <span class="eyebrow">Real exam I/O (${sIdx + 1}/${samples.length})</span>
        <span class="trace-sample-nav">
          <button type="button" class="inline-mini" data-trace-sample="${(sIdx - 1 + samples.length) % Math.max(1, samples.length)}" aria-label="Previous exam sample">‹ Prev</button>
          <button type="button" class="inline-mini" data-trace-sample="${(sIdx + 1) % Math.max(1, samples.length)}" aria-label="Next exam sample">Next ›</button>
        </span>
      </div>
      ${sampleHtml}
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Selected item provenance</span><span class="note">${liveMetrics ? fmt(liveMetrics.doneItems) : '10,209'} done</span></div>
      ${itemHtml}
    </div>
    <div class="ins-block">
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
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Engine peak (t_f14a9829)</span><span class="note">Separate</span></div>
      <dl class="atlas-kv">
        <dt>v6e-4 JAX BF16 (B=2048)</dt><dd><b>${fmt(ep.v6e4TokS)} tok/s</b></dd>
        <dt>v6e-1 per-chip (B=512)</dt><dd>${fmt(ep.v6e1TokS)} tok/s</dd>
        <dt>Economics · Parity</dt><dd>401.7M tok/$ · KL ${ep.meanKl}</dd>
        <dt>A100 / L4 / Studio M5</dt><dd>24.1k / 6.4k / 6.1k tok/s</dd>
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
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Benchmarks (${benchFilter < 0 ? 'All 16' : 'Filtered'})</span><button type="button" class="inline-mini" data-trace-bf="-1">Reset</button></div>
      <div class="atlas-cart-list">
        ${fleetData.meta.benches
          .map(
            (b, i) =>
              `<button type="button" class="atlas-row-btn ${benchFilter === i ? 'active' : ''}" data-trace-bf="${i}"><span>${esc(b.name)}</span><span class="mono">${b.pct == null ? '250 rubric' : b.pct.toFixed(1) + '%'} · ${b.n}</span></button>`,
          )
          .join('')}
      </div>
    </div>
    <div class="ins-block">
      <div class="ins-line"><span class="eyebrow">Open repos</span><span class="note">Public</span></div>
      ${repoButtonsHtml([ATLAS_REPOS.lfm3Mlx, ATLAS_REPOS.z0int, ATLAS_REPOS.soundAtlas, ATLAS_REPOS.atlas])}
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
