// Minimal Chronological & Research Tech-Tree Timeline ("Singularity Engine" X-axis)
// Covers foundational Math, Physics/Quantum, Transformer Architecture, and SLM/Voltron breakthroughs
// with dual-weight magnetic stickiness (soft sticky on minor breakthroughs, hard sticky on major ones).
// Pure ES module — zero DOM dependencies so physics & lineage graphs are directly Node-tested.

export const TIMELINE_DOMAINS = Object.freeze([
  { id: 'all', label: 'All', color: '#46f5de' },
  { id: 'math', label: 'Math', color: '#35d9ff' },
  { id: 'physics', label: 'Physics & Quantum', color: '#c28bff' },
  { id: 'arch', label: 'Architecture', color: '#ffc36b' },
  { id: 'slm', label: 'SLMs & Voltron', color: '#4fd69a' },
])

export const MODEL_SORT_MODES = Object.freeze([
  { id: 'family', label: 'Family' },
  { id: 'time', label: 'Time' },
  { id: 'ram', label: 'RAM' },
  { id: 'params', label: 'Params' },
  { id: 'complexity', label: 'Depth' },
])

export const MODEL_TECH_TAGS = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'shortconv', label: 'ShortConv' },
  { id: 'moe', label: 'MoE' },
  { id: 'looped', label: 'Looped' },
  { id: 'lora', label: 'LoRA' },
  { id: 'quant', label: 'Sub-4b Quant' },
  { id: 'cca', label: 'CCA' },
  { id: 'byte-level', label: 'Byte-level' },
  { id: 'deltanet', label: 'DeltaNet' },
])

// Era-calibrated chronological breakthroughs (pos in [0.02, 0.98] keeps 1900->2016 readable
// while giving dense 2017->2026 breakthroughs tactile magnetic spacing!)
export const TIMELINE_NODES = Object.freeze([
  {
    id: 'tensors-1900',
    year: 1900,
    yearLabel: '1900',
    pos: 0.03,
    weight: 'minor',
    domain: 'math',
    title: 'Tensor Calculus & Hilbert Spaces',
    who: 'Ricci-Curbastro · Levi-Civita · Hilbert',
    equation: '⟨u, v⟩ = Σᵢ uᵢ vᵢ   ·   T^{ij}_k',
    summary:
      'Coordinate-free multilinear algebra and high-dimensional inner-product spaces — the literal geometry of every weight matrix and Q·Kᵀ projection.',
    parents: [],
    exploreHash: '#voltron/layer/3/proj-0',
    exploreLabel: 'Inspect Q matrix in 3D',
  },
  {
    id: 'ising-1925',
    year: 1925,
    yearLabel: '1925',
    pos: 0.075,
    weight: 'minor',
    domain: 'physics',
    title: 'Ising Model & Boltzmann Softmax',
    who: 'Lenz · Ising · Boltzmann',
    equation: 'P(s) = exp(−E(s)/T) / Σ exp(−E/T)',
    summary:
      'Statistical mechanics partition functions gave machine learning temperature-scaled softmax sampling and energy-based probability distributions.',
    parents: ['tensors-1900'],
    exploreHash: '#voltron/layer/3/memory',
    exploreLabel: 'Inspect Full Attention softmax',
  },
  {
    id: 'quantum-1926',
    year: 1926,
    yearLabel: '1926',
    pos: 0.12,
    weight: 'minor',
    domain: 'physics',
    title: 'Unitary Operators & Phase Rotations',
    who: 'Schrödinger · Dirac · Weyl',
    equation: 'U†U = I   ·   |ψ′⟩ = e^{iθ}|ψ⟩',
    summary:
      'Norm-preserving complex phase rotations and operator algebras directly echo in rotary positional encodings (RoPE) and orthogonal trellis rotations.',
    parents: ['tensors-1900'],
    exploreHash: '#voltron/layer/3/proj-0',
    exploreLabel: 'Inspect RoPE 0.5 queries',
  },
  {
    id: 'shannon-1948',
    year: 1948,
    yearLabel: '1948',
    pos: 0.175,
    weight: 'major',
    domain: 'math',
    title: 'Information Theory & Entropy',
    who: 'Claude Shannon',
    equation: 'H(P) = −Σ p log₂ p   ·   D_KL(P ‖ Q)',
    summary:
      'Defined bits, entropy, KL divergence, and rate-distortion bounds — governing next-token cross-entropy training and 0.5-bit quantization limits.',
    parents: ['ising-1925'],
    exploreHash: '#c/inkling-lookatmyquant',
    exploreLabel: 'See 0.5-bit trellis compression',
  },
  {
    id: 'perceptron-1958',
    year: 1958,
    yearLabel: '1958',
    pos: 0.225,
    weight: 'minor',
    domain: 'math',
    title: 'The Perceptron',
    who: 'Frank Rosenblatt',
    equation: 'y = σ(wᵀx + b)',
    summary:
      'First trainable linear threshold neuron — the atomic dot-product primitive inside every neural layer.',
    parents: ['tensors-1900', 'shannon-1948'],
    exploreHash: '#cua-s1',
    exploreLabel: 'Inspect 2.8 MB CUA-S1',
  },
  {
    id: 'hopfield-1982',
    year: 1982,
    yearLabel: '1982',
    pos: 0.28,
    weight: 'major',
    domain: 'physics',
    title: 'Hopfield Networks & Spin-Glass Memory',
    who: 'John Hopfield',
    equation: 'E = −½ Σᵢⱼ Wᵢⱼ sᵢ sⱼ   ↔   softmax(QKᵀ)V',
    summary:
      'Connected spin-glass statistical physics to associative memory retrieval — modern continuous Hopfield updates are mathematically equivalent to attention.',
    parents: ['ising-1925', 'perceptron-1958'],
    exploreHash: '#voltron/layer/3/memory',
    exploreLabel: 'Inspect attention memory',
  },
  {
    id: 'backprop-1986',
    year: 1986,
    yearLabel: '1986',
    pos: 0.34,
    weight: 'major',
    domain: 'math',
    title: 'Backpropagation (Reverse-Mode Autodiff)',
    who: 'Rumelhart · Hinton · Williams · Linnainmaa',
    equation: '∂L/∂Wₗ = (∂L/∂hₗ) · hₗ₋₁ᵀ',
    summary:
      'Chain-rule credit assignment through deep matrix stacks — making multi-layer representation learning tractable at scale.',
    parents: ['perceptron-1958', 'shannon-1948'],
    exploreHash: '#c/inkling-halo-bf16',
    exploreLabel: 'See 5.09× BF16 backprop kernels',
  },
  {
    id: 'lstm-1997',
    year: 1997,
    yearLabel: '1997',
    pos: 0.39,
    weight: 'minor',
    domain: 'arch',
    title: 'Gated Recurrence (LSTM)',
    who: 'Hochreiter · Schmidhuber',
    equation: 'cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ gₜ',
    summary:
      'Introduced multiplicative input/forget/output gating to protect gradient flow — echoed directly in ShortConv B/C gates and DeltaNet.',
    parents: ['backprop-1986'],
    exploreHash: '#voltron/layer/1/proj-2',
    exploreLabel: 'Inspect ShortConv C-gate bypass',
  },
  {
    id: 'resnet-2015',
    year: 2015,
    yearLabel: '2015',
    pos: 0.445,
    weight: 'major',
    domain: 'arch',
    title: 'Residual Skip Highways (ResNet)',
    who: 'He · Zhang · Ren · Sun',
    equation: 'xₗ₊₁ = xₗ + F(xₗ)',
    summary:
      'Identity skip pathways solved deep degradation and created the residual stream highway visible arching over every layer in Neural Atlas.',
    parents: ['backprop-1986', 'lstm-1997'],
    exploreHash: '#voltron/layer/1/collect',
    exploreLabel: 'Inspect residual merge highway',
  },
  {
    id: 'transformer-2017',
    year: 2017,
    yearLabel: '2017',
    pos: 0.51,
    weight: 'major',
    domain: 'arch',
    title: 'The Transformer (Attention Is All You Need)',
    who: 'Vaswani · Shazeer · Parmar · Uszkoreit · Jones · Gomez · Kaiser · Polosukhin',
    equation: 'Attn(Q,K,V) = softmax(Q·Kᵀ / √dₖ) · V',
    summary:
      'Replaced sequential recurrence with parallel multi-head self-attention + residual MLP blocks — the root commit of every model family here.',
    parents: ['hopfield-1982', 'resnet-2015', 'shannon-1948'],
    exploreHash: '#qwen-0.5b',
    exploreLabel: 'Inspect pure 24L Transformer',
  },
  {
    id: 'rmsnorm-2019',
    year: 2019,
    yearLabel: '2019',
    pos: 0.555,
    weight: 'minor',
    domain: 'arch',
    title: 'RMSNorm Pre-Normalization',
    who: 'Zhang · Sennrich',
    equation: 'x̂ = (x / √(mean(x²) + ε)) ⊙ γ',
    summary:
      'Dropped mean-centering from LayerNorm for faster, stabler pre-norm residual scaling at the entry of every modern decoder block.',
    parents: ['transformer-2017', 'resnet-2015'],
    exploreHash: '#voltron/layer/3/mix',
    exploreLabel: 'Inspect Operator RMSNorm',
  },
  {
    id: 'swiglu-rope-2020',
    year: 2020.5,
    yearLabel: '2020–21',
    pos: 0.605,
    weight: 'major',
    domain: 'arch',
    title: 'SwiGLU & Rotary Position Embeddings (RoPE)',
    who: 'Noam Shazeer · Jianlin Su et al.',
    equation: 'SwiGLU = (SiLU(xW₁) ⊙ xW₃)W₂   ·   R(mθ)q',
    summary:
      'Bilinear SiLU-gated MLPs paired with relative rotary complex phase encodings — standard across Voltron, Inkling, HobbyLM, ZAYA, and Qwen.',
    parents: ['transformer-2017', 'quantum-1926', 'lstm-1997'],
    exploreHash: '#voltron/layer/3/ffn-w1',
    exploreLabel: 'Inspect SwiGLU w1 gate',
  },
  {
    id: 'lora-2021',
    year: 2021.5,
    yearLabel: '2021',
    pos: 0.655,
    weight: 'major',
    domain: 'arch',
    title: 'Low-Rank Adaptation (LoRA)',
    who: 'Edward Hu et al.',
    equation: 'W′ = W₀ + (α/r) · B·A   (r ≪ d)',
    summary:
      'Freezes the stationary base model and injects tiny low-rank ΔW adapters — enabling Voltron’s hot-swappable 32–96 MB specialist cartridges.',
    parents: ['transformer-2017', 'backprop-1986'],
    exploreHash: '#exp/stoa-lora',
    exploreLabel: 'Toggle 96 MB LoRA ΔW in 3D',
  },
  {
    id: 'flashattn-2022',
    year: 2022.4,
    yearLabel: '2022',
    pos: 0.695,
    weight: 'minor',
    domain: 'arch',
    title: 'FlashAttention (IO-Aware Tiled SRAM)',
    who: 'Tri Dao et al.',
    equation: 'O(N) HBM via online softmax tiling',
    summary:
      'Rewrote exact attention around GPU SRAM tiling — evolving into FlashAttention-4 callbacks powering @pranavkarra’s 5.09× B200 speedup.',
    parents: ['transformer-2017'],
    exploreHash: '#c/inkling-halo-bf16',
    exploreLabel: 'See FA4 Halo BF16 lens',
  },
  {
    id: 'gqa-2023',
    year: 2023.4,
    yearLabel: '2023',
    pos: 0.74,
    weight: 'major',
    domain: 'arch',
    title: 'Grouped-Query Attention (GQA)',
    who: 'Joshua Ainslie et al.',
    equation: 'H_q queries share H_kv ≪ H_q key/value heads',
    summary:
      'Slashed KV-cache bandwidth 3×–7× with near-MHA quality — enabling 16Q/4KV Voltron, 24Q/8KV Inkling, and fast Apple Silicon MLX decode.',
    parents: ['transformer-2017', 'flashattn-2022'],
    exploreHash: '#voltron/layer/3/proj-1',
    exploreLabel: 'Inspect 4KV GQA heads',
  },
  {
    id: 'ssm-deltanet-2023',
    year: 2023.9,
    yearLabel: '2023–24',
    pos: 0.78,
    weight: 'minor',
    domain: 'arch',
    title: 'Selective State Spaces & Gated DeltaNet',
    who: 'Gu · Dao · Yang et al.',
    equation: 'Sₜ = αₜ Sₜ₋₁ + βₜ (vₜ − Sₜ₋₁kₜ)kₜᵀ',
    summary:
      'Linear-time O(1)-state recurrent memory mixing paired with periodic attention — the exact backbone of Qwen4-35B-A3B.',
    parents: ['lstm-1997', 'transformer-2017'],
    exploreHash: '#qwen4',
    exploreLabel: 'Inspect Qwen4 DeltaNet',
  },
  {
    id: 'sparse-moe-2024',
    year: 2024.1,
    yearLabel: '2024',
    pos: 0.82,
    weight: 'major',
    domain: 'arch',
    title: 'Sparse Top-K Mixture-of-Experts',
    who: 'Shazeer · Fedus · Mixtral · DeepSeek',
    equation: 'y = Σ_{e∈TopK} pₑ · FFNₑ(x)',
    summary:
      'Decoupled stored knowledge from per-token compute — activating 8 of 128 experts in Inkling-2-Mini and 36M of 140M in HobbyLM-Embed.',
    parents: ['swiglu-rope-2020', 'shannon-1948'],
    exploreHash: '#inkling/layer/12/moeMix',
    exploreLabel: 'Inspect 128-expert router',
  },
  {
    id: 'trellis-quant-2024',
    year: 2024.6,
    yearLabel: '2024',
    pos: 0.855,
    weight: 'minor',
    domain: 'math',
    title: 'Incoherence Rotations & Trellis Quantization',
    who: 'Tseng · QuIP# · QTIP · ISTA-DASLab',
    equation: 'W ≈ R · TrellisDecode(0.5–2 bpw)',
    summary:
      'Random orthogonal rotations flatten weight outliers so lattice/trellis decoders crush 26B models into sub-1 GB GPU residency.',
    parents: ['shannon-1948', 'quantum-1926'],
    exploreHash: '#c/inkling-gsq-rco',
    exploreLabel: 'See GSQ-RCO 3.50 bpw lens',
  },
  {
    id: 'hybrid-shortconv-2025',
    year: 2025.4,
    yearLabel: '2025',
    pos: 0.89,
    weight: 'major',
    domain: 'slm',
    title: 'Hybrid ShortConv + GQA (Liquid LFM)',
    who: 'Liquid AI (LFM2 / LFM3)',
    equation: 'y = (C ⊙ Conv1D_k7(B ⊙ X)) · W_out',
    summary:
      'Replaced over half of attention layers with O(1)-cache 7-tap gated causal convolutions — achieving 300+ tok/s edge speed in 1–1.5 GB RAM.',
    parents: ['gqa-2023', 'ssm-deltanet-2023', 'lstm-1997'],
    exploreHash: '#voltron/layer/1/memory',
    exploreLabel: 'Inspect ShortConv k=7',
  },
  {
    id: 'specialists-2025',
    year: 2025.8,
    yearLabel: '2025',
    pos: 0.92,
    weight: 'minor',
    domain: 'slm',
    title: 'Ultra-Compact Specialists (HobbyLM · CUA-S1 · ZAYA)',
    who: 'Fuel Labs · cua-ai · Zyphra',
    equation: '2.8 MB UTF-8 1-pass · 84 MB MoE · CCA Latent KV',
    summary:
      'Task-focused sub-1B and compressed-latent architectures proving specialized small models beat giant generalists on latency and cost.',
    parents: ['sparse-moe-2024', 'gqa-2023'],
    exploreHash: '#network',
    exploreLabel: 'Explore 6-family SLM Network',
  },
  {
    id: 'voltron-2026',
    year: 2026.7,
    yearLabel: '2026',
    pos: 0.955,
    weight: 'major',
    domain: 'slm',
    title: 'Voltron-1.3-mini · Shared LoRA + Audio C2C + Closure',
    who: '@kvnloo (Zer0)',
    equation: '1.50 GB Q4+Q3w2 · 39.8% → 83.4% MATH-500 · 216k TPU',
    summary:
      'One stationary 1.50 GB LFM3 backbone hosting 96 MB LoRA cartridges, 98.3% linear 6-layer Audio C2C KV transfer, and 317.7 tok/s M5 MLX.',
    parents: ['hybrid-shortconv-2025', 'lora-2021', 'swiglu-rope-2020'],
    exploreHash: '#exp/math500-rescue',
    exploreLabel: 'Replay MATH-500 rescue trace',
  },
  {
    id: 'inkling-frontier-2026',
    year: 2026.95,
    yearLabel: 'Dec 2026',
    pos: 0.985,
    weight: 'major',
    domain: 'slm',
    title: 'Inkling-2-Mini Frontier · 617.6 MB Trellis & 5.09× Halo',
    who: 'Thinking Machines · @shinboson · @pranavkarra',
    equation: '24 blocks × 3 loop = 48 visits · 617.6 MB GPU · 5.09× B200',
    summary:
      'Looped-depth 26.4B MoE running at 95.7% BF16 accuracy in 617.6 MB GPU RAM (@shinboson) and training 5.09× faster in BF16 (@pranavkarra).',
    parents: ['sparse-moe-2024', 'trellis-quant-2024', 'flashattn-2022', 'hybrid-shortconv-2025'],
    exploreHash: '#c/inkling-lookatmyquant',
    exploreLabel: 'Open @shinboson 3D lens',
  },
])

export function timelineNodeById(id) {
  if (!id) return null
  return TIMELINE_NODES.find(n => n.id === id) || null
}

export function timelineChildrenOf(id) {
  return TIMELINE_NODES.filter(n => n.parents.includes(id))
}

export function filterTimelineNodes(domain = 'all') {
  if (!domain || domain === 'all') return TIMELINE_NODES
  return TIMELINE_NODES.filter(n => n.domain === domain)
}

/**
 * Dual-weight magnetic sticky snapping along the chronological X-axis [0, 1].
 * Each milestone owns its Voronoi cell so neighboring landmarks never steal focus:
 * - Major breakthroughs have a wide, deep magnetic well (hard sticky: lock=0.015, radius=0.028, pull=0.86)
 * - Minor breakthroughs have a gentle tactile well (soft sticky: lock=0.005, radius=0.017, pull=0.42)
 * Returns { visualPos, activeNode, stickKind: 'hard'|'soft'|'free', locked: boolean }
 */
export function stickyTimelineSnap(rawPos, nodes = TIMELINE_NODES) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(rawPos) ? rawPos : 0))
  if (!nodes.length) return { visualPos: clamped, activeNode: null, stickKind: 'free', locked: false }

  let nearest = nodes[0]
  let bestDist = Math.abs(clamped - nearest.pos)
  for (const n of nodes) {
    const d = Math.abs(clamped - n.pos)
    if (d < bestDist) {
      bestDist = d
      nearest = n
    }
  }

  if (nearest.weight === 'major') {
    const MAJOR_RADIUS = 0.028
    const MAJOR_LOCK = 0.015
    if (bestDist <= MAJOR_LOCK + 1e-9) {
      return { visualPos: nearest.pos, activeNode: nearest, stickKind: 'hard', locked: true }
    }
    if (bestDist <= MAJOR_RADIUS + 1e-9) {
      const t = (bestDist - MAJOR_LOCK) / (MAJOR_RADIUS - MAJOR_LOCK)
      const pull = 1 - t * t * (3 - 2 * t)
      const visualPos = clamped + (nearest.pos - clamped) * (0.86 * pull)
      return { visualPos, activeNode: nearest, stickKind: 'hard', locked: false }
    }
    return { visualPos: clamped, activeNode: nearest, stickKind: 'free', locked: false }
  }

  const MINOR_RADIUS = 0.017
  const MINOR_LOCK = 0.005
  if (bestDist <= MINOR_LOCK + 1e-9) {
    return { visualPos: nearest.pos, activeNode: nearest, stickKind: 'soft', locked: true }
  }
  if (bestDist <= MINOR_RADIUS + 1e-9) {
    const t = (bestDist - MINOR_LOCK) / (MINOR_RADIUS - MINOR_LOCK)
    const pull = 1 - t * t
    const visualPos = clamped + (nearest.pos - clamped) * (0.42 * pull)
    return { visualPos, activeNode: nearest, stickKind: 'soft', locked: false }
  }

  return { visualPos: clamped, activeNode: nearest, stickKind: 'free', locked: false }
}

/**
 * Filter & sort MODEL_CATALOG for the minimal #model-picker organizer.
 * Supports sort: 'family' | 'time' | 'ram' | 'params' | 'complexity' and tech tag filtering.
 */
export function organizeModels(models, { sort = 'family', tag = 'all', minResidentGb } = {}) {
  const list = models.filter(m => {
    if (!tag || tag === 'all') return true
    return Array.isArray(m.tags) && m.tags.includes(tag)
  })
  if (sort === 'family') return list

  const ramOf = m => {
    const r = minResidentGb ? minResidentGb(m) : m.sizeGb
    return r == null ? Infinity : r
  }
  const paramsOf = m => (m.paramsB == null ? Infinity : m.paramsB)
  const yearOf = m => m.year ?? 2026
  const depthOf = m => m.complexity ?? m.archSpec?.layers ?? 0

  return [...list].sort((a, b) => {
    if (a.id === 'network') return 1
    if (b.id === 'network') return -1
    if (sort === 'time') return yearOf(a) - yearOf(b) || paramsOf(a) - paramsOf(b)
    if (sort === 'ram') return ramOf(a) - ramOf(b) || paramsOf(a) - paramsOf(b)
    if (sort === 'params') return paramsOf(a) - paramsOf(b)
    if (sort === 'complexity') return depthOf(b) - depthOf(a) || paramsOf(b) - paramsOf(a)
    return 0
  })
}

/**
 * Mobile tape layout: authored `pos` is year-proportional, so the 22 nodes
 * cluster (nearest gap 0.03). On narrow screens ticks, arcs, snap and taps all
 * work in an evenly spaced "display" space instead; these helpers convert
 * between the two with a monotone piecewise-linear map through every node.
 */
export function timelineDisplayPositions(nodes = TIMELINE_NODES) {
  const sorted = [...nodes].sort((a, b) => a.pos - b.pos)
  const n = sorted.length
  return sorted.map((node, i) => ({ id: node.id, pos: node.pos, display: n > 1 ? i / (n - 1) : 0.5 }))
}

function mapThrough(value, xs, ys) {
  const n = xs.length
  if (n === 0) return value
  if (n === 1) return ys[0]
  if (value <= xs[0]) return ys[0]
  if (value >= xs[n - 1]) return ys[n - 1]
  let i = 1
  while (i < n - 1 && value > xs[i]) i++
  const span = xs[i] - xs[i - 1]
  const t = span > 0 ? (value - xs[i - 1]) / span : 0
  return ys[i - 1] + (ys[i] - ys[i - 1]) * t
}

export function authoredToDisplay(pos, nodes = TIMELINE_NODES) {
  const t = timelineDisplayPositions(nodes)
  return mapThrough(
    pos,
    t.map(r => r.pos),
    t.map(r => r.display),
  )
}

export function displayToAuthored(display, nodes = TIMELINE_NODES) {
  const t = timelineDisplayPositions(nodes)
  return mapThrough(
    display,
    t.map(r => r.display),
    t.map(r => r.pos),
  )
}

/** stickyTimelineSnap in display space; returns authored visualPos too. */
export function stickyTimelineSnapDisplay(rawDisplay, visible, all = TIMELINE_NODES) {
  const shown = visible.map(n => ({ ...n, pos: authoredToDisplay(n.pos, all) }))
  const snap = stickyTimelineSnap(rawDisplay, shown)
  const activeNode = snap.activeNode ? timelineNodeById(snap.activeNode.id) : null
  return {
    ...snap,
    activeNode,
    visualDisplay: snap.visualPos,
    visualPos: displayToAuthored(snap.visualPos, all),
  }
}
