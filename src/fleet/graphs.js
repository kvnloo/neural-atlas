import * as THREE from 'three'
import { palette, rgb } from '../network.js'
import { short, two, num } from '../model.js'
import { fitScale as baseFitScale, mix } from '../unfold.js'
import { OUTCOME_META } from './data.js'
import { allNetworkModels } from './catalog.js'

const { mint, cyan, blue, indigo, violet, pink, gold, amber } = palette

function blend(a, b, f) {
  const A = rgb(a),
    B = rgb(b)
  return (
    '#' +
    A.map((n, i) =>
      Math.round(255 * (n + f * (B[i] - n)))
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  )
}

function randomSeed(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function makeBuilder(seed = 4219) {
  const rand = randomSeed(seed)
  const between = (a, b) => a + (b - a) * rand()
  const plates = [],
    cables = [],
    labels = [],
    dots = [],
    nodes = []

  function plate(id, x, y, z, h, d, color, opts = {}) {
    const p = { id, x, y, z, h, d, color, w: 0.055, cols: 20, rows: 36, opacity: 1, ...opts }
    plates.push(p)
    nodes.push(p)
    return p
  }
  function label(target, title, subtitle, side, opts = {}) {
    labels.push({ target, title, subtitle, side, color: opts.color || target.color, ...opts })
  }
  function bead(owner, p, color, radius, intensity = 1, id = null, side = 0) {
    dots.push({ owner, p, color, radius, intensity, id, side })
  }
  function endPoint(sheet, sign, fy, fz) {
    return [sheet.x + sign * sheet.w * 0.45, sheet.y + fy * sheet.h, sheet.z + fz * sheet.d]
  }
  function wire(source, target, a, b, c, d, from, to, alpha, speed, t0, t1, spark = true, overlay = false) {
    cables.push({
      source,
      target,
      a,
      b,
      c,
      d,
      from,
      to,
      alpha,
      speed,
      phase: rand(),
      t0,
      t1,
      spark,
      overlay,
    })
  }
  function bundle(a, b, count, options = {}) {
    const {
      alpha = 0.23,
      spread = 0.22,
      cross = 0.4,
      from = a.color,
      to = b.color,
      t0 = a.t ?? 0,
      t1 = b.t ?? 1,
      hot = 0.17,
      spark = 0.37,
      direct = false,
      overlay = false,
    } = options
    const dx = b.x - a.x
    for (let i = 0; i < count; i++) {
      const fy = between(-0.48, 0.48),
        fz = between(-0.48, 0.48)
      const sway = between(-1, 1) * spread,
        roll = between(-1, 1) * spread
      const y2 = rand() < cross ? between(-0.48, 0.48) : fy
      const z2 = rand() < cross ? between(-0.48, 0.48) : fz
      const u = endPoint(a, 1, fy, fz),
        v = endPoint(b, -1, y2, z2)
      const dist = direct ? 0.33 : between(0.28, 0.62)
      const p = [u[0] + dist * dx, u[1] + sway, u[2] + roll]
      const q = [v[0] - dist * dx, v[1] + sway, v[2] + roll]
      const flares = rand() < hot
      const power = alpha * (flares ? between(1.3, 2.5) : between(0.2, 0.88))
      wire(a, b, u, p, q, v, from, to, power, between(0.16, 0.38), t0, t1, rand() < spark, overlay)
      if (flares && !overlay) {
        bead(a, u, from, between(1.0, 2.4), 0.85, null, 1)
        bead(b, v, to, between(1.0, 2.4), 0.85, null, -1)
      }
    }
  }
  function verticalBundle(a, b, count, options = {}) {
    const {
      alpha = 0.28,
      from = a.color,
      to = b.color,
      t0 = a.t ?? 0.5,
      t1 = b.t ?? 0.5,
      spark = 0.45,
      overlay = false,
      arcZ = 0.45,
    } = options
    const signY = b.y > a.y ? 1 : -1
    for (let i = 0; i < count; i++) {
      const fx = between(-0.4, 0.4)
      const fz = between(-0.45, 0.45)
      const u = [a.x + fx * Math.max(0.08, a.w), a.y + signY * a.h * 0.48, a.z + fz * a.d]
      const v = [b.x + fx * Math.max(0.08, b.w), b.y - signY * b.h * 0.48, b.z + fz * b.d]
      const midY = (u[1] + v[1]) * 0.5
      const p = [u[0], midY, u[2] + arcZ * between(0.2, 1)]
      const q = [v[0], midY, v[2] + arcZ * between(0.2, 1)]
      wire(
        a,
        b,
        u,
        p,
        q,
        v,
        from,
        to,
        alpha * between(0.45, 1.35),
        between(0.18, 0.36),
        t0,
        t1,
        rand() < spark,
        overlay,
      )
    }
  }
  function bypass(a, b, top, n, color, height, overlay = false) {
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * 0.28
      const y = top * height
      const start = endPoint(a, 1, top * 0.43, 0)
      const end = endPoint(b, -1, top * 0.43, 0)
      start[2] += z
      end[2] += z
      const dx = (b.x - a.x) * 0.21
      wire(
        a,
        b,
        start,
        [a.x + dx, y, z],
        [b.x - dx, y, z],
        end,
        color,
        b.color,
        0.34,
        0.11 + i * 0.03,
        a.t,
        b.t,
        true,
        overlay,
      )
    }
  }
  function gateBypass(a, b, count = 34, options = {}) {
    const { alpha = 0.28, yArc = -3.35, from = a.color, to = b.color, spark = 0.45 } = options
    const dx = b.x - a.x
    for (let i = 0; i < count; i++) {
      const fy = between(-0.44, 0.35),
        fz = between(-0.46, 0.46)
      const y2 = between(-0.47, -0.18),
        z2 = between(-0.46, 0.46)
      const u = endPoint(a, 1, fy, fz)
      const v = endPoint(b, -1, y2, z2)
      const dip = yArc + between(-0.22, 0.22)
      const p = [u[0] + dx * 0.28, dip, u[2] + between(-0.18, 0.18)]
      const q = [v[0] - dx * 0.28, dip, v[2] + between(-0.18, 0.18)]
      const power = alpha * between(0.45, 1.35)
      wire(a, b, u, p, q, v, from, to, power, between(0.16, 0.34), a.t ?? 0.18, b.t ?? 0.48, rand() < spark)
    }
  }
  function token(id, x, color, t, y = 0, z = 0) {
    const node = { id, x, y, z, d: 0.22, h: 0.25, w: 0.03, color, t }
    nodes.push(node)
    bead(node, [x, y, z], color, 44, 0.36)
    bead(node, [x, y, z], color, 18, 0.55)
    bead(node, [x, y, z], color, 9.2, 1.7, id)
    bead(node, [x, y, z], '#ffffff', 5.2, 1.5)
    for (let i = 0; i < 48; i++) {
      const r = between(0.1, 0.55),
        a = rand() * Math.PI * 2
      bead(
        node,
        [x + between(-0.16, 0.16), y + r * Math.cos(a), z + r * Math.sin(a)],
        color,
        between(0.6, 1.9),
        between(0.24, 0.86),
      )
    }
    return node
  }
  function loopArc(fromSheet, toSheet, liftY, color, strands = 14) {
    for (let i = 0; i < strands; i++) {
      const fz = (i / Math.max(1, strands - 1) - 0.5) * 1.45
      const u = [fromSheet.x + fromSheet.w * 0.3, fromSheet.y + fromSheet.h * 0.48, fz]
      const v = [toSheet.x - toSheet.w * 0.3, toSheet.y + toSheet.h * 0.48, fz]
      const dx = (fromSheet.x - toSheet.x) * 0.24
      const p = [fromSheet.x - dx, liftY + between(-0.18, 0.18), fz + between(-0.22, 0.22)]
      const q = [toSheet.x + dx, liftY + between(-0.18, 0.18), fz + between(-0.22, 0.22)]
      wire(
        fromSheet,
        toSheet,
        u,
        p,
        q,
        v,
        color,
        cyan,
        0.34 * between(0.65, 1.45),
        between(0.16, 0.3),
        fromSheet.t,
        toSheet.t,
        true,
        true,
      )
    }
  }

  return {
    plates,
    cables,
    labels,
    dots,
    nodes,
    plate,
    label,
    bead,
    wire,
    bundle,
    verticalBundle,
    bypass,
    gateBypass,
    token,
    loopArc,
    between,
    rand,
  }
}

export function voltronLayerColor(kind, i) {
  const f = i / 23
  if (kind === 'conv') return blend(mint, cyan, f)
  if (kind === 'sliding_attention') return blend(cyan, blue, 0.4 + 0.5 * f)
  return blend(violet, pink, f)
}

export function voltronLayerLabel(kind) {
  if (kind === 'conv') return 'ShortConv k=7'
  if (kind === 'sliding_attention') return 'Sliding attention (w=256)'
  return 'Full attention (RoPE 0.5)'
}

/**
 * 1. Voltron-1.3-mini (24L Hybrid) — Exact Neural Atlas luminous weight-sheet composition
 *    with REAL model.safetensors BF16 weight crops + optional LoRA cartridge sheets & Audio C2C KV.
 */
export function makeVoltronModelGraph(fleetData, weights, { cartridge = -1, showAudio = false } = {}) {
  const b = makeBuilder(7301)
  const v = fleetData.meta.voltron
  const N = 24

  const start = b.token('token', -11.3, mint, -0.05)
  start.explain = {
    eyebrow: 'Input',
    meta: '128,000 vocab',
    title: 'Input token',
    body: 'Each token ID is looked up as a 2,048-dim vector.',
    stat: '1 token ID → 2,048-dim stream',
  }

  const embed = b.plate('embed', -8.35, 0, 0, 4.65, 2.62, mint, {
    w: 0.18,
    cols: 32,
    rows: 64,
    t: 0.02,
    cover: true,
    weights: weights?.embed,
    explain: {
      eyebrow: 'Model view',
      meta: short(v.embedStats.params) + ' weights',
      title: 'Token embedding',
      body: 'Real strided BF16 crop from model.embed_tokens.weight [128,000 × 2,048].',
      stat: `RMS ${v.embedStats.rms} · max |w| ${v.embedStats.maxAbs}`,
      weights: v.embedStats.params,
    },
  })

  const output = b.plate('output', 8.35, 0, 0, 4.65, 2.62, gold, {
    w: 0.18,
    cols: 32,
    rows: 64,
    t: 0.98,
    cover: true,
    weights: weights?.head,
    explain: {
      eyebrow: 'Model view',
      meta: short(v.headStats.params) + ' weights',
      title: 'LM head',
      body: 'Real strided BF16 crop from lm_head.weight [128,000 × 2,048]. Scores every next token.',
      stat: `RMS ${v.headStats.rms} · max |w| ${v.headStats.maxAbs}`,
      weights: v.headStats.params,
    },
  })

  const end = b.token('next', 11.3, gold, 1.05)
  end.explain = {
    eyebrow: 'Readout',
    meta: 'After layer 24',
    title: 'Next token readout',
    body: 'The next token is sampled from the LM head scores.',
    stat: 'Greedy or sampled · 2,048-dim in',
  }

  const layers = []
  for (let i = 0; i < N; i++) {
    const kind = v.layerTypes[i]
    const st = v.layerStats[i]
    const full = kind === 'full_attention'
    const slide = kind === 'sliding_attention'
    const x = -5.75 + (i / (N - 1)) * 11.5
    const color = voltronLayerColor(kind, i)
    const layerParams = st.subs.reduce((s, x) => s + x.params, 0)
    const face = b.plate(
      'layer-' + (i + 1),
      x,
      0,
      0,
      full ? 5.98 : slide ? 5.84 : 5.66,
      full ? 2.58 : 2.38,
      color,
      {
        cols: 32,
        rows: 64,
        w: full ? 0.055 : 0.04,
        opacity: full ? 0.97 : slide ? 0.8 : 0.64,
        layer: i + 1,
        t: 0.08 + (i / (N - 1)) * 0.84,
        dense: full,
        kind,
        weights: weights?.layerMain(i),
        explain: {
          eyebrow: `Layer ${two(i + 1)} / 24`,
          meta: short(layerParams) + ' weights',
          title: voltronLayerLabel(kind),
          body:
            kind === 'conv'
              ? 'Causal 7-tap depthwise ShortConv with gated B·C·X in_proj and 7,680-wide SwiGLU FFN. Constant O(1) memory per token.'
              : kind === 'sliding_attention'
                ? 'Sliding-window GQA (16Q / 4KV, w=256) with 16-head sigmoid output gate and SwiGLU FFN.'
                : 'Global Full-Attention GQA (16Q / 4KV, partial RoPE 0.5) — one of the 6 layers bridged for LFM3-Audio-2B C2C KV transfer.',
          stat: `Real ${st.mainKey.split('.').slice(-2).join('.')} · RMS ${st.rms} · Click or zoom to unfold`,
          weights: layerParams,
        },
      },
    )
    layers.push(face)
  }

  b.bundle(start, embed, 148, { alpha: 0.27, spread: 0.28, cross: 0.9 })
  b.bundle(embed, layers[0], 240, { alpha: 0.22, from: mint, to: cyan, spread: 0.44, cross: 0.62 })
  for (let i = 0; i < N - 1; i++) {
    const gap = layers[i].dense || layers[i + 1].dense
    b.bundle(layers[i], layers[i + 1], gap ? 56 : 24, {
      alpha: gap ? 0.21 : 0.14,
      cross: gap ? 0.24 : 0.1,
      direct: true,
      spread: gap ? 0.16 : 0.05,
      hot: 0.18,
      spark: gap ? 0.22 : 0.1,
    })
  }
  b.bundle(layers[N - 1], output, 240, { alpha: 0.23, from: pink, to: gold, spread: 0.44, cross: 0.62 })
  b.bundle(output, end, 148, { alpha: 0.27, spread: 0.28, cross: 0.9 })

  // Optional glowing golden-amber Low-Rank LoRA Cartridge sheets gliding above targeted backbone layers
  if (cartridge >= 0 && fleetData.meta.cartridges[cartridge]) {
    const cart = fleetData.meta.cartridges[cartridge]
    const targetIndices = []
    for (let i = 0; i < N; i++) {
      const k = v.layerTypes[i]
      if (cart.layerFilter === 'full_attention' && k === 'full_attention') targetIndices.push(i)
      else if (cart.layerFilter === 'attention' && k !== 'conv') targetIndices.push(i)
      else if (cart.layerFilter === 'all' && i % 2 === 0) targetIndices.push(i)
    }
    let anchor = null
    for (const idx of targetIndices) {
      const host = layers[idx]
      const lora = b.plate(`lora-${idx + 1}`, host.x, 4.18, 0, 1.52, 1.68, gold, {
        w: 0.032,
        cols: 20,
        rows: 20,
        opacity: 0.94,
        t: host.t,
        overlay: true,
        weights: weights?.loraDelta(idx, cartridge),
        explain: {
          eyebrow: `LoRA Cartridge · ${cart.sizeMb} MB`,
          meta: `${((cart.sizeMb / 1500) * 100).toFixed(1)}% of base`,
          title: `${cart.name} (L${two(idx + 1)} ΔW)`,
          body: `${cart.role}. Low-rank ΔW = B·A merges onto stationary 1.50 GB Voltron backbone (${cart.targets}).`,
          stat: 'W_eff = W_base + ΔW · zero backbone reload',
        },
      })
      if (!anchor) anchor = lora
      b.verticalBundle(lora, host, 14, {
        alpha: 0.34,
        from: gold,
        to: host.color,
        t0: host.t,
        t1: host.t,
        overlay: true,
        arcZ: 0.35,
      })
    }
    if (anchor) {
      b.label(anchor, cart.name, `${cart.sizeMb} MB ΔW`, 1, { color: gold, length: 30, x: 0 })
    }
  }

  // Optional LFM3-Audio-2B 6 Full-Attention C2C KV transfer plates below layers 3, 7, 11, 15, 19, 23
  if (showAudio) {
    const fullIdx = []
    for (let i = 0; i < N; i++) if (v.layerTypes[i] === 'full_attention') fullIdx.push(i)
    let anchor = null
    fullIdx.forEach((idx, k) => {
      const host = layers[idx]
      const aPlate = b.plate(`audio-${k + 1}`, host.x, -4.25, 0, 1.72, 1.9, pink, {
        w: 0.055,
        cols: 16,
        rows: 24,
        opacity: 0.92,
        t: host.t,
        overlay: true,
        weights: weights?.layerSub(idx, 1),
        explain: {
          eyebrow: 'Same-Lineage Audio C2C KV',
          meta: '98.3% linear parity',
          title: `LFM3-Audio-2B · Full Attn #${k + 1} (L${two(idx + 1)})`,
          body: 'Direct KV cache transfer across shared LFM3 lineage & 128k tokenizer. Only the 6 Full-Attention layers transfer KV state (92.0% identity / 98.3% linear).',
          stat: '4 KV heads × 128 dim · state transfer ≠ weight sharing',
        },
      })
      if (k === 2) anchor = aPlate
      b.verticalBundle(host, aPlate, 22, {
        alpha: 0.36,
        from: violet,
        to: pink,
        t0: host.t,
        t1: host.t,
        overlay: true,
        arcZ: 0.55,
      })
    })
    if (anchor) {
      b.label(anchor, 'LFM3-Audio-2B C2C KV', '6 Full-Attn · 98.3%', -1, { color: pink, length: 30, x: 0 })
    }
  }

  b.label(start, 'Input', '', -1, { token: 'input', length: 40 })
  b.label(embed, 'Embedding', '', 1, { length: 40 })
  b.label(layers[11], 'Decoder', '× 24', 1, { length: 44, color: '#a999ff', id: 'stack', x: 0 })
  b.label(output, 'LM head', '', 1, { length: 42 })
  b.label(layers[4], 'ShortConv k=7', '× 13', -1, { length: 34, color: mint })
  b.label(layers[18], 'Full attention', '× 6', -1, { length: 34, color: violet })
  b.label(end, 'Next token', '', -1, { token: 'output', length: 40 })

  const hasOverlay = cartridge >= 0 || showAudio
  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'model',
    layer: 1,
    layerCount: N,
    hasCustomWeights: true,
    fitScale: hasOverlay
      ? (w, h, open = 0, solo = 0) =>
          mix(Math.max(8, Math.min((w - 60) / 23.0, (h - 56) / 11.8)), baseFitScale(w, h, 1, solo), open)
      : null,
  }
}

/**
 * 2. Voltron-1.3-mini Layer Unfold — Exact docs/expanded.png luminous internal matrix graph
 *    using REAL sub-matrix BF16 weight crops from model.safetensors!
 */
export function makeVoltronLayerGraph(fleetData, weights, layerNum = 1) {
  const b = makeBuilder(8800 + layerNum)
  const i = Math.max(0, Math.min(23, layerNum - 1))
  const v = fleetData.meta.voltron
  const kind = v.layerTypes[i]
  const st = v.layerStats[i]
  const isConv = kind === 'conv'

  const inNorm = b.plate('mix', -10.3, 0, 0, 4.55, 1.7, mint, {
    t: 0,
    cols: 16,
    rows: 24,
    weights: weights?.layerMain(i),
    explain: {
      eyebrow: `Layer ${two(layerNum)} · Norm`,
      meta: '2,048 dims',
      title: 'Operator RMSNorm',
      body: 'Normalizes the 2,048-dim residual stream before the hybrid sequence mixer.',
      stat: 'hidden_size = 2,048 · eps = 1e-5',
    },
  })

  const projs = []
  if (isConv) {
    // ShortConv: in_proj splits into B, X (into k=7 conv) and C gate (arches below conv to gate conv.out_proj)
    const convSpecs = [
      {
        title: 'in_proj · B gate',
        y: 2.1,
        c: cyan,
        body: 'First third of conv.in_proj [6,144 × 2,048]. Multiplicatively modulates X right before the 7-tap causal convolution (B ⊙ X).',
      },
      {
        title: 'in_proj · X value',
        y: 0,
        c: blue,
        body: 'Value slice of conv.in_proj [6,144 × 2,048]. Multiplied by B and filtered through the 7-tap depthwise ShortConv kernel.',
      },
      {
        title: 'in_proj · C gate',
        y: -2.1,
        c: indigo,
        body: 'Output-gate slice of conv.in_proj [6,144 × 2,048]. Bypasses the 7-tap kernel and gates conv output channel-by-channel into conv.out_proj: y = (C ⊙ conv1d(B ⊙ X)) · W_out.',
      },
    ]
    convSpecs.forEach((cs, k) => {
      const p = b.plate('proj-' + k, -6.9, cs.y, 0, 1.6, 2.2, cs.c, {
        rows: 24,
        cols: 16,
        t: 0.18,
        weights: weights?.layerSub(i, 0),
        explain: {
          eyebrow: `Layer ${two(layerNum)} · ShortConv`,
          meta: short(st.subs[0].params) + ' weights',
          title: cs.title,
          body: cs.body,
          stat: `RMS ${st.subs[0].rms} · 3 × 2,048 channels`,
          weights: st.subs[0].params,
        },
      })
      projs.push(p)
      b.bundle(inNorm, p, 52, { spread: 0.22, alpha: 0.26 })
    })
  } else {
    // Sliding / Full Attention: Q, K, V, Gate (4 stacked luminous plates)
    const metaSpec = [
      {
        title: 'Query projection (q_proj)',
        sub: 0,
        h: 1.7,
        c: cyan,
        note: '16 query heads × 128 dim + QK-norm + RoPE.',
      },
      {
        title: 'Key projection (k_proj)',
        sub: 1,
        h: 1.05,
        c: blue,
        note: '4 grouped KV heads × 128 dim (4:1 GQA compression).',
      },
      {
        title: 'Value projection (v_proj)',
        sub: 2,
        h: 1.05,
        c: blue,
        note: '4 grouped KV value heads cached across sequence.',
      },
      {
        title: 'Output gate (gate_proj)',
        sub: -1,
        h: 0.85,
        c: indigo,
        note: '16-head sigmoid output gate scaling attention readout.',
      },
    ]
    const ys = [2.35, 0.72, -0.72, -2.2]
    metaSpec.forEach((ms, k) => {
      const subSt = ms.sub >= 0 ? st.subs[ms.sub] : st.gateStats
      const p = b.plate('proj-' + k, -6.9, ys[k], 0, ms.h, 2.2, ms.c, {
        rows: ms.sub >= 0 ? 24 : 16,
        cols: 16,
        t: 0.18,
        weights: ms.sub >= 0 ? weights?.layerSub(i, ms.sub) : weights?.layerGate(i),
        explain: {
          eyebrow: `Layer ${two(layerNum)} · ${kind === 'full_attention' ? 'Full Attn' : 'Sliding-256'}`,
          meta: short(subSt.params) + ' weights',
          title: ms.title,
          body: ms.note,
          stat: `Shape [${subSt.shape.join(' × ')}] · RMS ${subSt.rms}`,
          weights: subSt.params,
        },
      })
      projs.push(p)
      b.bundle(inNorm, p, k === 0 ? 58 : 34, { spread: 0.22, alpha: 0.26 })
    })
  }

  const mixer = b.plate(
    'memory',
    -3.35,
    0,
    0,
    5.45,
    2.15,
    isConv ? mint : kind === 'full_attention' ? violet : blue,
    {
      t: 0.36,
      rows: 24,
      cols: 16,
      weights: isConv ? weights?.layerSub(i, 1) : weights?.layerGate(i),
      explain: {
        eyebrow: `Layer ${two(layerNum)} · Sequence Mixer`,
        meta: isConv ? '7-tap kernel' : kind === 'full_attention' ? 'Global KV' : 'w=256 window',
        title: isConv
          ? 'Causal ShortConv (k=7)'
          : kind === 'full_attention'
            ? 'Full GQA Attention'
            : 'Sliding-256 GQA Attention',
        body: isConv
          ? 'Real 7-tap depthwise causal convolution kernel [2,048 × 1 × 7] gated by B and C. Constant cache state regardless of context length.'
          : kind === 'full_attention'
            ? 'Global 16Q/4KV attention with partial RoPE (0.5). One of 6 layers bridged for LFM3-Audio-2B C2C KV transfer.'
            : 'Local 256-token sliding-window attention (16Q/4KV) keeping KV cache bounded while preserving local syntax precision.',
        stat: isConv ? `RMS ${st.subs[1].rms} · O(1) cache` : '16 query heads · 4 KV heads · head_dim 128',
      },
    },
  )

  const outProjSt = isConv ? st.subs[2] : st.subs[3]
  const outProj = b.plate('attnOut', -0.45, 0, 0, 4.85, 1.88, indigo, {
    t: 0.48,
    rows: 24,
    cols: 16,
    weights: weights?.layerSub(i, isConv ? 2 : 3),
    explain: {
      eyebrow: `Layer ${two(layerNum)} · Projection`,
      meta: short(outProjSt.params) + ' weights',
      title: isConv ? 'conv.out_proj' : 'self_attn.o_proj',
      body: 'Projects mixed features back into the 2,048-dim residual stream.',
      stat: `Shape [${outProjSt.shape.join(' × ')}] · RMS ${outProjSt.rms}`,
      weights: outProjSt.params,
    },
  })

  projs.forEach((p, k) => {
    const isGateBypass = (isConv && k === 2) || (!isConv && k === 3)
    if (isGateBypass) b.gateBypass(p, outProj, 36, { alpha: 0.28, yArc: -3.35 })
    else b.bundle(p, mixer, 44, { alpha: 0.25 })
  })
  b.bundle(mixer, outProj, 118, { cross: 0.28, alpha: 0.22 })

  const ffnNorm = b.plate('moeMix', 2.0, 0, 0, 4.75, 1.72, indigo, {
    t: 0.58,
    rows: 24,
    cols: 16,
    weights: weights?.layerMain(i),
    explain: {
      eyebrow: `Layer ${two(layerNum)} · FFN Norm`,
      meta: '2,048 → 7,680',
      title: 'SwiGLU FFN input',
      body: 'RMSNorm after the first residual add, feeding Voltron’s dense 7,680-wide SwiGLU MLP.',
      stat: '3.75× expansion ratio',
    },
  })
  b.bundle(outProj, ffnNorm, 92, { alpha: 0.28, cross: 0.48 })

  const w1St = isConv ? st.subs[3] : st.subs[4]
  const w3St = isConv ? st.subs[4] : st.subs[4]
  const w2St = st.subs[5]

  const w1 = b.plate('ffn-w1', 4.95, 1.55, 0.22, 2.35, 2.15, violet, {
    t: 0.72,
    rows: 24,
    cols: 16,
    weights: weights?.layerSub(i, isConv ? 3 : 4),
    explain: {
      eyebrow: `Layer ${two(layerNum)} · SwiGLU`,
      meta: short(w1St.params) + ' weights',
      title: 'Gate projection (w1)',
      body: 'Real crop from feed_forward.w1.weight [7,680 × 2,048] with SiLU activation.',
      stat: `RMS ${w1St.rms} · SiLU(x · w1)`,
      weights: w1St.params,
    },
  })
  const w3 = b.plate('ffn-w3', 4.95, -1.55, -0.22, 2.35, 2.15, pink, {
    t: 0.72,
    rows: 24,
    cols: 16,
    weights: weights?.layerSub(i, isConv ? 4 : 4),
    explain: {
      eyebrow: `Layer ${two(layerNum)} · SwiGLU`,
      meta: short(w3St.params) + ' weights',
      title: 'Up projection (w3)',
      body: isConv
        ? 'Real crop from feed_forward.w3.weight [7,680 × 2,048], multiplied elementwise with SiLU(w1).'
        : 'Shape [7,680 × 2,048] multiplied elementwise with SiLU(w1). Attention layers pack Q/K/V/O/w1/w2 crops, so this plate previews w1 texture.',
      stat: isConv
        ? `RMS ${w3St.rms} · 7,680 hidden width`
        : 'Config shape [7,680 × 2,048] · shared w1 preview',
      weights: w3St.params,
    },
  })
  const w2 = b.plate('ffn-w2', 7.65, 0, 0, 4.75, 2.1, amber, {
    t: 0.86,
    rows: 24,
    cols: 16,
    weights: weights?.layerSub(i, 5),
    explain: {
      eyebrow: `Layer ${two(layerNum)} · SwiGLU`,
      meta: short(w2St.params) + ' weights',
      title: 'Down projection (w2)',
      body: 'Real crop from feed_forward.w2.weight [2,048 × 7,680], contracting back to the residual stream.',
      stat: `RMS ${w2St.rms} · 7,680 → 2,048`,
      weights: w2St.params,
    },
  })
  const collect = b.plate('collect', 10.3, 0, 0, 4.65, 1.85, gold, {
    t: 1,
    rows: 24,
    cols: 16,
    weights: weights?.layerMain(i),
    explain: {
      eyebrow: `Layer ${two(layerNum)} · Exit`,
      meta: layerNum === 24 ? 'To LM head' : `To Layer ${two(layerNum + 1)}`,
      title: 'Residual merge',
      body: 'Adds the post-FFN update back onto the residual stream.',
      stat: layerNum === 24 ? 'Next · Final readout' : `Next · Layer ${two(layerNum + 1)}`,
    },
  })

  b.bundle(ffnNorm, w1, 64, { alpha: 0.25, spread: 0.2 })
  b.bundle(ffnNorm, w3, 64, { alpha: 0.25, spread: 0.2 })
  b.bundle(w1, w2, 64, { alpha: 0.25, spread: 0.2 })
  b.bundle(w3, w2, 64, { alpha: 0.25, spread: 0.2 })
  b.bundle(w2, collect, 108, { alpha: 0.26, cross: 0.45 })
  b.bypass(inNorm, ffnNorm, -1, 4, cyan, 4.55)
  b.bypass(ffnNorm, collect, 1, 4, violet, 4.7)

  b.label(inNorm, 'RMSNorm', '', -1, { length: 40 })
  b.label(projs[0], isConv ? 'B · X · C' : 'Q · K · V · Gate', '', 1, { length: 34 })
  b.label(
    mixer,
    isConv ? 'ShortConv k=7' : kind === 'full_attention' ? 'Full attention' : 'Sliding-256',
    '',
    -1,
    { length: 56 },
  )
  b.label(outProj, 'Out proj', '', 1, { length: 34 })
  b.label(w1, 'SwiGLU', 'w1 · w3', 1, { length: 34 })
  b.label(w2, 'Down proj', 'w2', -1, { length: 38 })
  b.label(collect, 'Merge', '', -1, { length: 40 })

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'layer',
    layer: layerNum,
    hasCustomWeights: true,
  }
}

/**
 * 3. Inkling-2-Mini (24 Unique Physical Blocks <-> 48 Unrolled Visits)
 *    Luminous Neural Atlas plates + 3 sweeping golden/cyan fiber-optic loop-back bundles!
 */
export function makeInklingModelGraph(
  fleetData,
  weights,
  { unrolled = false, breakthrough = null, btTier = '0.6gb' } = {},
) {
  const b = makeBuilder(9102 + (unrolled ? 1 : 0))
  const ink = fleetData.meta.inkling
  const count = unrolled ? ink.visits : ink.uniqueBlocks
  const isTrellis = breakthrough === 'inkling-lookatmyquant'
  const isRco = breakthrough === 'inkling-gsq-rco'
  const isHalo = breakthrough === 'inkling-halo-bf16'
  const isHaloH200 = breakthrough === 'inkling-halo-h200'
  const isHaloCynoder = breakthrough === 'inkling-halo-cynoder'
  const isHaloIhansel = breakthrough === 'inkling-halo-ihansel'
  const isHermesLora = breakthrough === 'inkling-hermes-adapted'
  const isHarmonic = breakthrough === 'inkling-harmonic-84'
  const isLoopSurgery = breakthrough === 'inkling-loop-surgery'
  const isSelfSpec = breakthrough === 'inkling-selfspec'
  const isDlsa = breakthrough === 'inkling-dlsa'
  const tierRamLabel =
    btTier === 'all'
      ? '8.33 GB'
      : btTier === '3.4gb'
        ? '3.40 GB'
        : btTier === '1.6gb'
          ? '1.62 GB'
          : '617.6 MB'

  const startColor =
    isHalo || isHaloCynoder
      ? amber
      : isHaloH200 || isDlsa
        ? '#35d9ff'
        : isHaloIhansel || isSelfSpec
          ? '#4fd69a'
          : isHarmonic
            ? gold
            : isLoopSurgery
              ? '#ff6b6b'
              : isHermesLora
                ? '#c28bff'
                : mint
  const start = b.token('token', -11.3, startColor, -0.05)
  const embed = b.plate('embed', -8.55, 0, 0, 4.45, 2.45, isRco ? '#46f5de' : startColor, {
    w: isTrellis ? 0.14 : 0.16,
    cols: 24,
    rows: 48,
    t: 0.02,
    cover: true,
    weights: weights?.derivedCrop(1, 48, 24),
    explain: {
      eyebrow: isTrellis
        ? '@shinboson · LookAtMyQuant 0.5b+2b'
        : isHalo
          ? '@pranavkarra · Halo BF16 LoRA (5.09×)'
          : isHaloH200
            ? '@abhibuilds · Halo H200 LoRA (3.20×)'
            : isHaloCynoder
              ? '@amw720386 (Cynoder) · Halo 9.72×'
              : isHaloIhansel
                ? '@ihansel · Halo B300 (4.22×)'
                : isHermesLora
                  ? '@harness-hub · AsyncGRPO Hermes LoRA'
                  : isHarmonic
                    ? '@rapid-mlx & @Tonykip · Period-3 Orbit 2'
                    : isLoopSurgery
                      ? '@NatanFreeman · Surgical loops2 Patch'
                      : isSelfSpec
                        ? '@tarat122 · Exact Self-Speculation'
                        : isDlsa
                          ? '@injaneity · D-LSA Sparse Router'
                          : isRco
                            ? 'ISTA-DASLab · GSQ-RCO (BF16 Embed)'
                            : 'Input embedding',
      meta: isHalo
        ? '240 LoRA params · 1× B200'
        : isHaloH200
          ? '240 LoRA grads · 1× H200'
          : isHaloCynoder
            ? '9.72× geomean · 1× RTX PRO 6000'
            : isHaloIhansel
              ? '13,501 tok/s · 1× B300'
              : isHermesLora
                ? 'Apache 2.0 PEFT LoRA'
                : isHarmonic
                  ? '4.04 MB Orbit-2 sidecar'
                  : isLoopSurgery
                    ? '22.2 MB · 10 slices (L17 & L23)'
                    : isSelfSpec
                      ? '6.3M Halo KV Bridge'
                      : isDlsa
                        ? '4.21 MB frozen router'
                        : isRco
                          ? '0.93 GB BF16 on disk'
                          : 'hidden = 2,304',
      title: isHalo
        ? 'UltraChat SFT Stream (1K–32K · Seed 42)'
        : isHaloH200
          ? 'Hopper Static CUDA Graph SFT (1K–32K)'
          : isHaloCynoder
            ? 'RTX PRO 6000 Halo LoRA Kernel Stack'
            : isHaloIhansel
              ? 'B300 FP8 Frozen-Expert LoRA Stream'
              : isHermesLora
                ? 'Hermes Agent Tool-Use Trajectory'
                : isHarmonic
                  ? 'Period-3 Limit-Cycle Attractor (K=3→6)'
                  : isLoopSurgery
                    ? 'Head-Localized Repetition Surgery'
                    : isSelfSpec
                      ? 'Zero-Drafter Loop-1 Self-Speculation'
                      : isDlsa
                        ? 'Subquadratic Global Attention Index'
                        : isRco
                          ? 'BF16 Token Embedding (Zero VRAM Penalty)'
                          : 'Embedding',
      body: isTrellis
        ? 'Dense spine stays GPU-resident while 128 MoE experts store on disk (8.69 GB) as 0.5-bit rotated row-trellis + conditional 2-bit residual (identical logits across 617.6 MB → 8.33 GB GPU RAM cache tiers).'
        : isHalo
          ? 'Paired Triton forward + FlashAttention-4 backward kernels with split-block BF16 experts push LoRA training from 3,139 to 15,990 tok/s (5.0944× geomean across 9 workloads; 32K fits at 14,671 tok/s).'
          : isHaloH200
            ? 'Hopper Split-FA3 (_SplitFA3FarAndMerge), Selective GC (84% cap), Static CUDA Graphs, Fused SwiGLU, and MoEWeightedUnpermute inv_map.contiguous() push 1× H200 LoRA SFT from 2,427 to 7,772 tok/s (3.203× geomean; 32K×1 fits at 7,282 tok/s in 123.2 GiB).'
            : isHaloCynoder
              ? 'Achieves 9.72× geometric mean LoRA training speedup on 1× RTX PRO 6000 vs Halo 1.3.0 across 7 shapes (3/3 repeats passing all loss windows) while unlocking 16K and 32K sequences that OOM on base.'
              : isHaloIhansel
                ? 'Deduplicates work across 48 layer visits, splits attention at the learned-bias boundary, and stores frozen MoE experts in FP8 to reach 13,501 tok/s (4.2187× geomean) on 1× B300 with −40.8 GiB saved at 49K batches.'
                : isHermesLora
                  ? 'TRL AsyncGRPO LoRA tuned directly inside Hermes Agent lifts SWE-bench Pro (hard 51) pass@3 from 72.0% to 84.0% (+12.0 pp) while cutting output tokens 37% and tool calls 25%.'
                  : isHarmonic
                    ? 'Exploits Inkling-2-Mini’s Period-3 harmonic attractor (10/10 cycles, p < 0.001) to scale test-time latent depth from 48 to 84 effective layers (K=3→6) with a 4.04 MB zero-drift Orbit-2 sidecar.'
                    : isLoopSurgery
                      ? 'Pinpoints Inkling’s phrase-repetition loops to 10 weight slices in attention heads 12–17 of layers 17 & 23, slashing held-out loop rate from 78.9% to 20.9% with only 0.031 nats/tok clean-text drift.'
                      : isSelfSpec
                        ? 'Loop 1 drafts tokens internally while Loops 2–3 verify (1.92×–1.96× lossless on 435 paired items); adding a 6.3M KV Bridge lets confident tokens skip Loops 2–3 for 2.00× at stock accuracy (46/50) and 2.26× at 45/50.'
                        : isDlsa
                          ? 'A 4.21 MB (0.008% of backbone) self-supervised router distilled in 3.1 min on 36 unlabeled FineWeb-Edu docs routes all 8 logical global attention passes via BF16 Triton local + far-field sparse kernels.'
                          : isRco
                            ? 'Kept at exact 16-bit BF16 on disk (0.93 GB) because llama.cpp keeps embeddings off GPU VRAM.'
                            : 'Maps input tokens into the 2,304-dim residual stream before the 6-layer prelude.',
      stat: isTrellis
        ? `${tierRamLabel} GPU RAM · 95.7% macro BF16`
        : isHalo
          ? '5.09× BF16 on 1× B200 · 7/7 Halo checks'
          : isHaloH200
            ? '3.20× on 1× H200 · 241/241 Gate-1 tests'
            : isHaloCynoder
              ? '9.72× on 1× RTX PRO 6000 · 16K/32K fit'
              : isHaloIhansel
                ? '4.22× on 1× B300 · 0.296% max loss Δ'
                : isHermesLora
                  ? '84.0% SWE-Pro pass@3 · −37% tokens'
                  : isHarmonic
                    ? '48 → 84 layers · 74.2 tok/s 4-bit MLX'
                    : isLoopSurgery
                      ? '78.9% → 20.9% loops · 0.031 nats/tok Δ'
                      : isSelfSpec
                        ? '1.92× lossless · 2.26× w/ 6.3M KV Bridge'
                        : isDlsa
                          ? '4.21 MB frozen · beats dense 4/4 · 12× @ 1M'
                          : 'Shared 2,304-dim stream · 48 visits',
    },
  })
  const output = b.plate(
    'output',
    8.55,
    0,
    0,
    4.45,
    2.45,
    isHalo ? '#ff7c3a' : isHaloH200 ? '#4fd69a' : gold,
    {
      w: isTrellis ? 0.14 : 0.16,
      cols: 24,
      rows: 48,
      t: 0.98,
      cover: true,
      weights: weights?.derivedCrop(2, 48, 24),
      explain: {
        eyebrow: isTrellis
          ? '@shinboson · LookAtMyQuant'
          : isHalo
            ? '@pranavkarra · Halo opt-inkling'
            : isHaloH200
              ? '@abhibuilds · Halo H200 opt-inkling'
              : 'Output head',
        meta: isHalo ? '3,139 → 15,990 tok/s' : isHaloH200 ? '2,427 → 7,772 tok/s' : '48 visits / 24 blocks',
        title: isHalo
          ? 'BF16 Loss & Gradient Parity'
          : isHaloH200
            ? 'H200 Parity & 32K VRAM Headroom'
            : 'LM head',
        body: isTrellis
          ? 'Produces identical logits & reasoning answers from 617.6 MB to 8.53 GB (79.0% MATH-500 · 96.3% HumanEval).'
          : isHalo
            ? 'BF16 experts kept mean loss delta within −0.143% to +0.096% across all 9 paired workloads (FP8 4.62× was kept separate after showing up to 78° gradient angle shift).'
            : isHaloH200
              ? 'All parity checks pass on 1× H200 (max loss_mean Δ 0.0741%, max step-1 Δ 0.1898%, 240/240 LoRA grads, 11/11 VRAM probes 0 OOMs); 32K×1 runs at 7,281.9 tok/s in 123.2 GiB.'
              : 'Produces next-token logits after 6 prelude + 12 core × 3 passes + 6 epilogue = 48 visits.',
        stat: isTrellis
          ? '72.91% 6-suite macro (95.7% of BF16)'
          : isHalo
            ? '20,182 tok/s peak (1K×16) · 14,671 tok/s at 32K'
            : isHaloH200
              ? '9,172 tok/s peak (8K×1) · 4.52× (1K×1)'
              : '2× effective depth per stored weight',
      },
    },
  )
  const end = b.token('next', 11.3, isHalo ? '#ff7c3a' : isHaloH200 ? '#4fd69a' : gold, 1.05)

  const layers = []
  for (let i = 0; i < count; i++) {
    const x = -6.25 + (i / (count - 1)) * 12.5
    let phaseLabel, color, isGlobal, isCore
    const isSurgicalBlock = !unrolled && (i === 16 || i === 22)
    if (!unrolled) {
      isCore = i >= ink.coreStart && i < ink.coreEnd
      isGlobal = i % 6 === 5
      phaseLabel = i < ink.coreStart ? 'Prelude (1×)' : isCore ? 'Looped Core (3× passes)' : 'Epilogue (1×)'
      color = isLoopSurgery
        ? isSurgicalBlock
          ? '#ff6b6b'
          : '#2d3f5a'
        : isDlsa
          ? isGlobal
            ? '#35d9ff'
            : '#273a52'
          : isHarmonic
            ? isCore
              ? blend(gold, '#35d9ff', (i - 6) / 11)
              : '#365872'
            : isSelfSpec
              ? isCore
                ? blend('#4fd69a', '#c28bff', (i - 6) / 11)
                : '#3a6e66'
              : isHermesLora
                ? isCore
                  ? blend('#c28bff', '#46f5de', (i - 6) / 11)
                  : '#41557a'
                : isHaloCynoder
                  ? isGlobal
                    ? '#ffe2aa'
                    : isCore
                      ? blend('#d8b77c', '#ff9c59', (i - 6) / 11)
                      : '#5b4d3c'
                  : isHaloIhansel
                    ? isGlobal
                      ? gold
                      : isCore
                        ? blend('#4fd69a', '#35d9ff', (i - 6) / 11)
                        : '#2a5a68'
                    : isTrellis
                      ? isGlobal
                        ? gold
                        : isCore
                          ? '#64d8ff'
                          : '#346888'
                      : isHalo
                        ? isGlobal
                          ? '#ff7c3a'
                          : isCore
                            ? blend(amber, gold, (i - 6) / 11)
                            : cyan
                        : isHaloH200
                          ? isGlobal
                            ? '#4fd69a'
                            : isCore
                              ? blend('#35d9ff', '#4fd69a', (i - 6) / 11)
                              : '#2c82a8'
                          : isRco
                            ? isGlobal
                              ? gold
                              : isCore
                                ? blend('#c28bff', '#53a8ff', (i - 6) / 11)
                                : '#46f5de'
                            : i < ink.coreStart
                              ? mint
                              : isCore
                                ? blend(cyan, blue, (i - 6) / 11)
                                : blend(violet, pink, (i - 18) / 5)
    } else {
      const isPrelude = i < 6
      const isEpi = i >= 42
      const passIdx = isPrelude ? -1 : isEpi ? 3 : Math.floor((i - 6) / 12)
      isCore = !isPrelude && !isEpi
      isGlobal = i % 6 === 5
      phaseLabel = isPrelude ? 'Prelude' : isEpi ? 'Epilogue' : `Core Pass ${passIdx + 1} / 3`
      color = isLoopSurgery
        ? i === 16 || i === 28 || i === 40 || i === 46
          ? '#ff6b6b'
          : '#2d3f5a'
        : isDlsa
          ? isGlobal
            ? '#35d9ff'
            : '#273a52'
          : isSelfSpec
            ? passIdx === 0
              ? '#4fd69a'
              : isCore
                ? '#c28bff'
                : '#3a6e66'
            : isHarmonic
              ? isCore
                ? [gold, '#ff9c59', '#35d9ff'][passIdx]
                : '#365872'
              : isHermesLora
                ? isCore
                  ? ['#c28bff', '#46f5de', gold][passIdx]
                  : '#41557a'
                : isHaloCynoder
                  ? isGlobal
                    ? '#ffe2aa'
                    : isCore
                      ? ['#d8b77c', amber, gold][passIdx]
                      : '#5b4d3c'
                  : isHaloIhansel
                    ? isGlobal
                      ? gold
                      : isCore
                        ? ['#4fd69a', '#35d9ff', gold][passIdx]
                        : '#2a5a68'
                    : isTrellis
                      ? isGlobal
                        ? gold
                        : isCore
                          ? ['#5ee7ff', '#74b9ff', '#ffd580'][passIdx]
                          : '#3a6e8e'
                      : isHalo
                        ? isGlobal
                          ? '#ff7c3a'
                          : isCore
                            ? [cyan, amber, gold][passIdx]
                            : '#ff9e54'
                        : isHaloH200
                          ? isGlobal
                            ? '#4fd69a'
                            : isCore
                              ? ['#35d9ff', '#4fd69a', gold][passIdx]
                              : '#2c82a8'
                          : isPrelude
                            ? mint
                            : isEpi
                              ? pink
                              : [cyan, blue, gold][passIdx]
    }
    const slabW = isLoopSurgery
      ? isSurgicalBlock
        ? 0.085
        : 0.028
      : isDlsa
        ? isGlobal
          ? 0.075
          : 0.028
        : isTrellis
          ? isGlobal
            ? 0.056
            : unrolled
              ? 0.014
              : 0.024
          : isRco
            ? isGlobal
              ? 0.06
              : 0.032
            : unrolled
              ? 0.025
              : 0.048
    const plateOp = isLoopSurgery
      ? isSurgicalBlock
        ? 1
        : 0.34
      : isDlsa
        ? isGlobal
          ? 1
          : 0.36
        : isTrellis
          ? isGlobal
            ? 1
            : isCore
              ? 0.72
              : 0.48
          : isGlobal
            ? 0.96
            : isCore
              ? 0.8
              : 0.65
    const face = b.plate(
      'layer-' + (i + 1),
      x,
      0,
      0,
      isCore || isSurgicalBlock ? 5.85 : 5.3,
      isGlobal || isSurgicalBlock ? 2.45 : 2.15,
      color,
      {
        cols: unrolled ? 16 : 24,
        rows: unrolled ? 32 : 48,
        w: slabW,
        opacity: plateOp,
        layer: i + 1,
        t: 0.08 + (i / (count - 1)) * 0.84,
        dense: isGlobal || isSurgicalBlock,
        weights: weights?.derivedCrop(10 + (i % 24), unrolled ? 32 : 48, unrolled ? 16 : 24),
        explain: {
          eyebrow: isTrellis
            ? `LookAtMyQuant (${tierRamLabel}) · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
            : isHalo
              ? `Halo BF16 LoRA (5.09×) · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
              : isHaloH200
                ? `Halo H200 LoRA (3.20×) · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                : isHaloCynoder
                  ? `Halo RTX PRO 6000 (9.72×) · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                  : isHaloIhansel
                    ? `Halo B300 (4.22×) · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                    : isHermesLora
                      ? `Hermes AsyncGRPO LoRA · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                      : isHarmonic
                        ? `Period-3 Harmonic (48→84) · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                        : isLoopSurgery
                          ? isSurgicalBlock
                            ? `Surgical Patch Target · Block ${two(i + 1)} (Heads 12–17)`
                            : `Untouched Block ${two(i + 1)} / 24`
                          : isSelfSpec
                            ? `Self-Spec + 6.3M KV Bridge · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                            : isDlsa
                              ? isGlobal
                                ? `D-LSA Sparse Global Pass · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                                : `Frozen Local Block ${two(i + 1)}`
                              : isRco
                                ? `GSQ-RCO 3.50 bpw · ${unrolled ? `Visit ${two(i + 1)}` : `Block ${two(i + 1)}`}`
                                : unrolled
                                  ? `Visit ${two(i + 1)} / 48`
                                  : `Physical Block ${two(i + 1)} / 24`,
          meta: isLoopSurgery
            ? isSurgicalBlock
              ? '10 weight slices · −58 pp loops'
              : 'Frozen untouched'
            : isDlsa
              ? isGlobal
                ? '4.21 MB D-LSA Router'
                : 'Frozen Sliding w=1024'
              : isHarmonic
                ? isCore
                  ? 'Orbit-2 · K=6 passes'
                  : 'Boundary pass'
                : isSelfSpec
                  ? isCore
                    ? 'Loop-1 Draft + KV Bridge'
                    : 'Boundary pass'
                  : isHermesLora
                    ? 'AsyncGRPO LoRA ΔW'
                    : isHaloCynoder
                      ? '9.72× LoRA · 16K/32K'
                      : isHaloIhansel
                        ? 'FP8 Experts + Bias Split'
                        : isTrellis
                          ? isGlobal
                            ? '2.5b Hot + Spine'
                            : '0.5b Cold + 2b Res'
                          : isHalo
                            ? isGlobal
                              ? 'FA4 Bwd + Rel-Bias'
                              : 'Skip Interior Masks'
                            : isHaloH200
                              ? isGlobal
                                ? 'Split-FA3 + Rel-Bias'
                                : 'CUDA Graph + Sel-GC'
                              : isRco
                                ? isGlobal
                                  ? 'IQ4–Q8 Attn'
                                  : 'IQ1–IQ3 MoE'
                                : isGlobal
                                  ? 'Global Attn'
                                  : 'Sliding w=1024',
          title: phaseLabel,
          body: isLoopSurgery
            ? isSurgicalBlock
              ? 'One of the two surgical target blocks (Layers 17 & 23, attention heads 12–17) where 10 targeted weight offsets slash held-out repetition loops from 78.9% to 20.9% at 0.031 nats/tok clean drift.'
              : 'Left completely untouched by the 22.2 MB loops2 surgical weight patch.'
            : isDlsa
              ? isGlobal
                ? 'Routed by the 4.21 MB frozen D-LSA sparse index (exact local + far-field sparse Triton kernel), beating dense global attention on 4/4 benchmarks and scaling 12× faster at 1M context.'
                : 'Sliding-window layer kept completely frozen by D-LSA.'
              : isHarmonic
                ? 'Runs along Inkling’s Period-3 harmonic limit-cycle attractor (K=3 → K=6 = 84 effective layers) via the 4.04 MB zero-drift Orbit-2 sidecar.'
                : isSelfSpec
                  ? 'Loop 1 drafts tokens internally for Loops 2–3 (1.92× lossless); confident tokens skip Loops 2–3 while the 6.3M KV Bridge fills their attention cache (2.00×–2.26×).'
                  : isHermesLora
                    ? 'Apache 2.0 AsyncGRPO LoRA tuned for Hermes Agent tool loops (+12.0 pp SWE-bench Pro pass@3, −37% output tokens, −25% tool calls).'
                    : isHaloCynoder
                      ? '9.72× geometric mean LoRA speedup on 1× RTX PRO 6000 across 7 shapes (passing all Halo 1.3.0 loss windows) while fitting 16K & 32K sequences.'
                      : isHaloIhansel
                        ? 'Eliminates repeated work across 48 visits, splits attention at the learned-bias boundary, and stores frozen MoE experts in FP8 (13,501 tok/s on 1× B300).'
                        : isTrellis
                          ? 'Conditional expansion adds a 2-bit residual onto high-weight active experts (router weight > 0.8836, ~4 of 8), while cache presets (0.6gb → all) trade GPU RAM for NVMe/RAM streaming with identical logits.'
                          : isHalo
                            ? 'Skips redundant interior masks in sliding-window Triton forward, shares one relative-bias projection in FA4 backward (+13.6% attn speed), and splits short BF16 MoE expert groups across two thread blocks with CUDA Graph replay.'
                            : isHaloH200
                              ? 'Hopper Split-FA3 (_SplitFA3FarAndMerge) splits far-block attention on H200, Selective GC caps checkpoint memory at 84%, Static CUDA Graphs cut Python launch overhead, and fused SwiGLU + contiguous inv_map rescue 32K×1 from OOM.'
                              : isRco
                                ? 'Riemannian constrained search assigns non-uniform precision per tensor (99.2% base recovery at 11.43 GB IQ3_S).'
                                : isCore
                                  ? 'Part of the 12-layer looped core executed 3× sequentially with pre-attn ShortConv k=4, 24Q/8KV sink/window attention, and 128-expert top-8 MoE.'
                                  : 'Single-pass boundary block framing the 3× looped reasoning core.',
          stat: isLoopSurgery
            ? '@NatanFreeman · 78.9% → 20.9% loops · 22.2 MB'
            : isDlsa
              ? '@injaneity · 4.21 MB · beats dense 4/4 · 12× @ 1M'
              : isHarmonic
                ? '@rapid-mlx & @Tonykip · 48 → 84 layers · 74.2 tok/s'
                : isSelfSpec
                  ? '@tarat122 · 1.92× lossless · 2.26× KV Bridge'
                  : isHermesLora
                    ? '@harness-hub · 84.0% SWE-Pro · −37% tokens'
                    : isHaloCynoder
                      ? '@amw720386 · 9.72× RTX PRO 6000 · 16K/32K fit'
                      : isHaloIhansel
                        ? '@ihansel · 4.22× B300 · 13,501 tok/s'
                        : isTrellis
                          ? `@shinboson · ${tierRamLabel} GPU · 95.7% BF16`
                          : isHalo
                            ? '@pranavkarra · 5.0944× BF16 · 15,990 tok/s B200'
                            : isHaloH200
                              ? '@abhibuilds · 3.2030× H200 · 7,772 tok/s · 32K fit'
                              : isRco
                                ? 'ISTA-DASLab · 98.33% AIME25 · 86.20% GPQA-D'
                                : '40 sliding + 8 global visits',
        },
      },
    )
    layers.push(face)
  }

  b.bundle(start, embed, 128, { alpha: 0.26, spread: 0.26, cross: 0.88 })
  b.bundle(embed, layers[0], 190, { alpha: 0.21, from: mint, to: cyan, spread: 0.4, cross: 0.6 })
  for (let i = 0; i < count - 1; i++) {
    b.bundle(layers[i], layers[i + 1], unrolled ? 10 : 28, {
      alpha: unrolled ? 0.14 : 0.18,
      cross: 0.14,
      direct: true,
      spread: unrolled ? 0.03 : 0.08,
      spark: unrolled ? 0.08 : 0.16,
    })
  }
  b.bundle(layers[count - 1], output, 190, { alpha: 0.22, from: pink, to: gold, spread: 0.4, cross: 0.6 })
  b.bundle(output, end, 128, { alpha: 0.26, spread: 0.26, cross: 0.88 })

  // In 24 Physical mode, draw luminous fiber-optic return-loop bundles arching over layers 7..18!
  if (!unrolled) {
    const coreStart = layers[ink.coreStart]
    const coreEnd = layers[ink.coreEnd - 1]
    b.loopArc(
      coreEnd,
      coreStart,
      4.15,
      isHalo || isHaloCynoder
        ? '#ff7c3a'
        : isHaloH200 || isDlsa
          ? '#35d9ff'
          : isSelfSpec || isHaloIhansel
            ? '#4fd69a'
            : isLoopSurgery
              ? '#ff6b6b'
              : isHermesLora
                ? '#c28bff'
                : isTrellis || isHarmonic
                  ? gold
                  : cyan,
      12,
    )
    b.loopArc(coreEnd, coreStart, 4.75, isHaloH200 ? '#4fd69a' : isSelfSpec ? '#c28bff' : gold, 14)
    b.loopArc(coreEnd, coreStart, 5.35, isHaloH200 ? '#74b9ff' : isHarmonic ? '#35d9ff' : amber, 12)
    if (isHarmonic) {
      // Double-orbit Period-3 harmonic arcs (K=3 -> K=6 = 84 effective layers!)
      b.loopArc(coreEnd, coreStart, 5.95, gold, 10)
      b.loopArc(coreEnd, coreStart, 6.5, '#35d9ff', 10)
    }
    b.label(
      layers[11],
      isTrellis
        ? `LookAtMyQuant · ${tierRamLabel}`
        : isHalo
          ? 'Halo BF16 · 5.09× on 1× B200'
          : isHaloH200
            ? 'Halo H200 · 3.20× on 1× H200'
            : isHaloCynoder
              ? 'Halo 9.72× · RTX PRO 6000'
              : isHaloIhansel
                ? 'Halo B300 · 4.22× (13.5k tok/s)'
                : isHermesLora
                  ? 'Hermes AsyncGRPO LoRA'
                  : isHarmonic
                    ? 'Period-3 Harmonic · 48 → 84L'
                    : isLoopSurgery
                      ? 'loops2 Surgical Patch'
                      : isSelfSpec
                        ? 'Self-Spec + 6.3M KV Bridge'
                        : isDlsa
                          ? 'D-LSA Sparse Router · 4.21 MB'
                          : isRco
                            ? 'GSQ-RCO · 3.50 bpw'
                            : 'Core Loop × 3 Passes',
      isTrellis
        ? '0.5b trellis + 2b hot · 95.7% BF16'
        : isHalo
          ? '3,139 → 15,990 tok/s · 240 LoRA'
          : isHaloH200
            ? '2,427 → 7,772 tok/s · 32K fit'
            : isHaloCynoder
              ? '7 shapes · unlocks 16K & 32K'
              : isHaloIhansel
                ? 'FP8 frozen experts · −40.8 GiB'
                : isHermesLora
                  ? '84.0% SWE-Pro (+12pp) · −37% tok'
                  : isHarmonic
                    ? 'K=3→6 · 4.04 MB · 74.2 tok/s MLX'
                    : isLoopSurgery
                      ? '78.9% → 20.9% loops · 0.031 nats Δ'
                      : isSelfSpec
                        ? '1.92× lossless · 2.26× KV Bridge'
                        : isDlsa
                          ? '8 global visits · beats dense 4/4'
                          : isRco
                            ? '11.43 GB · 99.2% recovery'
                            : '12 physical → 36 visits',
      1,
      {
        color: isLoopSurgery
          ? '#ff6b6b'
          : isDlsa
            ? '#35d9ff'
            : isSelfSpec || isHaloIhansel
              ? '#4fd69a'
              : isHermesLora
                ? '#c28bff'
                : isHalo || isHaloCynoder
                  ? '#ff9e54'
                  : isHaloH200
                    ? '#4fd69a'
                    : gold,
        length: 58,
        x: 0,
      },
    )
    if (isLoopSurgery) {
      b.label(layers[16], 'Block 17 · Heads 12–17', 'surgical offset', -1, { color: '#ff6b6b', length: 34 })
      b.label(layers[22], 'Block 23 · Heads 12–17', '22.2 MB · 10 slices', 1, {
        color: '#ff9c59',
        length: 36,
      })
    } else if (isDlsa) {
      b.label(layers[5], 'Global B06', 'D-LSA sparse', -1, { color: '#35d9ff', length: 34 })
      b.label(layers[17], 'Global B18 & B24', '12× @ 1M ctx', -1, { color: '#46f5de', length: 34 })
    } else {
      b.label(
        layers[2],
        isTrellis
          ? '0.5b Cold Stream'
          : isHalo
            ? 'Triton + FA4'
            : isHaloH200
              ? 'Split-FA3'
              : isHaloCynoder
                ? '16K & 32K Fit'
                : isHaloIhansel
                  ? '48-Visit Dedup'
                  : isHermesLora
                    ? 'Hermes Agent'
                    : isHarmonic
                      ? 'Orbit-2 Sidecar'
                      : isSelfSpec
                        ? 'Loop-1 Drafter'
                        : 'Prelude',
        isTrellis
          ? 'NVMe / RAM'
          : isHalo
            ? 'skip masks'
            : isHaloH200
              ? 'CUDA graphs'
              : isHaloCynoder
                ? '3/3 loss pass'
                : isHaloIhansel
                  ? 'bias-edge split'
                  : isHermesLora
                    ? '−25% calls'
                    : isHarmonic
                      ? '4.04 MB'
                      : isSelfSpec
                        ? '1.92× lossless'
                        : '× 6',
        -1,
        {
          color: isTrellis
            ? '#64d8ff'
            : isHalo || isHaloCynoder
              ? cyan
              : isHaloH200
                ? '#35d9ff'
                : isSelfSpec || isHaloIhansel
                  ? '#4fd69a'
                  : isHermesLora
                    ? '#c28bff'
                    : mint,
          length: 34,
        },
      )
      b.label(
        layers[21],
        isTrellis
          ? '2.5b Hot Active'
          : isHalo
            ? 'BF16 Split MoE'
            : isHaloH200
              ? 'Sel-GC + SwiGLU'
              : isHaloCynoder
                ? '9.72× Geomean'
                : isHaloIhansel
                  ? 'FP8 Experts'
                  : isHermesLora
                    ? 'TRL AsyncGRPO'
                    : isHarmonic
                      ? '10/10 Cycles'
                      : isSelfSpec
                        ? '6.3M KV Bridge'
                        : 'Epilogue',
        isTrellis
          ? 'top ~4 exp'
          : isHalo
            ? '32K fit'
            : isHaloH200
              ? '123.2 GiB 32K'
              : isHaloCynoder
                ? 'RTX PRO 6000'
                : isHaloIhansel
                  ? '−40.8 GiB @ 49K'
                  : isHermesLora
                    ? '42 → 31 min'
                    : isHarmonic
                      ? 'p < 0.001'
                      : isSelfSpec
                        ? '2.00×–2.26×'
                        : '× 6',
        -1,
        {
          color: isTrellis
            ? gold
            : isHalo || isHaloCynoder
              ? '#ff7c3a'
              : isHaloH200 || isHaloIhansel
                ? '#4fd69a'
                : isSelfSpec
                  ? '#c28bff'
                  : violet,
          length: 34,
        },
      )
    }
  } else {
    b.label(
      layers[11],
      'Pass 1',
      isTrellis ? '0.5b+2b' : isHalo ? 'Triton+FA4' : isHaloH200 ? 'Split-FA3' : '12 visits',
      1,
      {
        color: cyan,
        length: 36,
      },
    )
    b.label(
      layers[23],
      'Pass 2',
      isTrellis ? tierRamLabel : isHalo ? '5.09× BF16' : isHaloH200 ? '3.20× H200' : '12 visits',
      1,
      {
        color: isHalo ? amber : isHaloH200 ? '#4fd69a' : blue,
        length: 36,
      },
    )
    b.label(
      layers[35],
      'Pass 3',
      isTrellis ? '95.7% BF16' : isHalo ? '15.9k tok/s' : isHaloH200 ? '7.8k tok/s' : '12 visits',
      1,
      {
        color: gold,
        length: 36,
      },
    )
  }

  b.label(start, 'Input', '', -1, { token: 'input', length: 40 })
  b.label(embed, 'Embedding', '', 1, { length: 36 })
  b.label(output, 'LM head', '', 1, { length: 36 })
  b.label(end, 'Next token', '', -1, { token: 'output', length: 40 })

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'model',
    layer: 1,
    layerCount: count,
    hasCustomWeights: true,
  }
}

/**
 * 3a. Inkling-2-Mini Layer Unfold (supports both 24 Physical Blocks and 48 Unrolled Visits!)
 */
export function makeInklingLayerGraph(fleetData, weights, layerNum = 1, { unrolled = false } = {}) {
  const b = makeBuilder(9200 + layerNum + (unrolled ? 100 : 0))
  const ink = fleetData.meta.inkling
  const total = unrolled ? ink.visits : ink.uniqueBlocks
  const i = Math.max(0, Math.min(total - 1, layerNum - 1))
  const isPrelude = i < 6
  const isEpi = unrolled ? i >= 42 : i >= 18
  const isCore = !isPrelude && !isEpi
  const passIdx = !isCore ? 0 : unrolled ? Math.floor((i - 6) / 12) + 1 : 0
  const physIdx = !unrolled ? i : isPrelude ? i : isEpi ? i - 24 : 6 + ((i - 6) % 12)
  const isGlobal = i % 6 === 5
  const scopeLabel = unrolled
    ? isCore
      ? `Visit ${two(layerNum)} / 48 · Core Pass ${passIdx} (Block ${two(physIdx + 1)})`
      : `Visit ${two(layerNum)} / 48 · ${isPrelude ? 'Prelude' : 'Epilogue'}`
    : `Block ${two(layerNum)} / 24 · ${isCore ? 'Looped Core ×3' : isPrelude ? 'Prelude' : 'Epilogue'}`
  const crop = k => weights?.derivedCrop(10 + ((physIdx * 3 + k) % 24), 24, 16)

  const inNorm = b.plate('mix', -10.3, 0, 0, 4.55, 1.7, mint, {
    t: 0,
    cols: 16,
    rows: 24,
    weights: crop(0),
    explain: {
      eyebrow: scopeLabel,
      meta: 'd = 2,304 · attn_norm + attn_sconv (k=4)',
      title: 'RMSNorm + Pre-Attn ShortConv (k=4)',
      body: isCore
        ? 'Normalizes the 2,304-dim residual stream and applies a 4-tap causal depthwise ShortConv (attn_sconv) before splitting into Q/K/V/Gate across 3 loop passes.'
        : 'Normalizes the 2,304-dim residual stream and applies 4-tap pre-attention ShortConv (attn_sconv) in this single-pass boundary block.',
      stat: `Physical weight block ${two(physIdx + 1)} / 24`,
    },
  })

  const projs = [
    {
      id: 'proj-0',
      y: 2.35,
      h: 1.7,
      c: cyan,
      title: 'Query projection (wq_du · 24Q)',
      note: '24 query heads × 128 dim [3,072 × 2,304] with L2 clipping & relative position projections.',
      stat: '[3,072 × 2,304] · 24Q × 128',
    },
    {
      id: 'proj-1',
      y: 0.72,
      h: 1.05,
      c: blue,
      title: 'Key projection (wk_dv + k_sconv · 8KV)',
      note: '8 grouped KV key heads × 128 dim [1,024 × 2,304] with 4-tap key ShortConv.',
      stat: '[1,024 × 2,304] · 3:1 GQA (8KV)',
    },
    {
      id: 'proj-2',
      y: -0.72,
      h: 1.05,
      c: blue,
      title: 'Value projection (wv_dv + v_sconv · 8KV)',
      note: '8 grouped KV value heads × 128 dim [1,024 × 2,304] with 4-tap value ShortConv.',
      stat: '[1,024 × 2,304] · 3:1 GQA (8KV)',
    },
    {
      id: 'proj-3',
      y: -2.2,
      h: 0.95,
      c: indigo,
      title: 'Attention output gate (gate_attn)',
      note: 'Bypasses softmax attention and multiplicatively gates the 24-head readout right before wo_ud.',
      stat: '[3,072 × 2,304] · gates wo_ud',
    },
  ].map((ms, k) => {
    const p = b.plate(ms.id, -6.9, ms.y, 0, ms.h, 2.15, ms.c, {
      rows: 24,
      cols: 16,
      t: 0.18,
      weights: crop(k + 1),
      explain: {
        eyebrow: scopeLabel,
        meta: 'Config schematic · exact shapes',
        title: ms.title,
        body: ms.note,
        stat: ms.stat,
      },
    })
    b.bundle(inNorm, p, k === 0 ? 54 : 36, { spread: 0.22, alpha: 0.26 })
    return p
  })

  const mixer = b.plate('memory', -3.35, 0, 0, 5.4, 2.15, isGlobal ? gold : blue, {
    t: 0.36,
    rows: 24,
    cols: 16,
    weights: crop(5),
    explain: {
      eyebrow: scopeLabel,
      meta: isGlobal ? 'Global Attn (8 of 48)' : 'Sliding w=1024 + Sink',
      title: isGlobal ? 'Global GQA Attention (24Q/8KV)' : 'Sliding-1024 + Sink Attention (24Q/8KV)',
      body: isGlobal
        ? 'Full-sequence 24Q/8KV global attention checkpoint (with attention sinks & log-scaling) syncing long-range reasoning across loop passes.'
        : 'Bounded 1,024-token sliding window (24Q/8KV) plus learned attention sinks keeping KV RAM tight across 48 unrolled visits.',
      stat: '24Q / 8KV × 128 heads',
    },
  })

  const outProj = b.plate('attnOut', -0.45, 0, 0, 4.8, 1.85, indigo, {
    t: 0.48,
    rows: 24,
    cols: 16,
    weights: crop(6),
    explain: {
      eyebrow: scopeLabel,
      meta: '[2,304 × 3,072]',
      title: 'Attention output projection (wo_ud)',
      body: 'Combines gate_attn-modulated 24-head attention output (3,072 dims) back into the 2,304-dim residual stream.',
      stat: '18.89 GB BF16 → 617.6 MB LookAtMyQuant GPU RAM',
    },
  })
  projs.forEach((p, k) => {
    if (k === 3) b.gateBypass(p, outProj, 36, { alpha: 0.28, yArc: -3.35 })
    else b.bundle(p, mixer, 42, { alpha: 0.25 })
  })
  b.bundle(mixer, outProj, 106, { cross: 0.28, alpha: 0.22 })

  const moeRouter = b.plate('moeMix', 2.0, 0, 0, 4.7, 1.72, isCore ? gold : violet, {
    t: 0.58,
    rows: 24,
    cols: 16,
    weights: crop(7),
    explain: {
      eyebrow: scopeLabel,
      meta: isCore ? '128 exp · top-8 · ×3 passes' : '128 exp · top-8 · boundary',
      title: 'MLP Norm + ShortConv + 128-Expert Router',
      body: 'Applies mlp_norm and mlp_sconv (k=4), then routes each token to top-8 of 128 experts (route_scale=8.0) — reused 3× in the looped core.',
      stat: 'Top-8 of 128 experts per visit',
    },
  })
  b.bundle(outProj, moeRouter, 88, { alpha: 0.28, cross: 0.48 })

  const w1 = b.plate('ffn-w1', 4.95, 1.6, 0.22, 2.3, 2.1, violet, {
    t: 0.72,
    rows: 24,
    cols: 16,
    weights: crop(8),
    explain: {
      eyebrow: scopeLabel,
      meta: '128 × [1,152 × 2,304]',
      title: 'Active MoE Gate (experts.w1)',
      body: 'SwiGLU gate slice (softcap 4.0) for the 8 active routed experts out of 128.',
      stat: 'Top-8 / 128 experts · intermediate 1,152',
    },
  })
  const w3 = b.plate('ffn-w3', 4.95, -1.6, -0.22, 2.3, 2.1, pink, {
    t: 0.72,
    rows: 24,
    cols: 16,
    weights: crop(9),
    explain: {
      eyebrow: scopeLabel,
      meta: '128 × [1,152 × 2,304]',
      title: 'Active MoE Up (experts.w3)',
      body: 'SwiGLU up slice (softcap 25.0) multiplied elementwise with gated w1 inside each active expert.',
      stat: 'Top-8 / 128 experts · intermediate 1,152',
    },
  })
  const w2 = b.plate('ffn-w2', 7.65, 0, 0, 4.7, 2.05, amber, {
    t: 0.86,
    rows: 24,
    cols: 16,
    weights: crop(10),
    explain: {
      eyebrow: scopeLabel,
      meta: '128 × [2,304 × 1,152]',
      title: 'Expert Down Projection (experts.w2)',
      body: 'Contracts the 8 active expert outputs (1,152 dims each) back to 2,304 dims weighted by router score.',
      stat: isCore ? 'Feeds next block or loops back to Block 07' : 'Feeds next sequential block',
    },
  })
  const collect = b.plate('collect', 10.3, 0, 0, 4.65, 1.85, gold, {
    t: 1,
    rows: 24,
    cols: 16,
    weights: crop(11),
    explain: {
      eyebrow: scopeLabel,
      meta: layerNum === total ? 'To LM head' : `To ${unrolled ? 'Visit' : 'Block'} ${two(layerNum + 1)}`,
      title: 'Residual merge',
      body:
        !unrolled && layerNum === 18
          ? 'At Block 18 exit, activations loop back to Block 07 twice (passes 2 & 3) before proceeding to the 6-block Epilogue.'
          : 'Adds the MoE update back onto the 2,304-dim residual stream.',
      stat: layerNum === total ? 'Next · Final readout' : `Next · #${two(layerNum + 1)}`,
    },
  })

  b.bundle(moeRouter, w1, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(moeRouter, w3, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(w1, w2, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(w3, w2, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(w2, collect, 100, { alpha: 0.26, cross: 0.45 })
  b.bypass(inNorm, moeRouter, -1, 4, cyan, 4.55)
  b.bypass(moeRouter, collect, 1, 4, isCore ? gold : violet, 4.7)

  b.label(inNorm, 'Norm + sconv', '', -1, { length: 40 })
  b.label(projs[0], 'Q · K · V · Gate', '', 1, { length: 34 })
  b.label(mixer, isGlobal ? 'Global Attn' : 'Sliding-1024', '', -1, { length: 56 })
  b.label(outProj, 'Out proj', '', 1, { length: 34 })
  b.label(w1, 'MoE SwiGLU', 'w1 · w3', 1, { length: 34 })
  b.label(w2, 'Down proj', 'w2', -1, { length: 38 })
  b.label(collect, 'Merge', '', -1, { length: 40 })

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'layer',
    layer: layerNum,
    hasCustomWeights: true,
  }
}

/**
 * 3b. Parametric LM Family Architecture Graph (HobbyLM-Embed-140M, HobbyLM-1B, CUA-S1,
 *     ZAYA1-8B, Qwen2.5-0.5B, Qwen3.5-4B, Qwen3.8-27B) — luminous Neural Atlas plates +
 *     silky Bezier fiber bundles + educational per-layer tooltips.
 */
export function makeFamilyModelGraph(spec, weights, { breakthrough = null } = {}) {
  const a = spec.archSpec
  const b = makeBuilder(a.seed || 6400)
  const N = a.layers
  const isTiny = N <= 4
  const isMuseHalo = breakthrough === 'muse-glimmer-halo-bf16' && spec.id === 'muse-glimmer-30b'
  const isVoice = breakthrough === 'fish-realtime1-mini-pratikg' && spec.id === 'realtime1-mini'
  // Closed-weight refs: honest macro black box — never print a hidden width or weight crop
  const isClosed = !!(a.closedWeight || spec.closedWeight)
  const dimNum = typeof a.dim === 'number'
  const dimText = isClosed ? 'CLOSED-WEIGHT · ESTIMATED SCALE' : dimNum ? `d = ${a.dim}` : 'Schematic widths'
  const cropText = isClosed
    ? 'No public weights · opaque envelope'
    : dimNum
      ? `Derived crop · d = ${a.dim}`
      : 'Illustrative texture · schematic widths'
  const cropOf = (seed, rows, cols) =>
    isClosed ? opaqueCells(rows * cols) : weights?.derivedCrop(seed, rows, cols)

  const startX = isTiny ? -8.4 : -11.2
  const embedX = isTiny ? -5.3 : -8.45
  const outX = isTiny ? 5.3 : 8.45
  const endX = isTiny ? 8.4 : 11.2

  const start = b.token('token', startX, isMuseHalo ? amber : a.colA, -0.05)
  start.explain = {
    eyebrow: isMuseHalo ? '@clasher11102 · Halo BF16 (2.034×)' : 'Input',
    meta: isMuseHalo ? '1× B200 · Pure BF16' : dimText,
    title: isMuseHalo ? '11-Point SFT Sweep (1K–16K · 3 Repeats)' : a.inLabel || 'Input',
    body: isMuseHalo
      ? 'Pure BF16 LoRA SFT across all 52 layers (zero quantization, 2 files + 4-line hook): 3,781 → 7,689 tok/s/GPU (2.034× geomean, 1.64×–3.54×).'
      : isClosed
        ? 'Requests enter through the public API; internal tokenization is not published.'
        : dimNum
          ? `Each input unit becomes a ${a.dim.toLocaleString('en-US')}-dim vector.`
          : 'Each observation is encoded into the shared latent world state.',
    stat: isMuseHalo ? '550 → 155 ms at 1K×1 (+6.8 GiB) · 7/7 checks' : dimText,
  }

  const embed = b.plate(
    'embed',
    embedX,
    0,
    0,
    isTiny ? 3.8 : 4.55,
    isTiny ? 2.15 : 2.5,
    isMuseHalo ? amber : a.colA,
    {
      w: 0.17,
      cols: 24,
      rows: 48,
      t: 0.02,
      cover: true,
      weights: cropOf((a.seed % 17) + 1, 48, 24),
      explain: {
        eyebrow: isMuseHalo ? '@clasher11102 · Triton Philox + CUDA Graph' : 'Model view',
        meta: isMuseHalo ? '−168 KiB/tok/layer' : 'Config schematic',
        title: isMuseHalo ? 'Fused Norms + QK-RoPE + Philox LoRA' : a.embedTitle || 'Embedding',
        body: isMuseHalo
          ? 'Regenerates rank-64 LoRA dropout masks in backward with 7-round Triton Philox instead of saving 168 KiB/tok/layer of dropped inputs & byte masks, unlocking dynamic 52-layer live residency.'
          : 'Looks up the vector for each input unit before layer 01.',
        stat: isMuseHalo ? '2.034× geomean on 1× B200 · 7 LoRA projs/L' : cropText,
      },
    },
  )

  const output = b.plate(
    'output',
    outX,
    0,
    0,
    isTiny ? 3.8 : 4.55,
    isTiny ? 2.15 : 2.5,
    isMuseHalo ? '#46f5de' : gold,
    {
      w: 0.17,
      cols: 24,
      rows: 48,
      t: 0.98,
      cover: true,
      weights: cropOf((a.seed % 19) + 2, 48, 24),
      explain: {
        eyebrow: isMuseHalo ? '@clasher11102 · 202k Vocab Head Compaction' : 'Model view',
        meta: isMuseHalo ? '3,781 → 7,689 tok/s' : 'Config schematic',
        title: isMuseHalo ? 'Compacted 202k LM Head (Masked Prompt Skip)' : a.outTitle || 'LM head',
        body: isMuseHalo
          ? 'Compacts masked prompt rows before the 202,048-token output head while keeping exact BF16 parity across all 7 Halo correctness checks on all 11 sweep points.'
          : 'Scores every candidate output from the final hidden state.',
        stat: isMuseHalo ? '550 → 155 ms (1k×1) · ~36 vs 73 B200-hrs/1B tok' : cropText,
      },
    },
  )

  const end = b.token('next', endX, isMuseHalo ? '#46f5de' : gold, 1.05)
  end.explain = {
    eyebrow: 'Readout',
    meta: dimText,
    title: a.outLabel || 'Next token',
    body: 'The chosen output feeds back in for the next step.',
    stat: 'After final layer',
  }

  const layers = []
  const spanHalf = isTiny ? 1.85 : 6.1
  for (let i = 0; i < N; i++) {
    const f = N === 1 ? 0.5 : i / (N - 1)
    const x = -spanHalf + f * (spanHalf * 2)
    const kind = a.kindAt(i)
    const accent = kind === 'full' || kind === 'option' || (kind === 'moe' && i % 4 === 0)
    const isOffloadBand = isMuseHalo && i >= 12 && i < 40 && !accent
    const col = isMuseHalo
      ? accent
        ? '#46f5de'
        : isOffloadBand
          ? blend('#4a9eff', '#4fd69a', (i - 12) / 28)
          : blend(amber, gold, f)
      : accent
        ? blend(a.colB, a.accent, 0.45)
        : blend(a.colA, a.colB, f)
    const h = isClosed ? (accent ? 5.4 : 3.9) : isTiny ? 4.4 : accent ? 5.95 : 5.55
    const d = isClosed ? (accent ? 3.1 : 2.4) : isTiny ? 2.2 : accent ? 2.5 : 2.25
    const face = b.plate('layer-' + (i + 1), x, 0, 0, h, d, col, {
      cols: isClosed ? 8 : N > 28 ? 18 : 24,
      rows: isClosed ? 12 : N > 28 ? 36 : 48,
      w: isClosed ? (accent ? 1.6 : 0.9) : N > 44 ? 0.02 : N > 28 ? 0.026 : isTiny ? 0.14 : 0.044,
      opacity: isClosed ? (accent ? 0.5 : 0.36) : accent ? 0.96 : 0.72,
      layer: i + 1,
      t: 0.08 + f * 0.84,
      dense: accent,
      kind,
      weights: isClosed
        ? opaqueCells(8 * 12)
        : weights?.derivedCrop((a.seed % 11) + i + 5, N > 28 ? 36 : 48, N > 28 ? 18 : 24),
      explain: {
        eyebrow: isMuseHalo
          ? `Halo BF16 Knapsack (2.03×) · Layer ${two(i + 1)} / ${N}`
          : `Layer ${two(i + 1)} / ${N}`,
        meta: isMuseHalo
          ? accent
            ? 'NoPE + Fused Norm'
            : isOffloadBand
              ? 'Async Pinned MLP'
              : 'Live HBM + Philox'
          : isClosed
            ? 'CLOSED-WEIGHT · ESTIMATED SCALE'
            : kind === 'moe'
              ? 'Sparse MoE'
              : kind === 'full' || kind === 'option'
                ? 'Key layer'
                : 'Dense block',
        title: a.labelAt(i),
        body: isMuseHalo
          ? 'Dynamic 52-layer knapsack keeps activations live in B200 HBM (or async-offloads up to 28 MLP gate/up pairs at short max-batch) while 7-round Triton Philox regenerates LoRA dropout masks in backward and fused Triton kernels cover 4× (1+w) RMSNorms, QK-RoPE, and sigmoid gate.'
          : a.bodyAt(i),
        stat: isMuseHalo ? '@clasher11102 · 2.034× B200 · −168 KiB/tok/L' : a.statAt(i),
      },
    })
    layers.push(face)
  }

  b.bundle(start, embed, isTiny ? 96 : 132, { alpha: 0.27, spread: 0.26, cross: 0.88 })
  b.bundle(embed, layers[0], isTiny ? 140 : 200, {
    alpha: 0.22,
    from: a.colA,
    to: layers[0].color,
    spread: 0.4,
    cross: 0.6,
  })
  for (let i = 0; i < N - 1; i++) {
    const gap = layers[i].dense || layers[i + 1].dense
    b.bundle(layers[i], layers[i + 1], isTiny ? 96 : N > 28 ? 12 : gap ? 44 : 20, {
      alpha: isTiny ? 0.25 : N > 28 ? 0.14 : 0.18,
      cross: isTiny ? 0.42 : 0.16,
      direct: !isTiny,
      spread: isTiny ? 0.22 : N > 28 ? 0.03 : 0.08,
      spark: isTiny ? 0.35 : N > 28 ? 0.09 : 0.16,
    })
  }
  b.bundle(layers[N - 1], output, isTiny ? 140 : 200, {
    alpha: 0.22,
    from: layers[N - 1].color,
    to: gold,
    spread: 0.4,
    cross: 0.6,
  })
  b.bundle(output, end, isTiny ? 96 : 132, { alpha: 0.27, spread: 0.26, cross: 0.88 })

  // Subtle top residual bypass fibers so learners see skip-connections visually (fade out on unfold!)
  if (N >= 2) {
    b.bypass(layers[0], layers[N - 1], 1, isTiny ? 3 : 4, a.accent, isTiny ? 3.2 : 4.25, true)
  }

  if (isVoice) applyVoiceDuplexLens(b, { start, embed, output, end, layers, N })

  // Synergy Wave (Data Center of Geniuses): L1-cache $0 fast path + PHCD distillation feedback arc
  if (spec.id === 'synergy' && N >= 6) {
    b.loopArc(layers[0], output, 3.4, mint, 8)
    b.loopArc(layers[5], layers[1], -3.6, gold, 10)
  }

  b.label(start, a.inLabel || 'Input', '', -1, { token: 'input', length: 40 })
  b.label(embed, a.embedTitle || 'Embedding', '', 1, { length: 38 })
  b.label(
    layers[Math.floor(N / 2)],
    isMuseHalo
      ? '52L Knapsack · 2.034× B200'
      : isVoice
        ? '@pratikg MLX 4-bit'
        : isClosed
          ? 'CLOSED-WEIGHT'
          : 'Layer stack',
    isMuseHalo
      ? '3,781 → 7,689 tok/s · BF16'
      : isVoice
        ? '105 tok/s · 22.1 GB'
        : isClosed
          ? 'ESTIMATED SCALE'
          : `× ${N}`,
    1,
    {
      length: isMuseHalo ? 56 : 44,
      color: isMuseHalo ? gold : a.colB,
      id: 'stack',
      x: 0,
    },
  )
  b.label(output, isMuseHalo ? '202k Compact Head' : a.outTitle || 'LM head', '', 1, { length: 38 })
  if (isMuseHalo) {
    b.label(layers[7], 'Triton Philox', '−168 KiB/tok', -1, { length: 34, color: amber })
    b.label(layers[35], 'Fused Norms + RoPE', '155 ms 1k×1', -1, { length: 34, color: '#46f5de' })
  } else if (isVoice) {
    b.label(layers[3], 'Full GQA Sync', '16Q/2KV', -1, { length: 34, color: '#46f5de' })
    b.label(layers[N - 1], 'ATD Turn Pulse', '126 ms / 320 ms', -1, { length: 52, color: '#46f5de' })
  } else if (isClosed) {
    const short = ['Ingest', 'Routing', 'Closed Core', 'Tool Loop', 'Verify', 'Output']
    const sides = [-1, 1, -1, -1, -1, 1]
    layers.forEach((layer, k) =>
      b.label(layer, short[k] || a.labelAt(k), '', sides[k] ?? -1, {
        length: k === 3 ? 58 : 34,
        color: k === 2 ? '#ffe6b0' : a.colA,
      }),
    )
  } else {
    for (const hl of a.highlights || []) {
      const target = layers[Math.min(N - 1, Math.max(0, hl.idx))]
      if (target) b.label(target, hl.title, hl.sub, hl.side, { length: 34, color: hl.color })
    }
  }
  b.label(end, a.outLabel || 'Next token', '', -1, { token: 'output', length: 40 })

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'model',
    layer: 1,
    layerCount: N,
    hasCustomWeights: true,
    closedWeight: isClosed,
    fx: isVoice ? { mode: 'voice-duplex', turnMs: 126, chunkMs: 320 } : null,
    fitScale: isTiny
      ? (w, h, open = 0, solo = 0) =>
          mix(Math.max(10, Math.min((w - 80) / 18.5, (h - 70) / 9.2)), baseFitScale(w, h, 1, solo), open)
      : null,
  }
}

// Closed-weight stage detail: one opaque envelope between boundary plates. Deliberately shows
// no projections, heads or FFN widths, because none are published for closed models.
function makeClosedStageGraph(spec, layerNum = 1) {
  const a = spec.archSpec
  const total = a.layers
  const i = Math.max(0, Math.min(total - 1, layerNum - 1))
  const b = makeBuilder((a.seed || 6400) + layerNum * 31)
  const eyebrow = `Stage ${two(layerNum)} / ${total} · CLOSED-WEIGHT`
  const stage = a.labelAt(i)
  const inPlate = b.plate('mix', -6.2, 0, 0, 3.6, 1.7, a.colA, {
    t: 0,
    cols: 8,
    rows: 12,
    opacity: 0.5,
    weights: opaqueCells(96),
    explain: {
      eyebrow,
      meta: 'Public interface',
      title: layerNum === 1 ? 'Public API request' : `From ${a.labelAt(i - 1)}`,
      body: 'Only the behaviour visible through the public API is drawn here.',
      stat: 'CLOSED-WEIGHT · ESTIMATED SCALE',
    },
  })
  const core = b.plate('core', 0, 0, 0, 4.6, 3.0, i === 2 ? '#ffe6b0' : a.colB, {
    t: 0.5,
    w: 2.4,
    cols: 8,
    rows: 12,
    opacity: 0.42,
    weights: opaqueCells(96),
    explain: {
      eyebrow,
      meta: 'Opaque envelope',
      title: stage,
      body: a.bodyAt(i),
      stat: a.statAt(i),
    },
  })
  const outPlate = b.plate('collect', 6.2, 0, 0, 3.6, 1.7, gold, {
    t: 1,
    cols: 8,
    rows: 12,
    opacity: 0.5,
    weights: opaqueCells(96),
    explain: {
      eyebrow,
      meta: 'Public interface',
      title: layerNum === total ? 'Public API reply' : `To ${a.labelAt(i + 1)}`,
      body: 'Internal wiring between stages is not published; arrows show order only.',
      stat: 'CLOSED-WEIGHT · ESTIMATED SCALE',
    },
  })
  b.bundle(inPlate, core, 40, { alpha: 0.18, spread: 0.2 })
  b.bundle(core, outPlate, 40, { alpha: 0.18, spread: 0.2 })
  b.label(inPlate, 'In', '', -1, { length: 40 })
  b.label(core, stage.replace(' [Closed Weights]', ''), 'CLOSED-WEIGHT', 1, { length: 44, color: '#ffe6b0' })
  b.label(outPlate, 'Out', '', -1, { length: 40 })
  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'layer',
    layer: layerNum,
    closedWeight: true,
    hasCustomWeights: true,
  }
}

/**
 * 3c. Universal Family Layer Unfold Graph — enables full Qwen4-grade pinch/wheel unfold,
 *     bank labels, layer-to-layer glide, and internal plate picking on EVERY family model
 *     (HobbyLM-Embed-140M, HobbyLM-1B, CUA-S1, ZAYA1-8B, Qwen2.5-0.5B, Qwen3.5-4B, Qwen3.8-27B)!
 */

// @pratikg voice-duplex lens for Fish Realtime-1 Mini: 128-bin log-mel causal stream entering the
// 32L audio encoder bridge, plus the 126 ms ATD turn-detection pulse around the output head.
function applyVoiceDuplexLens(b, { start, embed, output, end, layers, N }) {
  const coral = '#ff8f6b',
    teal = '#46f5de'
  start.explain = {
    eyebrow: '@pratikg · MLX 4-bit Voice Port',
    meta: '16 kHz · 128 mel',
    title: '128-mel Causal Audio Stream',
    body: 'Raw 16 kHz speech → 128-bin non-centered log-mel frames (n_fft 400, hop 160). The encoder only looks back ([255, 0] window, ~20 s), so audio streams in with no intermediate ASR transcript.',
    stat: '153 ms TTFT · 105 tok/s at 22.1 GB peak',
  }
  embed.explain = {
    eyebrow: '@pratikg · Causal Audio Encoder Bridge',
    meta: '32L · d=1,280 · 20 heads',
    title: '32L Causal Streaming Audio Encoder',
    body: 'Past-only 32-layer encoder (ffn 5,120, RoPE θ=10k) projects to output_dim 2,048 — about 13 audio tokens per second enter the DeltaNet MoE thinker directly.',
    stat: '~13 audio tok/s → 2,048-d bridge',
  }
  output.explain = {
    eyebrow: 'Companion ATD · Turn Detection',
    meta: '126 ms / 320 ms chunk',
    title: 'ATD Turn Detector + 252k Head',
    body: 'The single-stream turn detector (24 DeltaNet + 8 GQA layers) scores every 320 ms audio chunk in 126 ms (RTF 0.39) to decide when the agent may speak; replies leave through the 252,288-token head with MTP=1.',
    stat: 'RTF 0.39 on Mac · full-duplex',
  }
  end.explain = { ...end.explain, eyebrow: 'Spoken reply', meta: 'Full-duplex' }
  // 128 mel bins as a 4 × 32 luminous spectrogram ribbon between the mic token and the encoder
  const x0 = start.x + 0.55,
    x1 = embed.x - 0.55
  for (let i = 0; i < 128; i++) {
    const col = i % 32,
      row = Math.floor(i / 32)
    const x = x0 + (col / 31) * (x1 - x0)
    const amp = 0.18 * Math.sin(col * 0.7 + row * 1.3)
    b.bead(
      start,
      [x, (row - 1.5) * 0.42 + amp, 0.15],
      row % 2 ? coral : '#ffc36b',
      1.1 + (col % 4) * 0.25,
      0.55,
    )
  }
  // ATD turn pulse: a ring of beads around the output head
  for (let k = 0; k < 36; k++) {
    const th = (k / 36) * Math.PI * 2
    b.bead(output, [output.x, Math.cos(th) * 1.75, Math.sin(th) * 1.75], teal, 1.6, k % 3 ? 0.4 : 0.9)
  }
  // Duplex loop: the agent keeps listening while it speaks (overlay arc fades on unfold)
  b.loopArc(layers[N - 1], layers[0], 4.15, teal, 10)
}

export function makeFamilyLayerGraph(spec, weights, layerNum = 1) {
  const a = spec.archSpec
  if (a.closedWeight || spec.closedWeight) return makeClosedStageGraph(spec, layerNum)
  const total = a.layers
  const i = Math.max(0, Math.min(total - 1, layerNum - 1))
  const kind = a.kindAt(i)
  const b = makeBuilder((a.seed || 6400) + layerNum * 31)
  const crop = k => weights?.derivedCrop(((a.seed || 7) + i * 5 + k) % 24, 24, 16)
  const eyebrow = `Layer ${two(layerNum)} / ${total}`
  const isCua = spec.id === 'cua-s1'
  const isZaya = spec.id === 'zaya'
  const isSchematic = !!a.schematicDim || typeof a.dim !== 'number'
  const isMoe = kind === 'moe' || isZaya

  const inNorm = b.plate('mix', -10.3, 0, 0, 4.55, 1.7, a.colA, {
    t: 0,
    cols: 16,
    rows: 24,
    weights: crop(0),
    explain: {
      eyebrow,
      meta: isSchematic ? 'Domain-agnostic OPF · schematic' : `d = ${a.dim} · Config schematic`,
      title: isCua ? 'UTF-8 Byte Norm (d=128)' : isSchematic ? 'Latent Context Norm' : 'Input RMSNorm',
      body: isCua
        ? 'Normalizes the 128-dim raw UTF-8 accessibility-tree byte representation with zero subword tokenizer.'
        : isSchematic
          ? `Normalizes domain-encoded latent context states before ${a.labelAt(i)}.`
          : `Normalizes the ${a.dim.toLocaleString('en-US')}-dim residual stream before ${a.labelAt(i)}.`,
      stat: a.statAt(i),
    },
  })

  const projSpecs = isCua
    ? [
        {
          id: 'proj-0',
          y: 2.0,
          h: 1.55,
          c: a.colA,
          title: i === 0 ? 'Byte Query (4H × 32)' : 'Action Query (fill/check/click/skip)',
          note:
            i === 0
              ? '4 query heads attending across up to 224 raw UTF-8 a11y bytes.'
              : 'Queries each candidate UI action directly against the encoded screen context.',
        },
        {
          id: 'proj-1',
          y: 0,
          h: 1.45,
          c: a.colB,
          title: 'Key projection (4H × 32)',
          note: 'Compact d=128 keys keeping total model weight at just 706K params (2.8 MB).',
        },
        {
          id: 'proj-2',
          y: -2.0,
          h: 1.45,
          c: a.accent,
          title: 'Value projection (4H × 32)',
          note: 'Carries byte-level DOM attributes (name, role, type, aria-label) into the scorer.',
        },
      ]
    : isZaya
      ? [
          {
            id: 'proj-0',
            y: 2.0,
            h: 1.65,
            c: a.colA,
            title: 'Latent Conv Down-Proj',
            note: 'Compresses queries and keys via convolutional projection into CCA latent space.',
          },
          {
            id: 'proj-1',
            y: 0,
            h: 1.45,
            c: a.colB,
            title: 'Compressed Latent Keys',
            note: 'Drastically smaller KV cache footprint across 40 layers than standard GQA.',
          },
          {
            id: 'proj-2',
            y: -2.0,
            h: 1.45,
            c: a.accent,
            title: 'Compressed Latent Values',
            note: 'Stores compact value features for long-context Spot TPU & edge serving.',
          },
        ]
      : [
          {
            id: 'proj-0',
            y: 2.0,
            h: 1.75,
            c: a.colA,
            title: isSchematic ? 'Context Factor Query' : 'Query projection (q_proj)',
            note: isSchematic
              ? `${a.labelAt(i)} factorized latent query pathway (domain-defined width).`
              : `${a.labelAt(i)} query heads with RoPE positional encoding (d = ${a.dim}).`,
          },
          {
            id: 'proj-1',
            y: 0,
            h: 1.25,
            c: a.colB,
            title: 'Key projection (k_proj)',
            note: 'Grouped-query key heads minimizing KV cache memory bandwidth.',
          },
          {
            id: 'proj-2',
            y: -2.0,
            h: 1.25,
            c: indigo,
            title: 'Value projection (v_proj)',
            note: 'Grouped-query value heads read out during attention mixing.',
          },
        ]

  const projs = projSpecs.map((ms, k) => {
    const p = b.plate(ms.id, -6.9, ms.y, 0, ms.h, 2.2, ms.c, {
      rows: 24,
      cols: 16,
      t: 0.18,
      weights: crop(k + 1),
      explain: {
        eyebrow,
        meta: 'Config schematic · exact shapes',
        title: ms.title,
        body: ms.note,
        stat: `d = ${a.dim} · exact shapes`,
      },
    })
    b.bundle(inNorm, p, 48, { spread: 0.22, alpha: 0.26 })
    return p
  })

  const mixerTitle = isCua
    ? i === 0
      ? 'Byte Self-Attention (4H)'
      : 'Option-Attention Cross-Scorer'
    : isZaya
      ? 'Compressed Conv Attn (CCA)'
      : spec.id === 'hobbylm-embed'
        ? 'Bidirectional 8Q/2KV GQA'
        : 'Grouped-Query Attention'
  const mixer = b.plate('memory', -3.35, 0, 0, 5.4, 2.15, a.colB, {
    t: 0.36,
    rows: 24,
    cols: 16,
    weights: crop(4),
    explain: {
      eyebrow,
      meta: 'Config schematic',
      title: mixerTitle,
      body: a.bodyAt(i),
      stat: a.statAt(i),
    },
  })
  projs.forEach(p => b.bundle(p, mixer, 44, { alpha: 0.25 }))

  const outProj = b.plate('attnOut', -0.45, 0, 0, 4.8, 1.85, indigo, {
    t: 0.48,
    rows: 24,
    cols: 16,
    weights: crop(5),
    explain: {
      eyebrow,
      meta: `[${a.dim} × ${a.dim}]`,
      title: isZaya ? 'CCA Up-Proj + Residual Scalar' : 'Output projection (o_proj)',
      body: isZaya
        ? 'Lifts CCA attention readout back to d=2,048 with learnable residual scaling.'
        : `Combines attention heads back into the ${a.dim.toLocaleString('en-US')}-dim residual stream.`,
      stat: `[${a.dim} × ${a.dim}] · residual add`,
    },
  })
  b.bundle(mixer, outProj, 108, { cross: 0.28, alpha: 0.22 })

  const ffnNorm = b.plate('moeMix', 2.0, 0, 0, 4.7, 1.72, isMoe ? a.accent : indigo, {
    t: 0.58,
    rows: 24,
    cols: 16,
    weights: crop(6),
    explain: {
      eyebrow,
      meta: isMoe ? 'Sparse MoE Router' : 'Dense SwiGLU Norm',
      title: isZaya
        ? 'ZAYA 3L Non-Linear Router'
        : spec.id === 'hobbylm-embed' && isMoe
          ? 'Dropless Sigmoid Router (top-8 / 32)'
          : isMoe
            ? 'Sparse MoE Router'
            : 'Post-Attention Norm',
      body: isMoe
        ? 'Scores sparse experts and activates only the top subset for each token — keeping active FLOPs tiny.'
        : 'Normalizes post-attention activations before the dense feed-forward network.',
      stat: a.statAt(i),
    },
  })
  b.bundle(outProj, ffnNorm, 90, { alpha: 0.28, cross: 0.48 })

  const w1 = b.plate('ffn-w1', 4.95, 1.55, 0.22, 2.35, 2.1, violet, {
    t: 0.72,
    rows: 24,
    cols: 16,
    weights: crop(7),
    explain: {
      eyebrow,
      meta: isMoe ? 'Active Expert Bank A' : 'SwiGLU Gate (w1)',
      title: isMoe ? 'Routed Experts · Gate (w1)' : 'FFN Gate projection (w1)',
      body: isMoe
        ? 'Active routed SwiGLU experts selected for this token.'
        : 'SiLU-gated expansion layer inside the feed-forward block.',
      stat: `SiLU gate · d = ${a.dim}`,
    },
  })
  const w3 = b.plate('ffn-w3', 4.95, -1.55, -0.22, 2.35, 2.1, pink, {
    t: 0.72,
    rows: 24,
    cols: 16,
    weights: crop(8),
    explain: {
      eyebrow,
      meta: isMoe ? 'Active Expert Bank B' : 'SwiGLU Up (w3)',
      title: isMoe ? 'Routed Experts · Up (w3)' : 'FFN Up projection (w3)',
      body: isMoe
        ? 'Parallel up-projection inside the active sparse experts.'
        : 'Elementwise multiplier paired with SiLU(w1).',
      stat: `Elementwise product · d = ${a.dim}`,
    },
  })
  const w2 = b.plate('ffn-w2', 7.65, 0, 0, 4.7, 2.05, amber, {
    t: 0.86,
    rows: 24,
    cols: 16,
    weights: crop(9),
    explain: {
      eyebrow,
      meta: isMoe ? 'Weighted Expert Sum' : 'SwiGLU Down (w2)',
      title: isMoe ? 'Expert Down & Merge (w2)' : 'FFN Down projection (w2)',
      body: `Contracts expanded hidden features back to ${a.dim.toLocaleString('en-US')} dimensions.`,
      stat: `Projects back to d = ${a.dim}`,
    },
  })
  const collect = b.plate('collect', 10.3, 0, 0, 4.65, 1.85, gold, {
    t: 1,
    rows: 24,
    cols: 16,
    weights: crop(10),
    explain: {
      eyebrow,
      meta: layerNum === total ? `To ${a.outTitle || 'LM head'}` : `To Layer ${two(layerNum + 1)}`,
      title: 'Residual merge',
      body:
        layerNum === total
          ? `Adds the final layer update and forwards directly into ${a.outTitle || 'the output head'}.`
          : `Adds the block update onto the residual stream entering Layer ${two(layerNum + 1)}.`,
      stat: layerNum === total ? `Next · ${a.outLabel || 'Output'}` : `Next · Layer ${two(layerNum + 1)}`,
    },
  })

  b.bundle(ffnNorm, w1, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(ffnNorm, w3, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(w1, w2, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(w3, w2, 60, { alpha: 0.25, spread: 0.2 })
  b.bundle(w2, collect, 102, { alpha: 0.26, cross: 0.45 })
  b.bypass(inNorm, ffnNorm, -1, 4, a.colA, 4.55)
  b.bypass(ffnNorm, collect, 1, 4, a.accent, 4.7)

  b.label(inNorm, isCua ? 'Byte Norm' : 'RMSNorm', '', -1, { length: 40 })
  b.label(projs[0], isCua ? 'Q · K · V (4H)' : isZaya ? 'CCA Latent' : 'Q · K · V', '', 1, { length: 34 })
  b.label(
    mixer,
    isCua ? (i === 0 ? 'Byte Attn' : 'Option-Attn') : isZaya ? 'CCA Mixer' : 'GQA Attn',
    '',
    -1,
    {
      length: 56,
    },
  )
  b.label(outProj, 'Out proj', '', 1, { length: 34 })
  b.label(w1, isMoe ? 'Sparse MoE' : 'SwiGLU', isMoe ? 'routed' : 'w1 · w3', 1, { length: 34 })
  b.label(w2, 'Down proj', 'w2', -1, { length: 38 })
  b.label(collect, 'Merge', '', -1, { length: 40 })

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'layer',
    layer: layerNum,
    hasCustomWeights: true,
  }
}

// Closed-weight frontier horizon: ellipse centre / radii and angular slots for the 3 references
const FRONTIER_RING = Object.freeze({ rx: 11.0, ry: 5.0, cy: 0.6 })
const FRONTIER_HORIZON = Object.freeze([
  { id: 'gpt-6.3-astra', th: (200 * Math.PI) / 180, col: '#ffcf8a' },
  { id: 'gemini-4-neon', th: Math.PI / 2, col: '#ff9c59' },
  { id: 'claude-opus-5.5', th: (-20 * Math.PI) / 180, col: '#e0915a' },
])

// Flat, low-energy cell texture for closed-weight black boxes (no public weights exist to sample)
function opaqueCells(n) {
  const out = new Int8Array(n)
  for (let i = 0; i < n; i++) out[i] = 10 + ((i * 37) % 7)
  return out
}

/**
 * 4. SLM Network (11 Active Models across 6 LM Families around functional-sr :8749)
 *    EVERY model is rendered as a genuine luminous miniature Neural-Atlas weight-matrix stack,
 *    grouped cleanly by LM family with silky additive routing fibers!
 */
export function makeSLMNetworkGraph(
  fleetData,
  weights,
  selectedId = 'voltron-1.3',
  { solarScale = false } = {},
) {
  const models = allNetworkModels(fleetData)
  if (solarScale) return makeSolarScaleGraph(models, weights, selectedId)
  const b = makeBuilder(5510)

  // Central functional-sr :8749 router luminous orb + crystalline routing plate
  const famCount = new Set(models.filter(m => m.family && m.family !== 'fleet').map(m => m.family)).size
  const openCount = models.filter(m => !m.closedWeight).length
  const hub = b.token('hub', 0, mint, 0.5, 0, 0)
  hub.explain = {
    eyebrow: `Local SLM Router · ${famCount} LM Families`,
    meta: 'opt-in local bridge',
    title: 'functional-sr · engram L1',
    body: `Routes live requests across ${openCount} open-weight models from ${famCount} LM families via Known-State Shield, HobbyLM semantic retrieval, CUA-S1 GUI gating, and disagreement escalation. Zero cross-family weight sharing; the faint outer ring holds closed-weight frontier references for scale only.`,
    stat: 'Tap any glowing model stack to inspect or open its 3D architecture',
  }
  const hubPlate = b.plate('hub-plate', 0, 0, 0, 1.45, 1.25, mint, {
    w: 0.04,
    cols: 16,
    rows: 16,
    opacity: 0.72,
    t: 0.5,
    weights: weights?.layerGate(2),
    explain: hub.explain,
  })
  b.label(hubPlate, 'functional-sr :8749', `${famCount} families · L1`, -1, { color: mint, length: 28 })

  const placements = [
    // Top arc: Liquid · LFM3 & Inkling
    {
      id: 'voltron-1.2',
      x: -5.3,
      y: 3.45,
      z: -0.25,
      sheets: 5,
      h: 1.45,
      d: 1.0,
      colA: mint,
      colB: cyan,
      side: 1,
      tag: '1.99B',
    },
    {
      id: 'voltron-1.3',
      x: -0.4,
      y: 3.75,
      z: 0.2,
      sheets: 7,
      h: 1.9,
      d: 1.32,
      colA: mint,
      colB: violet,
      side: 1,
      tag: '1.99B',
    },
    {
      id: 'inkling-2',
      x: 4.8,
      y: 3.35,
      z: 0.2,
      sheets: 6,
      h: 1.7,
      d: 1.18,
      colA: cyan,
      colB: pink,
      side: 1,
      loop: true,
      tag: '26.4B',
    },
    // Left flank: HobbyLM (Fuel Labs) & CUA-S1
    {
      id: 'hobbylm-140m',
      x: -8.3,
      y: 1.3,
      z: 0.15,
      sheets: 4,
      h: 1.15,
      d: 0.88,
      colA: '#4fd69a',
      colB: cyan,
      side: 1,
      tag: '140M',
    },
    {
      id: 'hobbylm-1b',
      x: -8.2,
      y: -1.4,
      z: 0.15,
      sheets: 5,
      h: 1.32,
      d: 0.96,
      colA: '#4fd69a',
      colB: blue,
      side: -1,
      tag: '1.0B',
    },
    {
      id: 'cua-s1',
      x: -4.55,
      y: 1.05,
      z: 0.35,
      sheets: 2,
      h: 0.96,
      d: 0.78,
      colA: '#ff9c59',
      colB: gold,
      side: 1,
      tag: '706K',
    },
    // Right flank: Meta · Muse Glimmer & Zyphra · ZAYA
    {
      id: 'muse-glimmer-30b',
      x: 8.5,
      y: 2.35,
      z: 0.15,
      sheets: 6,
      h: 1.72,
      d: 1.2,
      colA: '#4a9eff',
      colB: '#46f5de',
      side: 1,
      tag: '30B',
    },
    {
      id: 'zaya',
      x: 8.2,
      y: 0.35,
      z: -0.1,
      sheets: 5,
      h: 1.52,
      d: 1.08,
      colA: '#ff7aa8',
      colB: violet,
      side: 1,
      ghost: true,
      tag: '8.3B',
    },
    // Bottom arc: Qwen · Alibaba (0.5B -> 4B -> 27B -> 35B)
    {
      id: 'qwen-0.5b',
      x: -5.8,
      y: -3.55,
      z: 0.15,
      sheets: 4,
      h: 1.18,
      d: 0.9,
      colA: '#6ea8ff',
      colB: indigo,
      side: -1,
      tag: '0.5B',
    },
    {
      id: 'qwen3.5-4b',
      x: -1.8,
      y: -3.7,
      z: 0.2,
      sheets: 5,
      h: 1.5,
      d: 1.1,
      colA: blue,
      colB: violet,
      side: -1,
      tag: '4.2B',
    },
    {
      id: 'qwen3.8-27b',
      x: 2.5,
      y: -3.7,
      z: 0.2,
      sheets: 6,
      h: 1.8,
      d: 1.25,
      colA: indigo,
      colB: pink,
      side: -1,
      tag: '27B',
    },
    {
      id: 'qwen4-35b',
      x: 6.7,
      y: -3.35,
      z: 0.2,
      sheets: 7,
      h: 1.9,
      d: 1.3,
      colA: violet,
      colB: pink,
      side: -1,
      tag: '35B',
    },
    // Inner flank: Fish Audio voice agent & JEPA latent world model
    {
      id: 'jepa-anything',
      x: -2.35,
      y: 1.75,
      z: 0.3,
      sheets: 4,
      h: 1.1,
      d: 0.84,
      colA: '#3be8b0',
      colB: '#46b8ff',
      side: 1,
      tag: 'OPF',
    },
    {
      id: 'realtime1-mini',
      x: 3.9,
      y: 1.25,
      z: 0.3,
      sheets: 6,
      h: 1.6,
      d: 1.12,
      colA: '#ff8f6b',
      colB: gold,
      side: 1,
      tag: '36B',
    },
    // Outer frontier horizon: closed-weight references (opaque black boxes, never routed locally)
    ...FRONTIER_HORIZON.map(f => ({
      id: f.id,
      x: Math.cos(f.th) * FRONTIER_RING.rx,
      y: FRONTIER_RING.cy + Math.sin(f.th) * FRONTIER_RING.ry,
      z: -0.4,
      sheets: 3,
      h: 1.15,
      d: 0.9,
      colA: '#f6b756',
      colB: f.col,
      side: 1,
      closed: true,
      tag: 'CLOSED-WEIGHT',
    })),
  ]

  const anchors = new Map()
  placements.forEach((pl, mIdx) => {
    const m = models.find(x => x.id === pl.id)
    if (!m) return
    const selected = pl.id === selectedId
    const stackPlates = []
    const span = (pl.sheets - 1) * 0.22
    for (let s = 0; s < pl.sheets; s++) {
      const sx = pl.x - span / 2 + s * 0.22
      const frac = s / Math.max(1, pl.sheets - 1)
      const col = blend(pl.colA, pl.colB, frac)
      const p = b.plate(
        `model:${m.id}` + (s === Math.floor(pl.sheets / 2) ? '' : ':' + s),
        sx,
        pl.y,
        pl.z,
        pl.h,
        pl.d,
        col,
        {
          w: 0.032,
          cols: 16,
          rows: 24,
          opacity: pl.closed ? (selected ? 0.62 : 0.3) : pl.ghost ? 0.52 : selected ? 0.98 : 0.82,
          t: 0.14 + mIdx * 0.07,
          // Closed-weight refs get a flat opaque texture: there are no public weights to show
          weights: pl.closed
            ? opaqueCells(24 * 16)
            : m.id === 'voltron-1.3'
              ? weights?.layerSub(s * 3, 0)
              : weights?.derivedCrop(mIdx * 7 + s, 24, 16),
          explain: {
            eyebrow: `${m.familyLabel || 'SLM'} · ${m.status}`,
            meta: pl.closed ? 'ESTIMATED · CLOSED-WEIGHT' : pl.tag,
            title: m.name,
            body: `${m.arch}. ${m.reuse}.`,
            stat: m.speed,
          },
        },
      )
      stackPlates.push(p)
    }
    for (let s = 0; s < stackPlates.length - 1; s++) {
      b.bundle(stackPlates[s], stackPlates[s + 1], 6, {
        alpha: pl.ghost ? 0.12 : 0.22,
        spread: 0.05,
        cross: 0.25,
        direct: true,
        spark: 0.2,
      })
    }
    if (pl.loop) {
      b.loopArc(stackPlates[stackPlates.length - 1], stackPlates[0], pl.y + pl.h * 0.82, gold, 8)
    }
    const centerPlate = stackPlates[Math.floor(stackPlates.length / 2)]
    anchors.set(m.id, centerPlate)
    b.label(centerPlate, m.name.replace(' (Nano & 4B)', '').replace('ChatGPT · ', ''), pl.tag, pl.side, {
      color: selected ? mint : pl.colA,
      length: 25,
      id: `model:${m.id}`,
    })
    if (pl.closed) return

    // Fine additive fiber-optic routing curve from functional-sr :8749 to this model stack
    const strands = selected ? 10 : pl.ghost ? 4 : 5
    for (let k = 0; k < strands; k++) {
      const a = [0, 0, 0]
      const d = [pl.x + (k - strands / 2) * 0.06, pl.y, pl.z]
      const mx = pl.x * 0.5 + b.between(-0.4, 0.4)
      const my = pl.y * 0.5 + b.between(-0.35, 0.35)
      const mz = 0.72 + b.between(-0.22, 0.22)
      b.wire(
        hub,
        centerPlate,
        a,
        [mx * 0.7, my * 0.7, mz],
        [mx * 1.25, my * 1.25, mz * 0.8],
        d,
        mint,
        pl.colA,
        pl.ghost ? 0.14 : selected ? 0.36 : 0.18,
        b.between(0.14, 0.3),
        0.1,
        0.9,
        k % 2 === 0,
      )
    }
  })

  // Golden disagreement-escalation arc from Voltron-1.3-mini -> Inkling-2-Mini
  const vAnchor = anchors.get('voltron-1.3')
  const iAnchor = anchors.get('inkling-2')
  if (vAnchor && iAnchor) {
    for (let k = 0; k < 8; k++) {
      const oz = (k - 3.5) * 0.1
      b.wire(
        vAnchor,
        iAnchor,
        [vAnchor.x + 0.8, vAnchor.y, oz],
        [1.5, 4.65 + oz * 0.35, 0.9 + oz],
        [3.3, 4.35 + oz * 0.35, 0.9 + oz],
        [iAnchor.x - 0.6, iAnchor.y, oz],
        gold,
        amber,
        0.34,
        0.22 + k * 0.02,
        0.2,
        0.85,
        true,
      )
    }
  }

  // Faint frontier horizon ring (closed-weight scale references live on it, unrouted)
  const ringSeg = 24
  for (let k = 0; k < ringSeg; k++) {
    const t0 = (k / ringSeg) * Math.PI * 2,
      t1 = ((k + 1) / ringSeg) * Math.PI * 2
    const kk = (4 / 3) * Math.tan((t1 - t0) / 4)
    const { rx, ry, cy } = FRONTIER_RING
    const P = t => [Math.cos(t) * rx, cy + Math.sin(t) * ry, -0.4]
    const D = t => [-Math.sin(t) * rx, Math.cos(t) * ry, 0]
    const p0 = P(t0),
      p3 = P(t1),
      d0 = D(t0),
      d1 = D(t1)
    b.wire(
      hub,
      hub,
      p0,
      [p0[0] + kk * d0[0], p0[1] + kk * d0[1], -0.4],
      [p3[0] - kk * d1[0], p3[1] - kk * d1[1], -0.4],
      p3,
      '#f6b756',
      '#ffcf8a',
      0.07,
      0.18,
      0,
      1,
      false,
    )
  }

  // Amber LoRA adapter link: CUA-S1-4B rides frozen Qwen3.5-4B backbone
  const cuaAnchor = anchors.get('cua-s1')
  const q4bAnchor = anchors.get('qwen3.5-4b')
  if (cuaAnchor && q4bAnchor) {
    for (let k = 0; k < 5; k++) {
      const oz = (k - 2) * 0.08
      b.wire(
        cuaAnchor,
        q4bAnchor,
        [cuaAnchor.x, cuaAnchor.y - 0.4, oz],
        [cuaAnchor.x + 0.4, -1.9, 0.6 + oz],
        [q4bAnchor.x - 0.7, -2.5, 0.6 + oz],
        [q4bAnchor.x, q4bAnchor.y + 0.6, oz],
        '#ff9c59',
        '#6ea8ff',
        0.26,
        0.2 + k * 0.02,
        0.3,
        0.75,
        k % 2 === 0,
      )
    }
  }

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'model',
    layer: 1,
    layerCount: 0,
    staticLayout: true,
    hasCustomWeights: true,
    solarScale: false,
    fitScale: (w, h) => Math.max(8, Math.min((w - 64) / 23.2, (h - 56) / 13.6)),
  }
}

// ─── Solar-System Planetary Scale View (#network?scale=solar) ──────────────────────────────
// Every model becomes a body whose radius is log-compressed from its resident footprint
// (open weights) or an order-of-magnitude estimate (closed weights, stamped as such).
// GPU resources (geometries, CanvasTextures, materials) are cached once per planetKind at
// module level; each graph only creates lightweight Mesh/Line wrappers, so repeated
// switches never leak GPU allocations (gl.js does not dispose graph.extras).
const SOLAR_KINDS = Object.freeze({
  asteroid: { base: '#8a7f74', alt: '#5e554c', style: 'crater' },
  comet: { base: '#9fc4cf', alt: '#6f97a6', style: 'ice', tail: '#8fd3e8' },
  moon: { base: '#9a9aa2', alt: '#6c6c76', style: 'crater' },
  terrestrial: { base: '#3f7fb0', alt: '#4f9a62', style: 'continents' },
  rocky: { base: '#a8643e', alt: '#7a4630', style: 'crater' },
  ocean: { base: '#2f6fa8', alt: '#5aa2c8', style: 'ocean' },
  ice: { base: '#8fc6d6', alt: '#c8a07e', style: 'ice' },
  'gas-copper': { base: '#b8744a', alt: '#d39a6a', style: 'bands' },
  'gas-amber': { base: '#c4924a', alt: '#a8703a', style: 'bands', ring: true },
  sun: { base: '#d08a38', alt: '#b86a28', style: 'sun' },
})

export function solarPlanetKinds() {
  return Object.keys(SOLAR_KINDS)
}

const solarCache = { sphere: null, ring: null, kinds: new Map(), orbits: new Map(), orbitMat: null }

function solarSphere() {
  if (!solarCache.sphere) solarCache.sphere = new THREE.SphereGeometry(1, 40, 24)
  return solarCache.sphere
}

function solarTexture(kind, spec) {
  if (typeof document === 'undefined') return null
  const W = 256,
    H = 128
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const rand = randomSeed([...kind].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7))
  ctx.fillStyle = spec.base
  ctx.fillRect(0, 0, W, H)
  if (spec.style === 'bands' || spec.style === 'sun') {
    for (let y = 0; y < H; y += 2) {
      const f = 0.5 + 0.5 * Math.sin(y * 0.19 + Math.sin(y * 0.05) * 2.4)
      ctx.fillStyle = blend(spec.base, spec.alt, spec.style === 'sun' ? f * 0.45 : f * 0.8)
      ctx.fillRect(0, y, W, 2)
    }
    const spots = spec.style === 'sun' ? 140 : 6
    for (let i = 0; i < spots; i++) {
      ctx.fillStyle = blend(spec.alt, spec.base, rand() * 0.6)
      ctx.globalAlpha = spec.style === 'sun' ? 0.35 : 0.55
      ctx.beginPath()
      const r = spec.style === 'sun' ? 1 + rand() * 3 : 4 + rand() * 7
      ctx.ellipse(rand() * W, H * 0.2 + rand() * H * 0.6, r * 1.8, r, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  } else {
    const blobs = spec.style === 'ocean' ? 26 : spec.style === 'continents' ? 34 : 60
    for (let i = 0; i < blobs; i++) {
      ctx.globalAlpha = spec.style === 'crater' ? 0.45 : 0.75
      ctx.fillStyle = spec.style === 'crater' ? blend(spec.alt, '#2a2a30', rand() * 0.3) : spec.alt
      ctx.beginPath()
      const r = spec.style === 'crater' ? 2 + rand() * 6 : 4 + rand() * 14
      ctx.ellipse(rand() * W, H * 0.12 + rand() * H * 0.76, r * 1.6, r, rand() * 3, 0, Math.PI * 2)
      ctx.fill()
    }
    if (spec.style === 'ice' || spec.style === 'continents' || spec.style === 'ocean') {
      ctx.globalAlpha = spec.style === 'ice' ? 0.7 : 0.55
      ctx.fillStyle = '#d6e4ea'
      ctx.fillRect(0, 0, W, H * 0.07)
      ctx.fillRect(0, H * 0.93, W, H * 0.07)
    }
  }
  ctx.globalAlpha = 1
  const tex = new THREE.CanvasTexture(canvas)
  tex.anisotropy = 2
  return tex
}

function solarKind(kind) {
  const key = SOLAR_KINDS[kind] ? kind : 'rocky'
  if (solarCache.kinds.has(key)) return solarCache.kinds.get(key)
  const spec = SOLAR_KINDS[key]
  const map = solarTexture(key, spec)
  const isSun = key === 'sun'
  const body = isSun
    ? new THREE.MeshBasicMaterial({ color: map ? 0xffffff : spec.base, map })
    : new THREE.MeshLambertMaterial({
        color: map ? 0xd8d8d8 : spec.base,
        map,
        emissive: new THREE.Color(spec.base).multiplyScalar(0.14),
      })
  if (map && !isSun) body.color.set(0xb8b8b8)
  const rim = new THREE.MeshBasicMaterial({
    color: isSun ? '#ff9c40' : spec.alt,
    transparent: true,
    opacity: isSun ? 0.16 : 0.12,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const corona = isSun
    ? new THREE.MeshBasicMaterial({
        color: '#ff8a30',
        transparent: true,
        opacity: 0.06,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    : null
  const ring = spec.ring
    ? new THREE.MeshBasicMaterial({
        color: '#b89466',
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    : null
  const entry = { spec, body, rim, corona, ring }
  solarCache.kinds.set(key, entry)
  return entry
}

function solarOrbitLine(rx, ry) {
  const key = rx.toFixed(2) + ':' + ry.toFixed(2)
  if (!solarCache.orbits.has(key)) {
    const pts = []
    for (let a = 0; a <= 128; a++) {
      const th = (a / 128) * Math.PI * 2
      pts.push(new THREE.Vector3(Math.cos(th) * rx, Math.sin(th) * ry, -0.6))
    }
    solarCache.orbits.set(key, new THREE.BufferGeometry().setFromPoints(pts))
  }
  if (!solarCache.orbitMat) {
    solarCache.orbitMat = new THREE.LineBasicMaterial({ color: 0x3a5272, transparent: true, opacity: 0.42 })
  }
  return new THREE.Line(solarCache.orbits.get(key), solarCache.orbitMat)
}

// Radius ∝ footprint^0.2: 2.8 MB → 0.10, 1.5 GB → 0.35, 22.1 GB → 0.59, 950 GB → 1.27 (sun ×1.3)
export function solarRadius(scaleMassGb, planetKind) {
  const gb = Math.max(0.001, Number(scaleMassGb) || 0.001)
  const r = 0.1 * Math.pow(gb / 0.003, 0.2)
  return planetKind === 'sun' ? r * 1.3 : r
}

const SOLAR_ORBITS = [
  { rx: 3.25, ry: 2.35 },
  { rx: 5.95, ry: 3.6 },
  { rx: 8.7, ry: 4.65 },
]
// orbit index + angle (degrees). Sun (largest estimated mass) sits at the centre.
const SOLAR_SLOTS = {
  'qwen-0.5b': [0, 0],
  'hobbylm-1b': [0, 60],
  'jepa-anything': [0, 120],
  'voltron-1.3': [0, 180],
  'voltron-1.2': [0, 240],
  'qwen3.5-4b': [0, 300],
  zaya: [1, 30],
  'qwen3.8-27b': [1, 90],
  'muse-glimmer-30b': [1, 150],
  'inkling-2': [1, 210],
  'qwen4-35b': [1, 270],
  'realtime1-mini': [1, 330],
  'claude-opus-5.5': [2, 0],
  'hobbylm-140m': [2, 122],
  'gpt-6.3-astra': [2, 180],
  'cua-s1': [2, 302],
}

function fmtMass(gb) {
  if (gb == null) return ''
  if (gb < 0.01) return `${(gb * 1000).toFixed(1)} MB`
  if (gb < 1) return `${Math.round(gb * 1000)} MB`
  return `${gb < 10 ? gb.toFixed(2) : gb.toFixed(1)} GB`
}

function makeSolarScaleGraph(models, weights, selectedId) {
  const b = makeBuilder(6610)
  const extras = []
  const sunLight = new THREE.PointLight(0xffd7a0, Math.PI * 0.78, 0, 0)
  sunLight.position.set(0, 0, 0.4)
  const ambient = new THREE.AmbientLight(0xa8b8d0, Math.PI * 0.12)
  extras.push(sunLight, ambient)
  for (const o of SOLAR_ORBITS) extras.push(solarOrbitLine(o.rx, o.ry))

  // Faint main-belt dust between the ocean worlds and the gas giants (owned by an inert anchor node)
  const belt = { id: 'solar-belt', x: 0, y: 0, z: -0.6, w: 0.01, h: 0.01, d: 0.01, color: '#6a7f99', t: 0.5 }
  b.nodes.push(belt)
  for (let i = 0; i < 90; i++) {
    const th = (i / 90) * Math.PI * 2 + b.between(-0.03, 0.03)
    const k = 7.25 + b.between(-0.22, 0.22)
    b.bead(belt, [Math.cos(th) * k, Math.sin(th) * k * 0.55, -0.6], '#6a7f99', b.between(0.6, 1.3), 0.18)
  }

  models.forEach((m, mIdx) => {
    const kind = m.planetKind || 'rocky'
    const isSun = kind === 'sun'
    const slot = SOLAR_SLOTS[m.id]
    if (!isSun && !slot) return
    const r = solarRadius(m.scaleMassGb ?? m.sizeGb, kind)
    let x = 0,
      y = 0
    if (!isSun) {
      const o = SOLAR_ORBITS[slot[0]]
      const th = (slot[1] * Math.PI) / 180
      x = Math.cos(th) * o.rx
      y = Math.sin(th) * o.ry
    }
    const z = 0
    const res = solarKind(kind)
    const body = new THREE.Mesh(solarSphere(), res.body)
    body.position.set(x, y, z)
    body.scale.setScalar(r)
    body.rotation.set(0.35, mIdx * 0.7, 0.12)
    extras.push(body)
    const rim = new THREE.Mesh(solarSphere(), res.rim)
    rim.position.set(x, y, z)
    rim.scale.setScalar(r * (isSun ? 1.16 : 1.1))
    extras.push(rim)
    if (res.corona) {
      const corona = new THREE.Mesh(solarSphere(), res.corona)
      corona.position.set(x, y, z)
      corona.scale.setScalar(r * 1.42)
      extras.push(corona)
    }
    if (res.ring) {
      if (!solarCache.ring) solarCache.ring = new THREE.RingGeometry(1.3, 1.95, 64)
      const ring = new THREE.Mesh(solarCache.ring, res.ring)
      ring.position.set(x, y, z)
      ring.scale.setScalar(r)
      ring.rotation.set(1.18, 0.18, 0.32)
      extras.push(ring)
    }
    const selected = m.id === selectedId
    const closed = !!m.closedWeight
    const size = r * 2.05
    // Invisible dark-obsidian pick plate with opacity > 0.15 so gl.js raycast selects EVERY planet cleanly
    const hit = b.plate('model:' + m.id, x, y, z, size, 0.04, '#070a11', {
      w: size,
      cols: 4,
      rows: 4,
      opacity: selected ? 0.22 : 0.18,
      t: 0.1 + mIdx * 0.05,
      weights: new Int8Array(16),
      explain: {
        eyebrow: `${m.familyLabel || 'Model'} · ${m.status || ''}`.trim(),
        meta: closed ? 'ESTIMATED · CLOSED-WEIGHT' : `${kind} · ${fmtMass(m.scaleMassGb)}`,
        title: m.name || m.id,
        body: closed
          ? `Order-of-magnitude scale envelope only (~${Math.round(m.scaleMassGb)} GB); layer count, width and parameters are not public.`
          : `${m.arch || 'Open-weight model'}. Radius scales with the ${fmtMass(m.scaleMassGb)} resident footprint.`,
        stat: closed ? 'CLOSED-WEIGHT · ESTIMATED SCALE' : m.speed || fmtMass(m.scaleMassGb),
      },
    })
    if (kind === 'comet') {
      // Ion tail always points away from the central star
      const len = Math.hypot(x, y) || 1
      for (let t = 1; t <= 12; t++) {
        const f = t * 0.11
        b.bead(hit, [x + (x / len) * f, y + (y / len) * f, z], res.spec.tail, 2.4 - t * 0.16, 0.42 - t * 0.03)
      }
    }

    const side = isSun ? 1 : y >= -0.01 ? 1 : -1
    b.label(
      hit,
      String(m.name || m.id)
        .replace(' (Nano & 4B)', '')
        .replace('ChatGPT · ', ''),
      closed ? 'CLOSED · EST.' : fmtMass(m.scaleMassGb),
      side,
      { color: selected ? mint : m.familyColor || mint, length: isSun ? 34 : 22, id: `model:${m.id}` },
    )
  })

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    extras,
    solarScale: true,
    mode: 'model',
    layer: 1,
    layerCount: 0,
    staticLayout: true,
    hasCustomWeights: true,
    fitScale: (w, h) => Math.max(8, Math.min((w - 48) / 20.4, (h - 56) / 10.6)),
  }
}

const SLICE_FINISH = [690.1, 366.0, 333.0, 797.5, 796.3, 797.5]

/**
 * 5. GCP Spot TPU Swarm & 10,209-Item Dual Galaxies (inside the exact same 3-pass bloom Renderer!)
 *    Luminous miniature Voltron weight-replica TPU slice banks + glowing Bend-2 KV fork + 10,209 real items!
 */
export function makeSwarmTraceGraph(
  fleetData,
  weights,
  { frontierS = 797.5, benchFilter = -1, selectedItem = -1 } = {},
) {
  const b = makeBuilder(2026)
  const { items, sectors, meta } = fleetData
  const n = items.count
  const pos = new Float32Array(n * 3)
  const col = new Float32Array(n * 3)
  const sz = new Float32Array(n)
  const outAttr = new Float32Array(n)
  const vis = new Float32Array(n)
  const flash = new Float32Array(n)

  const seen = new Int32Array(meta.benches.length)
  const tMax = meta.accounting.tMaxS
  const pal = OUTCOME_META.map(o => new THREE.Color(o.color))

  function halton2(k) {
    let f = 0.5,
      r = 0,
      m = k + 1
    while (m > 0) {
      r += f * (m & 1)
      m >>= 1
      f *= 0.5
    }
    return r
  }

  const GALAXY_Y = -0.55
  const GALAXY_X = 4.95
  const GALAXY_R = 3.55

  for (let i = 0; i < n; i++) {
    const bi = items.bench[i]
    const out = items.outcome[i]
    const nt = items.tokens[i]
    const sec = sectors[bi]
    const rank = seen[bi]++
    const theta = sec.start + (0.04 + 0.92 * halton2(rank)) * sec.span
    const itemT = items.initT ? items.initT[i] : 0

    const tokNorm = Math.min(1, Math.max(0, Math.log2(1 + nt / 80) / Math.log2(1 + 16384 / 80)))
    const q = Math.min(1, Math.max(0, 0.72 * tokNorm + 0.28 * (itemT / tMax)))
    const rNorm = Math.sqrt(0.22 * 0.22 + q * (0.94 * 0.94 - 0.22 * 0.22))
    const r = GALAXY_R * rNorm

    const cx = sec.suite === 0 ? -GALAXY_X : GALAXY_X
    pos[i * 3] = cx + Math.cos(theta) * r
    pos[i * 3 + 1] = GALAXY_Y + Math.sin(theta) * r * 0.92
    pos[i * 3 + 2] = out === 2 ? 0.35 : out === 1 ? 0.14 : -0.06

    const c = pal[out] || pal[0]
    col[i * 3] = c.r
    col[i * 3 + 1] = c.g
    col[i * 3 + 2] = c.b

    const area = Math.log2(1 + nt / 120)
    sz[i] = Math.max(2.6, Math.min(8.2, 2.2 * Math.sqrt(area)))
    outAttr[i] = out
    vis[i] = itemT <= frontierS + 0.001 && (benchFilter < 0 || bi === benchFilter) ? 1 : 0
  }

  const ptGeo = new THREE.BufferGeometry()
  ptGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  ptGeo.setAttribute('color', new THREE.BufferAttribute(col, 3))
  ptGeo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
  ptGeo.setAttribute('aOutcome', new THREE.BufferAttribute(outAttr, 1))
  ptGeo.setAttribute('aVis', new THREE.BufferAttribute(vis, 1))
  ptGeo.setAttribute('aFlash', new THREE.BufferAttribute(flash, 1))

  const ptMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: THREE.NormalBlending,
    uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) } },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aVis;
      attribute float aOutcome;
      attribute float aFlash;
      varying vec3 vColor;
      varying float vVis;
      varying float vOutcome;
      varying float vFlash;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vVis = aVis;
        vOutcome = aOutcome;
        vFlash = aFlash;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aVis > 0.01 ? max(2.2, (aSize + aFlash * 5.2) * uPixelRatio) : 0.0;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vVis;
      varying float vOutcome;
      varying float vFlash;
      void main() {
        if (vVis < 0.01) discard;
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p) * 2.0;
        if (d > 1.0) discard;
        vec3 baseCol = mix(vColor, vec3(1.0, 0.98, 0.92), vFlash * 0.72);
        if (vOutcome < 0.5 || (vOutcome > 2.5 && vOutcome < 3.5)) {
          float ring = exp(-14.0 * pow(d - 0.72, 2.0));
          float pulse = vFlash * exp(-4.5 * d * d);
          gl_FragColor = vec4(baseCol, min(1.0, ring * 0.65 + pulse * 0.85) * vVis);
        } else if (vOutcome > 3.5) {
          float man = (abs(p.x) + abs(p.y)) * 2.0;
          if (man > 1.0) discard;
          float core = exp(-2.4 * man * man);
          gl_FragColor = vec4(baseCol * 1.15, core * 0.94 * vVis);
        } else if (vOutcome > 1.5 && vOutcome < 2.5) {
          float core = exp(-5.0 * d * d);
          float rim = exp(-14.0 * pow(d - 0.74, 2.0));
          vec3 c = mix(baseCol, vec3(1.0), core * 0.88);
          gl_FragColor = vec4(c, min(1.0, (core + rim * 0.9 + vFlash * 0.45)) * vVis);
        } else {
          float core = exp(-3.5 * d * d);
          float halo = (0.24 + vFlash * 0.55) * exp(-0.85 * d * d);
          gl_FragColor = vec4(baseCol * (0.95 + core * 0.45), min(1.0, (core + halo)) * vVis);
        }
      }
    `,
  })
  const points = new THREE.Points(ptGeo, ptMat)
  points.frustumCulled = false
  points.renderOrder = 2

  const extras = [points]

  // Stationary coordinate rings for Left (Core 6-Bench) & Right (OE Medical 10)
  for (const cx of [-GALAXY_X, GALAXY_X]) {
    for (const r of [0.8, 3.36]) {
      const pts = []
      for (let a = 0; a <= 96; a++) {
        const th = (a / 96) * Math.PI * 2
        pts.push(new THREE.Vector3(cx + Math.cos(th) * r, GALAXY_Y + Math.sin(th) * r * 0.92, -0.25))
      }
      const ring = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x2e4361, transparent: true, opacity: 0.65 }),
      )
      extras.push(ring)
    }
  }

  // Pick highlight ring
  const pickRing = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd580, side: THREE.DoubleSide }),
  )
  if (selectedItem >= 0 && vis[selectedItem] > 0) {
    pickRing.position.set(pos[selectedItem * 3], pos[selectedItem * 3 + 1], pos[selectedItem * 3 + 2] + 0.15)
    pickRing.userData.hidden = false
    pickRing.visible = true
  } else {
    pickRing.userData.hidden = true
    pickRing.visible = false
  }
  extras.push(pickRing)

  // 6 Physical Spot TPU slices rendered as miniature LUMINOUS Voltron weight-replica banks (NOT matte cubes!)
  const sliceX = [-6.8, -3.1, 1.35, 3.8, 6.25, 8.75]
  const shortSlice = ['Core A', 'Core B', 'OE A Spot', 'OE B', 'OE C', 'OE Rec']
  const slicePlates = [[], [], [], [], [], []]
  const sliceCables = [[], [], [], [], [], []]
  meta.slices.forEach((sl, idx) => {
    const color = sl.status === 'preempted_checkpointed' ? amber : sl.status === 'recovered' ? blue : mint
    const chips = sl.chips
    let midPlate = null
    for (let c = 0; c < chips; c++) {
      const sx = sliceX[idx] + (c - (chips - 1) / 2) * 0.14
      const p = b.plate(`slice-${idx}-${c}`, sx, 3.85, 0, 0.92, 0.68, color, {
        w: 0.028,
        cols: 12,
        rows: 16,
        opacity: sl.status === 'preempted_checkpointed' ? 0.82 : 0.94,
        t: 0.1 + idx * 0.14,
        weights: weights?.layerSub((idx * 3 + c) % 24, 0),
        explain: {
          eyebrow: `${sl.zone} · ${sl.acc}`,
          meta: `$${sl.usd.toFixed(2)} Spot`,
          title: sl.name,
          body: `${sl.note}. Identical Voltron-1.3-mini BF16 replica (${sl.hash}).`,
          stat: `${num(sl.items)} items · ${short(sl.tokens)} tok · peak ${num(sl.peakTokS)} tok/s`,
        },
      })
      slicePlates[idx].push(p)
      if (c === Math.floor(chips / 2)) midPlate = p
    }
    b.label(midPlate, shortSlice[idx], `${sl.chips}c`, 1, { color, length: 22 })

    // Additive fiber-optic data-flow beams down into the corresponding galaxy
    const gx = sl.suite === 0 ? -GALAXY_X : GALAXY_X
    for (let k = 0; k < 6; k++) {
      const a = [sliceX[idx] + (k - 2.5) * 0.1, 3.35, 0]
      const d = [gx + (k - 2.5) * 0.65, GALAXY_Y + 2.75, 0]
      const beforeLen = b.cables.length
      b.wire(
        midPlate,
        midPlate,
        a,
        [a[0], 2.45, 0.3],
        [d[0], 2.25, 0.2],
        d,
        color,
        color,
        0.24,
        0.22 + (k % 3) * 0.06,
        0,
        1,
        k % 2 === 0,
      )
      sliceCables[idx].push(b.cables[beforeLen])
    }
  })

  // Luminous Bend-2 Logical KV Prefix Fork centered between galaxies (cyan trunk -> 7 violet K branches + sparks)
  const forkHub = b.token('bend2', -0.25, cyan, 0.5, GALAXY_Y, 0)
  forkHub.explain = {
    eyebrow: 'Logical KV Reuse',
    meta: 'Bend-2 Prefix Fork',
    title: 'Shared-Prefix KV Tree',
    body: 'Reuses prompt KV blocks across K=16..128 parallel reasoning branches on-chip without duplicating prompt prefill.',
    stat: 'Zero-copy prefix KV sharing inside Exact BF16 batch',
  }
  for (let k = 0; k < 9; k++) {
    const yOff = (k - 4) * 0.24
    b.wire(
      forkHub,
      forkHub,
      [-0.25, GALAXY_Y, 0],
      [0.15, GALAXY_Y + yOff * 0.45, 0.18],
      [0.45, GALAXY_Y + yOff * 0.85, 0.12],
      [0.85, GALAXY_Y + yOff, 0],
      cyan,
      violet,
      0.42,
      0.22 + (k % 3) * 0.05,
      0.2,
      0.8,
      k % 2 === 0,
    )
  }
  b.wire(
    forkHub,
    forkHub,
    [-1.05, GALAXY_Y, 0],
    [-0.75, GALAXY_Y, 0],
    [-0.5, GALAXY_Y, 0],
    [-0.25, GALAXY_Y, 0],
    mint,
    cyan,
    0.65,
    0.25,
    0,
    0.5,
    true,
  )
  b.label(forkHub, 'Bend-2 KV Fork', 'K=16..128', -1, { color: violet, length: 34 })

  // Galaxy anchor labels
  const coreAnchor = {
    id: 'core-anchor',
    x: -GALAXY_X,
    y: GALAXY_Y - GALAXY_R,
    z: 0,
    w: 0.1,
    h: 0.1,
    d: 0.1,
    color: mint,
  }
  const oeAnchor = {
    id: 'oe-anchor',
    x: GALAXY_X,
    y: GALAXY_Y - GALAXY_R,
    z: 0,
    w: 0.1,
    h: 0.1,
    d: 0.1,
    color: cyan,
  }
  b.nodes.push(coreAnchor, oeAnchor)
  b.label(coreAnchor, 'Core 6-Bench', '1,583 items · $0.88', -1, { color: mint, length: 18 })
  b.label(oeAnchor, 'OpenEvidence Medical 10', '8,626 items · $1.89', -1, { color: cyan, length: 18 })

  const graph = {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    extras,
    mode: 'model',
    layer: 1,
    layerCount: 0,
    staticLayout: true,
    hasCustomWeights: true,
    fitScale: (w, h) => Math.max(8, Math.min((w - 50) / 18.8, (h - 50) / 10.6)),
    updateSwarm({ frontierS: nextF, benchFilter: nextB, selectedItem: nextSel, speed = 1 }) {
      const flashWin = Math.max(0.75, Math.min(18, speed * 1.6))
      const livePlay = nextF < tMax - 0.15
      let doneItems = 0
      let doneTokens = 0
      let liveSolves = 0
      let liveRescues = 0

      for (let i = 0; i < n; i++) {
        const it = items.initT[i]
        const ft = items.finalT[i]
        const rawOut = items.outcome[i]
        const okBench = nextB < 0 || items.bench[i] === nextB
        const arrived = it <= nextF + 0.001

        if (arrived) {
          doneItems++
          doneTokens += items.tokens[i]
          // Live closure transformation: before finalT, closure items appear as hollow misses (0)!
          const effOut = rawOut === 2 || rawOut === 3 ? (ft <= nextF + 0.001 ? rawOut : 0) : rawOut
          outAttr[i] = effOut
          const c = pal[effOut] || pal[0]
          col[i * 3] = c.r
          col[i * 3 + 1] = c.g
          col[i * 3 + 2] = c.b
          if (effOut === 1 || effOut === 2) liveSolves++
          if (effOut === 2) liveRescues++

          // Arrival / closure-flip glow pulse
          let fl = 0
          if (livePlay) {
            const ageInit = nextF - it
            if (ageInit >= 0 && ageInit < flashWin) fl = Math.max(fl, 1 - ageInit / flashWin)
            if (ft > it + 0.05) {
              const ageFin = nextF - ft
              if (ageFin >= 0 && ageFin < flashWin * 1.4) fl = Math.max(fl, 1 - ageFin / (flashWin * 1.4))
            }
          }
          flash[i] = fl
          vis[i] = okBench ? 1 : 0
        } else {
          vis[i] = 0
          flash[i] = 0
        }
      }

      // Compute active phases & update TPU slice glows + data-flow beam intensities
      const activePhases = []
      let activeTokS = 0
      const sliceActive = new Array(6).fill(null)
      for (const ph of meta.phases || []) {
        if (nextF >= ph.t0 && nextF <= ph.t1 + 0.05) {
          sliceActive[ph.slice] = ph
          if (ph.tokS > 0) activeTokS += ph.tokS
          activePhases.push(ph)
        }
      }
      // At t = tMax (settled view), show all slices clearly at baseline
      const settled = nextF >= tMax - 0.1
      for (let s = 0; s < 6; s++) {
        const ph = sliceActive[s]
        const isHot =
          settled || (ph && (ph.kind === 'eval' || ph.kind === 'closure' || ph.kind === 'recovery'))
        const isLoad = ph && ph.kind === 'load'
        const isPreempt = ph && ph.kind === 'preempted'
        const pOp = isHot ? 1.0 : isLoad ? 0.72 : isPreempt ? 0.55 : 0.28
        const cGain = settled ? 0.85 : isHot ? 1.45 : isLoad ? 0.35 : 0.06
        for (const p of slicePlates[s]) if (p.pose) p.pose.opacity = pOp
        for (const c of sliceCables[s]) if (c.pose) c.pose.gain = cGain
      }
      graph.revision++

      ptGeo.attributes.aVis.needsUpdate = true
      ptGeo.attributes.aOutcome.needsUpdate = true
      ptGeo.attributes.color.needsUpdate = true
      ptGeo.attributes.aFlash.needsUpdate = true

      if (nextSel >= 0 && vis[nextSel] > 0) {
        pickRing.position.set(pos[nextSel * 3], pos[nextSel * 3 + 1], pos[nextSel * 3 + 2] + 0.15)
        pickRing.userData.hidden = false
        pickRing.visible = true
      } else {
        pickRing.userData.hidden = true
        pickRing.visible = false
      }
      return { doneItems, doneTokens, activeTokS, liveSolves, liveRescues, activePhases }
    },
    pickPoint(mx, my, screenFn) {
      let best = -1,
        bestD = 16
      for (let i = 0; i < n; i++) {
        if (!vis[i]) continue
        const p = screenFn(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
        const d = Math.hypot(p.x - mx, p.y - my)
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      return best >= 0 ? `item:${best}` : null
    },
    draw2d(ctx, projectFn) {
      const colors = OUTCOME_META.map(o => o.color)
      ctx.globalCompositeOperation = 'source-over'
      for (let i = 0; i < n; i++) {
        if (!vis[i]) continue
        const [x, y] = projectFn([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]])
        ctx.fillStyle = colors[items.outcome[i]] || colors[0]
        const r = Math.max(1.2, sz[i] * 0.28)
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      ctx.globalCompositeOperation = 'lighter'
    },
  }
  return graph
}

/**
 * 6. Standalone Isolated Single-Component Specimen Graph (#concept/<timeline-node-id>)
 *    Renders a historical math/physics/NN breakthrough floating cleanly alone in 3D space
 *    (like "Only this layer" mode, zero surrounding SLM clutter) with real BF16 texture crops
 *    and additive fiber flow.
 */
export function makeConceptSpecimenGraph(node, weights) {
  const c = node?.concept || {}
  const seed = c.seed || 2017
  const b = makeBuilder(seed)
  const accent = c.accent || cyan
  const structure = c.structure || 'single'
  const baseExplain = (title, meta, body, stat) => ({
    eyebrow: `${node.yearLabel} · ${node.paperVenue || 'Foundational Primitive'}`,
    meta,
    title,
    body,
    stat,
  })

  const start = b.token('in', -8.4, accent, -0.05)
  start.explain = baseExplain(c.inLabel || 'Input', node.yearLabel, node.summary, node.equation)
  const end = b.token('out', 8.4, gold, 1.05)
  end.explain = baseExplain(
    c.outLabel || 'Output',
    c.dims || node.yearLabel,
    c.role || node.summary,
    node.equation,
  )

  if (structure === 'single') {
    const main = b.plate('concept-main', 0, 0, 0, 5.8, 3.2, accent, {
      w: 0.24,
      cols: 28,
      rows: 56,
      t: 0.5,
      cover: true,
      dense: true,
      weights: weights?.derivedCrop((seed % 23) + 1, 56, 28),
      explain: baseExplain(
        c.plateTitle || node.title,
        c.dims || node.yearLabel,
        c.role || node.summary,
        node.equation,
      ),
    })
    b.bundle(start, main, 160, { alpha: 0.28, from: accent, to: accent, spread: 0.34, cross: 0.72 })
    b.bundle(main, end, 160, { alpha: 0.28, from: accent, to: gold, spread: 0.34, cross: 0.72 })
    b.label(main, c.plateTitle || node.title, c.plateSub || c.dims || '', 1, {
      color: accent,
      length: 46,
      x: 0,
    })
  } else if (structure === 'skip') {
    const main = b.plate('concept-main', 0, -0.1, 0, 4.6, 2.55, accent, {
      w: 0.22,
      cols: 24,
      rows: 48,
      t: 0.48,
      cover: true,
      dense: true,
      weights: weights?.derivedCrop((seed % 19) + 3, 48, 24),
      explain: baseExplain(c.plateTitle || node.title, c.dims || '', c.role || node.summary, node.equation),
    })
    const merge = b.plate('concept-aux', 4.6, 0, 0, 3.8, 2.0, gold, {
      w: 0.16,
      cols: 20,
      rows: 40,
      t: 0.84,
      weights: weights?.derivedCrop((seed % 19) + 7, 40, 20),
      explain: baseExplain(c.skipTitle || 'Residual Merge', 'Identity + F(x)', node.summary, node.equation),
    })
    const entry = b.plate('concept-entry', -4.6, 0, 0, 3.6, 1.9, cyan, {
      w: 0.15,
      cols: 18,
      rows: 36,
      t: 0.16,
      weights: weights?.derivedCrop((seed % 19) + 1, 36, 18),
      explain: baseExplain(
        'Input Stream xₗ',
        'Residual highway entry',
        c.role || node.summary,
        node.equation,
      ),
    })
    b.bundle(start, entry, 110, { alpha: 0.24, from: cyan, to: cyan, spread: 0.26, cross: 0.6 })
    b.bundle(entry, main, 120, { alpha: 0.22, from: cyan, to: accent, spread: 0.3, cross: 0.55 })
    b.bundle(main, merge, 120, { alpha: 0.22, from: accent, to: gold, spread: 0.3, cross: 0.55 })
    b.bundle(merge, end, 110, { alpha: 0.26, from: gold, to: gold, spread: 0.26, cross: 0.6 })
    b.bypass(entry, merge, 1, 8, gold, 4.6)
    b.label(main, c.plateTitle || 'Transform F(x)', c.dims || '', -1, { color: accent, length: 22 })
    b.label(merge, c.skipTitle || 'Skip Highway', 'x + F(x)', 1, { color: gold, length: 44 })
  } else if (structure === 'lora') {
    const base = b.plate('concept-main', 0, -0.75, 0, 5.1, 2.8, blue, {
      w: 0.24,
      cols: 24,
      rows: 48,
      t: 0.5,
      cover: true,
      opacity: 0.82,
      weights: weights?.derivedCrop((seed % 17) + 2, 48, 24),
      explain: baseExplain(
        c.plateTitle || 'Frozen Base W₀',
        'Stationary weights',
        c.role || node.summary,
        node.equation,
      ),
    })
    const loraA = b.plate('concept-lora-a', -2.1, 3.05, 0.35, 1.95, 1.25, gold, {
      w: 0.08,
      cols: 12,
      rows: 32,
      t: 0.38,
      dense: true,
      weights: weights?.derivedCrop((seed % 17) + 9, 32, 12),
      explain: baseExplain(
        'Low-Rank Down A',
        'r × d_in',
        'Projects input down into a compact rank-r bottleneck.',
        node.equation,
      ),
    })
    const loraB = b.plate('concept-aux', 2.1, 3.05, 0.35, 1.95, 1.25, amber, {
      w: 0.08,
      cols: 12,
      rows: 32,
      t: 0.64,
      dense: true,
      weights: weights?.derivedCrop((seed % 17) + 11, 32, 12),
      explain: baseExplain(
        c.auxTitle || 'Low-Rank Up B',
        'd_out × r',
        'Projects rank-r delta back into output space and adds to W₀x.',
        node.equation,
      ),
    })
    b.bundle(start, base, 130, { alpha: 0.2, from: blue, to: blue, spread: 0.3, cross: 0.65 })
    b.bundle(base, end, 130, { alpha: 0.2, from: blue, to: cyan, spread: 0.3, cross: 0.65 })
    b.bundle(start, loraA, 72, { alpha: 0.3, from: gold, to: gold, spread: 0.22, cross: 0.45 })
    b.bundle(loraA, loraB, 84, { alpha: 0.34, from: gold, to: amber, spread: 0.16, cross: 0.4 })
    b.bundle(loraB, end, 72, { alpha: 0.3, from: amber, to: gold, spread: 0.22, cross: 0.45 })
    b.label(base, c.plateTitle || 'Frozen Base W₀', 'unchanged', -1, { color: blue, length: 42 })
    b.label(loraB, c.auxTitle || 'LoRA ΔW = B·A', c.dims || 'rank r ≪ d', 1, { color: gold, length: 44 })
  } else if (structure === 'gated') {
    const gate = b.plate('concept-main', -1.8, 1.75, 0.2, 3.3, 2.1, accent, {
      w: 0.18,
      cols: 20,
      rows: 40,
      t: 0.36,
      dense: true,
      weights: weights?.derivedCrop((seed % 17) + 4, 40, 20),
      explain: baseExplain(
        c.plateTitle || 'Multiplicative Gate',
        c.dims || '',
        c.role || node.summary,
        node.equation,
      ),
    })
    const val = b.plate('concept-val', -1.8, -1.75, -0.2, 3.3, 2.1, cyan, {
      w: 0.18,
      cols: 20,
      rows: 40,
      t: 0.36,
      weights: weights?.derivedCrop((seed % 17) + 8, 40, 20),
      explain: baseExplain('Value / Linear Branch', 'Parallel signal', node.summary, node.equation),
    })
    const out = b.plate('concept-aux', 2.8, 0, 0, 4.4, 2.4, gold, {
      w: 0.19,
      cols: 22,
      rows: 44,
      t: 0.74,
      dense: true,
      weights: weights?.derivedCrop((seed % 17) + 12, 44, 22),
      explain: baseExplain(
        c.auxTitle || 'Gated Output ⊙',
        c.plateSub || '',
        c.role || node.summary,
        node.equation,
      ),
    })
    b.bundle(start, gate, 90, { alpha: 0.26, from: accent, to: accent, spread: 0.25, cross: 0.55 })
    b.bundle(start, val, 90, { alpha: 0.24, from: cyan, to: cyan, spread: 0.25, cross: 0.55 })
    b.bundle(gate, out, 100, { alpha: 0.28, from: accent, to: gold, spread: 0.25, cross: 0.5 })
    b.bundle(val, out, 100, { alpha: 0.24, from: cyan, to: gold, spread: 0.25, cross: 0.5 })
    b.bundle(out, end, 120, { alpha: 0.28, from: gold, to: gold, spread: 0.26, cross: 0.6 })
    b.label(gate, c.plateTitle || 'Gate Branch', '⊙ modulate', 1, { color: accent, length: 40 })
    b.label(out, c.auxTitle || 'Merged Out', c.dims || '', -1, { color: gold, length: 42 })
  } else if (structure === 'pyramid') {
    const stages = c.stages || ['Conv 1', 'Conv 2', 'Conv 3', 'FC 1', 'Head']
    const plates = stages.map((st, idx) => {
      const f = idx / Math.max(1, stages.length - 1)
      const x = -4.8 + f * 9.6
      const h = 5.4 - f * 1.9
      const d = 2.7 - f * 0.9
      const col = blend(accent, gold, f)
      const p = b.plate(idx === 0 ? 'concept-main' : `concept-stage-${idx}`, x, 0, 0, h, d, col, {
        w: 0.14 + f * 0.08,
        cols: 20,
        rows: 40,
        t: 0.15 + f * 0.7,
        dense: idx === 0 || idx === stages.length - 1,
        weights: weights?.derivedCrop((seed % 13) + idx + 2, 40, 20),
        explain: baseExplain(
          st,
          `${node.yearLabel} · Stage ${idx + 1}/${stages.length}`,
          c.role || node.summary,
          node.equation,
        ),
      })
      b.label(
        p,
        st,
        idx === 0 ? 'spatial filters' : idx === stages.length - 1 ? 'logits' : '',
        idx % 2 === 0 ? 1 : -1,
        {
          color: col,
          length: 34,
        },
      )
      return p
    })
    b.bundle(start, plates[0], 110, { alpha: 0.26, from: accent, to: accent, spread: 0.26, cross: 0.65 })
    for (let i = 0; i < plates.length - 1; i++) {
      b.bundle(plates[i], plates[i + 1], 92, { alpha: 0.24, spread: 0.2, cross: 0.5 })
    }
    b.bundle(plates[plates.length - 1], end, 110, {
      alpha: 0.26,
      from: gold,
      to: gold,
      spread: 0.26,
      cross: 0.65,
    })
  } else if (structure === 'moe') {
    const router = b.plate('concept-main', -4.2, 0, 0, 3.8, 2.0, accent, {
      w: 0.16,
      cols: 18,
      rows: 36,
      t: 0.2,
      dense: true,
      weights: weights?.derivedCrop((seed % 17) + 1, 36, 18),
      explain: baseExplain(
        c.plateTitle || 'Top-K Router',
        c.dims || '',
        c.role || node.summary,
        node.equation,
      ),
    })
    const merge = b.plate('concept-aux', 4.4, 0, 0, 3.8, 2.0, gold, {
      w: 0.16,
      cols: 18,
      rows: 36,
      t: 0.82,
      dense: true,
      weights: weights?.derivedCrop((seed % 17) + 9, 36, 18),
      explain: baseExplain('Weighted Expert Sum', 'Σ pₑ FFNₑ(x)', node.summary, node.equation),
    })
    b.bundle(start, router, 110, { alpha: 0.26, from: accent, to: accent, spread: 0.24, cross: 0.6 })
    const expertYs = [-2.6, -1.3, 0, 1.3, 2.6]
    expertYs.forEach((ey, idx) => {
      const active = idx === 1 || idx === 3
      const col = active ? (idx === 1 ? gold : cyan) : '#3b4e6b'
      const exp = b.plate(`concept-exp-${idx}`, 0.1, ey, active ? 0.35 : -0.25, 1.05, 1.65, col, {
        w: active ? 0.14 : 0.08,
        cols: 14,
        rows: 24,
        t: 0.5,
        opacity: active ? 0.98 : 0.32,
        dense: active,
        weights: weights?.derivedCrop((seed % 13) + idx + 4, 24, 14),
        explain: baseExplain(
          active ? `Active Expert #${idx + 1}` : `Dormant Expert #${idx + 1}`,
          active ? 'Selected by Top-K gate' : 'Zero FLOPs this token',
          c.role || node.summary,
          node.equation,
        ),
      })
      b.bundle(router, exp, active ? 68 : 16, {
        alpha: active ? 0.32 : 0.06,
        from: accent,
        to: col,
        spread: 0.14,
        cross: 0.35,
      })
      if (active) {
        b.bundle(exp, merge, 68, { alpha: 0.32, from: col, to: gold, spread: 0.14, cross: 0.35 })
      }
    })
    b.bundle(merge, end, 110, { alpha: 0.26, from: gold, to: gold, spread: 0.24, cross: 0.6 })
    b.label(router, c.plateTitle || 'Top-K Router', 'sparse gate', -1, { color: accent, length: 40 })
    b.label(merge, 'Active Experts', 'only K wake up', 1, { color: gold, length: 42 })
  } else {
    const left = b.plate('concept-main', -2.55, 0, 0, 5.1, 2.75, accent, {
      w: 0.2,
      cols: 24,
      rows: 48,
      t: 0.34,
      cover: true,
      dense: true,
      weights: weights?.derivedCrop((seed % 19) + 2, 48, 24),
      explain: baseExplain(c.plateTitle || node.title, c.dims || '', c.role || node.summary, node.equation),
    })
    const right = b.plate('concept-aux', 2.55, 0, 0, 5.1, 2.75, blend(accent, gold, 0.55), {
      w: 0.2,
      cols: 24,
      rows: 48,
      t: 0.68,
      cover: true,
      dense: true,
      weights: weights?.derivedCrop((seed % 19) + 6, 48, 24),
      explain: baseExplain(c.auxTitle || 'Stage 2', c.plateSub || '', node.summary, node.equation),
    })
    b.bundle(start, left, 130, { alpha: 0.26, from: accent, to: accent, spread: 0.28, cross: 0.65 })
    b.bundle(left, right, 140, { alpha: 0.28, from: accent, to: gold, spread: 0.26, cross: 0.6 })
    b.bundle(right, end, 130, { alpha: 0.26, from: gold, to: gold, spread: 0.28, cross: 0.65 })
    b.label(left, c.plateTitle || node.title, c.plateSub || '', 1, { color: accent, length: 44 })
    b.label(right, c.auxTitle || 'Output Stage', c.dims || '', -1, { color: gold, length: 42 })
  }

  b.label(start, 'Input', '', -1, { token: 'input', length: 38 })
  b.label(end, 'Output', '', -1, { token: 'output', length: 38 })

  return {
    nodes: b.nodes,
    plates: b.plates,
    cables: b.cables,
    labels: b.labels,
    dots: b.dots,
    mode: 'model',
    hasCustomWeights: true,
    staticLayout: true,
    conceptId: node.id,
  }
}
