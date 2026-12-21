// Scale lens for the SLM Network: every model becomes a procedural planet whose
// radius is logarithmic in parameter count, lined up smallest -> largest like a
// solar-system size chart. Open-weight planets come from the network graph's
// own placements; the three closed-weight giants are honest order-of-magnitude
// references only (no internals, no benchmarks).

export const CLOSED_STAMP = 'ESTIMATED · CLOSED-WEIGHT REFERENCE'

// Kinds index the planet shader: 0 rocky, 1 terrestrial, 2 ice giant, 3 gas giant, 4 solar.
export const CLOSED_GIANTS = [
  {
    id: 'closed:gpt',
    name: 'GPT-6.3 Astra',
    org: 'OpenAI · ChatGPT',
    lo: 1e12,
    hi: 1e13,
    kind: 3,
    colA: '#f2b878',
    colB: '#9c5a2e',
  },
  {
    id: 'closed:opus',
    name: 'Claude Opus 5.5',
    org: 'Anthropic',
    lo: 1e12,
    hi: 1e13,
    kind: 4,
    colA: '#ffd39a',
    colB: '#d9733a',
  },
  {
    id: 'closed:gemini',
    name: 'Gemini 4 Neon',
    org: 'Google',
    lo: 1e12,
    hi: 1e13,
    kind: 2,
    colA: '#8fd0ff',
    colB: '#3b55c9',
  },
]

export function parseParams(tag) {
  const m = /^([\d.]+)\s*([KMBT])?/i.exec(String(tag || '').trim())
  if (!m) return null
  const mult = { K: 1e3, M: 1e6, B: 1e9, T: 1e12 }[(m[2] || '').toUpperCase()] || 1
  return parseFloat(m[1]) * mult
}

export function formatParams(p) {
  if (p >= 1e12) return `${+(p / 1e12).toFixed(1)}T`
  if (p >= 1e9) return `${+(p / 1e9).toFixed(p < 1e10 ? 2 : 1)}B`
  if (p >= 1e6) return `${Math.round(p / 1e6)}M`
  return `${Math.round(p / 1e3)}K`
}

export function kindFor(params) {
  if (params < 3e8) return 0
  if (params < 2.5e9) return 0
  if (params < 1.5e10) return 1
  return 2
}

// Log radius: each decade of parameters multiplies the radius by 1.5.
export function relRadius(params) {
  return Math.pow(1.5, Math.log10(Math.max(1e5, params)) - 5.85)
}

function hashSeed(id) {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

// Open placements: [{id, name, tag, colA, colB, ghost}] from makeSLMNetworkGraph.
export function planetList(openPlacements = []) {
  const open = openPlacements
    .map(pl => {
      const params = parseParams(pl.tag)
      if (!params) return null
      return {
        id: pl.id,
        name: pl.name,
        tag: pl.tag,
        params,
        kind: kindFor(params),
        colA: pl.colA,
        colB: pl.colB,
        open: true,
        ghost: !!pl.ghost,
      }
    })
    .filter(Boolean)
  const closed = CLOSED_GIANTS.map(g => {
    const params = Math.sqrt(g.lo * g.hi)
    return { ...g, params, tag: `~${formatParams(g.lo)}–${formatParams(g.hi)} est.`, open: false }
  })
  return [...open.sort((a, b) => a.params - b.params || a.id.localeCompare(b.id)), ...closed].map(p => ({
    ...p,
    rel: relRadius(p.params),
    seed: hashSeed(p.id),
  }))
}

// Pack the ordered planets into 1-4 centered rows inside a pixel box, choosing
// the row count that gives the largest scale. Returns {x, y, r} per planet.
// Each planet occupies max(diameter + gap, minSlot) pixels so tiny worlds keep
// room for their labels; the scale s is solved per row by bisection.
const slotW = (p, s, gapK, minSlot) => Math.max(2 * p.rel * s + gapK * s, minSlot)
function rowScale(g, w, gapK, minSlot) {
  if (g.length * minSlot > w) return 0
  let lo = 0,
    hi = 1e5
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2
    if (g.reduce((a, p) => a + slotW(p, mid, gapK, minSlot), 0) <= w) lo = mid
    else hi = mid
  }
  return lo
}
export function layoutPlanets(planets, box, { labelH = 30, gapK = 0.34, minSlot = 0 } = {}) {
  const n = planets.length
  let best = null
  for (let rows = 1; rows <= 4; rows++) {
    const per = Math.ceil(n / rows)
    const groups = []
    for (let i = 0; i < n; i += per) groups.push(planets.slice(i, i + per))
    let s = Infinity
    for (const g of groups) s = Math.min(s, rowScale(g, box.w, gapK, minSlot))
    const heights = groups.map(g => 2 * Math.max(...g.map(p => p.rel)))
    const sumH = heights.reduce((a, b) => a + b, 0)
    s = Math.min(s, (box.h - labelH * groups.length) / sumH)
    if (!best || s > best.s * 1.04) best = { s, groups, heights }
  }
  const { s, groups, heights } = best
  const out = new Map()
  const total = heights.reduce((a, h) => a + h * s + labelH, 0)
  let y = box.y + (box.h - total) / 2
  groups.forEach((g, gi) => {
    const rowH = heights[gi] * s
    const span = g.reduce((a, p) => a + slotW(p, s, gapK, minSlot), 0)
    let x = box.x + (box.w - span) / 2
    const cy = y + rowH / 2
    for (const p of g) {
      const r = p.rel * s
      const sw = slotW(p, s, gapK, minSlot)
      out.set(p.id, { x: x + sw / 2, y: cy, r, row: gi, labelY: y + rowH + 4, slot: sw })
      x += sw
    }
    y += rowH + labelH
  })
  return out
}
