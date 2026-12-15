// Level-3 Component Deep-Dive Metadata, Topology Neighbors & Interactive Weight Matrix Heatmap.
// Pure ES module (Node-testable): covers EVERY internal 3D plate across all 9 custom architectures!
import { short, two } from '../model.js'
import { palette } from '../network.js'
import { catalogById } from './catalog.js'

const { mint, cyan, blue, indigo, violet, pink, gold, amber } = palette

const fmtMem = params => {
  if (!params) return 'Activation / norm'
  const bf16Mb = (params * 2) / 1e6
  const q4Mb = (params * 0.55) / 1e6
  const fmt = v => (v < 0.1 ? `${Math.round(v * 1000)} KB` : `${v.toFixed(v >= 10 ? 1 : 2)} MB`)
  return `${fmt(bf16Mb)} BF16 · ${fmt(q4Mb)} Q4`
}

const fmtDim = n => Number(n || 0).toLocaleString('en-US')

// Compute signed matrix distribution stats from Int8Array / Float32Array crop.
// When targetRms is supplied (real Voltron BF16 checkpoint RMS), scales crop units proportionally.
export function cropStats(crop, targetRms = null) {
  if (!crop || !crop.length) {
    return { count: 0, min: 0, max: 0, rms: 0, posPct: 50, negPct: 50, hotCount: 0, scale: 1 }
  }
  const n = crop.length
  const isInt8 = crop instanceof Int8Array
  let sq = 0
  for (let i = 0; i < n; i++) {
    const v = isInt8 ? crop[i] / 127 : crop[i]
    sq += v * v
  }
  const rawRms = Math.sqrt(sq / n) || 1e-6
  const scale = targetRms && targetRms > 0 ? targetRms / rawRms : 1
  let min = Infinity
  let max = -Infinity
  let pos = 0
  let neg = 0
  let hot = 0
  let sqScaled = 0
  for (let i = 0; i < n; i++) {
    const raw = isInt8 ? crop[i] / 127 : crop[i]
    const v = raw * scale
    if (v < min) min = v
    if (v > max) max = v
    if (raw > 0) pos++
    else if (raw < 0) neg++
    if (Math.abs(raw) >= 0.78) hot++
    sqScaled += v * v
  }
  return {
    count: n,
    min,
    max,
    rms: Math.sqrt(sqScaled / n),
    posPct: Math.round((pos / n) * 100),
    negPct: Math.round((neg / n) * 100),
    hotCount: hot,
    scale,
  }
}

export function cellInfoAt(crop, rows, cols, idx, targetRms = null) {
  if (!crop || !crop.length || idx < 0 || idx >= rows * cols) return null
  const r = Math.floor(idx / cols)
  const c = idx % cols
  const stats = cropStats(crop, targetRms)
  const sampleIdx = Math.floor((idx * crop.length) / (rows * cols))
  const raw = crop instanceof Int8Array ? crop[sampleIdx] / 127 : crop[sampleIdx]
  const value = raw * stats.scale
  return { row: r, col: c, raw, value, calibrated: !!(targetRms && targetRms > 0) }
}

function finalizeList(rawList) {
  const byId = new Map(rawList.map(c => [c.id, c]))
  return rawList.map((c, idx) => ({
    ...c,
    index: idx,
    total: rawList.length,
    prevId: rawList[(idx - 1 + rawList.length) % rawList.length].id,
    nextId: rawList[(idx + 1) % rawList.length].id,
    feedsFrom: (c.fromIds || [])
      .map(id => byId.get(id))
      .filter(Boolean)
      .map(x => ({ id: x.id, label: x.shortName, color: x.color })),
    sendsTo: (c.toIds || [])
      .map(id => byId.get(id))
      .filter(Boolean)
      .map(x => ({ id: x.id, label: x.shortName, color: x.color })),
  }))
}

function voltronComponents(fleetData, weights, layerNum) {
  const v = fleetData.meta.voltron
  const l = Math.max(1, Math.min(24, layerNum || 3))
  const i = l - 1
  const kind = v.layerTypes[i]
  const st = v.layerStats[i]
  const isConv = kind === 'conv'
  const isFull = kind === 'full_attention'
  const w1St = isConv ? st.subs[3] : st.subs[4]
  const w3St = isConv ? st.subs[4] : st.subs[4]
  const w2St = st.subs[5]
  const outSt = isConv ? st.subs[2] : st.subs[3]

  const projItems = isConv
    ? [
        {
          id: 'proj-0',
          title: 'conv.in_proj · B gate',
          shortName: 'in_proj B',
          stageTag: 'ShortConv Input',
          color: cyan,
          shape: [2048, 2048],
          params: Math.round(st.subs[0].params / 3),
          rms: st.subs[0].rms,
          equation: 'B = slice_0(x · W_in_proj)   [6,144 → 2,048]',
          inShape: '[B, T, 2,048]',
          outShape: '[B, T, 2,048] B-gate',
          why: 'First third of the fused 6,144×2,048 input projection. Modulates X multiplicatively (B ⊙ X) right before the 7-tap depthwise causal filter.',
          realWeights: true,
          provenance: 'Real BF16 · safetensors',
          crop: weights?.layerSub(i, 0),
          rows: 24,
          cols: 16,
          fromIds: ['mix'],
          toIds: ['memory'],
        },
        {
          id: 'proj-1',
          title: 'conv.in_proj · X value',
          shortName: 'in_proj X',
          stageTag: 'ShortConv Value',
          color: blue,
          shape: [2048, 2048],
          params: Math.round(st.subs[0].params / 3),
          rms: st.subs[0].rms,
          equation: 'X = slice_2(x · W_in_proj)   [6,144 → 2,048]',
          inShape: '[B, T, 2,048]',
          outShape: '[B, T, 2,048] X-stream',
          why: 'Value branch entering the 7-tap causal convolution after elementwise gating with B (B ⊙ X).',
          realWeights: true,
          provenance: 'Real BF16 · safetensors',
          crop: weights?.layerSub(i, 0),
          rows: 24,
          cols: 16,
          fromIds: ['mix'],
          toIds: ['memory'],
        },
        {
          id: 'proj-2',
          title: 'conv.in_proj · C gate',
          shortName: 'in_proj C',
          stageTag: 'ShortConv Output Gate',
          color: indigo,
          shape: [2048, 2048],
          params: Math.round(st.subs[0].params / 3),
          rms: st.subs[0].rms,
          equation: 'C = slice_1(x · W_in_proj)   →   y = (C ⊙ Conv(B ⊙ X)) · W_out',
          inShape: '[B, T, 2,048]',
          outShape: '[B, T, 2,048] C-gate',
          why: 'Bypasses the 7-tap depthwise conv and gates its output channel-by-channel right before conv.out_proj, making ShortConv an input-selective local filter.',
          realWeights: true,
          provenance: 'Real BF16 · safetensors',
          crop: weights?.layerSub(i, 0),
          rows: 24,
          cols: 16,
          fromIds: ['mix'],
          toIds: ['attnOut'],
        },
      ]
    : [
        {
          id: 'proj-0',
          title: 'Query projection (self_attn.q_proj)',
          shortName: 'q_proj',
          stageTag: isFull ? 'Full Attn · 16Q' : 'Sliding-256 · 16Q',
          color: cyan,
          shape: st.subs[0].shape,
          params: st.subs[0].params,
          rms: st.subs[0].rms,
          equation: 'Q = RoPE(QK_Norm(x · W_q))   [16 heads × 128]',
          inShape: '[B, T, 2,048]',
          outShape: '[B, 16, T, 128]',
          why: 'Produces 16 query heads (head_dim=128) with QK-RMSNorm and partial RoPE (0.5) to interrogate prior tokens across context.',
          realWeights: true,
          provenance: 'Real BF16 · safetensors',
          crop: weights?.layerSub(i, 0),
          rows: 24,
          cols: 16,
          fromIds: ['mix'],
          toIds: ['memory'],
        },
        {
          id: 'proj-1',
          title: 'Key projection (self_attn.k_proj)',
          shortName: 'k_proj',
          stageTag: '4:1 GQA · 4KV',
          color: blue,
          shape: st.subs[1].shape,
          params: st.subs[1].params,
          rms: st.subs[1].rms,
          equation: 'K = RoPE(QK_Norm(x · W_k))   [4 KV heads × 128]',
          inShape: '[B, T, 2,048]',
          outShape: '[B, 4, T, 128]',
          why: isFull
            ? '4 grouped KV key heads cut KV cache 4× vs MHA — and on this Full-Attention layer, these exact K states bridge to LFM3-Audio-2B at 98.3% linear parity.'
            : '4 grouped KV key heads stored in the bounded 256-token ring buffer so sliding layers never blow up memory at long context.',
          realWeights: true,
          provenance: 'Real BF16 · safetensors',
          crop: weights?.layerSub(i, 1),
          rows: 24,
          cols: 16,
          fromIds: ['mix'],
          toIds: ['memory'],
        },
        {
          id: 'proj-2',
          title: 'Value projection (self_attn.v_proj)',
          shortName: 'v_proj',
          stageTag: '4:1 GQA · 4KV',
          color: blue,
          shape: st.subs[2].shape,
          params: st.subs[2].params,
          rms: st.subs[2].rms,
          equation: 'V = x · W_v   [4 KV heads × 128]',
          inShape: '[B, T, 2,048]',
          outShape: '[B, 4, T, 128]',
          why: 'Stores the 4 grouped value heads retrieved by softmax attention weights. Shared 4-to-1 across the 16 query heads.',
          realWeights: true,
          provenance: 'Real BF16 · safetensors',
          crop: weights?.layerSub(i, 2),
          rows: 24,
          cols: 16,
          fromIds: ['mix'],
          toIds: ['memory'],
        },
        {
          id: 'proj-3',
          title: 'Output gate (self_attn.gate_proj)',
          shortName: 'gate_proj',
          stageTag: '16H Sigmoid Gate',
          color: indigo,
          shape: st.gateStats.shape,
          params: st.gateStats.params,
          rms: st.gateStats.rms,
          equation: 'g = σ(x · W_gate)   →   o = (g ⊙ Attn(Q,K,V)) · W_o',
          inShape: '[B, T, 2,048]',
          outShape: '[B, 16, T, 1] gate',
          why: 'LFM3-style per-head sigmoid output gate that bypasses attention and scales readout channels cleanly right before o_proj.',
          realWeights: true,
          provenance: 'Real BF16 · safetensors',
          crop: weights?.layerGate(i),
          rows: 16,
          cols: 16,
          fromIds: ['mix'],
          toIds: ['attnOut'],
        },
      ]

  const projIds = projItems.map(p => p.id)
  const raw = [
    {
      id: 'mix',
      title: 'Operator RMSNorm',
      shortName: 'RMSNorm',
      stageTag: `Layer ${two(l)} Entry`,
      color: mint,
      shape: [2048],
      params: 2048,
      rms: st.rms,
      equation: 'x̂ = (x / √(mean(x²) + 1e-5)) ⊙ γ',
      inShape: '[B, T, 2,048]',
      outShape: '[B, T, 2,048]',
      why: 'Stabilizes the 2,048-dim residual stream magnitude before splitting into the sequence mixer projections (while the residual skip carries x to FFN Norm).',
      realWeights: true,
      provenance: 'Real BF16 · layer preview',
      crop: weights?.layerMain(i),
      rows: 24,
      cols: 16,
      fromIds: [],
      toIds: [...projIds, 'moeMix'],
    },
    ...projItems,
    {
      id: 'memory',
      title: isConv
        ? 'Causal ShortConv (k=7)'
        : isFull
          ? 'Global Full GQA Attention'
          : 'Sliding-256 GQA Attention',
      shortName: isConv ? 'ShortConv k=7' : isFull ? 'Full Attn' : 'Sliding-256',
      stageTag: isConv ? 'O(1) State Mixer' : isFull ? 'Global KV · C2C' : 'w=256 Ring KV',
      color: isConv ? mint : isFull ? violet : blue,
      shape: isConv ? st.subs[1].shape : [16, 4, 128],
      params: isConv ? st.subs[1].params : 0,
      rms: isConv ? st.subs[1].rms : st.gateStats.rms,
      equation: isConv
        ? 'u = DepthwiseConv1D(B ⊙ X, W_k7)   [gated by C at out_proj]'
        : isFull
          ? 'Attn = softmax(Q·Kᵀ / √128) · V   [Global N]'
          : 'Attn = softmax(Q·Kᵀ / √128 + M_256) · V   [w=256]',
      inShape: isConv ? 'B, X [2,048]' : 'Q[16×128], K/V[4×128]',
      outShape: '[B, T, 2,048]',
      why: isConv
        ? 'Depthwise 7-tap causal convolution [2,048 × 1 × 7] over B ⊙ X. Holds only a 6-token rolling buffer — constant O(1) memory regardless of prompt length.'
        : isFull
          ? 'One of only 6 global attention layers in Voltron. Connects distant reasoning steps across the entire sequence and bridges KV cache to LFM3-Audio-2B.'
          : 'Attends strictly over the most recent 256 tokens so KV cache stays capped while preserving sharp local code and math structure.',
      realWeights: true,
      provenance: isConv ? 'Real BF16 · safetensors' : 'Real BF16 · gate crop',
      crop: isConv ? weights?.layerSub(i, 1) : weights?.layerGate(i),
      rows: isConv ? 24 : 16,
      cols: 16,
      fromIds: isConv ? ['proj-0', 'proj-1'] : ['proj-0', 'proj-1', 'proj-2'],
      toIds: ['attnOut'],
    },
    {
      id: 'attnOut',
      title: isConv ? 'conv.out_proj' : 'self_attn.o_proj',
      shortName: 'Out proj',
      stageTag: 'Residual Return',
      color: indigo,
      shape: outSt.shape,
      params: outSt.params,
      rms: outSt.rms,
      equation: isConv ? 'h_1 = x + (C ⊙ Conv(B ⊙ X)) · W_out' : 'h_1 = x + (g ⊙ Attn(Q,K,V)) · W_o',
      inShape: '[B, T, 2,048]',
      outShape: '[B, T, 2,048]',
      why: isConv
        ? 'Applies the C output gate to the 7-tap ShortConv result and projects back into the shared 2,048-dim residual stream.'
        : 'Applies the per-head output gate and projects all 16 heads back into the shared 2,048-dim residual basis.',
      realWeights: true,
      provenance: 'Real BF16 · safetensors',
      crop: weights?.layerSub(i, isConv ? 2 : 3),
      rows: 24,
      cols: 16,
      fromIds: isConv ? ['memory', 'proj-2'] : ['memory', 'proj-3'],
      toIds: ['moeMix'],
    },
    {
      id: 'moeMix',
      title: 'FFN RMSNorm',
      shortName: 'FFN Norm',
      stageTag: 'MLP Pre-Norm',
      color: indigo,
      shape: [2048],
      params: 2048,
      rms: st.rms,
      equation: 'u = RMSNorm(x + Mixer(RMSNorm(x)))',
      inShape: '[B, T, 2,048]',
      outShape: '[B, T, 2,048]',
      why: 'Normalizes the post-mixer residual stream before expanding 3.75× into Voltron’s dense 7,680-wide SwiGLU MLP (while skipping directly to Merge).',
      realWeights: true,
      provenance: 'Real BF16 · layer preview',
      crop: weights?.layerMain(i),
      rows: 24,
      cols: 16,
      fromIds: ['attnOut', 'mix'],
      toIds: ['ffn-w1', 'ffn-w3', 'collect'],
    },
    {
      id: 'ffn-w1',
      title: 'SwiGLU Gate (feed_forward.w1)',
      shortName: 'SwiGLU w1',
      stageTag: '3.75× Expand · SiLU',
      color: violet,
      shape: w1St.shape,
      params: w1St.params,
      rms: w1St.rms,
      equation: 'g = SiLU(u · W_1)   [2,048 → 7,680]',
      inShape: '[B, T, 2,048]',
      outShape: '[B, T, 7,680]',
      why: 'Computes the smooth SiLU activation gate across 7,680 intermediate neurons — controlling which factual and reasoning features fire per token.',
      realWeights: true,
      provenance: 'Real BF16 · safetensors',
      crop: weights?.layerSub(i, isConv ? 3 : 4),
      rows: 24,
      cols: 16,
      fromIds: ['moeMix'],
      toIds: ['ffn-w2'],
    },
    {
      id: 'ffn-w3',
      title: 'SwiGLU Up (feed_forward.w3)',
      shortName: 'SwiGLU w3',
      stageTag: '3.75× Expand · Value',
      color: pink,
      shape: [7680, 2048],
      params: w3St.params,
      rms: isConv ? w3St.rms : null,
      equation: 'v = u · W_3   →   h = SiLU(u · W_1) ⊙ (u · W_3)',
      inShape: '[B, T, 2,048]',
      outShape: '[B, T, 7,680]',
      why: isConv
        ? 'Linear expansion branch multiplied elementwise with SiLU(w1) to create rich bilinear feature interactions inside every layer.'
        : 'Linear expansion branch [7,680 × 2,048] multiplied elementwise with SiLU(w1). (Attention layers pack Q/K/V/O/w1/w2 crops, so the heatmap previews w1.)',
      realWeights: isConv,
      provenance: isConv ? 'Real BF16 · safetensors' : 'Exact shape · shared w1 preview',
      crop: weights?.layerSub(i, 4),
      rows: 24,
      cols: 16,
      fromIds: ['moeMix'],
      toIds: ['ffn-w2'],
    },
    {
      id: 'ffn-w2',
      title: 'SwiGLU Down (feed_forward.w2)',
      shortName: 'SwiGLU w2',
      stageTag: '3.75× Contract · Q3w2',
      color: amber,
      shape: w2St.shape,
      params: w2St.params,
      rms: w2St.rms,
      equation: 'Δh = (SiLU(u·W_1) ⊙ (u·W_3)) · W_2   [7,680 → 2,048]',
      inShape: '[B, T, 7,680]',
      outShape: '[B, T, 2,048]',
      why: 'Projects 7,680 gated features back to 2,048 dims. In Voltron’s 1.50 GB Q4+Q3w2 recipe, w2 tolerates 3-bit quantization cleanly with minimal KL drift.',
      realWeights: true,
      provenance: 'Real BF16 · safetensors',
      crop: weights?.layerSub(i, 5),
      rows: 24,
      cols: 16,
      fromIds: ['ffn-w1', 'ffn-w3'],
      toIds: ['collect'],
    },
    {
      id: 'collect',
      title: 'Residual Stream Merge',
      shortName: 'Merge',
      stageTag: l === 24 ? 'To LM Head' : `To Layer ${two(l + 1)}`,
      color: gold,
      shape: [2048],
      params: 0,
      rms: st.rms,
      equation: 'x_{l+1} = h_1 + Δh_FFN',
      inShape: '[B, T, 2,048] + Δh',
      outShape: l === 24 ? 'LM Head [128k]' : `Layer ${two(l + 1)} [2,048]`,
      why: 'Adds the post-SwiGLU update onto the residual highway so gradients and token semantics flow cleanly across all 24 layers.',
      realWeights: true,
      provenance: 'Real BF16 · layer preview',
      crop: weights?.layerMain(i),
      rows: 24,
      cols: 16,
      fromIds: ['ffn-w2', 'moeMix'],
      toIds: [],
    },
  ]

  return finalizeList(
    raw.map(c => ({
      ...c,
      shapeText: '[' + c.shape.map(fmtDim).join(' × ') + ']',
      paramsText: c.params ? short(c.params) : 'Op / activation',
      memText: fmtMem(c.params),
    })),
  )
}

function inklingComponents(fleetData, weights, layerNum, unrolled) {
  const ink = fleetData.meta.inkling
  const total = unrolled ? ink.visits : ink.uniqueBlocks
  const l = Math.max(1, Math.min(total, layerNum || 1))
  const i = l - 1
  const isPrelude = i < 6
  const isEpi = unrolled ? i >= 42 : i >= 18
  const isCore = !isPrelude && !isEpi
  const isGlobal = i % 6 === 5
  const physIdx = !unrolled ? i : isPrelude ? i : isEpi ? i - 24 : 6 + ((i - 6) % 12)
  const crop = k => weights?.derivedCrop(10 + ((physIdx * 3 + k) % 24), 24, 16)
  const tag = isCore ? 'Looped Core ×3' : isPrelude ? 'Prelude 1×' : 'Epilogue 1×'
  const d = 2304

  const raw = [
    {
      id: 'mix',
      title: 'RMSNorm + Pre-Attn ShortConv (k=4)',
      shortName: 'Norm + sconv',
      stageTag: tag,
      color: mint,
      shape: [d, 4],
      params: d * 5,
      equation: 'x̂ = CausalConv1D_k4(RMSNorm(x))   [attn_norm + attn_sconv]',
      inShape: '[B, T, 2,304]',
      outShape: '[B, T, 2,304]',
      why: isCore
        ? `Normalizes and applies 4-tap local ShortConv entering Physical Block ${two(physIdx + 1)} — reused across 3 sequential reasoning passes (while the residual skip carries x to MoE Router).`
        : 'Normalizes and applies 4-tap local pre-attention ShortConv (attn_sconv) in this single-pass boundary block.',
      crop: crop(0),
      fromIds: [],
      toIds: ['proj-0', 'proj-1', 'proj-2', 'proj-3', 'moeMix'],
    },
    {
      id: 'proj-0',
      title: 'Query Projection (wq_du · 24Q)',
      shortName: 'wq_du (24Q)',
      stageTag: '24Q × 128',
      color: cyan,
      shape: [3072, d],
      params: 3072 * d,
      equation: 'Q = L2Clip(x̂ · W_q)   [24 query heads × 128]',
      inShape: '[B, T, 2,304]',
      outShape: '[B, 24, T, 128]',
      why: '24 query heads (head_dim=128) with q_l2_clip interrogating the 1,024-token sliding sink window or global context.',
      crop: crop(1),
      fromIds: ['mix'],
      toIds: ['memory'],
    },
    {
      id: 'proj-1',
      title: 'Key Projection (wk_dv + k_sconv · 8KV)',
      shortName: 'wk_dv (8KV)',
      stageTag: '3:1 GQA · 8KV',
      color: blue,
      shape: [1024, d],
      params: 1024 * d,
      equation: 'K = k_sconv(x̂ · W_k)   [8 KV heads × 128]',
      inShape: '[B, T, 2,304]',
      outShape: '[B, 8, T, 128]',
      why: '8 grouped KV key heads with 4-tap key ShortConv feeding Inkling’s sink + sliding-1024 KV cache across 48 unrolled visits.',
      crop: crop(2),
      fromIds: ['mix'],
      toIds: ['memory'],
    },
    {
      id: 'proj-2',
      title: 'Value Projection (wv_dv + v_sconv · 8KV)',
      shortName: 'wv_dv (8KV)',
      stageTag: '3:1 GQA · 8KV',
      color: blue,
      shape: [1024, d],
      params: 1024 * d,
      equation: 'V = v_sconv(x̂ · W_v)   [8 KV heads × 128]',
      inShape: '[B, T, 2,304]',
      outShape: '[B, 8, T, 128]',
      why: '8 grouped value heads with 4-tap value ShortConv & value norm retrieved during each visit through the 12-block looped core.',
      crop: crop(3),
      fromIds: ['mix'],
      toIds: ['memory'],
    },
    {
      id: 'proj-3',
      title: 'Attention Output Gate (gate_attn)',
      shortName: 'gate_attn',
      stageTag: '24H Output Gate',
      color: indigo,
      shape: [3072, d],
      params: 3072 * d,
      equation: 'g = σ(x̂ · W_gate)   →   o = (g ⊙ Attn(Q,K,V)) · W_o',
      inShape: '[B, T, 2,304]',
      outShape: '[B, T, 3,072] gate',
      why: 'Bypasses softmax attention and multiplicatively gates the 24-head attention readout right before wo_ud.',
      crop: crop(4),
      fromIds: ['mix'],
      toIds: ['attnOut'],
    },
    {
      id: 'memory',
      title: isGlobal ? 'Global GQA Attention (24Q/8KV)' : 'Sliding-1024 + Sink Attention (24Q/8KV)',
      shortName: isGlobal ? 'Global Attn' : 'Sliding-1024',
      stageTag: isGlobal ? '8 of 48 Visits' : '40 of 48 Visits',
      color: isGlobal ? gold : blue,
      shape: [24, 8, 128],
      params: 0,
      equation: isGlobal
        ? 'Attn = softmax(Q·Kᵀ / √128 + B_rel) · V   [Global + Sink]'
        : 'Attn = softmax(Q·Kᵀ / √128 + M_{sink+1024}) · V',
      inShape: 'Q[24×128], K/V[8×128]',
      outShape: '[B, T, 3,072]',
      why: isGlobal
        ? 'Periodic full-sequence 24Q/8KV global attention checkpoint (with log-scaling & attention sinks) syncing state across loop passes.'
        : 'Bounded 1,024-token sliding window (24Q/8KV) with learned attention sinks preventing drift during 3× looped execution.',
      crop: crop(5),
      fromIds: ['proj-0', 'proj-1', 'proj-2'],
      toIds: ['attnOut'],
    },
    {
      id: 'attnOut',
      title: 'Attention Output Projection (wo_ud)',
      shortName: 'wo_ud',
      stageTag: 'Residual Return',
      color: indigo,
      shape: [d, 3072],
      params: d * 3072,
      equation: 'h_1 = x + (g ⊙ Attn(Q,K,V)) · W_o',
      inShape: '[B, T, 3,072]',
      outShape: '[B, T, 2,304]',
      why: 'Applies gate_attn to the 24-head readout (3,072 dims) and maps back into Inkling-2-Mini’s 2,304-dim residual highway.',
      crop: crop(6),
      fromIds: ['memory', 'proj-3'],
      toIds: ['moeMix'],
    },
    {
      id: 'moeMix',
      title: 'MLP Norm + ShortConv + 128-Expert Router',
      shortName: 'MoE Router',
      stageTag: isCore ? '128 Exp · Top-8 · ×3' : '128 Exp · Top-8',
      color: isCore ? gold : violet,
      shape: [128, d],
      params: 128 * d,
      equation: 'p = 8 · Top8(softmax(mlp_sconv(RMSNorm(h_1)) · W_gate + b))',
      inShape: '[B, T, 2,304]',
      outShape: 'Top-8 of 128 experts',
      why: 'Applies mlp_norm & mlp_sconv (k=4), then selects 8 of 128 routed experts (route_scale=8.0). Inside the looped core, the same physical router picks different experts on passes 1, 2, and 3!',
      crop: crop(7),
      fromIds: ['attnOut', 'mix'],
      toIds: ['ffn-w1', 'ffn-w3', 'collect'],
    },
    {
      id: 'ffn-w1',
      title: 'Active MoE Gate (experts.w1)',
      shortName: 'MoE w1',
      stageTag: '128 Exp · Top-8',
      color: violet,
      shape: [128, 1152, d],
      params: 128 * 1152 * d,
      equation: 'g_e = SiLU(softcap_4(u · W_{1,e}))   [8 active of 128]',
      inShape: '[B, T, 2,304]',
      outShape: '8 × [1,152] gate',
      why: 'Gate slice (softcap 4.0) of the 128-expert bank (1,152 intermediate width per expert). In LookAtMyQuant, cold experts store at 0.5-bit trellis while high-weight active experts add a 2-bit residual.',
      crop: crop(8),
      fromIds: ['moeMix'],
      toIds: ['ffn-w2'],
    },
    {
      id: 'ffn-w3',
      title: 'Active MoE Up (experts.w3)',
      shortName: 'MoE w3',
      stageTag: '128 Exp · Top-8',
      color: pink,
      shape: [128, 1152, d],
      params: 128 * 1152 * d,
      equation: 'v_e = softcap_25(u · W_{3,e})   [8 active of 128]',
      inShape: '[B, T, 2,304]',
      outShape: '8 × [1,152] up',
      why: 'Up slice (softcap 25.0) multiplied elementwise with gated w1 inside each of the 8 active sparse experts.',
      crop: crop(9),
      fromIds: ['moeMix'],
      toIds: ['ffn-w2'],
    },
    {
      id: 'ffn-w2',
      title: 'Expert Down Projection (experts.w2)',
      shortName: 'MoE w2',
      stageTag: 'Weighted Top-8 Sum',
      color: amber,
      shape: [128, d, 1152],
      params: 128 * d * 1152,
      equation: 'Δh = Σ_{e∈Top8} p_e · ((g_e ⊙ v_e) · W_{2,e})',
      inShape: '8 × [1,152]',
      outShape: '[B, T, 2,304]',
      why: 'Combines the 8 active expert outputs weighted by router score back into the 2,304-dim residual stream.',
      crop: crop(10),
      fromIds: ['ffn-w1', 'ffn-w3'],
      toIds: ['collect'],
    },
    {
      id: 'collect',
      title: 'Residual Merge',
      shortName: 'Merge',
      stageTag:
        !unrolled && l === 18 ? 'Loops ×2 → Block 07' : l === total ? 'To LM Head' : `To #${two(l + 1)}`,
      color: gold,
      shape: [d],
      params: 0,
      equation: 'x_{next} = h_1 + Δh_MoE',
      inShape: '[B, T, 2,304]',
      outShape:
        !unrolled && l === 18 ? 'Loop → Block 07 (×2)' : l === total ? 'LM Head' : `Next #${two(l + 1)}`,
      why:
        !unrolled && l === 18
          ? 'Exit of the 12-layer core! Activations arc back to Block 07 for passes 2 and 3 before continuing into the 6-block Epilogue.'
          : 'Accumulates this block’s update onto the residual stream.',
      crop: crop(11),
      fromIds: ['ffn-w2', 'moeMix'],
      toIds: [],
    },
  ]

  return finalizeList(
    raw.map(c => ({
      ...c,
      rms: null,
      realWeights: false,
      provenance: 'Config schematic · exact shapes',
      rows: 24,
      cols: 16,
      shapeText: '[' + c.shape.map(fmtDim).join(' × ') + ']',
      paramsText: c.params ? short(c.params) : 'Op / activation',
      memText: fmtMem(c.params),
    })),
  )
}

function closedStageComponents(spec, layerNum) {
  const a = spec.archSpec
  const total = a.layers
  const l = Math.max(1, Math.min(total, layerNum || 1))
  const i = l - 1
  const stage = a.labelAt(i)
  const opaque = new Int8Array(96)
  const raw = [
    {
      id: 'mix',
      title: l === 1 ? 'Public API Request' : `From ${a.labelAt(i - 1)}`,
      shortName: 'In',
      stageTag: `Stage ${two(l)} / ${total}`,
      color: a.colA,
      equation: 'Request → Public API Boundary',
      inShape: 'Prompt / Multimodal Input',
      outShape: 'Macro Stage Input',
      why: 'Only the behaviour observable at the public API boundary is represented here; internal preprocessing is unpublished.',
      crop: opaque,
      fromIds: [],
      toIds: ['core'],
    },
    {
      id: 'core',
      title: stage,
      shortName: stage.replace(' [Closed Weights]', ''),
      stageTag: 'CLOSED-WEIGHT',
      color: i === 2 ? '#ffe6b0' : a.colB,
      equation: 'y = F_closed(x)   [weights & dimensions unpublished]',
      inShape: 'Macro Stage Input',
      outShape: 'Macro Stage Output',
      why: a.bodyAt(i),
      crop: opaque,
      fromIds: ['mix'],
      toIds: ['collect'],
    },
    {
      id: 'collect',
      title: l === total ? 'Public API Reply' : `To ${a.labelAt(i + 1)}`,
      shortName: 'Out',
      stageTag: l === total ? 'Response' : `To Stage ${two(l + 1)}`,
      color: gold,
      equation: 'Stage Output → Next Stage',
      inShape: 'Macro Stage Output',
      outShape: l === total ? 'Public API Reply' : a.labelAt(i + 1),
      why: 'Internal wiring between stages is not published; arrows indicate logical pipeline order only.',
      crop: opaque,
      fromIds: ['core'],
      toIds: [],
    },
  ]
  return finalizeList(
    raw.map(c => ({
      ...c,
      shape: [],
      params: 0,
      rms: null,
      realWeights: false,
      provenance: 'CLOSED-WEIGHT · ESTIMATED SCALE',
      rows: 12,
      cols: 8,
      shapeText: 'Closed-weight (unpublished)',
      paramsText: 'Undisclosed',
      memText: 'API-hosted',
    })),
  )
}

function familyComponents(spec, weights, layerNum) {
  const a = spec.archSpec
  if (spec.closedWeight || a.closedWeight) return closedStageComponents(spec, layerNum)
  const total = a.layers
  const l = Math.max(1, Math.min(total, layerNum || 1))
  const i = l - 1
  const kind = a.kindAt(i)
  const isSchematic = !!a.schematicDim || typeof a.dim !== 'number'
  const d = isSchematic ? null : a.dim
  const dimLabel = isSchematic ? 'domain-defined' : fmtDim(d)
  const isCua = spec.id === 'cua-s1'
  const isZaya = spec.id === 'zaya'
  const isHobbyEmbed = spec.id === 'hobbylm-embed'
  const isMoe = kind === 'moe' || isZaya
  const ffnW = isSchematic ? null : isCua ? 512 : isHobbyEmbed ? 2048 : Math.round(d * 3.5)
  const kvW = isSchematic ? null : isCua ? 128 : Math.max(128, Math.round(d / 4))
  const crop = k => weights?.derivedCrop(((a.seed || 7) + i * 5 + k) % 24, 24, 16)

  const raw = [
    {
      id: 'mix',
      title: isCua ? 'UTF-8 Byte Norm (d=128)' : isSchematic ? 'Latent Context Norm' : 'Input RMSNorm',
      shortName: isCua ? 'Byte Norm' : isSchematic ? 'State Norm' : 'RMSNorm',
      stageTag: `Layer ${two(l)} / ${total}`,
      color: a.colA,
      shape: isSchematic ? [] : [d],
      params: isSchematic ? 0 : d,
      equation: isSchematic ? 'ẑ = Norm(z_ctx)   [factorized latent]' : `x̂ = RMSNorm(x)   [d = ${dimLabel}]`,
      inShape: isSchematic ? '[B, N_ctx, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isSchematic ? '[B, N_ctx, d_world]' : `[B, T, ${dimLabel}]`,
      why: isCua
        ? 'Normalizes the 128-dim raw UTF-8 accessibility-tree byte embeddings with zero subword tokenizer.'
        : isSchematic
          ? `Normalizes domain-encoded context states before ${a.labelAt(i)} in the shared latent world interface.`
          : `Normalizes the ${dimLabel}-dim residual stream before ${a.labelAt(i)}.`,
      crop: crop(0),
      fromIds: [],
      toIds: ['proj-0', 'proj-1', 'proj-2', 'moeMix'],
    },
    {
      id: 'proj-0',
      title: isCua
        ? i === 0
          ? 'Byte Query (4H × 32)'
          : 'Action Query (4 options)'
        : isZaya
          ? 'CCA Latent Conv Down-Proj'
          : isSchematic
            ? 'Context Factor Query'
            : 'Query Projection (q_proj)',
      shortName: isZaya ? 'CCA Down' : isSchematic ? 'Factor Q' : 'q_proj',
      stageTag: isCua ? '4H × 32' : isZaya ? 'Latent CCA' : isSchematic ? 'OPF Factor' : 'Query Heads',
      color: a.colA,
      shape: isSchematic ? [] : [d, d],
      params: isSchematic ? 0 : d * d,
      equation: isZaya
        ? 'q_lat = ConvDown(x̂ · W_q)'
        : isCua
          ? 'Q = x̂ · W_q   [4 heads × 32]'
          : isSchematic
            ? 'q_k = Proj_k(ẑ_ctx)   [orthogonal factor k]'
            : `Q = RoPE(x̂ · W_q)   [d = ${dimLabel}]`,
      inShape: isSchematic ? '[B, N_ctx, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isCua ? '[B, 4, T, 32]' : isSchematic ? '[B, K, d_factor]' : `[B, H, T, d_h]`,
      why: isCua
        ? i === 0
          ? '4 lightweight query heads attending over up to 224 raw UTF-8 accessibility bytes.'
          : 'Queries the 4 candidate UI actions (fill, check, click, skip) directly over encoded screen state.'
        : isZaya
          ? 'Compresses queries into CCA convolutional latent space to cut KV memory across 40 layers.'
          : isSchematic
            ? `Projects the latent world state into complementary predictive factor queries for ${a.labelAt(i)}.`
            : `Projects the ${dimLabel}-dim hidden vector into query heads for ${a.labelAt(i)}.`,
      crop: crop(1),
      fromIds: ['mix'],
      toIds: ['memory'],
    },
    {
      id: 'proj-1',
      title: isZaya
        ? 'Compressed Latent Keys'
        : isSchematic
          ? 'Target Context Keys'
          : 'Key Projection (k_proj)',
      shortName: isZaya ? 'Latent K' : isSchematic ? 'Factor K' : 'k_proj',
      stageTag: isCua ? '4H × 32' : isSchematic ? 'OPF Factor' : 'Grouped KV',
      color: a.colB,
      shape: isSchematic ? [] : [kvW, d],
      params: isSchematic ? 0 : kvW * d,
      equation: isZaya
        ? 'K_lat = ConvK(x̂ · W_k)'
        : isSchematic
          ? 'k_m = Proj_m(ẑ_ctx, a_t)   [intervention-aware]'
          : `K = x̂ · W_k   [${fmtDim(kvW)} × ${dimLabel}]`,
      inShape: isSchematic ? '[B, N_ctx, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isSchematic ? '[B, K, d_factor]' : `[B, KV, T, d_h]`,
      why: isZaya
        ? 'Compressed latent key cache dramatically shrinking memory bandwidth on Spot TPU & edge serving.'
        : isSchematic
          ? 'Encodes context and candidate intervention keys inside the domain-agnostic predictive space.'
          : 'Grouped-query key projection minimizing KV cache footprint during long-context inference.',
      crop: crop(2),
      fromIds: ['mix'],
      toIds: ['memory'],
    },
    {
      id: 'proj-2',
      title: isZaya
        ? 'Compressed Latent Values'
        : isSchematic
          ? 'Predictive State Values'
          : 'Value Projection (v_proj)',
      shortName: isZaya ? 'Latent V' : isSchematic ? 'Factor V' : 'v_proj',
      stageTag: isCua ? 'DOM Values' : isSchematic ? 'OPF Factor' : 'Grouped KV',
      color: isCua || isZaya ? a.accent : indigo,
      shape: isSchematic ? [] : [kvW, d],
      params: isSchematic ? 0 : kvW * d,
      equation: isSchematic
        ? 'v_m = Value_m(ẑ_ctx)   [latent readout]'
        : `V = x̂ · W_v   [${fmtDim(kvW)} × ${dimLabel}]`,
      inShape: isSchematic ? '[B, N_ctx, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isSchematic ? '[B, K, d_factor]' : `[B, KV, T, d_h]`,
      why: isCua
        ? 'Carries byte-level DOM attributes (role, name, aria-label, type) directly into the single-pass action scorer.'
        : isSchematic
          ? 'Carries factorized latent dynamics forward without reconstructing raw pixels or tokens.'
          : 'Grouped-query value heads weighted by attention scores to assemble contextual features.',
      crop: crop(3),
      fromIds: ['mix'],
      toIds: ['memory'],
    },
    {
      id: 'memory',
      title: isCua
        ? i === 0
          ? 'Byte Self-Attention (4H)'
          : 'Option-Attention Cross-Scorer'
        : isZaya
          ? 'Compressed Conv Attention (CCA)'
          : isHobbyEmbed
            ? 'Bidirectional 8Q/2KV GQA'
            : isSchematic
              ? 'Orthogonal Factor Predictor'
              : 'Grouped-Query Attention',
      shortName: isCua
        ? i === 0
          ? 'Byte Attn'
          : 'Option-Attn'
        : isZaya
          ? 'CCA Mixer'
          : isSchematic
            ? 'OPF Predict'
            : 'GQA Attn',
      stageTag: kind.toUpperCase(),
      color: a.colB,
      shape: isSchematic ? [] : [d],
      params: 0,
      equation: isHobbyEmbed
        ? 'Attn = softmax(QK_Norm(Q)·QK_Norm(K)ᵀ / √d_h) · V   [Bidirectional]'
        : isCua && i === 1
          ? 'Scores = OptionAttn(Q_action, K_dom, V_dom) → {fill,check,click,skip}'
          : isSchematic
            ? 'ẑ_target = Predict_OPF(z_ctx, a_t)   [z_i ⊥ z_j]'
            : 'Attn = softmax(Q·Kᵀ / √d_h) · V',
      inShape: isSchematic ? 'Factorized Q, K, V' : 'Q, K, V heads',
      outShape: isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      why: a.bodyAt(i),
      crop: crop(4),
      fromIds: ['proj-0', 'proj-1', 'proj-2'],
      toIds: ['attnOut'],
    },
    {
      id: 'attnOut',
      title: isZaya
        ? 'CCA Up-Proj + Residual Scalar'
        : isSchematic
          ? 'Orthogonal Factor Recombination'
          : 'Output Projection (o_proj)',
      shortName: isSchematic ? 'Recombine' : 'o_proj',
      stageTag: 'Residual Return',
      color: indigo,
      shape: isSchematic ? [] : [d, d],
      params: isSchematic ? 0 : d * d,
      equation: isZaya
        ? 'h_1 = x + α · UpProj(Attn)'
        : isSchematic
          ? 'z_1 = z_ctx + Σ_k Recombine_k(ẑ_k)'
          : 'h_1 = x + (Attn · W_o)',
      inShape: isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      why: isZaya
        ? 'Lifts CCA latent readout back to d=2,048 with learnable per-layer residual scaling.'
        : isSchematic
          ? 'Recombines complementary orthogonal factors into a unified latent world state for readout or rollout.'
          : `Projects concatenated head readouts back into the ${dimLabel}-dim residual stream.`,
      crop: crop(5),
      fromIds: ['memory'],
      toIds: ['moeMix'],
    },
    {
      id: 'moeMix',
      title: isZaya
        ? 'ZAYA 3L Non-Linear Router'
        : isHobbyEmbed && isMoe
          ? 'Dropless Sigmoid Router (top-8 / 32)'
          : isMoe
            ? 'Sparse MoE Router'
            : isSchematic
              ? 'Factor Pathway Norm'
              : 'Post-Attention Norm',
      shortName: isMoe ? 'MoE Router' : isSchematic ? 'Path Norm' : 'FFN Norm',
      stageTag: isMoe ? 'Sparse Routing' : isSchematic ? 'Latent Pathway' : 'Dense MLP Norm',
      color: isMoe ? a.accent : indigo,
      shape: isSchematic ? [] : isMoe ? [32, d] : [d],
      params: isSchematic ? 0 : isMoe ? 32 * d : d,
      equation:
        isHobbyEmbed && isMoe
          ? 'p = Top8(σ(u · W_router))   [32 experts, dropless]'
          : isMoe
            ? 'p = TopK(Router(RMSNorm(h_1)))'
            : isSchematic
              ? 'u = Norm(z_1)   [pre-pathway]'
              : 'u = RMSNorm(h_1)',
      inShape: isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isMoe ? 'Active expert mask' : isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      why: isMoe
        ? 'Activates only a small subset of experts per token so active FLOPs stay tiny while total capacity scales.'
        : isSchematic
          ? 'Stabilizes factorized latent norms before non-linear state refinement.'
          : 'Normalizes post-attention activations before the dense SwiGLU feed-forward block.',
      crop: crop(6),
      fromIds: ['attnOut', 'mix'],
      toIds: ['ffn-w1', 'ffn-w3', 'collect'],
    },
    {
      id: 'ffn-w1',
      title: isMoe
        ? 'Routed Experts · Gate (w1)'
        : isSchematic
          ? 'Factor Pathway Gate'
          : 'FFN Gate Projection (w1)',
      shortName: isMoe ? 'Expert w1' : isSchematic ? 'Gate w1' : 'SwiGLU w1',
      stageTag: isMoe ? 'Active Bank A' : 'SiLU Gate',
      color: violet,
      shape: isSchematic ? [] : [ffnW, d],
      params: isSchematic ? 0 : ffnW * d,
      equation: isSchematic
        ? 'g = SiLU(u · W_1)   [factorized latent]'
        : `g = SiLU(u · W_1)   [${dimLabel} → ${fmtDim(ffnW)}]`,
      inShape: isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isSchematic ? '[B, N_tgt, d_ffn]' : `[B, T, ${fmtDim(ffnW)}]`,
      why: isMoe
        ? 'Gate weights of the active sparse experts chosen for the current token.'
        : 'Expands features through a SiLU non-linearity to selectively gate latent updates.',
      crop: crop(7),
      fromIds: ['moeMix'],
      toIds: ['ffn-w2'],
    },
    {
      id: 'ffn-w3',
      title: isMoe
        ? 'Routed Experts · Up (w3)'
        : isSchematic
          ? 'Factor Pathway Up'
          : 'FFN Up Projection (w3)',
      shortName: isMoe ? 'Expert w3' : isSchematic ? 'Up w3' : 'SwiGLU w3',
      stageTag: isMoe ? 'Active Bank B' : 'Up Branch',
      color: pink,
      shape: isSchematic ? [] : [ffnW, d],
      params: isSchematic ? 0 : ffnW * d,
      equation: 'v = u · W_3   →   h = g ⊙ v',
      inShape: isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      outShape: isSchematic ? '[B, N_tgt, d_ffn]' : `[B, T, ${fmtDim(ffnW)}]`,
      why: 'Parallel linear up-projection multiplied elementwise with SiLU(w1).',
      crop: crop(8),
      fromIds: ['moeMix'],
      toIds: ['ffn-w2'],
    },
    {
      id: 'ffn-w2',
      title: isMoe
        ? 'Expert Down & Merge (w2)'
        : isSchematic
          ? 'Factor Pathway Down'
          : 'FFN Down Projection (w2)',
      shortName: isMoe ? 'Expert w2' : isSchematic ? 'Down w2' : 'SwiGLU w2',
      stageTag: isSchematic ? 'Contract to latent' : 'Contract to d',
      color: amber,
      shape: isSchematic ? [] : [d, ffnW],
      params: isSchematic ? 0 : d * ffnW,
      equation: isSchematic
        ? 'Δz = (g ⊙ v) · W_2   [→ d_world]'
        : `Δh = (g ⊙ v) · W_2   [${fmtDim(ffnW)} → ${dimLabel}]`,
      inShape: isSchematic ? '[B, N_tgt, d_ffn]' : `[B, T, ${fmtDim(ffnW)}]`,
      outShape: isSchematic ? '[B, N_tgt, d_world]' : `[B, T, ${dimLabel}]`,
      why: isSchematic
        ? 'Contracts expanded predictive features back onto the shared latent world-state interface.'
        : `Contracts expanded hidden features back down to ${dimLabel} residual dimensions.`,
      crop: crop(9),
      fromIds: ['ffn-w1', 'ffn-w3'],
      toIds: ['collect'],
    },
    {
      id: 'collect',
      title: isSchematic ? 'Latent World-State Merge' : 'Residual Merge',
      shortName: 'Merge',
      stageTag: l === total ? `To ${a.outTitle || 'LM Head'}` : `To Layer ${two(l + 1)}`,
      color: gold,
      shape: isSchematic ? [] : [d],
      params: 0,
      equation: isSchematic ? 'z_{l+1} = z_1 + Δz' : 'x_{l+1} = h_1 + Δh',
      inShape: isSchematic ? '[B, N_tgt, d_world] + Δz' : `[B, T, ${dimLabel}] + Δh`,
      outShape: l === total ? a.outTitle || 'Output' : `Layer ${two(l + 1)}`,
      why:
        l === total
          ? `Adds the final block update and passes straight into ${a.outTitle || 'the output head'}.`
          : `Adds the block update onto the residual stream entering Layer ${two(l + 1)}.`,
      crop: crop(10),
      fromIds: ['ffn-w2', 'moeMix'],
      toIds: [],
    },
  ]

  return finalizeList(
    raw.map(c => ({
      ...c,
      rms: null,
      realWeights: false,
      provenance: isSchematic ? 'Domain-agnostic OPF · schematic' : 'Config schematic · exact shapes',
      rows: 24,
      cols: 16,
      shapeText: isSchematic ? 'Domain-defined latent' : '[' + c.shape.map(fmtDim).join(' × ') + ']',
      paramsText: isSchematic ? 'Domain-defined' : c.params ? short(c.params) : 'Op / activation',
      memText: isSchematic ? 'Varies by world' : fmtMem(c.params),
    })),
  )
}

export function componentsForLayer({
  activeModel,
  fleetData,
  weights,
  layerNum = 1,
  inklingUnrolled = false,
}) {
  if (activeModel === 'voltron') return voltronComponents(fleetData, weights, layerNum)
  if (activeModel === 'inkling') return inklingComponents(fleetData, weights, layerNum, inklingUnrolled)
  const spec = catalogById(activeModel)
  if (spec?.archSpec) return familyComponents(spec, weights, layerNum)
  return []
}

export function findComponent(list, partId) {
  if (!list?.length || !partId) return null
  return list.find(c => c.id === partId) || null
}

// High-DPI interactive signed matrix heatmap canvas renderer (positive teal, negative violet, hot gold peaks!)
export function drawComponentHeatmap(canvas, { crop, rows = 24, cols = 16, hoverIdx = -1 } = {}) {
  if (!canvas || !crop || !crop.length) return
  const rect = canvas.getBoundingClientRect()
  const cssW = Math.max(160, Math.round(rect.width || canvas.clientWidth || 320))
  const cssH = Math.max(104, Math.round(rect.height || canvas.clientHeight || 148))
  const dpr = Math.min(2, typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1)
  if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
    canvas.width = cssW * dpr
    canvas.height = cssH * dpr
  }
  const g = canvas.getContext('2d')
  if (!g) return
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.fillStyle = '#060b14'
  g.fillRect(0, 0, cssW, cssH)

  const cellW = cssW / cols
  const cellH = cssH / rows
  const pad = cellW > 8 && cellH > 5 ? 0.7 : 0.25
  const isInt8 = crop instanceof Int8Array
  const n = rows * cols
  const len = crop.length

  for (let j = 0; j < n; j++) {
    const r = Math.floor(j / cols)
    const c = j % cols
    const raw = isInt8 ? crop[Math.floor((j * len) / n)] / 127 : crop[Math.floor((j * len) / n)]
    const mag = Math.min(1, Math.abs(raw))
    const e = Math.pow(mag, 0.72)
    let R, G, B
    if (mag >= 0.8) {
      // Hot peak highlight in warm champagne gold
      const h = (mag - 0.8) / 0.2
      R = Math.round(215 + h * 40)
      G = Math.round(182 + h * 44)
      B = Math.round(92 + h * 60)
    } else if (raw >= 0) {
      // Positive weights: deep obsidian -> luminous cyan/mint
      R = Math.round(10 + e * 64)
      G = Math.round(22 + e * 222)
      B = Math.round(34 + e * 194)
    } else {
      // Negative weights: deep obsidian -> electric indigo/violet
      R = Math.round(18 + e * 168)
      G = Math.round(16 + e * 92)
      B = Math.round(42 + e * 212)
    }
    g.fillStyle = `rgb(${R},${G},${B})`
    g.fillRect(c * cellW + pad, r * cellH + pad, Math.max(1, cellW - pad * 2), Math.max(1, cellH - pad * 2))
  }

  if (hoverIdx >= 0 && hoverIdx < n) {
    const hr = Math.floor(hoverIdx / cols)
    const hc = hoverIdx % cols
    const x = hc * cellW
    const y = hr * cellH
    // Subtle crosshair guide lines
    g.fillStyle = 'rgba(255,255,255,0.08)'
    g.fillRect(0, y, cssW, cellH)
    g.fillRect(x, 0, cellW, cssH)
    // Crisp high-contrast target box around inspected weight cell
    g.strokeStyle = '#ffffff'
    g.lineWidth = 1.6
    g.strokeRect(x + 0.8, y + 0.8, Math.max(2, cellW - 1.6), Math.max(2, cellH - 1.6))
  }
}
