// Interactive Kardashev & Economic Pareto Frontier — REAL same-benchmark curves only.
// Pure ES module (no DOM) so every benchmark, non-dominated hull, IPW/Joule derivation,
// and inline SVG chart is directly unit-tested in Node.
// Honesty rules:
//   - NEVER mix incompatible benchmarks on the same Y-axis. Switch cleanly between:
//       1. GPQA Diamond (%, 198-item PhD science)
//       2. LiveCodeBench (%, hidden-test competitive coding)
//       3. AA Intelligence Index v5 (Artificial Analysis public index)
//   - X-axis tracks physical & economic efficiency (Kardashev scale):
//       cost  -> $/1M output tokens (Epoch AI 5-10x/yr price deflation)
//       joule -> Joules per 1k output tokens & Intelligence per Watt (IPW, Stanford Hazy Research / Joule Index)
//       ram   -> Active footprint in GB RAM
//   - Every point names its exact split, harness, power/cost basis, and provenance tag.

const escHtml = v =>
  String(v ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )

export const PARETO_BENCHMARKS = Object.freeze([
  Object.freeze({
    id: 'gpqa',
    label: 'GPQA Diamond',
    unit: '%',
    yDomain: [55, 100],
    yTicks: [60, 75, 90],
    blurb: 'Same 198-item PhD science benchmark from 1.5 GB Voltron to closed frontier giants.',
  }),
  Object.freeze({
    id: 'lcb',
    label: 'LiveCodeBench',
    unit: '%',
    yDomain: [40, 102],
    yTicks: [50, 75, 100],
    blurb: 'Hidden-test competitive coding comparing solo SLMs, Synergy cascades & GPT-6.3 Astra.',
  }),
  Object.freeze({
    id: 'aa',
    label: 'AA Index v5',
    unit: '',
    yDomain: [50, 70],
    yTicks: [55, 60, 65],
    blurb: 'Artificial Analysis Intelligence Index v5.0 (frontier text) · Fish S2S voice sits on the rail.',
  }),
])

export const PARETO_AXES = Object.freeze([
  Object.freeze({
    id: 'cost',
    label: 'Per $',
    xKey: 'usdPerMOut',
    xLabel: '$ per 1M output tokens (log)',
    xHint: 'left = cheaper',
    domain: [-3, 2], // log10: $0.001 → $100
  }),
  Object.freeze({
    id: 'joule',
    label: 'Per Joule · IPW',
    xKey: 'joulesPer1k',
    xLabel: 'Joules per 1k output tokens (log · Kardashev IPW)',
    xHint: 'left = higher tok/J & IPW',
    domain: [0, 4], // log10: 1 J → 10,000 J
  }),
  Object.freeze({
    id: 'ram',
    label: 'Per GB',
    xKey: 'ramGb',
    xLabel: 'Active footprint, GB RAM (log)',
    xHint: 'left = smaller',
    domain: [-1, 3.3], // log10: 0.1 GB → 2 TB
  }),
])

export const PARETO_Y_DOMAIN = Object.freeze([55, 100])

export const PARETO_PROVENANCE = Object.freeze({
  measured: { label: 'measured', tone: 'verified' },
  independent: { label: 'independent', tone: 'verified' },
  'self-reported': { label: 'self-reported', tone: 'schematic' },
  'public-api': { label: 'public API', tone: 'schematic' },
  estimated: { label: 'estimated', tone: 'estimate' },
})

const CLUSTER = 'EST. CLUSTER TDP'
const CLOSED = 'EST. CLOSED-WEIGHT'

export const PARETO_POINTS = Object.freeze(
  [
    {
      id: 'voltron',
      netId: 'voltron-1.3',
      label: 'Voltron-1.3-mini · v6e-4 Spot',
      short: 'Voltron TPU',
      usdPerMOut: 0.0025,
      joulesPer1k: 3.7,
      watts: 800,
      ramGb: 1.5,
      scores: { gpqa: 61.1, lcb: 50.9, aa: null },
      suites: {
        gpqa: 'GPQA Diamond 61.1% (121/198, Vote@32 exact BF16)',
        lcb: 'LiveCodeBench test6 50.9% (89/175, Wave 5 locked)',
      },
      harness: 'Spot TPU v6e-4 BF16 (216,014 tok/s engine peak · 401.7M tok/$)',
      basis: {
        cost: '401.7M tok/$ on Spot v6e-4 → $0.0025 / 1M tok',
        joule: '~800 W / 216,014 tok/s ≈ 3.7 J/1k tok (270 tok/J batched, TDP-derived)',
        ram: '1.50 GB Q4+Q3w2 local / 3.98 GB BF16',
      },
      provenance: 'measured',
      bt: 'voltron-shared-lora-c2c',
      color: '#46f5de',
    },
    {
      id: 'voltron-local',
      netId: 'voltron-1.3',
      label: 'Voltron-1.3 Q4 · Apple M5 Local',
      short: 'Voltron M5',
      usdPerMOut: 0.006,
      joulesPer1k: 110,
      watts: 35,
      ramGb: 1.5,
      scores: { gpqa: 61.1, lcb: 34.9, aa: null },
      suites: {
        gpqa: 'GPQA Diamond 61.1% ref · 1.75 pts/W local IPW',
        lcb: 'LiveCodeBench test6 34.9% (61/175 canonical single-pass)',
      },
      harness: 'Single-stream Apple Silicon M5 MLX (317.7 tok/s · ~35 W SoC)',
      basis: {
        cost: 'Amortized electricity + local M5 → $0.006 / 1M tok',
        joule: '~35 W / 317.7 tok/s ≈ 110 J/1k tok (9.1 tok/J · IPW 1.75 pts/W)',
        ram: '1.50 GB Q4+Q3w2 resident',
      },
      provenance: 'measured',
      bt: 'voltron-shared-lora-c2c',
      color: '#46f5de',
    },
    {
      id: 'synergy-zaya',
      netId: 'zaya',
      label: 'Synergy · ZAYA1.5 × Voltron Spec2Exec',
      short: 'ZAYA×Voltron',
      usdPerMOut: 0.55,
      joulesPer1k: 140,
      watts: 400,
      ramGb: 6.7,
      scores: { gpqa: 62.63, lcb: 47.1, aa: null },
      suites: {
        gpqa: 'GPQA Diamond 62.63% (+13.1 pp over 49.5% base, 0 regressions)',
        lcb: 'LiveCodeBench Hard 47.1% (12k4k calm-close)',
      },
      harness: 'Synergy Wave 1 Track B v2 (n=535 · McNemar p=2.17e-19 · split-GPU TiDAR)',
      basis: {
        cost: 'Spot A100 split-GPU TiDAR ($0.553/1M gen · −12.7% $/correct)',
        joule: '~400 W / 2,080 tok/s ≈ 192 J/1k tok (~140 J/1k effective with Spec2Exec)',
        ram: '5.2 GB ZAYA + 1.5 GB Voltron sidecar',
      },
      provenance: 'measured',
      bt: null,
      hash: '#synergy',
      color: '#ff7aa8',
    },
    {
      id: 'synergy-l3a',
      netId: 'voltron-1.3',
      label: 'Data Center of Geniuses · Synergy L3a',
      short: 'Synergy L3a',
      usdPerMOut: 0.22,
      joulesPer1k: 260,
      watts: 85,
      ramGb: 1.5,
      scores: { gpqa: null, lcb: 87.5, aa: null },
      suites: {
        lcb: 'LiveCodeBench Hard 87.5% (21/24) · $0.00605/solved (−3.1% vs Frontier)',
      },
      harness:
        'LiveCodeBench Hard (n=24 hidden-test): Voltron B=8 + DiffProbe → <600-tok GPT-6.3 Astra (18/18 escalated solved)',
      basis: {
        cost: '$0.00605/solved blended (25% fewer Frontier calls · −39.8% prompt tok)',
        joule: 'Blended ~260 J/1k tok across local Voltron + <600-tok residual calls',
        ram: '1.50 GB local edge + cloud residual cascade',
      },
      provenance: 'measured',
      bt: null,
      hash: '#synergy',
      color: '#ffd580',
    },
    {
      id: 'synergy-l3c',
      netId: 'qwen3.8-27b',
      label: 'Data Center of Geniuses · Synergy L3c',
      short: 'Synergy L3c',
      usdPerMOut: 0.9,
      joulesPer1k: 520,
      watts: 220,
      ramGb: 16.0,
      scores: { gpqa: null, lcb: 94.44, aa: null },
      suites: {
        lcb: 'LiveCodeBench Hard 94.44% (17/18) · −38.9% Frontier calls',
      },
      harness: '3-Tier cascade: Voltron + DiffProbe → Qwen3.8-27B → GPT-6.3 Astra residual',
      basis: {
        cost: 'Blended 3-tier Spot + residual (−32.4% total Frontier tokens)',
        joule: 'Blended ~520 J/1k tok across 3 tiers',
        ram: '16.0 GB Qwen3.8-27B Q4 + 1.5 GB Voltron',
      },
      provenance: 'measured',
      bt: null,
      hash: '#synergy',
      color: '#ffd580',
    },
    {
      id: 'qwen3.8-27b',
      netId: 'qwen3.8-27b',
      label: 'Qwen3.5/3.8 · Local MLX Ref',
      short: 'Qwen3.5/3.8',
      usdPerMOut: 0.06,
      joulesPer1k: 280,
      watts: 45,
      ramGb: 16.0,
      scores: { gpqa: 81.7, lcb: 55.6, aa: null },
      suites: {
        gpqa: 'GPQA Diamond 81.7% (Qwen3.5-9B public card)',
        lcb: 'LiveCodeBench Hard 55.6% (10/18 Qwen3.8-27B 16K measured)',
      },
      harness: 'Public Qwen3.5 card (GPQA) + measured Qwen3.8-27B LCB Hard sandbox',
      basis: {
        cost: 'Local Q4 MLX → $0.06 / 1M tok',
        joule: '~45 W local Apple Silicon estimate (~280 J/1k tok)',
        ram: '~16.0 GB 4-bit MLX',
      },
      provenance: 'independent',
      bt: 'qwen38-dspark-unsloth',
      color: '#a38bff',
    },
    {
      id: 'inkling-gsq',
      netId: 'inkling-2',
      label: 'Inkling-2-Mini · GSQ-RCO IQ3_S',
      short: 'Inkling GSQ',
      usdPerMOut: 0.08,
      joulesPer1k: 490,
      watts: 45,
      ramGb: 11.43,
      scores: { gpqa: 86.2, lcb: 79.05, aa: null },
      suites: {
        gpqa: 'GPQA Diamond 86.20% (99.2% of BF16 base at 3.50 bpw)',
        lcb: 'LiveCodeBench v6 79.05% (vs 79.62% BF16 base)',
      },
      harness: 'ISTA-DASLab GSQ-RCO IQ3_S HF card (BF16 embeddings off VRAM)',
      basis: {
        cost: 'Amortized local → $0.08 / 1M tok',
        joule: '~45 W local Apple Silicon (~490 J/1k tok · IPW 1.92 pts/W)',
        ram: '11.43 GB at 3.50 bpw',
      },
      provenance: 'self-reported',
      bt: 'inkling-gsq-rco',
      color: '#74b9ff',
    },
    {
      id: 'inkling-halo',
      netId: 'inkling-2',
      label: 'Inkling-2-Mini · Base / Halo B200',
      short: 'Inkling Base',
      usdPerMOut: 0.14,
      joulesPer1k: 23.8,
      watts: 1000,
      ramGb: 18.89,
      scores: { gpqa: 86.87, lcb: 79.62, aa: null },
      suites: {
        gpqa: 'GPQA Diamond 86.87% (official Inkling-2-Mini card)',
        lcb: 'LiveCodeBench v6 79.62% (official Inkling-2-Mini card)',
      },
      harness: 'Official Inkling-2-Mini card + @cynoder 42.1k tok/s B200 Halo throughput',
      basis: {
        cost: 'Batched B200 spot → ~$0.14 / 1M tok',
        joule: '~1000 W / 42.1k tok/s ≈ 23.8 J/1k tok (42.1 tok/J batched)',
        ram: '18.89 GB BF16/NVFP4 weights',
      },
      provenance: 'self-reported',
      bt: 'inkling-halo-cynoder',
      color: '#74b9ff',
    },
    {
      id: 'realtime1-mini',
      netId: 'realtime1-mini',
      label: 'Fish Realtime-1 Mini · MLX 4-bit (@pratikg)',
      short: 'Fish RT-1 Voice',
      usdPerMOut: 0.02,
      joulesPer1k: 427,
      watts: 45,
      ramGb: 22.1,
      scores: { gpqa: null, lcb: null, aa: null },
      suites: {
        gpqa: 'Voice S2S model (AA S2S v2.1 = 84.9 · Big Bench Audio = 99.7 · not a GPQA text model)',
        lcb: 'Voice S2S model (AA S2S v2.1 = 84.9 · 153 ms TTFT · not a LiveCodeBench model)',
        aa: 'AA Speech-to-Speech v2.1 = 84.9 (#5 overall) · Big Bench Audio = 99.7 (#1)',
      },
      harness: 'Artificial Analysis S2S v2.1 + @pratikg 64GB M5 Pro MLX 4-bit (105.3 tok/s)',
      basis: {
        cost: 'Local M5 Pro ~$0.02 / 1M tok · hosted API ~$1.20 / conversation hr',
        joule: '~45 W / 105.3 tok/s ≈ 427 J/1k tok (2.34 tok/J · IPW 1.89 S2S/W)',
        ram: '22.1 GB MLX 4-bit peak (19.5 GB weights)',
      },
      provenance: 'independent',
      bt: 'fish-realtime1-mini-pratikg',
      color: '#ff8f6b',
    },
    {
      id: 'claude-opus-5.5',
      netId: 'claude-opus-5.5',
      label: 'Claude Opus 5.5',
      short: 'Claude Opus 5.5',
      usdPerMOut: 20,
      joulesPer1k: 2400,
      watts: null,
      ramGb: 720,
      scores: { gpqa: 90.4, lcb: null, aa: 59 },
      suites: {
        gpqa: 'GPQA Diamond 90.4% (90.2%–90.6% public evals)',
        lcb: 'LiveCodeBench not on identical hidden split',
        aa: 'Artificial Analysis Intelligence Index v5.0: ~59 (Max)',
      },
      harness: 'Public vendor & Artificial Analysis v5 evaluations ($4 in / $20 out per 1M)',
      basis: {
        cost: 'Public API $20.00 / 1M output tokens ($4.00 in)',
        joule: 'Datacenter envelope ~1,800–3,000 J/1k tok (TDP order-of-magnitude est.)',
        ram: 'Order-of-magnitude closed-weight scale ~720 GB',
      },
      provenance: 'public-api',
      closedWeight: true,
      stamps: { joule: CLUSTER, ram: CLOSED },
      color: '#e59f71',
    },
    {
      id: 'gemini-4-neon',
      netId: 'gemini-4-neon',
      label: 'Gemini 4 Neon',
      short: 'Gemini 4 Neon',
      usdPerMOut: 15,
      joulesPer1k: 1900,
      watts: null,
      ramGb: 1200,
      scores: { gpqa: 96.3, lcb: null, aa: 60 },
      suites: {
        gpqa: 'GPQA Diamond 96.3% (Nov 2026 release)',
        lcb: 'LiveCodeBench not on identical hidden split',
        aa: 'Artificial Analysis Intelligence Index v5.0: ~60 (Gemini 4 High)',
      },
      harness: 'Public vendor & Artificial Analysis v5 evaluations ($3 in / $15 out per 1M)',
      basis: {
        cost: 'Public API $15.00 / 1M output tokens ($3.00 in)',
        joule: 'Datacenter envelope ~1,500–2,600 J/1k tok (TDP order-of-magnitude est.)',
        ram: 'Order-of-magnitude closed-weight scale ~1,200 GB',
      },
      provenance: 'public-api',
      closedWeight: true,
      stamps: { joule: CLUSTER, ram: CLOSED },
      color: '#ffbe63',
    },
    {
      id: 'gpt-6.3-astra',
      netId: 'gpt-6.3-astra',
      label: 'ChatGPT · GPT-6.3 Astra',
      short: 'GPT-6.3 Astra',
      usdPerMOut: 40,
      joulesPer1k: 3600,
      watts: null,
      ramGb: 950,
      scores: { gpqa: 96.6, lcb: 100.0, aa: 64 },
      suites: {
        gpqa: 'GPQA Diamond 96.6% (no tools · Dec 11, 2026 release)',
        lcb: 'LiveCodeBench Hard 100.0% (24/24 measured direct frontier · $0.00624/solved)',
        aa: 'Artificial Analysis Intelligence Index v5.0: ~64 (Max · Vals Index 71.74%)',
      },
      harness: 'Public OpenAI / Vals / Artificial Analysis v5 + measured LCB Hard baseline ($8/$40 per 1M)',
      basis: {
        cost: 'Public API $40.00 / 1M output tokens ($8.00 in · $0.40 cached)',
        joule: 'Datacenter envelope ~2,500–4,500 J/1k tok (TDP order-of-magnitude est.)',
        ram: 'Order-of-magnitude closed-weight scale ~950 GB',
      },
      provenance: 'public-api',
      closedWeight: true,
      stamps: { joule: CLUSTER, ram: CLOSED },
      color: '#f6b756',
    },
  ].map(p => Object.freeze({ closedWeight: false, stamps: {}, ...p })),
)

export function paretoAxisById(id) {
  return PARETO_AXES.find(a => a.id === id) || PARETO_AXES[0]
}

export function paretoBenchById(id) {
  return PARETO_BENCHMARKS.find(b => b.id === id) || PARETO_BENCHMARKS[0]
}

export function paretoPointById(id) {
  return PARETO_POINTS.find(p => p.id === id) || PARETO_POINTS.find(p => p.netId === id) || null
}

const finitePos = v => typeof v === 'number' && Number.isFinite(v) && v > 0
const finite = v => typeof v === 'number' && Number.isFinite(v)

/**
 * Upper-left non-dominated set: lower x is better, higher y is better.
 * Returns indices into `points`, sorted ascending by x. Points missing either value are skipped.
 * Ties: equal x keeps the higher y; exact duplicates keep the lowest index.
 */
export function computeParetoFrontier(points, xKey, yKey) {
  const cand = []
  ;(points || []).forEach((p, i) => {
    if (p && finitePos(p[xKey]) && finite(p[yKey])) cand.push(i)
  })
  cand.sort((a, b) => points[a][xKey] - points[b][xKey] || points[b][yKey] - points[a][yKey] || a - b)
  const out = []
  let best = -Infinity
  for (const i of cand) {
    if (points[i][yKey] > best) {
      out.push(i)
      best = points[i][yKey]
    }
  }
  return out
}

export function fmtUsd(v) {
  if (!finitePos(v)) return '—'
  if (v < 0.01) return `$${v.toFixed(4)}`
  if (v < 1) return `$${v.toFixed(2)}`
  return `$${v % 1 === 0 ? v.toFixed(0) : v.toFixed(2)}`
}

export function fmtJoule(v) {
  if (!finitePos(v)) return '—'
  return v >= 100 ? `${Math.round(v).toLocaleString('en-US')} J` : `${v.toFixed(1)} J`
}

export function fmtTokPerJ(v) {
  if (!finitePos(v)) return '—'
  const t = 1000 / v
  return t >= 10 ? `${t.toFixed(0)} tok/J` : `${t.toFixed(2)} tok/J`
}

export function fmtIpw(score, watts) {
  if (!finitePos(score) || !finitePos(watts)) return '—'
  const r = score / watts
  return r >= 1 ? `${r.toFixed(2)} pts/W` : `${r.toFixed(3)} pts/W`
}

export function fmtGb(v) {
  if (!finitePos(v)) return '—'
  if (v < 0.1) return `${Math.round(v * 1000)} MB`
  if (v >= 100) return `${Math.round(v).toLocaleString('en-US')} GB`
  return `${v.toFixed(2)} GB`
}

function tickLabel(axisId, exp) {
  const v = 10 ** exp
  if (axisId === 'cost') return v >= 1 ? `$${v}` : `$${Number(v.toPrecision(1))}`
  if (axisId === 'joule') return v >= 1000 ? `${v / 1000}k J` : `${v} J`
  if (v >= 1000) return `${v / 1000} TB`
  if (v >= 1) return `${v} GB`
  return `${Math.round(v * 1000)} MB`
}

const VB_W = 560
const VB_H = 220
const PLOT = Object.freeze({ l: 14, r: 546, t: 10, b: 150 })
const RAIL_Y = 192

function diamondPath(cx, cy, r) {
  return `M${cx.toFixed(1)} ${(cy - r).toFixed(1)}L${(cx + r).toFixed(1)} ${cy.toFixed(1)}L${cx.toFixed(1)} ${(cy + r).toFixed(1)}L${(cx - r).toFixed(1)} ${cy.toFixed(1)}Z`
}

export function paretoLayout(axisId = 'cost', benchId = 'gpqa') {
  const axis = paretoAxisById(axisId)
  const bench = paretoBenchById(benchId)
  const [d0, d1] = axis.domain
  const [y0, y1] = bench.yDomain
  const sx = v => PLOT.l + ((Math.log10(v) - d0) / (d1 - d0)) * (PLOT.r - PLOT.l)
  const sy = v => PLOT.b - ((Math.min(y1, Math.max(y0, v)) - y0) / (y1 - y0)) * (PLOT.b - PLOT.t)
  const onAxis = PARETO_POINTS.filter(p => finitePos(p[axis.xKey]))
  const scored = onAxis
    .map(p => ({ ...p, yScore: p.scores?.[bench.id] ?? null }))
    .filter(p => finite(p.yScore))
  const unscored = onAxis
    .map(p => ({ ...p, yScore: p.scores?.[bench.id] ?? null }))
    .filter(p => !finite(p.yScore))
  const frontierIdx = computeParetoFrontier(scored, axis.xKey, 'yScore')
  const frontierIds = frontierIdx.map(i => scored[i].id)
  const place = p => ({
    point: p,
    x: Math.max(PLOT.l, Math.min(PLOT.r, sx(p[axis.xKey]))),
    y: finite(p.yScore) ? sy(p.yScore) : RAIL_Y,
    frontier: frontierIds.includes(p.id),
  })
  return { axis, bench, sx, sy, nodes: [...scored, ...unscored].map(place), frontierIds }
}

function readoutHtml(p, axis, bench) {
  if (!p) return ''
  const prov = PARETO_PROVENANCE[p.provenance] || PARETO_PROVENANCE['self-reported']
  const stamp = p.stamps?.[axis.id] || (p.closedWeight ? 'CLOSED-WEIGHT · ESTIMATED SCALE' : '')
  const basis = p.basis?.[axis.id] || 'Not reported for this axis'
  const score = p.scores?.[bench.id]
  const suiteText = p.suites?.[bench.id] || `No ${bench.label} score on this split`
  const cell = (k, v) => `<span class="pareto-kv"><small>${escHtml(k)}</small><b>${escHtml(v)}</b></span>`
  return `<div class="pareto-readout" aria-live="polite">
      <div class="pareto-readout-head">
        <b class="pareto-readout-name">${escHtml(p.label)}</b>
        <span class="deck-prov pareto-prov is-${escHtml(prov.tone)}">${escHtml(prov.label)}</span>
        ${stamp ? `<span class="pareto-stamp">${escHtml(stamp)}</span>` : ''}
      </div>
      <div class="pareto-kvs">
        ${cell(bench.label, finite(score) ? `${score}${bench.unit}` : 'rail')}
        ${cell('$/1M out', fmtUsd(p.usdPerMOut))}
        ${cell('J/1k tok', fmtJoule(p.joulesPer1k))}
        ${cell('IPW / tok·J', p.watts && finite(score) ? fmtIpw(score, p.watts) : fmtTokPerJ(p.joulesPer1k))}
      </div>
      <p class="pareto-suite"><span>${escHtml(suiteText)}</span></p>
      <p class="pareto-basis">${escHtml(basis)} · ${escHtml(p.harness)}</p>
      ${
        p.bt
          ? `<button type="button" class="atlas-chip pareto-bt-btn" data-pareto-bt="${escHtml(p.bt)}">Open record ↗</button>`
          : p.hash
            ? `<button type="button" class="atlas-chip pareto-bt-btn" data-open-hash="${escHtml(p.hash)}">Explore cascade ↗</button>`
            : ''
      }
    </div>`
}

export function renderParetoChartHtml({
  axisId = 'cost',
  benchId = 'gpqa',
  selectedModelId = null,
  ramTierGb = null,
} = {}) {
  const { axis, bench, sx, sy, nodes, frontierIds } = paretoLayout(axisId, benchId)
  const selPoint =
    (selectedModelId &&
      (nodes.find(n => n.point.id === selectedModelId) || nodes.find(n => n.point.netId === selectedModelId))
        ?.point) ||
    nodes.find(n => n.frontier)?.point ||
    nodes[0]?.point ||
    null

  const [d0, d1] = axis.domain
  const ticks = []
  for (let e = Math.ceil(d0); e <= Math.floor(d1); e++) ticks.push(e)
  const grid = ticks
    .map(e => {
      const x = sx(10 ** e).toFixed(1)
      return `<line class="pareto-grid" x1="${x}" y1="${PLOT.t}" x2="${x}" y2="${PLOT.b}"/>`
    })
    .join('')
  const yGrid = bench.yTicks
    .map(v => {
      const y = sy(v).toFixed(1)
      return `<line class="pareto-grid is-y" x1="${PLOT.l}" y1="${y}" x2="${PLOT.r}" y2="${y}"/>`
    })
    .join('')

  const fNodes = frontierIds.map(id => nodes.find(n => n.point.id === id))
  let step = ''
  if (fNodes.length) {
    step = `M${fNodes[0].x.toFixed(1)} ${PLOT.b}L${fNodes[0].x.toFixed(1)} ${fNodes[0].y.toFixed(1)}`
    for (let i = 1; i < fNodes.length; i++) {
      step += `L${fNodes[i].x.toFixed(1)} ${fNodes[i - 1].y.toFixed(1)}L${fNodes[i].x.toFixed(1)} ${fNodes[i].y.toFixed(1)}`
    }
    step += `L${PLOT.r} ${fNodes[fNodes.length - 1].y.toFixed(1)}`
  }

  const nodeSvg = nodes
    .map(n => {
      const p = n.point
      const sel = selPoint && p.id === selPoint.id
      const fits = ramTierGb == null || !finitePos(p.ramGb) || p.ramGb <= ramTierGb
      const cls = [
        'pareto-node',
        n.frontier ? 'is-frontier' : '',
        sel ? 'is-selected' : '',
        fits ? '' : 'is-dim',
      ]
        .filter(Boolean)
        .join(' ')
      const shape = n.frontier
        ? `<path class="pareto-mark" d="${diamondPath(n.x, n.y, 7)}"/>`
        : finite(p.yScore)
          ? `<circle class="pareto-mark" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="5"/>`
          : `<circle class="pareto-mark is-hollow" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="5"/>`
      const ring = sel
        ? `<circle class="pareto-ring" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="11"/>`
        : ''
      const aria = `${p.label} (${bench.label}${finite(p.yScore) ? ` ${p.yScore}${bench.unit}` : ' unscored'})${n.frontier ? ' · frontier' : ''}`
      return `<g class="${cls}" role="button" tabindex="0" aria-pressed="${sel ? 'true' : 'false'}" aria-label="${escHtml(aria)}" data-pareto-model="${escHtml(p.id)}" data-pareto-net="${escHtml(p.netId)}"${p.bt ? ` data-pareto-bt="${escHtml(p.bt)}"` : ''} style="--pc:${escHtml(p.color || '#46f5de')}"><title>${escHtml(aria)}</title><circle class="pareto-hit" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="14"/>${ring}${shape}</g>`
    })
    .join('')

  const pct = (v, total) => `${((v / total) * 100).toFixed(2)}%`
  const xTickHtml = ticks
    .map((e, i) => {
      const edge =
        i === 0 ? ' is-first' : i === ticks.length - 1 && sx(10 ** e) > PLOT.r - 30 ? ' is-last' : ''
      return `<span class="pareto-tick${edge}" style="left:${pct(sx(10 ** e), VB_W)};top:${pct(PLOT.b + 3, VB_H)}">${escHtml(tickLabel(axis.id, e))}</span>`
    })
    .join('')
  const yTickHtml = bench.yTicks
    .map(
      v =>
        `<span class="pareto-ytick" style="left:${pct(PLOT.l + 4, VB_W)};top:${pct(sy(v), VB_H)}">${v}${bench.unit}</span>`,
    )
    .join('')
  const selNode = selPoint && nodes.find(n => n.point.id === selPoint.id)
  const selLabel = selNode
    ? `<span class="pareto-sel-label${selNode.x > VB_W * 0.62 ? ' is-left' : ''}" style="left:${pct(selNode.x, VB_W)};top:${pct(selNode.y, VB_H)}">${escHtml(selNode.point.short || selNode.point.label)}</span>`
    : ''

  const benchPills = PARETO_BENCHMARKS.map(
    b =>
      `<button type="button" class="pareto-pill pareto-bench-pill ${b.id === bench.id ? 'active' : ''}" data-pareto-bench="${b.id}" aria-pressed="${b.id === bench.id ? 'true' : 'false'}">${escHtml(b.label)}</button>`,
  ).join('')
  const axisPills = PARETO_AXES.map(
    a =>
      `<button type="button" class="pareto-pill ${a.id === axis.id ? 'active' : ''}" data-pareto-axis="${a.id}" aria-pressed="${a.id === axis.id ? 'true' : 'false'}">${escHtml(a.label)}</button>`,
  ).join('')

  return `<div class="pareto-card-body" data-pareto-axis-active="${axis.id}" data-pareto-bench-active="${bench.id}">
      <div class="pareto-head">
        <div class="pareto-pills" role="group" aria-label="Real benchmark">${benchPills}</div>
        <div class="pareto-pills" role="group" aria-label="Kardashev efficiency axis">${axisPills}</div>
      </div>
      <p class="pareto-honesty">${escHtml(bench.blurb)} Tracked alongside Stanford IPW, The Joule Index &amp; Artificial Analysis.</p>
      <div class="pareto-chart">
        <svg class="pareto-svg" viewBox="0 0 ${VB_W} ${VB_H}" role="group" aria-label="${escHtml(`${bench.label} vs ${axis.xLabel} Pareto frontier`)}">
          <rect class="pareto-plot" x="${PLOT.l}" y="${PLOT.t}" width="${PLOT.r - PLOT.l}" height="${PLOT.b - PLOT.t}" rx="6"/>
          ${grid}
          ${yGrid}
          <line class="pareto-rail" x1="${PLOT.l}" y1="${RAIL_Y}" x2="${PLOT.r}" y2="${RAIL_Y}"/>
          ${step ? `<path class="pareto-step-glow" d="${step}"/><path class="pareto-step" d="${step}"/>` : ''}
          ${nodeSvg}
        </svg>
        <div class="pareto-overlay" aria-hidden="true">${xTickHtml}${yTickHtml}${selLabel}</div>
      </div>
      <div class="pareto-legend">
        <span><b class="pareto-key is-frontier">◆</b> frontier · <b class="pareto-key">●</b> ${escHtml(bench.label)} · <b class="pareto-key">○</b> other modality/split</span>
        <span>${escHtml(`${axis.xLabel} · ${axis.xHint}`)}</span>
      </div>
      ${readoutHtml(selPoint, axis, bench)}
    </div>`
}
