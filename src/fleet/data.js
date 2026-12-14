import { inflateSync } from 'fflate'

let cached = null

export function decodeFleetBinary(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const stride = 12
  const count = bytes.byteLength / stride
  const bench = new Uint8Array(count)
  const slice = new Uint8Array(count)
  const outcome = new Uint8Array(count)
  const flags = new Uint8Array(count)
  const tokens = new Uint32Array(count)
  const initT = new Float32Array(count)
  const finalT = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const o = i * stride
    bench[i] = view.getUint8(o)
    slice[i] = view.getUint8(o + 1)
    outcome[i] = view.getUint8(o + 2)
    flags[i] = view.getUint8(o + 3)
    tokens[i] = view.getUint32(o + 4, true)
    initT[i] = view.getUint16(o + 8, true) / 10
    finalT[i] = view.getUint16(o + 10, true) / 10
  }
  return { count, bench, slice, outcome, flags, tokens, initT, finalT }
}

export function decodeBase64Deflate(b64) {
  const bin = atob(b64.trim())
  const raw = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i)
  return inflateSync(raw)
}

export function loadFleetData() {
  if (cached) return cached
  const metaEl = document.getElementById('fleet-meta')
  const binEl = document.getElementById('bin-fleet')
  if (!metaEl || !binEl) throw new Error('Fleet bundle elements missing')
  const meta = JSON.parse(metaEl.textContent)
  const items = decodeFleetBinary(decodeBase64Deflate(binEl.textContent))
  const sectors = buildSectorLayout(meta.benches)
  cached = { meta, items, sectors }
  return cached
}

export function buildSectorLayout(benches) {
  // Separate sqrt-weighted stationary sectors for Core (suite 0) and OE Medical (suite 1)
  const gutter = (1.5 * Math.PI) / 180
  const out = new Array(benches.length)
  for (const suite of [0, 1]) {
    const list = benches.map((b, i) => ({ b, i })).filter(x => x.b.suite === suite)
    const weights = list.map(x => Math.sqrt(Math.max(1, x.b.n)))
    const sumW = weights.reduce((a, c) => a + c, 0)
    const usable = Math.PI * 2 - list.length * gutter
    let cur = -Math.PI / 2
    list.forEach((x, idx) => {
      const span = (usable * weights[idx]) / sumW
      out[x.i] = {
        index: x.i,
        suite,
        start: cur,
        end: cur + span,
        mid: cur + span * 0.5,
        span,
        bench: x.b,
      }
      cur += span + gutter
    })
  }
  return out
}

export function reconcileFleet(meta, items) {
  let coreItems = 0,
    oeItems = 0,
    coreTok = 0,
    oeTok = 0,
    coreSolves = 0,
    oeSolves = 0,
    mathRescues = 0,
    mathFails = 0,
    oeRescues = 0,
    oeFails = 0,
    rubric = 0
  for (let i = 0; i < items.count; i++) {
    const suite = items.flags[i] & 1
    const out = items.outcome[i]
    const nt = items.tokens[i]
    if (suite === 0) {
      coreItems++
      coreTok += nt
      if (out === 1 || out === 2) coreSolves++
      if (out === 2) mathRescues++
      if (out === 3) mathFails++
    } else {
      oeItems++
      oeTok += nt
      if (out === 1 || out === 2) oeSolves++
      if (out === 2) oeRescues++
      if (out === 3) oeFails++
      if (out === 4) rubric++
    }
  }
  return {
    totalItems: coreItems + oeItems,
    coreItems,
    oeItems,
    itemTokensCore: coreTok,
    itemTokensOe: oeTok,
    itemTokensTotal: coreTok + oeTok,
    closureTokensTotal: meta.accounting.closureTokensCore + meta.accounting.closureTokensOe,
    grandTotalTokens: coreTok + oeTok + meta.accounting.closureTokensCore + meta.accounting.closureTokensOe,
    coreSolves,
    oeSolves,
    mathRescues,
    mathFails,
    oeRescues,
    oeFails,
    rubric,
  }
}

export const OUTCOME_META = [
  { key: 'miss', label: 'Strict miss', color: '#71859E' },
  { key: 'solve', label: 'Strict solve', color: '#D8FAFF' },
  { key: 'rescue', label: 'Closure rescue', color: '#FFD580' },
  { key: 'closure_fail', label: 'Closure miss', color: '#BD8660' },
  { key: 'rubric', label: 'Rubric-graded', color: '#B7A5EC' },
]
