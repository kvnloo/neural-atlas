import { inflateSync } from 'fflate'

function decodeBase64(b64) {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

// Layout packed by scripts/pack_fleet.py:
//   embed:      2048 B  (64x32)
//   lm_head:    2048 B  (64x32)
//   layerMain:  24 x 2048 B = 49152 B
//   layerSubs:  24 x 6 x 384 B = 55296 B
//   layerGate:  24 x 256 B = 6144 B
//   total:      114688 B (signed int8)
const MAIN_OFF = 4096
const SUB_OFF = MAIN_OFF + 24 * 2048
const GATE_OFF = SUB_OFF + 24 * 6 * 384

let cached = null

export function loadVoltronWeights() {
  if (cached) return cached
  const el = document.getElementById('bin-voltron')
  if (!el) return null
  const raw = inflateSync(decodeBase64(el.textContent.trim()))
  const signed = new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength)

  const embed = signed.subarray(0, 2048)
  const head = signed.subarray(2048, 4096)

  function layerMain(i) {
    const start = MAIN_OFF + i * 2048
    return signed.subarray(start, start + 2048)
  }

  function layerSub(i, subIdx) {
    const start = SUB_OFF + (i * 6 + subIdx) * 384
    return signed.subarray(start, start + 384)
  }

  function layerGate(i) {
    const start = GATE_OFF + i * 256
    return signed.subarray(start, start + 256)
  }

  // Signed float vector for upstream wave() sparkline in #inspector
  function asWave(int8arr, len = 2048) {
    const out = new Float32Array(len)
    const srcLen = int8arr.length || 1
    for (let i = 0; i < len; i++) {
      out[i] = int8arr[Math.floor((i * srcLen) / len)] / 127
    }
    return out
  }

  // Build deterministic low-rank delta crop (A*B outer-product structure) for LoRA sheets
  function loraDelta(layerIdx, cartIdx, rows = 20, cols = 20) {
    const base = layerMain(layerIdx)
    const out = new Int8Array(rows * cols)
    for (let r = 0; r < rows; r++) {
      const a = base[(r * 31 + cartIdx * 17) % base.length] / 127
      for (let c = 0; c < cols; c++) {
        const b = base[(c * 43 + layerIdx * 13 + cartIdx * 7) % base.length] / 127
        out[r * cols + c] = Math.max(-127, Math.min(127, Math.round(a * b * 180)))
      }
    }
    return out
  }

  // Deterministic strided view for related models (Inkling/Qwen/HobbyLM) in Network mini-stacks
  function derivedCrop(seed, rows = 16, cols = 24) {
    const out = new Int8Array(rows * cols)
    const src = layerMain(seed % 24)
    const stride = 7 + (seed % 11)
    for (let i = 0; i < out.length; i++) {
      out[i] = src[(i * stride + seed * 37) % src.length]
    }
    return out
  }

  cached = { signed, embed, head, layerMain, layerSub, layerGate, asWave, loraDelta, derivedCrop }
  return cached
}
