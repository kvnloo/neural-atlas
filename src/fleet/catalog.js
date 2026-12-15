// Unified LM Family & Model Catalog — single source of truth for the Model Picker,
// 3D Neural Atlas family architectures, SLM Network constellation, educational copy,
// and verified public repository links.

export const LM_FAMILIES = Object.freeze([
  {
    id: 'liquid',
    name: 'Liquid · LFM3',
    color: '#46f5de',
    blurb: 'Hybrid ShortConv + Sliding/Full GQA backbones with shared LoRA & Audio C2C KV',
  },
  {
    id: 'inkling',
    name: 'Inkling',
    color: '#74b9ff',
    blurb: 'Looped-depth recurring core — 24 physical blocks executed as 48 depth visits',
  },
  {
    id: 'hobbylm',
    name: 'HobbyLM · Fuel Labs',
    color: '#4fd69a',
    blurb: 'From-scratch sparse MoE embedders & compact 1B reasoning SLMs',
  },
  {
    id: 'cua',
    name: 'CUA · System-1',
    color: '#ff9c59',
    blurb: 'Single-pass byte-level & LoRA computer-use action selectors',
  },
  {
    id: 'zaya',
    name: 'Zyphra · ZAYA',
    color: '#ff7aa8',
    blurb: 'Compressed Convolutional Attention (CCA) + non-linear MoE routing',
  },
  {
    id: 'qwen',
    name: 'Qwen · Alibaba',
    color: '#a38bff',
    blurb: 'Dense 0.5B–27B local lanes up to 40L 256-expert sparse MoE',
  },
  {
    id: 'meta',
    name: 'Meta · Muse Glimmer',
    color: '#4a9eff',
    blurb: '52L sliding-window RoPE + full NoPE ultra-GQA (32Q/2KV, 202k vocab) multimodal decoders',
  },
  {
    id: 'voice',
    name: 'Fish Audio · Realtime',
    color: '#ff8f6b',
    blurb: 'Causal streaming audio encoder bridged into a hybrid DeltaNet MoE for full-duplex speech',
  },
  {
    id: 'world',
    name: 'World · JEPA & RSI',
    color: '#3be8b0',
    blurb: 'Latent predictive world models (OPF) driving recursive self-improvement loops',
  },
  {
    id: 'frontier',
    name: 'Frontier · Closed-Weight Ref',
    color: '#f6b756',
    blurb: 'Closed-weight scale anchors: public pricing & benchmarks only, estimated scale',
  },
  {
    id: 'fleet',
    name: 'Zer0 · SLM Network',
    color: '#46f5de',
    blurb: 'Independent model families orchestrated locally via functional-sr :8749 & Engram L1',
  },
])

export const ATLAS_REPOS = Object.freeze({
  atlas: { label: 'Atlas Repo', url: 'https://github.com/kvnloo/neural-atlas' },
  soundAtlas: { label: 'Sound Atlas Engine', url: 'https://github.com/kvnloo/radial-atlas' },
  z0: { label: 'Zer0 Stack (z0)', url: 'https://github.com/kvnloo/z0' },
  z0int: { label: 'z0intelligence', url: 'https://github.com/kvnloo/z0intelligence' },
  lfm3Mlx: { label: 'lfm3-mlx', url: 'https://github.com/kvnloo/lfm3-mlx' },
  engram: { label: 'Engram L1', url: 'https://github.com/kvnloo/engram' },
  dspark: { label: 'mlx-dspark', url: 'https://github.com/kvnloo/mlx-dspark' },
  ollama: { label: 'Ollama (Inkling)', url: 'https://github.com/kvnloo/ollama' },
  hobbylmRepo: { label: 'HobbyLM-Embed Code', url: 'https://github.com/kvnloo/hobbylm-embed-140m' },
  cuaRepo: { label: 'CUA Repo', url: 'https://github.com/kvnloo/cua' },
  commons: { label: 'Neural Commons (Group Exps)', url: 'https://github.com/kvnloo/neural-commons' },
  upstream: { label: 'Upstream Qwen Atlas', url: 'https://github.com/SashaSaw/qwen-atlas' },
})

// Closed-weight frontier references: an honest 6-stage macro black box built only from publicly
// documented behaviour. No layer counts, hidden widths or parameter counts are invented.
export const CLOSED_WEIGHT_STAMP = 'CLOSED-WEIGHT · ESTIMATED SCALE'
export const CLOSED_WEIGHT_STAGES = Object.freeze([
  'Multimodal Ingest',
  'Context Routing',
  'Reasoning Core [Closed Weights]',
  'Tool / Persistent Loop',
  'Verification',
  'Output Head',
])
const CLOSED_STAGE_BODY = [
  'Public API inputs enter here; how they are tokenized internally is not published.',
  'Long-context routing over the published context window; the internal attention layout is not disclosed.',
  'Weights are closed: layer count, hidden width and parameter count are not public, so this is an opaque envelope, not a weight sheet.',
  'Tool calls and long-running agent sessions as exposed by the public API.',
  'Provider-side checks before output; the implementation is not published.',
  'Streams the reply back through the public API.',
]
function closedArchSpec({ seed, colA, colB, stats = {} }) {
  return {
    seed,
    layers: 6,
    dim: 'undisclosed',
    closedWeight: true,
    colA,
    colB,
    accent: '#ffe6b0',
    kindAt: i => (i === 2 ? 'full' : 'dense'),
    labelAt: i => CLOSED_WEIGHT_STAGES[i] || 'Closed stage',
    bodyAt: i => CLOSED_STAGE_BODY[i] || CLOSED_STAGE_BODY[2],
    statAt: i => stats[i] || CLOSED_WEIGHT_STAMP,
    highlights: [],
    embedTitle: 'Public API Ingest',
    outTitle: 'Public API Output',
    inLabel: 'Request',
    outLabel: 'Reply',
  }
}

export const MODEL_CATALOG = Object.freeze([
  {
    id: 'voltron',
    netId: 'voltron-1.3',
    family: 'liquid',
    familyLabel: 'Liquid · LFM3',
    familyColor: '#46f5de',
    name: 'Voltron-1.3-mini',
    badge: '1.99B · 24L Hybrid · LIVE',
    status: 'LIVE',
    paramsB: 1.99,
    sizeGb: 1.5,
    closedWeight: false,
    scaleMassGb: 1.5,
    planetKind: 'terrestrial',
    year: 2026.7,
    yearLabel: '2026',
    complexity: 24,
    tags: ['shortconv', 'lora', 'quant'],
    statsHtml:
      '<span><b>1.99B</b> parameters</span><i></i><span><b>24</b> layers</span><i></i><span><b>13</b> ShortConv</span><i></i><span><b>5</b> Sliding</span><i></i><span><b>6</b> Full Attn</span><i></i><span><b>216k</b> tok/s<span class="optional"> (v6e-4)</span></span>',
    orbs: ['(1+2i)6-3i', '6+9i ★'],
    headline: '24-layer hybrid ShortConv + GQA backbone with real BF16 weights & 96 MB LoRA cartridges',
    whySpecial:
      '13 of 24 layers run constant-memory ShortConv (k=7), leaving only 6 global attention layers to cache KV — hitting 216,014 tok/s on GCP v6e-4 and 317.7 tok/s on Apple Silicon while fitting in 1.50 GB.',
    howItWorks:
      'Toggle LoRA ΔW in the top bar or Layer deck to see a 96 MB specialist ride the stationary backbone without reloading weights, or toggle Audio C2C to inspect the 6 Full-Attn KV bridge layers.',
    tryCmd: 'git clone https://github.com/kvnloo/lfm3-mlx',
    statusPill: '216k tok/s · 10,209 GCP items',
    experiments: {
      headline: 'GCP Spot TPU v6e-4 Eval & Shared-Backbone LoRA',
      summary:
        'Verified 10,209-item evaluation across 16 public benchmarks ($2.76 Spot TPU, 18.76M reconciled tokens), 216,014 tok/s BF16 engine peak, and 32–96 MB LoRA cartridges on one stationary 1.50 GB base.',
      metrics: [
        {
          k: 'Engine Peak (v6e-4 BF16)',
          v: '216,014 tok/s',
          sub: 'B=2048 · 401.7M tok/$ · KL 0.008',
          pct: 100,
        },
        {
          k: 'MATH-500 Closure Rescue',
          v: '39.8% → 83.4%',
          sub: '218 truncated chains rescued in 175.8k tok',
          pct: 83,
        },
        { k: 'Apple Silicon M5 MLX', v: '317.7 tok/s', sub: '1.50 GB Q4+Q3w2 single-stream', pct: 68 },
        {
          k: 'Audio C2C KV Linearity',
          v: '98.3% linear',
          sub: 'Bridged across the 6 Full-Attn layers only',
          pct: 98,
        },
      ],
      links: [
        { label: 'MATH-500 Rescue (0.125×)', hash: '#exp/math500-rescue' },
        { label: 'Stoa 96 MB LoRA ΔW', hash: '#exp/stoa-lora' },
        { label: 'Audio C2C 6-Layer Bridge', hash: '#exp/audio-c2c' },
        { label: 'Spot Preemption Cut', hash: '#exp/spot-preempt' },
      ],
    },
    repos: [
      { label: 'Run Voltron (lfm3-mlx)', url: 'https://github.com/kvnloo/lfm3-mlx' },
      { label: 'LiquidAI Hub', url: 'https://huggingface.co/LiquidAI' },
      { label: 'Atlas Source', url: 'https://github.com/kvnloo/neural-atlas' },
    ],
  },
  {
    id: 'inkling',
    netId: 'inkling-2',
    family: 'inkling',
    familyLabel: 'Inkling',
    familyColor: '#74b9ff',
    name: 'Inkling-2-Mini',
    badge: '26.4B (5.4B act) · 0.62 GB LAMQ',
    status: 'CLIMBING',
    paramsB: 26.4,
    sizeGb: 18.89,
    closedWeight: false,
    scaleMassGb: 18.89,
    planetKind: 'ocean',
    year: 2026.95,
    yearLabel: 'Dec 2026',
    complexity: 48,
    tags: ['shortconv', 'moe', 'looped', 'quant'],
    statsHtml:
      '<span><b>26.4B</b> MoE · <b>5.4B</b> active</span><i></i><span><b>48</b> looped visits (6+12×3+6)</span><i></i><span><b>18.89 GB</b> → <b>617.6 MB</b> (@shinboson)</span>',
    orbs: ['prompt', 'pass ×3'],
    headline: '2× effective depth via a 3-pass looped 12-layer MoE core — down to 617.6 MB via LookAtMyQuant',
    whySpecial:
      'Thinking Machines’ 26.4B / 128-expert looped MoE visits its middle 12 blocks three times (48 logical visits, 5.4B active). With @shinboson’s stacked 0.5-bit trellis + 2-bit residual quant, it runs from 617.6 MB to 8.53 GB at 95.7% macro BF16 accuracy.',
    howItWorks:
      'Tap "48 Unrolled" to unfold the 3 luminous return-loops, open Records to toggle @shinboson’s 0.5b+2b Trellis or ISTA-DASLab’s GSQ-RCO 3D lenses, or click any sheet to inspect its ShortConv k=4 + Sink/Window KV + MoE internals.',
    tryCmd:
      'lamq generate shinmegamiboson/Inkling-2-Mini-LookAtMyQuant-0.6-8.7GB --memory-preset 0.6gb --thinking',
    statusPill: '617.6 MB LAMQ · 95.7% BF16',
    experiments: {
      headline: 'Looped-Depth MoE & Community Ultra-Low-Memory Quants',
      summary:
        'Base thinkingmachines/Inkling-2-Mini (26.4B total, 5.4B active across 48 visits, 18.89 GB native text weights) plus community breakthroughs compressing it down to 617.6 MB GPU RAM (@shinboson) and 99.2% recovery at 3.50 bpw (ISTA-DASLab).',
      metrics: [
        {
          k: 'Base Reasoning (NVFP4/MXFP8)',
          v: '99.3% AIME25 · 86.9% GPQA',
          sub: '79.6% LiveCodeBench v6 · 18.89 GB text weights',
          pct: 99,
        },
        {
          k: '@shinboson LookAtMyQuant (0.62 GB)',
          v: '72.9% Macro (95.7% BF16)',
          sub: '79.0% MATH-500 · 96.3% HumanEval · 0.5b+2b trellis',
          pct: 96,
        },
        {
          k: 'ISTA-DASLab GSQ-RCO (IQ3_S)',
          v: '99.2% recovery (11.43 GB)',
          sub: '98.3% AIME25 · 86.2% GPQA-D · 79.1% LCB v6',
          pct: 99,
        },
        {
          k: 'Apple Silicon M5 Max Decode',
          v: '11.0 → 55.0 tok/s',
          sub: '0.62 GB NVMe stream → 8.33 GB all-in-RAM (47.5 tok/s ollama)',
          pct: 72,
        },
      ],
      links: [
        { label: '@shinboson 617.6 MB Lens', hash: '#c/inkling-lookatmyquant' },
        { label: '@pranavkarra 5.09× Halo BF16', hash: '#c/inkling-halo-bf16' },
        { label: '@abhibuilds 3.20× Halo H200', hash: '#c/inkling-halo-h200' },
        { label: 'ISTA-DASLab GSQ-RCO', hash: '#c/inkling-gsq-rco' },
        { label: '48 Unrolled Visits View', hash: '#exp/inkling-48' },
        { label: 'Looped Core Exit (Block 18)', hash: '#inkling/layer/18' },
      ],
    },
    repos: [
      { label: 'Inkling-2-Mini (HF)', url: 'https://huggingface.co/thinkingmachines/Inkling-2-Mini' },
      {
        label: '@shinboson LAMQ (617 MB)',
        url: 'https://huggingface.co/shinmegamiboson/Inkling-2-Mini-LookAtMyQuant-0.6-8.7GB',
      },
      {
        label: '@pranavkarra Halo 5.09×',
        url: 'https://huggingface.co/spaces/pranavkarra/halo-opt-inkling-writeup',
      },
      {
        label: '@abhibuilds Halo 3.20× H200',
        url: 'https://huggingface.co/spaces/abhinandanbuilds/halo-opt-inkling-writeup',
      },
      {
        label: 'ISTA-DASLab GSQ-RCO',
        url: 'https://huggingface.co/ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF',
      },
      { label: 'Run Inkling (ollama)', url: 'https://github.com/kvnloo/ollama' },
    ],
  },
  {
    id: 'hobbylm-embed',
    netId: 'hobbylm-140m',
    family: 'hobbylm',
    familyLabel: 'HobbyLM · Fuel Labs',
    familyColor: '#4fd69a',
    name: 'HobbyLM-Embed-140M',
    badge: '140M (36M act) · 12L MoE',
    status: 'ACTIVE',
    paramsB: 0.14,
    sizeGb: 0.084,
    closedWeight: false,
    scaleMassGb: 0.084,
    planetKind: 'comet',
    year: 2025.8,
    yearLabel: '2025',
    complexity: 12,
    tags: ['moe', 'quant'],
    statsHtml:
      '<span><b>140M</b> total · <b>36M</b> active</span><i></i><span><b>12</b> layers (1 Dense + 11 MoE)</span><i></i><span><b>32</b> experts (top-8)</span><i></i><span><b>512-d</b> · <b>62.33</b> MTEB</span>',
    orbs: ['query: ...', '512-d L2'],
    headline: 'From-scratch bidirectional sparse MoE text embedder in 84 MB quantized',
    whySpecial:
      'Activates only 36M parameters per token (top-8 of 32 SwiGLU experts with aux-loss-free sigmoid routing) yet hits 62.33 MTEB(eng, v2) across all 41 tasks — fast enough to run semantic search locally on CPU or MLX.',
    howItWorks:
      'Layer 0 runs a dense SwiGLU FFN to normalize input tokens; layers 1–11 route each token to 8 of 32 tiny 192-wide experts under bidirectional 8Q/2KV GQA, then mean-pool into a unit-normalized 512-dim vector.',
    tryCmd: 'git clone https://github.com/kvnloo/hobbylm-embed-140m',
    statusPill: '62.33 MTEB · 36M active / 140M',
    experiments: {
      headline: 'MTEB(eng, v2) Sparse MoE Embedding Benchmarks',
      summary:
        'Trained from scratch by Fuel Labs with dropless aux-loss-free sigmoid routing: only 25.7% of parameters wake up per token yet scores 62.33 across all 41 English MTEB v2 tasks in 84 MB quantized.',
      metrics: [
        { k: 'MTEB (eng, v2) Mean', v: '62.33', sub: '41 tasks · bidirectional 512-d L2 pooled', pct: 86 },
        {
          k: 'Active Params / Token',
          v: '36M / 140M (25.7%)',
          sub: 'Top-8 of 32 SwiGLU experts (w=192)',
          pct: 26,
        },
        { k: 'Quantized Footprint', v: '84 MB', sub: '1 Dense entry + 11 Sparse MoE layers', pct: 18 },
        { k: 'Attention Topology', v: '8Q / 2KV Bi-GQA', sub: 'QK-Norm + RoPE · 50k vocabulary', pct: 75 },
      ],
      links: [
        { label: 'Dense Entry Block (L01)', hash: '#hobbylm-embed/layer/1' },
        { label: 'Mid Sparse MoE (L07)', hash: '#hobbylm-embed/layer/7' },
        { label: 'Final Pool Block (L12)', hash: '#hobbylm-embed/layer/12' },
      ],
    },
    repos: [
      { label: 'HobbyLM-Embed Code', url: 'https://github.com/kvnloo/hobbylm-embed-140m' },
      { label: 'HuggingFace Weights', url: 'https://huggingface.co/harims95/hobbylm-embed-140m' },
      { label: 'Upstream Fuel Labs', url: 'https://github.com/fuellabs-ai/hobbylm-embed-140m' },
    ],
    archSpec: {
      seed: 6140,
      layers: 12,
      dim: 512,
      colA: '#46f5de',
      colB: '#4fd69a',
      accent: '#b17aff',
      kindAt: i => (i === 0 ? 'dense' : 'moe'),
      labelAt: i => (i === 0 ? 'Dense SwiGLU (L01)' : 'Sparse MoE (top-8 / 32)'),
      bodyAt: i =>
        i === 0
          ? 'Bidirectional 8Q/2KV GQA (d=512, QK-norm, RoPE) followed by a dense 1,536-wide SwiGLU block.'
          : 'Bidirectional GQA + dropless sigmoid router activating top-8 of 32 SwiGLU experts (hidden 192, 36M active params).',
      statAt: i =>
        i === 0 ? 'd=512 · 8Q/2KV GQA · Dense FFN' : '32 experts · top-8 active · L2 pooled → 512-d',
      highlights: [
        { idx: 0, title: 'Dense Entry', sub: 'L01', side: -1, color: '#46f5de' },
        { idx: 6, title: 'Bidirectional MoE', sub: '32E · top-8', side: 1, color: '#4fd69a' },
      ],
      embedTitle: '50k Tokenizer',
      outTitle: 'L2 Mean Pool',
      inLabel: 'Query',
      outLabel: 'Embedding',
    },
  },
  {
    id: 'hobbylm-1b',
    netId: 'hobbylm-1b',
    family: 'hobbylm',
    familyLabel: 'HobbyLM · Fuel Labs',
    familyColor: '#4fd69a',
    name: 'HobbyLM-1B',
    badge: '1.0B · Sparse MoE Decoder',
    status: 'ACTIVE',
    paramsB: 1.0,
    sizeGb: 0.72,
    closedWeight: false,
    scaleMassGb: 0.72,
    planetKind: 'moon',
    year: 2025.9,
    yearLabel: '2025',
    complexity: 16,
    tags: ['moe'],
    statsHtml:
      '<span><b>1.0B</b> parameters</span><i></i><span><b>16</b> sparse MoE layers</span><i></i><span><b>71.0%</b> CUA stage-0.5</span><i></i><span><b>FP32 / MLX</b> local</span>',
    orbs: ['Click Save', 'action ✓'],
    headline: '1B-class sparse MoE causal decoder built for fast local reasoning & grounding',
    whySpecial:
      'Scored 22/31 (71.0%) on real CUA Stage-0.5 commonsense grounding tasks vs 9/31 (29.0%) for Qwen2.5-0.5B — proving a purpose-built sparse 1B backbone punches well above dense sub-1B baselines.',
    howItWorks:
      'Uses the same Fuel Labs HobbyLM sparse expert architecture in a causal autoregressive stack, letting edge devices evaluate grounded agent decisions in ~1s without calling cloud frontier APIs.',
    tryCmd: 'huggingface-cli download harims95/hobbylm-1b',
    statusPill: '71.0% CUA-0.5 · ~1.19s local',
    experiments: {
      headline: 'CUA Stage-0.5 Commonsense Grounding Ablation',
      summary:
        'Controlled local grounding evaluation comparing Fuel Labs HobbyLM-1B sparse MoE against dense Qwen2.5-0.5B on 31 real computer-use commonsense grounding tasks.',
      metrics: [
        {
          k: 'HobbyLM-1B (Sparse MoE)',
          v: '22 / 31 (71.0%)',
          sub: '+42.0 pp over dense 0.5B control',
          pct: 71,
        },
        { k: 'Qwen2.5-0.5B Control', v: '9 / 31 (29.0%)', sub: 'Same 31-task Stage-0.5 suite', pct: 29 },
        { k: 'Local Inference p50', v: '~1.19s', sub: 'Local FP32 / MLX · zero cloud API calls', pct: 64 },
        { k: 'Model Footprint', v: '0.72 GB (1.0B)', sub: '16 causal sparse MoE layers · d=1,024', pct: 45 },
      ],
      links: [
        { label: 'Dense Entry Block (L01)', hash: '#hobbylm-1b/layer/1' },
        { label: 'Mid Sparse Block (L08)', hash: '#hobbylm-1b/layer/8' },
        { label: 'Compare Qwen2.5-0.5B Control', hash: '#qwen-0.5b' },
      ],
    },
    repos: [
      { label: 'HobbyLM-1B Weights', url: 'https://huggingface.co/harims95/hobbylm-1b' },
      { label: 'HobbyLM-Embed Repo', url: 'https://github.com/kvnloo/hobbylm-embed-140m' },
    ],
    archSpec: {
      seed: 6101,
      layers: 16,
      dim: 1024,
      colA: '#4fd69a',
      colB: '#53a8ff',
      accent: '#ffd580',
      kindAt: i => (i === 0 ? 'dense' : i % 4 === 3 ? 'full' : 'moe'),
      labelAt: i => (i === 0 ? 'Dense SwiGLU Entry' : 'Causal Sparse MoE Block'),
      bodyAt: i =>
        i === 0
          ? 'Causal GQA + dense SwiGLU opening layer anchoring token representations.'
          : 'Causal attention + sparse routed MoE experts delivering 71.0% real-world CUA stage-0.5 grounding.',
      statAt: i => (i === 0 ? 'Causal GQA · dense FFN' : 'Causal GQA · routed experts'),
      highlights: [
        { idx: 4, title: 'Causal GQA', sub: 'RoPE', side: -1, color: '#4fd69a' },
        { idx: 11, title: 'Sparse MoE', sub: '1.0B', side: 1, color: '#53a8ff' },
      ],
      embedTitle: 'Embedding',
      outTitle: 'LM head',
      inLabel: 'Context',
      outLabel: 'Decision',
    },
  },
  {
    id: 'cua-s1',
    netId: 'cua-s1',
    family: 'cua',
    familyLabel: 'CUA · System-1',
    familyColor: '#ff9c59',
    name: 'CUA-S1 (Nano & 4B)',
    badge: '706K · 2L Byte Encoder',
    status: 'LIVE',
    paramsB: 0.00086,
    sizeGb: 0.003,
    closedWeight: false,
    scaleMassGb: 0.003,
    planetKind: 'asteroid',
    year: 2025.7,
    yearLabel: '2025',
    complexity: 2,
    tags: ['byte-level', 'lora'],
    statsHtml:
      '<span><b>706K–855K</b> params (<b>2.8 MB</b>)</span><i></i><span><b>2</b> layers · <b>d=128</b> · <b>4</b> heads</span><i></i><span><b>UTF-8</b> raw bytes</span><i></i><span><b>+ 4B</b> LoRA r=16</span>',
    orbs: ['<input>', 'fill ✓'],
    headline: 'Sub-millisecond System-1 GUI classifier — zero autoregressive token loop',
    whySpecial:
      'Instead of generating JSON token by token, CUA-S1 reads raw UTF-8 accessibility bytes (plus optional SigLIP-224 screenshot crops) and scores every candidate UI action (fill, check, click, skip) in ONE forward pass — in just 2.8 MB.',
    howItWorks:
      'Look how tiny 2 layers (d=128, 4 heads) look next to 24- or 40-layer LLMs: two Option-Attention encoder layers match form fields directly against candidate actions. For harder desktop flows, CUA-S1-4B attaches a rank-16 LoRA onto frozen Qwen3.5-4B.',
    tryCmd: 'git clone https://github.com/kvnloo/cua',
    statusPill: '2.8 MB · 1-pass GUI selector',
    experiments: {
      headline: 'Single-Pass System-1 GUI Action Architecture',
      summary:
        'Eliminates autoregressive JSON generation completely: raw UTF-8 accessibility bytes flow through 2 tiny d=128 layers to score closed UI actions (fill, check, click, skip) in one forward pass.',
      metrics: [
        {
          k: 'cua-s1-forms / nano-0.1',
          v: '706K–855K (2.8 MB)',
          sub: '2L × 4H · d=128 · zero subword tokenizer',
          pct: 95,
        },
        {
          k: 'Decode Loop Overhead',
          v: '1 forward pass',
          sub: 'Closed-option scoring vs N-token JSON decode',
          pct: 100,
        },
        {
          k: 'Input Window',
          v: '224 UTF-8 bytes',
          sub: 'Direct a11y DOM + optional SigLIP-224 crop',
          pct: 60,
        },
        {
          k: 'Desktop Escalation (4B)',
          v: 'Qwen3.5-4B + r=16',
          sub: 'cua-s1-4b-0.2 shared frozen backbone LoRA',
          pct: 80,
        },
      ],
      links: [
        { label: 'Byte Context Encoder (L01)', hash: '#cua-s1/layer/1' },
        { label: 'Option-Attn Scorer (L02)', hash: '#cua-s1/layer/2' },
        { label: 'Inspect Qwen3.5-4B Base', hash: '#qwen3.5-4b' },
      ],
    },
    repos: [
      { label: 'CUA Repo (kvnloo/cua)', url: 'https://github.com/kvnloo/cua' },
      { label: 'cua-s1-forms (2.8 MB)', url: 'https://huggingface.co/cua-ai/cua-s1-forms' },
      { label: 'cua-s1-nano-0.1', url: 'https://huggingface.co/cua-ai/cua-s1-nano-0.1' },
      { label: 'cua-s1-4b-0.2', url: 'https://huggingface.co/cua-ai/cua-s1-4b-0.2' },
    ],
    archSpec: {
      seed: 7060,
      layers: 2,
      dim: 128,
      colA: '#ff9c59',
      colB: '#ffd580',
      accent: '#46f5de',
      kindAt: i => (i === 0 ? 'byte' : 'option'),
      labelAt: i => (i === 0 ? 'Byte Context Encoder (L01)' : 'Option-Attention Cross-Scorer (L02)'),
      bodyAt: i =>
        i === 0
          ? 'Encodes raw UTF-8 accessibility-tree bytes (up to 224B, zero subword tokenizer) with 4 attention heads at d=128.'
          : 'Attends candidate UI actions (fill, check, click, skip) directly against encoded screen context in a single forward pass.',
      statAt: i =>
        i === 0
          ? '4 heads · d=128 · byte context'
          : 'Single-pass closed-option logits · optional SigLIP-224 vision',
      highlights: [
        { idx: 0, title: 'Byte Encoder', sub: 'd=128 · 4H', side: 1, color: '#ff9c59' },
        { idx: 1, title: 'Option-Attn', sub: '1 pass', side: -1, color: '#ffd580' },
      ],
      embedTitle: 'UTF-8 Bytes',
      outTitle: 'Action Head',
      inLabel: 'A11y Tree',
      outLabel: 'Action',
    },
  },
  {
    id: 'zaya',
    netId: 'zaya',
    family: 'zaya',
    familyLabel: 'Zyphra · ZAYA',
    familyColor: '#ff7aa8',
    name: 'ZAYA1-8B',
    badge: '8.3B (760M act) · 40L CCA',
    status: 'TARGET',
    paramsB: 8.3,
    sizeGb: 5.2,
    closedWeight: false,
    scaleMassGb: 5.2,
    planetKind: 'ocean',
    year: 2025.85,
    yearLabel: '2025',
    complexity: 40,
    tags: ['cca', 'moe'],
    statsHtml:
      '<span><b>8.3B</b> total · <b>760M</b> active</span><i></i><span><b>40</b> CCA layers</span><i></i><span><b>ZAYA</b> non-linear MoE</span><i></i><span><b>Gemma-3</b> tokenizer</span>',
    orbs: ['latent CCA', '760M act'],
    headline: '40-layer Compressed Convolutional Attention (CCA) MoE — next post-training expansion',
    whySpecial:
      'Runs attention entirely inside a compressed convolutional latent space (CCA) to slash prefill compute and KV-cache footprint, paired with a 3-layer non-linear ZAYA MoE router and learnable residual scalars.',
    howItWorks:
      'Only ~760M parameters fire per token across 40 layers, making ZAYA1-8B an ideal expansion line beyond Voltron for high-throughput Spot TPU training and low-KV long-context inference.',
    tryCmd: 'huggingface-cli download Zyphra/ZAYA1-8B',
    statusPill: '760M active / 8.3B · 40L CCA',
    experiments: {
      headline: 'Compressed Convolutional Attention (CCA) Expansion Track',
      summary:
        'Next-generation post-training target beyond Voltron: latent-space CCA cuts KV-cache & prefill cost while Zyphra’s 3-layer non-linear MoE activates only 9.2% of total weights per token.',
      metrics: [
        { k: 'Active Fraction', v: '760M / 8.3B (9.2%)', sub: 'Extreme sparsity across 40 layers', pct: 10 },
        {
          k: 'Attention Compression',
          v: 'Latent CCA',
          sub: 'Convolutional Q/K/V compression in latent space',
          pct: 88,
        },
        {
          k: 'Router Architecture',
          v: '3L Non-Linear MoE',
          sub: 'EDA + 3-layer MLP router + residual scalars',
          pct: 80,
        },
        { k: 'Target Parity', v: 'Spot TPU v6e-4', sub: 'Gemma-3 tokenizer · ~5.2 GB quantized', pct: 65 },
      ],
      links: [
        { label: 'Latent CCA Block (L09)', hash: '#zaya/layer/9' },
        { label: 'Residual Scalar Gate (L15)', hash: '#zaya/layer/15' },
        { label: 'Deep ZAYA Router (L29)', hash: '#zaya/layer/29' },
      ],
    },
    repos: [
      { label: 'ZAYA1-8B (HuggingFace)', url: 'https://huggingface.co/Zyphra/ZAYA1-8B' },
      { label: 'ZAYA1-base', url: 'https://huggingface.co/Zyphra/ZAYA1-base' },
      { label: 'z0intelligence', url: 'https://github.com/kvnloo/z0intelligence' },
    ],
    archSpec: {
      seed: 8340,
      layers: 40,
      dim: 2048,
      colA: '#ff7aa8',
      colB: '#b17aff',
      accent: '#ffd580',
      kindAt: i => (i % 5 === 4 ? 'full' : 'cca'),
      labelAt: i => (i % 5 === 4 ? 'CCA + Residual Scalar Gate' : 'Compressed Conv Attn + ZAYA MoE'),
      bodyAt: i =>
        i % 5 === 4
          ? 'Compressed Convolutional Attention with learnable residual stream scaling that stabilizes deep 40-layer norms.'
          : 'Latent-space CCA cuts KV cache & prefill cost, followed by Zyphra’s non-linear EDA + 3-layer MLP MoE router (~760M active).',
      statAt: i => (i % 5 === 4 ? 'CCA · residual scalar gate' : 'CCA · 3-layer MLP router'),
      highlights: [
        { idx: 8, title: 'Latent CCA', sub: 'compressed KV', side: -1, color: '#ff7aa8' },
        { idx: 28, title: 'ZAYA Router', sub: 'non-linear MoE', side: 1, color: '#b17aff' },
      ],
      embedTitle: 'Gemma-3 Embed',
      outTitle: 'LM head',
      inLabel: 'Input',
      outLabel: 'Next token',
    },
  },
  {
    id: 'qwen-0.5b',
    netId: 'qwen-0.5b',
    family: 'qwen',
    familyLabel: 'Qwen · Alibaba',
    familyColor: '#a38bff',
    name: 'Qwen2.5-0.5B',
    badge: '0.49B · 24L Dense GQA',
    status: 'ACTIVE',
    paramsB: 0.49,
    sizeGb: 0.38,
    closedWeight: false,
    scaleMassGb: 0.38,
    planetKind: 'moon',
    year: 2024.7,
    yearLabel: '2024',
    complexity: 24,
    tags: ['lora', 'quant'],
    statsHtml:
      '<span><b>494M</b> parameters</span><i></i><span><b>24</b> dense layers</span><i></i><span><b>14Q / 2KV</b> GQA · <b>d=896</b></span><i></i><span><b>380 MB</b> Q4 · TPU LoRA</span>',
    orbs: ['World-IR', '0.5B fast'],
    headline: 'Sub-500M dense baseline & fast TPU LoRA canvas for z0world and grounding ablations',
    whySpecial:
      'Fits comfortably in 380 MB quantized while keeping 24 full GQA layers (14 query / 2 KV heads, d=896) — our go-to lightweight control model for 2×2 size-vs-tuning ablations and fast Spot TPU LoRA sweeps.',
    howItWorks:
      'Every one of its 24 sheets runs standard dense GQA + SwiGLU with tied input/output embeddings, making it a crystal-clear textbook reference for comparing dense transformers against hybrid ShortConv and sparse MoE designs.',
    tryCmd: 'ollama run qwen2.5:0.5b',
    statusPill: '380 MB Q4 · 24L Dense Control',
    experiments: {
      headline: 'Sub-500M Dense Control & z0world TPU LoRA Sweeps',
      summary:
        'Textbook 24-layer uniform GQA transformer (14Q/2KV, d=896) used as the fast control arm in our 2×2 size-vs-tuning ablations and z0world World-IR LoRA sweeps.',
      metrics: [
        {
          k: 'CUA Stage-0.5 Baseline',
          v: '9 / 31 (29.0%)',
          sub: 'Dense 0.5B control vs HobbyLM-1B 71.0%',
          pct: 29,
        },
        {
          k: 'KV Cache Efficiency',
          v: '2 KV heads × 64',
          sub: 'Tiny cache footprint · tied embed/LM head',
          pct: 85,
        },
        {
          k: 'Quantized Footprint',
          v: '380 MB Q4',
          sub: '494M total · runs instantaneously anywhere',
          pct: 20,
        },
        { k: 'Ablation Role', v: '2×2 Control Arm', sub: 'Fast Spot TPU LoRA turnaround canvas', pct: 75 },
      ],
      links: [
        { label: 'Uniform Dense Block (L07)', hash: '#qwen-0.5b/layer/7' },
        { label: 'Compare HobbyLM-1B (71%)', hash: '#hobbylm-1b' },
      ],
    },
    repos: [
      { label: 'Qwen2.5-0.5B-Instruct', url: 'https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct' },
      { label: 'Zer0 Stack (z0)', url: 'https://github.com/kvnloo/z0' },
    ],
    archSpec: {
      seed: 2505,
      layers: 24,
      dim: 896,
      colA: '#6ea8ff',
      colB: '#a38bff',
      accent: '#46f5de',
      kindAt: () => 'dense',
      labelAt: () => 'Dense GQA (14Q / 2KV) + SwiGLU',
      bodyAt: () =>
        'Compact textbook transformer block: 14 query / 2 KV GQA heads (d=896, head_dim=64) with SwiGLU FFN and RoPE.',
      statAt: () => '14Q / 2KV heads · d=896 · SwiGLU',
      highlights: [
        { idx: 6, title: 'Dense GQA', sub: '14Q / 2KV', side: -1, color: '#6ea8ff' },
        { idx: 17, title: '24L Uniform', sub: 'd=896', side: 1, color: '#a38bff' },
      ],
      embedTitle: 'Tied Embed',
      outTitle: 'Tied LM Head',
      inLabel: 'Prompt',
      outLabel: 'Next token',
    },
  },
  {
    id: 'qwen3.5-4b',
    netId: 'qwen3.5-4b',
    family: 'qwen',
    familyLabel: 'Qwen · Alibaba',
    familyColor: '#a38bff',
    name: 'Qwen3.5-4B',
    badge: '4.2B · 2.73 GB Q4_K_M · CUA Base',
    status: 'LIVE',
    paramsB: 4.2,
    sizeGb: 2.73,
    closedWeight: false,
    scaleMassGb: 2.73,
    planetKind: 'rocky',
    year: 2025.5,
    yearLabel: '2025',
    complexity: 36,
    tags: ['lora', 'quant'],
    statsHtml:
      '<span><b>4.2B</b> parameters</span><i></i><span><b>36</b> layers · <b>248k</b> vocab</span><i></i><span><b>2.73 GB</b> Q4_K_M</span><i></i><span><b>CUA-S1-4B</b> frozen base</span>',
    orbs: ['2.73 GB Q4', '248k vocab'],
    headline: 'Compact 4.2B dense GQA local backbone & frozen base for CUA-S1-4B LoRA',
    whySpecial:
      'Runs locally on-device in just 2.73 GB (Q4_K_M) with 248k vocabulary, AND doubles as the frozen base model underneath trycua’s CUA-S1-4B computer-use LoRA adapters.',
    howItWorks:
      '36 compact GQA layers handle fast local inference with zero cloud latency; attaching a rank-16 LoRA adapter turns the exact same weights into a multimodal GUI decision model.',
    tryCmd: 'ollama run qwen3.5:4b',
    statusPill: '2.73 GB Q4_K_M · 36L Dense GQA',
    experiments: {
      headline: 'Compact 4.2B Edge Backbone & CUA-S1-4B Shared Base',
      summary:
        'Runs on-device in 2.73 GB Q4_K_M with zero cloud latency, and serves as the shared frozen backbone for CUA-S1-4B rank-16 multimodal GUI LoRA adapters.',
      metrics: [
        {
          k: 'Local On-Device Fit',
          v: '2.73 GB Q4',
          sub: 'Fits comfortably inside 4 GB edge RAM budget',
          pct: 96,
        },
        {
          k: 'Architecture Depth',
          v: '36L Dense GQA',
          sub: '4.2B params · 36 layers · 248k vocab',
          pct: 72,
        },
        {
          k: 'CUA-S1-4B Adapter',
          v: 'Rank-16 LoRA',
          sub: 'Shared text + vision-merger LoRA on frozen base',
          pct: 85,
        },
        { k: 'Cloud API Cost', v: '$0.00 / token', sub: 'Local Apple Silicon / edge execution', pct: 100 },
      ],
      links: [
        { label: 'CUA LoRA Target Layer (L12)', hash: '#qwen3.5-4b/layer/12' },
        { label: 'Inspect CUA-S1 Companion', hash: '#cua-s1' },
      ],
    },
    repos: [
      { label: 'Qwen3.5-4B (HF)', url: 'https://huggingface.co/Qwen/Qwen3.5-4B' },
      { label: 'CUA-S1-4B LoRA', url: 'https://huggingface.co/cua-ai/cua-s1-4b-0.2' },
      { label: 'Zer0 Stack (z0)', url: 'https://github.com/kvnloo/z0' },
    ],
    archSpec: {
      seed: 3504,
      layers: 36,
      dim: 2560,
      colA: '#53a8ff',
      colB: '#9e7eff',
      accent: '#ff9c59',
      kindAt: i => (i % 6 === 5 ? 'full' : 'dense'),
      labelAt: i => (i % 6 === 5 ? 'GQA Block (+ CUA-S1 LoRA target)' : 'Dense GQA + SwiGLU Block'),
      bodyAt: () =>
        'Compact 36-layer local GQA block (2.73 GB Q4_K_M). Shared frozen backbone for CUA-S1-4B rank-16 text & vision-merger LoRAs.',
      statAt: () => 'Dense GQA · SwiGLU · shared backbone',
      highlights: [
        { idx: 10, title: 'Local SLM', sub: '2.73 GB', side: -1, color: '#53a8ff' },
        { idx: 26, title: 'CUA-S1 LoRA', sub: 'r=16 base', side: 1, color: '#ff9c59' },
      ],
      embedTitle: '248k Embed',
      outTitle: 'LM head',
      inLabel: 'Local Task',
      outLabel: 'Output',
    },
  },
  {
    id: 'qwen3.8-27b',
    netId: 'qwen3.8-27b',
    family: 'qwen',
    familyLabel: 'Qwen · Alibaba',
    familyColor: '#a38bff',
    name: 'Qwen3.8-27B',
    badge: '27B · MLX + DSpark',
    status: 'ACTIVE',
    paramsB: 27.0,
    sizeGb: 16.0,
    closedWeight: false,
    scaleMassGb: 16.0,
    planetKind: 'ocean',
    year: 2026.1,
    yearLabel: '2026',
    complexity: 32,
    tags: ['quant'],
    statsHtml:
      '<span><b>27B</b> parameters</span><i></i><span><b>~16 GB</b> 4-bit MLX</span><i></i><span><b>mlx-dspark</b> up to 4× decode</span><i></i><span><b>Local</b> synthesizer</span>',
    orbs: ['DSpark draft', '4× lossless'],
    headline: 'Primary local 27B synthesizer accelerated by lossless mlx-dspark speculative decoding',
    whySpecial:
      'Delivers frontier-class local clinical & code synthesis inside unified Apple Silicon memory (~16 GB 4-bit), paired with our native MLX DSpark/DFlash drafter for up to 4× lossless token throughput.',
    howItWorks:
      'A lightweight parallel draft head proposes multi-token bursts that the full 27B verifier checks in a single forward pass — mathematically identical output distribution at a fraction of the memory-bandwidth wall.',
    tryCmd: 'git clone https://github.com/kvnloo/mlx-dspark',
    statusPill: 'mlx-dspark · up to 4× lossless',
    experiments: {
      headline: 'Lossless mlx-dspark Speculative Decoding (Apple Silicon)',
      summary:
        'Primary local 27B clinical & code synthesizer running inside ~16 GB unified memory (4-bit MLX), accelerated by our native DSpark/DFlash parallel speculative verifier.',
      metrics: [
        {
          k: 'DSpark Speculative Speedup',
          v: 'Up to 4.0×',
          sub: 'Mathematically lossless distribution parity',
          pct: 96,
        },
        {
          k: 'Unified Memory Footprint',
          v: '~16 GB (4-bit)',
          sub: '27B params · 32 layers · d=5,120',
          pct: 72,
        },
        {
          k: 'Verification Scheme',
          v: '1-Pass Burst Verify',
          sub: 'Breaks memory-bandwidth wall on Apple Silicon',
          pct: 90,
        },
        {
          k: 'Primary Role',
          v: 'Local Synthesizer',
          sub: 'Private code & clinical synthesis via MLX',
          pct: 85,
        },
      ],
      links: [
        { label: 'Verifier Layer (L09)', hash: '#qwen3.8-27b/layer/9' },
        { label: 'DSpark Target Block (L24)', hash: '#qwen3.8-27b/layer/24' },
      ],
    },
    repos: [
      { label: 'mlx-dspark (up to 4×)', url: 'https://github.com/kvnloo/mlx-dspark' },
      { label: 'Qwen3.8-27B (HF)', url: 'https://huggingface.co/Qwen/Qwen3.8-27B' },
    ],
    archSpec: {
      seed: 3827,
      layers: 32,
      dim: 5120,
      colA: '#7a7cff',
      colB: '#e879c8',
      accent: '#ffd580',
      kindAt: i => (i % 4 === 3 ? 'full' : 'dense'),
      labelAt: () => 'High-Width 27B Verifier Layer',
      bodyAt: () =>
        '4-bit MLX dense verifier block paired with mlx-dspark parallel speculative verification for lossless 4× Apple Silicon decode.',
      statAt: () => 'Dense GQA · SwiGLU · 4-bit verifier',
      highlights: [
        { idx: 8, title: '4-bit UMA', sub: '~16 GB', side: -1, color: '#7a7cff' },
        { idx: 23, title: 'DSpark Verify', sub: 'up to 4×', side: 1, color: '#ffd580' },
      ],
      embedTitle: 'Embedding',
      outTitle: 'Verify Head',
      inLabel: 'Draft Burst',
      outLabel: 'Accepted',
    },
  },
  {
    id: 'qwen4',
    netId: 'qwen4-35b',
    family: 'qwen',
    familyLabel: 'Qwen · Alibaba',
    familyColor: '#a38bff',
    name: 'Qwen4-35B-A3B',
    badge: '35B (3B act) · 40L MoE Ref',
    status: 'REFERENCE',
    paramsB: 35.0,
    sizeGb: 32.15,
    closedWeight: false,
    scaleMassGb: 32.15,
    planetKind: 'ocean',
    year: 2026.2,
    yearLabel: '2026',
    complexity: 40,
    tags: ['deltanet', 'moe'],
    statsHtml:
      '<span><b>35B</b> core<span class="optional"> parameters</span></span><i></i><span><b>3B</b> active</span><i></i><span><b>40</b> layers</span><i></i><span><b>256</b> experts<span class="optional"> / layer</span></span>',
    orbs: ['fox', 'jumps'],
    headline: 'Original upstream Neural Atlas 40-layer recorded inference reference',
    whySpecial:
      'Combines 30 Gated DeltaNet memory layers with 10 sparse attention layers and 256 routed experts per layer (8 active + 1 shared), letting you inspect exact recorded vectors, logits, and attention heads token by token.',
    howItWorks:
      'Press Play to step through 4 real recorded completions (including Split Word and Deep Network), zoom any layer sheet to unfold all 8 routed experts, or inspect the 2,048-dim activation grid.',
    tryCmd: 'git clone https://github.com/SashaSaw/qwen-atlas',
    repos: [
      { label: 'Qwen4-35B-A3B (HF)', url: 'https://huggingface.co/Qwen/Qwen4-35B-A3B' },
      { label: 'Upstream Qwen Atlas', url: 'https://github.com/SashaSaw/qwen-atlas' },
    ],
  },
  {
    id: 'muse-glimmer-30b',
    netId: 'muse-glimmer-30b',
    family: 'meta',
    familyLabel: 'Meta · Muse Glimmer',
    familyColor: '#4a9eff',
    name: 'Muse-Glimmer-30B',
    badge: '30B · 52L Sliding/NoPE',
    status: 'ACTIVE',
    paramsB: 30.0,
    sizeGb: 17.5,
    closedWeight: false,
    scaleMassGb: 17.5,
    planetKind: 'ocean',
    year: 2026.9,
    yearLabel: 'Dec 2026',
    complexity: 52,
    tags: ['lora', 'quant'],
    statsHtml:
      '<span><b>30B</b> dense · <b>52</b> layers</span><i></i><span><b>39</b> Sliding (w=2048 RoPE)</span><i></i><span><b>13</b> Full (NoPE)</span><i></i><span><b>32Q/2KV</b> · <b>202k</b> vocab</span>',
    orbs: ['prompt', '202k head'],
    headline: '52-layer 39:13 Sliding-RoPE / Full-NoPE ultra-GQA decoder with 2.034× BF16 Halo LoRA SFT',
    whySpecial:
      'Meta’s 30B multimodal decoder pairs 39 sliding-window (w=2048, RoPE θ=500k) layers with 13 periodic full-attention NoPE layers, 32Q/2KV ultra-GQA, 4× (1+w) RMSNorms, per-head QK-Norm, and a sigmoid attention output gate. @clasher11102 pushed pure BF16 LoRA SFT to 7,689 tok/s (2.034×) on 1× B200.',
    howItWorks:
      'Every 4th layer (L04, L08, …, L52) switches from sliding RoPE to full NoPE attention. Open Records to toggle @clasher11102’s Halo BF16 52-layer knapsack + Triton Philox LoRA lens, or click any of the 52 layers to inspect its 4-norm + sigmoid-gate + 19,968 SwiGLU internals.',
    tryCmd: 'git clone -b opt-meta-submission https://github.com/Arshgill01/halo',
    statusPill: '2.03× Halo BF16 · 52L (32Q/2KV)',
    experiments: {
      headline: 'White Circle Halo opt-meta · Pure BF16 LoRA SFT (1× B200)',
      summary:
        'meta-models/Muse-Glimmer-30B (52L, d=6,656, 19,968 SwiGLU, 202,048 vocab) optimized by @clasher11102 in 2 new files + 4-line hook with zero quantization: 2.034× geomean speedup across all 11 B200 sweep points (7/7 correctness checks).',
      metrics: [
        {
          k: 'Geomean Speedup (11 sweep pts)',
          v: '2.034× (3,781 → 7,689 tok/s)',
          sub: '1× B200 · 100% pure BF16 · 1.64×–3.54× across 3 repeats',
          pct: 94,
        },
        {
          k: '1K × 1 Step Time (52L Live)',
          v: '550 → 155 ms (3.54×)',
          sub: '+6.8 GiB allocated · frees >110 GiB idle B200 HBM',
          pct: 96,
        },
        {
          k: 'Triton Philox Dropout Wall Fix',
          v: '−168 KiB/tok/layer saved',
          sub: '7-round Philox regen in backward + 52L knapsack + CUDA graph ≤8k',
          pct: 90,
        },
        {
          k: 'Architecture Topology',
          v: '39 Sliding RoPE + 13 Full NoPE',
          sub: '32Q/2KV ultra-GQA · 4× (1+w) RMSNorm · sigmoid gate · 202k head',
          pct: 85,
        },
      ],
      links: [
        { label: '@clasher11102 2.03× Halo BF16', hash: '#c/muse-glimmer-halo-bf16' },
        { label: 'Full NoPE Sync Layer (L04)', hash: '#muse-glimmer-30b/layer/4' },
        { label: 'Mid-Stack Knapsack (L28)', hash: '#muse-glimmer-30b/layer/28' },
        { label: 'Final NoPE Block (L52)', hash: '#muse-glimmer-30b/layer/52' },
      ],
    },
    repos: [
      { label: 'Muse-Glimmer-30B (HF)', url: 'https://huggingface.co/meta-models/Muse-Glimmer-30B' },
      {
        label: '@clasher11102 Halo Space',
        url: 'https://huggingface.co/spaces/BrightyBrainiac/halo-opt-meta',
      },
      { label: 'Halo opt-meta Code', url: 'https://github.com/Arshgill01/halo/tree/opt-meta-submission' },
      { label: 'Unsloth GGUF', url: 'https://huggingface.co/unsloth/Muse-Glimmer-30B-GGUF' },
    ],
    archSpec: {
      seed: 5230,
      layers: 52,
      dim: 6656,
      colA: '#4a9eff',
      colB: '#46f5de',
      accent: '#ffc36b',
      kindAt: i => (i % 4 === 3 ? 'full' : 'dense'),
      labelAt: i =>
        i % 4 === 3 ? 'Full NoPE Attention (32Q/2KV · Global)' : 'Sliding RoPE Attention (w=2048 · 32Q/2KV)',
      bodyAt: i =>
        i % 4 === 3
          ? 'Every 4th layer disables RoPE (NoPE, rope_theta=0) for global 131K context sync with 32Q/2KV ultra-GQA, weightless QK-Norm, sigmoid output gate, 4× (1+w) RMSNorms, and 19,968-wide SwiGLU.'
          : 'Local sliding-window attention (w=2048, RoPE θ=500k) with 32Q/2KV GQA, per-head QK-Norm, sigmoid attention output gate, and 7 LoRA-adapted projections (r=64).',
      statAt: i =>
        i % 4 === 3
          ? 'd=6,656 · 32Q/2KV Full NoPE · 19,968 SwiGLU'
          : 'd=6,656 · 32Q/2KV Sliding w=2048 · RoPE θ=500k',
      highlights: [
        { idx: 3, title: 'NoPE Sync', sub: '13 full', side: -1, color: '#ffc36b' },
        { idx: 27, title: '32Q / 2KV', sub: '52L stack', side: 1, color: '#46f5de' },
      ],
      embedTitle: '202k Embedding',
      outTitle: '202k LM Head',
      inLabel: 'Prompt',
      outLabel: 'Softcap 20',
    },
  },
  {
    id: 'realtime1-mini',
    netId: 'realtime1-mini',
    family: 'voice',
    familyLabel: 'Fish Audio · Realtime',
    familyColor: '#ff8f6b',
    name: 'Fish Realtime-1 Mini',
    badge: '36B (3B act) · 32L Audio + 40L MoE · Voice S2S',
    status: 'LIVE',
    paramsB: 36.0,
    activeParamsB: 3.0,
    sizeGb: 22.1,
    closedWeight: false,
    scaleMassGb: 22.1,
    planetKind: 'ice',
    year: 2026.95,
    yearLabel: 'Dec 2026',
    complexity: 72,
    tags: ['voice', 'multimodal', 'deltanet', 'moe', 'quant'],
    statsHtml:
      '<span><b>36B</b> MoE · <b>3B</b> active</span><i></i><span><b>32L</b> causal audio encoder</span><i></i><span><b>30</b> DeltaNet + <b>10</b> Full GQA</span><i></i><span><b>22.1 GB</b> MLX 4-bit<span class="optional"> peak</span></span>',
    orbs: ['16 kHz speech', 'spoken reply'],
    headline:
      'Full-duplex speech agent: a 32-layer causal audio encoder streaming into a 40-layer DeltaNet MoE',
    whySpecial:
      'Raw 16 kHz speech becomes 128-bin log-mel frames that a past-only 32-layer encoder streams straight into the 3B-active hybrid MoE backbone with no intermediate ASR transcript. It scores 84.9 on Artificial Analysis S2S v2.1 and 99.7 on Big Bench Audio, and @pratikg’s MLX 4-bit port runs it locally at 22.1 GB peak.',
    howItWorks:
      'Every 4th backbone layer (L04, L08, …, L40) is gated full GQA (16Q/2KV); the other 30 are Gated DeltaNet linear attention, and every layer routes tokens to 8 of 256 experts plus 1 shared expert. Open Records for the @pratikg voice-duplex lens showing the 128-mel stream and the 126 ms turn-detector pulse.',
    tryCmd: 'huggingface-cli download pratikgx/realtime1-mini-thinker-mlx-4bit',
    statusPill: '84.9 AA S2S · 22.1 GB MLX 4-bit',
    experiments: {
      headline: 'Speech-to-Speech Benchmarks & @pratikg MLX 4-bit Port',
      summary:
        'fishaudio/realtime1-mini-thinker (36B total, 3B active) pairs a 32-layer causal audio encoder with a 40-layer Gated DeltaNet + full-GQA MoE; the companion ATD turn detector decides when to speak in 126 ms per 320 ms chunk.',
      metrics: [
        {
          k: 'Artificial Analysis S2S v2.1',
          v: '84.9',
          sub: '#5 overall · #3 among major-lab flagships',
          pct: 85,
        },
        { k: 'Big Bench Audio (spoken reasoning)', v: '99.7', sub: '#1 among compared flagships', pct: 99 },
        {
          k: 'τ-Voice 2.0 (tool use)',
          v: '80.7 overall',
          sub: '95.3 telecom · MMSU 84.3 · MMAR 72.0 · Audio MultiChallenge 63.6%',
          pct: 81,
        },
        {
          k: 'Local footprint (@pratikg MLX)',
          v: '22.1 GB 4-bit peak',
          sub: '19.5 GB weights · 39.5 GB 8-bit · 67.4 GB BF16',
          pct: 62,
        },
      ],
      links: [
        { label: '@pratikg MLX Voice Lens', hash: '#c/fish-realtime1-mini-pratikg' },
        { label: 'DeltaNet MoE Block (L01)', hash: '#realtime1-mini/layer/1' },
        { label: 'Full GQA Sync (L04)', hash: '#realtime1-mini/layer/4' },
        { label: 'Final Block (L40)', hash: '#realtime1-mini/layer/40' },
      ],
    },
    repos: [
      { label: 'Fish Realtime-1 Mini (HF)', url: 'https://huggingface.co/fishaudio/realtime1-mini-thinker' },
      { label: 'Turn Detector ATD (HF)', url: 'https://huggingface.co/fishaudio/realtime1-mini-atd' },
      {
        label: '@pratikg MLX 4-bit (HF)',
        url: 'https://huggingface.co/pratikgx/realtime1-mini-thinker-mlx-4bit',
      },
      {
        label: '@pratikg Field Notes (GH)',
        url: 'https://github.com/pratikgx/local-ai-field-notes/blob/main/notes/2026-12-14-fish-audio-realtime1-mini.md',
      },
    ],
    archSpec: {
      seed: 3620,
      layers: 40,
      dim: 2048,
      colA: '#ff8f6b',
      colB: '#ffc36b',
      accent: '#46f5de',
      kindAt: i => (i % 4 === 3 ? 'full' : 'moe'),
      labelAt: i =>
        i % 4 === 3 ? 'Gated Full GQA (16Q/2KV) + 256E MoE' : 'Gated DeltaNet + 256E MoE (top-8)',
      bodyAt: i =>
        i % 4 === 3
          ? 'Gated full attention with 16 query / 2 KV heads (head_dim 256), QK-Norm and 25% partial RoPE over a 262,144-token window, then 8 of 256 routed experts plus 1 gated shared expert.'
          : 'Gated DeltaNet linear attention keeps a constant-size state while audio tokens stream in, then routes each token to 8 of 256 experts (512-d FFN) plus 1 gated shared expert.',
      statAt: i =>
        i % 4 === 3
          ? 'd=2,048 · 16Q/2KV · head_dim 256 · 262k ctx'
          : 'd=2,048 · Gated DeltaNet · 256E top-8 + 1 shared',
      highlights: [
        { idx: 0, title: 'Audio Bridge', sub: '32L → 2,048-d', side: -1, color: '#ff8f6b' },
        { idx: 19, title: '256E top-8', sub: '3B active', side: 1, color: '#ffc36b' },
        { idx: 35, title: 'ATD Turn', sub: '126 ms / 320 ms', side: -1, color: '#46f5de' },
      ],
      embedTitle: '32L Causal Audio Encoder',
      outTitle: '252k Head + MTP',
      inLabel: '128-mel Speech',
      outLabel: 'Spoken reply',
    },
  },
  {
    id: 'jepa-anything',
    netId: 'jepa-anything',
    family: 'world',
    familyLabel: 'World · JEPA & RSI',
    familyColor: '#3be8b0',
    name: 'JEPA-Anything · OPF',
    badge: 'Latent World Model · OPF · JEPA/RSI',
    status: 'ACTIVE',
    paramsB: 0.6,
    sizeGb: 1.2,
    closedWeight: false,
    scaleMassGb: 1.2,
    planetKind: 'terrestrial',
    year: 2026.75,
    yearLabel: '2026',
    complexity: 16,
    tags: ['world', 'jepa', 'rsi', 'multimodal'],
    statsHtml:
      '<span><b>OPF</b> predictive factors</span><i></i><span><b>16</b>-stage schematic</span><i></i><span><b>0</b> pixel decoders</span><i></i><span><b>RSI</b> stop gate</span>',
    orbs: ['observation', 'latent state'],
    headline: 'Domain-agnostic latent world model: predict factors of the next state, never the pixels',
    whySpecial:
      'Instead of one monolithic target embedding, Orthogonal Predictive Factorization (OPF) splits the latent world state into complementary predictive factors, learns each through its own pathway, and recombines them. RSI-Anything then uses that world model to anticipate the consequence of a self-edit before keeping it.',
    howItWorks:
      'Domain-specific encoders map cells, molecules, fields or trajectories into a shared latent interface. Click the split, predictor and recombination stages to follow one context through OPF, then the propose → anticipate → verify → retain loop of the RSI stop gate. Stage widths are schematic, not published sizes.',
    tryCmd: 'git clone https://github.com/kvnloo/JEPA-Anything',
    statusPill: 'OPF latent world model · RSI loop',
    experiments: {
      headline: 'Orthogonal Predictive Factorization & World-Model RSI',
      summary:
        'JEPA-Anything (arXiv:2609.20800) supplies the reusable predictive core and task-design tools; RSI-Anything (arXiv:2610.13912) closes the loop by scoring candidate self-improvements in the learned world model; hermes-rsi gates what is retained.',
      metrics: [
        { k: 'Target space', v: 'Latent factors', sub: 'No pixel or token reconstruction', pct: 90 },
        { k: 'Predictive core', v: 'OPF', sub: 'Complementary factors · dedicated pathways', pct: 80 },
        {
          k: 'Downstream use',
          v: 'Readout · plan · rollout',
          sub: 'Intervention and out-of-distribution prediction',
          pct: 75,
        },
        { k: 'RSI loop', v: 'Propose → anticipate → verify → retain', sub: 'hermes-rsi stop gate', pct: 70 },
      ],
      links: [
        { label: 'Orthogonal Factor Split (L07)', hash: '#jepa-anything/layer/7' },
        { label: 'Latent Recombination (L14)', hash: '#jepa-anything/layer/14' },
        { label: 'RSI Stop Gate (L16)', hash: '#jepa-anything/layer/16' },
      ],
    },
    repos: [
      { label: 'JEPA-Anything (GH)', url: 'https://github.com/kvnloo/JEPA-Anything' },
      { label: 'RSI-Anything (GH)', url: 'https://github.com/kvnloo/RSI-Anything' },
      { label: 'hermes-rsi Stop Gate (GH)', url: 'https://github.com/kvnloo/hermes-rsi' },
      { label: 'JEPA-Anything (HF)', url: 'https://huggingface.co/collections/Gen-Verse/jepa-anything' },
    ],
    archSpec: {
      seed: 2609,
      layers: 16,
      dim: 'schematic',
      schematicDim: true,
      colA: '#3be8b0',
      colB: '#46b8ff',
      accent: '#ffd580',
      kindAt: i => (i === 6 || i === 13 || i === 15 ? 'full' : 'dense'),
      labelAt: i =>
        i < 6
          ? `Context Encoder Block ${i + 1}`
          : i === 6
            ? 'Orthogonal Factor Split (OPF)'
            : i < 13
              ? `Factor Predictor ${i - 6}`
              : i === 13
                ? 'Latent Recombination'
                : i === 14
                  ? 'Readout & Intervention Head'
                  : 'RSI Stop Gate',
      bodyAt: i =>
        i < 6
          ? 'Domain-specific encoder block mapping observations (cells, molecules, fields, trajectories) into the shared latent world-state interface.'
          : i === 6
            ? 'Projects the latent state into complementary, mutually orthogonal predictive factors instead of one monolithic target.'
            : i < 13
              ? 'Dedicated prediction pathway for one factor: predicts how that factor changes under the available context or action.'
              : i === 13
                ? 'Recombines the predicted factors into one complete latent state for downstream use.'
                : i === 14
                  ? 'Consumes the recombined state for readout, intervention prediction, planning and multi-step rollout.'
                  : 'RSI-Anything loop: propose a change, anticipate its consequence in the world model, verify, then retain or discard.',
      statAt: i =>
        i < 6
          ? 'Encoder · domain adapter'
          : i === 6
            ? 'OPF · orthogonal projection'
            : i < 13
              ? 'Factor pathway · latent target'
              : i === 13
                ? 'Recombine · full latent state'
                : i === 14
                  ? 'Readout · plan · rollout'
                  : 'Propose → anticipate → verify → retain',
      highlights: [
        { idx: 6, title: 'OPF Split', sub: 'orthogonal factors', side: -1, color: '#3be8b0' },
        { idx: 13, title: 'Recombine', sub: 'latent state', side: 1, color: '#46b8ff' },
        { idx: 15, title: 'RSI Gate', sub: 'retain / discard', side: -1, color: '#ffd580' },
      ],
      embedTitle: 'Domain Encoders',
      outTitle: 'Latent Readout',
      inLabel: 'Observation',
      outLabel: 'Predicted state',
    },
  },
  {
    id: 'gpt-6.3-astra',
    netId: 'gpt-6.3-astra',
    family: 'frontier',
    familyLabel: 'Frontier · Closed-Weight Ref',
    familyColor: '#f6b756',
    name: 'ChatGPT · GPT-6.3 Astra',
    badge: 'Closed-weight · 1.1M ctx · Audio + Video',
    status: 'FRONTIER',
    paramsB: null,
    sizeGb: null,
    closedWeight: true,
    scaleMassGb: 950,
    planetKind: 'gas-amber',
    year: 2026.95,
    yearLabel: 'Dec 2026',
    complexity: null,
    tags: ['frontier', 'multimodal', 'voice'],
    pricing: { inPerM: 8.0, cachedPerM: 0.4, outPerM: 40.0 },
    benchmarks: [
      { k: 'Vals Index', v: '71.74% (#1)' },
      { k: 'Terminal-Bench 4.1', v: '67.3%' },
      { k: 'Vals Code Migration v1.1', v: '89.6%' },
      { k: 'Terminal-Bench-Science 0.1', v: '78.9%' },
    ],
    statsHtml:
      '<span><b>CLOSED-WEIGHT</b> · estimated scale</span><i></i><span><b>$8 / $40</b> per 1M in/out</span><i></i><span><b>1.1M</b> ctx · <b>128k</b> out</span><i></i><span><b>71.74%</b> Vals Index</span>',
    orbs: ['audio + video', '24h agent'],
    headline:
      'Closed-weight frontier anchor: 1.1M-token native audio + video reasoning with a 24h persistent agent mode',
    whySpecial:
      'Released Dec 11, 2026 at $8.00 / 1M input ($0.40 cached) and $40.00 / 1M output. It leads the public Vals Index at 71.74% and posts 67.3% Terminal-Bench 4.1, 89.6% Vals Code Migration v1.1 and 78.9% Terminal-Bench-Science 0.1. Layer count, width and parameter count are not public.',
    howItWorks:
      'The 3D view is a 6-stage macro black box built only from publicly documented behaviour (multimodal ingest, long-context routing, tool loop, verification, output). The reasoning core is drawn as an opaque envelope because its weights are closed. Its planet size in the scale view is an order-of-magnitude estimate.',
    tryCmd: '',
    statusPill: 'CLOSED-WEIGHT · ESTIMATED SCALE',
    experiments: {
      headline: 'Public API Pricing & Public Benchmarks (Closed-Weight)',
      summary:
        'Only public numbers: list API pricing and third-party benchmark scores. No internal architecture, layer or parameter figures are shown because none are published.',
      metrics: [
        { k: 'Vals Index', v: '71.74% (#1)', sub: 'Public multi-domain leaderboard', pct: 72 },
        { k: 'Terminal-Bench 4.1', v: '67.3%', sub: 'Agentic terminal tasks', pct: 67 },
        { k: 'Vals Code Migration v1.1', v: '89.6%', sub: 'Terminal-Bench-Science 0.1 · 78.9%', pct: 90 },
        { k: 'Public API pricing', v: '$8.00 / $40.00', sub: 'per 1M in / out · $0.40 cached', pct: 20 },
      ],
      links: [{ label: 'Pareto IQ / $', hash: '#pareto/cost' }],
    },
    repos: [
      { label: 'OpenAI', url: 'https://openai.com' },
      { label: 'Vals Index', url: 'https://www.vals.ai' },
    ],
    archSpec: closedArchSpec({
      seed: 4801,
      colA: '#f6b756',
      colB: '#ffcf8a',
      stats: {
        0: '1.1M ctx · native audio + video',
        3: '24h persistent agent mode',
        5: '128k max output tokens',
      },
    }),
  },
  {
    id: 'claude-opus-5.5',
    netId: 'claude-opus-5.5',
    family: 'frontier',
    familyLabel: 'Frontier · Closed-Weight Ref',
    familyColor: '#f6b756',
    name: 'Claude Opus 5.5',
    badge: 'Closed-weight · Frontier reasoning',
    status: 'FRONTIER',
    paramsB: null,
    sizeGb: null,
    closedWeight: true,
    scaleMassGb: 720,
    planetKind: 'gas-copper',
    year: 2026.85,
    yearLabel: '2026',
    complexity: null,
    tags: ['frontier', 'multimodal'],
    pricing: { inPerM: 4.0, cachedPerM: 0.2, outPerM: 20.0 },
    benchmarks: [{ k: 'Fast Mode pricing', v: '$8 / $40 per 1M' }],
    statsHtml:
      '<span><b>CLOSED-WEIGHT</b> · estimated scale</span><i></i><span><b>$4 / $20</b> per 1M in/out</span><i></i><span><b>$0.20</b> cached input</span><i></i><span>Fast Mode <b>$8 / $40</b></span>',
    orbs: ['prompt', 'reasoned reply'],
    headline: 'Closed-weight frontier anchor priced at $4 / $20 per million tokens',
    whySpecial:
      'Anthropic’s flagship is a public price anchor for the IQ / $ frontier: $4.00 / 1M input ($0.20 cached) and $20.00 / 1M output, with a Fast Mode at $8 / $40. Its layer count, width and parameter count are not public.',
    howItWorks:
      'The 3D view is a 6-stage macro black box built only from publicly documented behaviour. The reasoning core is an opaque envelope because the weights are closed, and its planet size in the scale view is an order-of-magnitude estimate.',
    tryCmd: '',
    statusPill: 'CLOSED-WEIGHT · ESTIMATED SCALE',
    experiments: {
      headline: 'Public API Pricing (Closed-Weight)',
      summary:
        'Only public list pricing is shown. No internal architecture, layer or parameter figures are shown because none are published.',
      metrics: [
        { k: 'Public API pricing', v: '$4.00 / $20.00', sub: 'per 1M in / out', pct: 40 },
        { k: 'Cached input', v: '$0.20 / 1M', sub: 'Prompt cache reads', pct: 70 },
        { k: 'Fast Mode', v: '$8.00 / $40.00', sub: 'per 1M in / out', pct: 25 },
      ],
      links: [{ label: 'Pareto IQ / $', hash: '#pareto/cost' }],
    },
    repos: [{ label: 'Anthropic', url: 'https://www.anthropic.com' }],
    archSpec: closedArchSpec({
      seed: 5505,
      colA: '#e0915a',
      colB: '#f6b756',
      stats: { 0: 'Text + image input', 3: 'Tool use via public API', 5: 'Fast Mode $8 / $40 per 1M' },
    }),
  },
  {
    id: 'gemini-4-neon',
    netId: 'gemini-4-neon',
    family: 'frontier',
    familyLabel: 'Frontier · Closed-Weight Ref',
    familyColor: '#f6b756',
    name: 'Gemini 4 Neon',
    badge: 'Closed-weight · Audio + Video native',
    status: 'FRONTIER',
    paramsB: null,
    sizeGb: null,
    closedWeight: true,
    scaleMassGb: 1200,
    planetKind: 'sun',
    year: 2026.9,
    yearLabel: '2026',
    complexity: null,
    tags: ['frontier', 'multimodal', 'voice'],
    pricing: { inPerM: 3.0, cachedPerM: 0.15, outPerM: 15.0 },
    benchmarks: [{ k: 'Gemini 4 Hydrogen pricing', v: '$1.50 / $7.50 per 1M' }],
    statsHtml:
      '<span><b>CLOSED-WEIGHT</b> · estimated scale</span><i></i><span><b>$3 / $15</b> per 1M in/out</span><i></i><span><b>$0.15</b> cached input</span><i></i><span>Hydrogen <b>$1.50 / $7.50</b></span>',
    orbs: ['audio + video', 'reply'],
    headline: 'Closed-weight frontier anchor with native audio + video at $3 / $15 per million tokens',
    whySpecial:
      'Google DeepMind’s flagship anchors the cheap end of the frontier tier: $3.00 / 1M input ($0.15 cached) and $15.00 / 1M output, with Gemini 4 Hydrogen at $1.50 / $7.50. Its layer count, width and parameter count are not public.',
    howItWorks:
      'The 3D view is a 6-stage macro black box built only from publicly documented behaviour. The reasoning core is an opaque envelope because the weights are closed. In the scale view it sits at the centre as the largest estimated mass.',
    tryCmd: '',
    statusPill: 'CLOSED-WEIGHT · ESTIMATED SCALE',
    experiments: {
      headline: 'Public API Pricing (Closed-Weight)',
      summary:
        'Only public list pricing is shown. No internal architecture, layer or parameter figures are shown because none are published.',
      metrics: [
        { k: 'Public API pricing', v: '$3.00 / $15.00', sub: 'per 1M in / out', pct: 50 },
        { k: 'Cached input', v: '$0.15 / 1M', sub: 'Context cache reads', pct: 75 },
        { k: 'Gemini 4 Hydrogen', v: '$1.50 / $7.50', sub: 'per 1M in / out', pct: 80 },
      ],
      links: [{ label: 'Pareto IQ / $', hash: '#pareto/cost' }],
    },
    repos: [{ label: 'Google DeepMind', url: 'https://blog.google/technology/google-deepmind/' }],
    archSpec: closedArchSpec({
      seed: 4900,
      colA: '#ffc36b',
      colB: '#ff9c59',
      stats: {
        0: 'Native audio + video input',
        3: 'Tool use via public API',
        5: 'Hydrogen tier $1.50 / $7.50',
      },
    }),
  },
  {
    id: 'synergy',
    netId: null,
    family: 'fleet',
    familyLabel: 'Zer0 · Synergy Wave',
    familyColor: '#ffd580',
    name: 'Data Center of Geniuses',
    badge: '6-Tier Synergy Cascade · Voltron × ZAYA1.5 × Inkling × Frontier',
    status: 'LIVE',
    paramsB: null,
    sizeGb: 1.5,
    closedWeight: false,
    scaleMassGb: 36.0,
    planetKind: null,
    year: 2026.97,
    yearLabel: 'Dec 2026',
    complexity: 6,
    tags: ['rsi'],
    statsHtml:
      '<span><b>6</b> orchestrated tiers</span><i></i><span><b>+11.78 pp</b> ZAYA×Voltron (63W/0L)</span><i></i><span><b>87.5%</b> LCB Hard (−3.1% $/solved)</span><i></i><span><b>−84.3%</b> SWE prompt tok</span>',
    orbs: ['L1 cache', 'verified ✓'],
    headline:
      'Multi-model Synergy Wave cascade: chunk, verify mechanically, cache in Engram L1, escalate only <600-tok residuals',
    whySpecial:
      'Pairs local $0 Voltron-1.3 (DiffProbe + Spec2Exec + <4K fault packets), split-GPU ZAYA1.5-8B-Diffusion TiDAR (+77% over co-residency), 48-visit Inkling-2 repo localization, and fail-closed GPT-6.3 Astra residual calls behind Engram L1 verified memory — raising ZAYA1.5 +11.78 pp with 0 regressions and beating Direct Frontier cost per solved task on LiveCodeBench Hard.',
    howItWorks:
      'Tap any of the 6 glowing Data Center tiers to inspect its internal handoff, watch the mint L1 fast-path bypass and champagne-gold PHCD distillation loop back to Voltron, or open Records to compare every certified Synergy Wave 1 receipt.',
    tryCmd: 'git clone https://github.com/kvnloo/engram',
    statusPill: '+11.78 pp (63W/0L) · 87.5% LCB Hard',
    experiments: {
      headline: 'Synergy Wave 1 Certified Multi-Model Receipts',
      summary:
        'Mechanically graded across 535 clean dev + GPQA Diamond items (3,210 ZAYA×Voltron receipts), 24 LiveCodeBench Hard hidden-test tasks, and 12 multi-file SWE-bench Pro Docker repos under a strict familywise statistical gate (α=0.0125, Ville E ≥ 80).',
      metrics: [
        {
          k: 'ZAYA1.5 × Voltron Spec2Exec (n=535)',
          v: '41.88% → 53.65% (+11.78 pp)',
          sub: '63 fixes / 0 regressions · p = 2.17e-19 · −12.7% $/correct · GPQA 62.6%',
          pct: 94,
        },
        {
          k: 'ZAYA1.5 K=4 Prefix Forks (n=535)',
          v: '54.02% (+12.15 pp)',
          sub: '69 fixes / 4 regressions · 0.0% truncation on science numeric (74.0%)',
          pct: 95,
        },
        {
          k: 'LCB Hard 2-Tier Cascade L3a (n=24)',
          v: '87.50% (21/24) · $0.00605/solved',
          sub: '−3.1% $/solved vs Direct Frontier · 18/18 <600-tok escalations solved',
          pct: 88,
        },
        {
          k: 'SWE-bench Pro <4K Fault Packet',
          v: '6.38× compression · −35.0% $/solved',
          sub: '84.33% Frontier prompt tok saved · 0 / 2,670 hallucinated lines · 3/4 Go parity',
          pct: 85,
        },
      ],
      links: [
        { label: 'Tier 1 · Engram L1 Cache & Forks', hash: '#synergy/layer/1' },
        { label: 'Tier 2 · Voltron DiffProbe & Spec2Exec', hash: '#synergy/layer/2' },
        { label: 'Tier 3 · ZAYA1.5 Split-GPU TiDAR', hash: '#synergy/layer/3' },
        { label: 'Compare on IQ / $ Pareto Frontier', hash: '#pareto/cost' },
      ],
    },
    repos: [
      { label: 'Engram L1 & Swarm', url: 'https://github.com/kvnloo/engram' },
      { label: 'Zer0 Stack (z0)', url: 'https://github.com/kvnloo/z0' },
      { label: 'lfm3-mlx', url: 'https://github.com/kvnloo/lfm3-mlx' },
      { label: 'Neural Atlas', url: 'https://github.com/kvnloo/neural-atlas' },
    ],
    archSpec: {
      seed: 9600,
      layers: 6,
      dim: 'schematic',
      schematicDim: true,
      colA: '#46f5de',
      colB: '#74b9ff',
      accent: '#ffd580',
      kindAt: i => (i === 0 || i === 4 ? 'full' : i === 2 || i === 3 ? 'moe' : 'dense'),
      labelAt: i =>
        [
          'Engram L1 Cache & Prefix Forks',
          'Voltron-1.3 Edge · DiffProbe & Spec2Exec',
          'ZAYA1.5-8B-Diffusion · Split-GPU TiDAR',
          'Inkling-2-Mini & Qwen3.8 Repo Specialists',
          'Mechanical Verifier, Swarm & Astra Gate',
          'GPT-6.3 Astra <600t Residual + PHCD Loop',
        ][i] || 'Synergy Tier',
      bodyAt: i =>
        [
          'Verified-only L1-A exact cache, byte-exact L1-B hybrid prefix fork snapshots (24L Voltron + 48-visit Inkling), and L1-C champions + graveyard deduplication. Cache hits short-circuit directly to output at $0.',
          'Runs local $0 B=8 first-pass solves, adversarial DiffProbe edge tests, unstarved SymPy/pint Spec2Exec witnesses (enable_thinking=False), and <4K fault-packet compression (6.76×, 0.00% hallucinated lines). Unmerged 32 MB FP16 sidecar retains 100.0% delta precision.',
          'Dedicated split-GPU serving beats same-GPU co-residency by +77% TiDAR throughput (1,788–2,080 tok/s, 3.47 tok/pass). Paired with unstarved Voltron Spec2Exec, accuracy rises +11.78 pp (63W/0L, p=2.17e-19); K=4 prefix forks hit 54.02% with 0% science truncation.',
          'Inkling-2-Mini (48 visits, 1M ctx, 48.2% DeepSWE) handles repo-scale localization and fuzz-test generation while Qwen3.8-27B provides mid-tier dense verification (55.6% LCB Hard solo, 94.4% 3-tier pass@1).',
          'Executes sandboxed Python, SymPy, and offline Docker test suites alongside classical graph selectors (CTQW interference & Bloch-TAP Ising) and a fail-closed familywise statistical gate (α=0.0125, Ville E ≥ 80).',
          'Escalates only unresolved tasks as compact <600-tok or <4K verified packets (18/18 = 100% solved on LCB Hard at −3.1% $/solved vs Direct Frontier; −84.3% SWE prompt tokens). Verified teacher hints feed back via same-128k-tokenizer Privileged-Hint Context Distillation.',
        ][i] || 'Orchestrated tier inside the Synergy cascade.',
      statAt: i =>
        [
          'L1-A/B/C verified-only · byte-exact fork parity',
          '$0 local B=8 · 6.76× packet compression · 0.00% hallucinated lines',
          '+77% split-GPU TiDAR · +11.78 pp (63W/0L) · −12.7% $/correct',
          '1M ctx repo localization · 94.4% 3-tier LCB pass@1',
          'Sandboxed exec · CTQW / Bloch-TAP · Ville E ≥ 80 fail-closed',
          '18/18 <600-tok escalations solved · −84.3% SWE prompt tok · PHCD',
        ][i] || 'Synergy cascade stage',
      highlights: [
        { idx: 0, title: 'Engram L1', sub: '$0 fast path', side: -1, color: '#46f5de' },
        { idx: 2, title: 'Split-GPU TiDAR', sub: '+11.78 pp', side: 1, color: '#ff7aa8' },
        { idx: 5, title: '<600t Residual', sub: 'PHCD loop', side: -1, color: '#ffd580' },
      ],
      embedTitle: 'Task Router',
      outTitle: 'Verified Output',
      inLabel: 'Problem',
      outLabel: 'Certified ✓',
    },
  },
  {
    id: 'network',
    netId: null,
    family: 'fleet',
    familyLabel: 'Zer0 · SLM Network',
    familyColor: '#46f5de',
    name: 'SLM Network',
    badge: '17 Models · 10 Families · :8749',
    status: 'LIVE',
    paramsB: null,
    sizeGb: null,
    closedWeight: false,
    scaleMassGb: null,
    planetKind: null,
    year: 2026.9,
    yearLabel: '2026',
    complexity: 48,
    tags: [],
    statsHtml:
      '<span><b>14</b> open models · <b>3</b> closed refs</span><i></i><span><b>10</b> LM families</span><i></i><span><b>0</b> cross-family weight sharing</span><i></i><span><b>functional-sr</b> :8749 + <b>Engram</b> L1</span>',
    orbs: ['router :8749', 'best SLM'],
    headline: 'Live multi-family SLM constellation — right-sized models routed in milliseconds',
    whySpecial:
      'Rather than sending every prompt to a giant cloud model, Zer0 routes each request to the smallest specialist across independent open-weight families — from 2.8 MB CUA-S1 and 84 MB HobbyLM-Embed up to Voltron, Inkling, Fish Realtime-1 Mini and Qwen3.8-27B. An outer ring shows 3 closed-weight frontier references (GPT-6.3 Astra, Claude Opus 5.5, Gemini 4 Neon) for scale only.',
    howItWorks:
      'Tap any luminous miniature model stack orbiting functional-sr :8749 to inspect its architecture, compare families, jump directly into its 3D Layer Stack, or open its GitHub / HuggingFace repository.',
    tryCmd: 'git clone https://github.com/kvnloo/z0',
    repos: [
      { label: 'Neural Commons (Group Exps)', url: 'https://github.com/kvnloo/neural-commons' },
      { label: 'Zer0 Stack (z0)', url: 'https://github.com/kvnloo/z0' },
      { label: 'Engram L1 Cache', url: 'https://github.com/kvnloo/engram' },
      { label: 'mlx-dspark', url: 'https://github.com/kvnloo/mlx-dspark' },
    ],
  },
])

export function catalogById(id) {
  return MODEL_CATALOG.find(m => m.id === id) || MODEL_CATALOG[0]
}

export function catalogByNetId(netId) {
  return MODEL_CATALOG.find(m => m.netId === netId) || null
}

// Unified fleet model entries (merges real fleet_meta.json telemetry with full 6-family roster)
export function allNetworkModels(fleetData) {
  const existing = new Map((fleetData?.meta?.models || []).map(m => [m.id, m]))
  const out = []
  const extras = [
    {
      id: 'voltron-1.3',
      atlas: 'voltron',
      family: 'liquid',
      familyLabel: 'Liquid · LFM3',
      familyColor: '#46f5de',
      repos: catalogById('voltron').repos,
    },
    {
      id: 'voltron-1.2',
      atlas: 'voltron',
      closedWeight: false,
      scaleMassGb: 1.5,
      planetKind: 'terrestrial',
      family: 'liquid',
      familyLabel: 'Liquid · LFM3',
      familyColor: '#46f5de',
      repos: [
        { label: 'lfm3-mlx', url: 'https://github.com/kvnloo/lfm3-mlx' },
        { label: 'LiquidAI Hub', url: 'https://huggingface.co/LiquidAI' },
      ],
    },
    {
      id: 'inkling-2',
      atlas: 'inkling',
      family: 'inkling',
      familyLabel: 'Inkling',
      familyColor: '#74b9ff',
      repos: catalogById('inkling').repos,
    },
    {
      id: 'hobbylm-140m',
      atlas: 'hobbylm-embed',
      family: 'hobbylm',
      familyLabel: 'HobbyLM · Fuel Labs',
      familyColor: '#4fd69a',
      repos: catalogById('hobbylm-embed').repos,
    },
    {
      id: 'hobbylm-1b',
      name: 'HobbyLM-1B',
      paramsB: 1.0,
      sizeGb: 0.72,
      atlas: 'hobbylm-1b',
      status: 'ACTIVE',
      family: 'hobbylm',
      familyLabel: 'HobbyLM · Fuel Labs',
      familyColor: '#4fd69a',
      arch: '16L Causal Sparse MoE (Fuel Labs HobbyLM family)',
      speed: '71.0% CUA stage-0.5 commonsense · ~1.19s p50 local',
      route: 'Semantic grounding & sub-1B/1B ablations',
      reuse: 'Distinct sparse MoE backbone · HobbyLM family',
      repos: catalogById('hobbylm-1b').repos,
    },
    {
      id: 'cua-s1',
      name: 'CUA-S1 (Nano & 4B)',
      paramsB: 0.00086,
      sizeGb: 0.003,
      atlas: 'cua-s1',
      status: 'LIVE',
      family: 'cua',
      familyLabel: 'CUA · System-1',
      familyColor: '#ff9c59',
      arch: '2L Byte-Level Option-Attn (706K–855K, 2.8 MB) + 4B LoRA',
      speed: 'Single forward pass (zero autoregressive token loop)',
      route: 'Closed-option GUI actions (fill / check / click / skip)',
      reuse: 'CUA-S1-4B shares frozen Qwen3.5-4B backbone (r=16 LoRA)',
      repos: catalogById('cua-s1').repos,
    },
    {
      id: 'zaya',
      name: 'ZAYA1-8B',
      paramsB: 8.3,
      sizeGb: 5.2,
      atlas: 'zaya',
      status: 'TARGET',
      family: 'zaya',
      familyLabel: 'Zyphra · ZAYA',
      familyColor: '#ff7aa8',
      arch: '40L Compressed Conv Attn (CCA) + Non-Linear ZAYA MoE (760M active)',
      speed: 'Target: 216k tok/s Spot TPU parity · Gemma-3 vocab',
      route: 'Next-gen expansion track beyond Voltron line',
      reuse: 'Distinct CCA + residual-scaling backbone (Zyphra)',
      repos: catalogById('zaya').repos,
    },
    {
      id: 'qwen-0.5b',
      name: 'Qwen2.5-0.5B',
      paramsB: 0.49,
      sizeGb: 0.38,
      atlas: 'qwen-0.5b',
      status: 'ACTIVE',
      family: 'qwen',
      familyLabel: 'Qwen · Alibaba',
      familyColor: '#a38bff',
      arch: '24L Dense GQA (14Q/2KV, d=896, tied embed, 380 MB Q4)',
      speed: 'Ultra-fast local baseline & z0world TPU LoRA sweeps',
      route: 'Lightweight control baseline & edge ablations',
      reuse: 'Distinct dense GQA backbone · Qwen2.5 line',
      repos: catalogById('qwen-0.5b').repos,
    },
    {
      id: 'qwen3.5-4b',
      atlas: 'qwen3.5-4b',
      family: 'qwen',
      familyLabel: 'Qwen · Alibaba',
      familyColor: '#a38bff',
      repos: catalogById('qwen3.5-4b').repos,
    },
    {
      id: 'qwen3.8-27b',
      atlas: 'qwen3.8-27b',
      family: 'qwen',
      familyLabel: 'Qwen · Alibaba',
      familyColor: '#a38bff',
      repos: catalogById('qwen3.8-27b').repos,
    },
    {
      id: 'qwen4-35b',
      atlas: 'qwen4',
      family: 'qwen',
      familyLabel: 'Qwen · Alibaba',
      familyColor: '#a38bff',
      repos: catalogById('qwen4').repos,
    },
    {
      id: 'muse-glimmer-30b',
      name: 'Muse-Glimmer-30B',
      paramsB: 30.0,
      sizeGb: 17.5,
      atlas: 'muse-glimmer-30b',
      status: 'ACTIVE',
      family: 'meta',
      familyLabel: 'Meta · Muse Glimmer',
      familyColor: '#4a9eff',
      arch: '52L 39-Sliding RoPE / 13-Full NoPE · 32Q/2KV · 202k vocab',
      speed: '7,689 tok/s (2.034× BF16 LoRA SFT on 1× B200 via @clasher11102)',
      route: '30B multimodal decoder & Halo opt-meta BF16 kernel track',
      reuse: 'Distinct Meta Muse Glimmer backbone (4× RMSNorm + sigmoid gate)',
      repos: catalogById('muse-glimmer-30b').repos,
    },
    {
      id: 'realtime1-mini',
      atlas: 'realtime1-mini',
      name: catalogById('realtime1-mini').name,
      paramsB: catalogById('realtime1-mini').paramsB,
      sizeGb: catalogById('realtime1-mini').sizeGb,
      status: catalogById('realtime1-mini').status,
      family: catalogById('realtime1-mini').family,
      familyLabel: catalogById('realtime1-mini').familyLabel,
      familyColor: catalogById('realtime1-mini').familyColor,
      arch: '32L causal audio encoder → 40L hybrid MoE (30 Gated DeltaNet + 10 full GQA, 256E top-8, 3B active)',
      speed: '84.9 AA S2S v2.1 · 99.7 Big Bench Audio · 22.1 GB MLX 4-bit',
      route: 'Full-duplex voice agents · 126 ms ATD turn detection',
      reuse: 'Distinct Fish Audio speech backbone · @pratikg MLX port',
      repos: catalogById('realtime1-mini').repos,
    },
    {
      id: 'jepa-anything',
      atlas: 'jepa-anything',
      name: catalogById('jepa-anything').name,
      paramsB: catalogById('jepa-anything').paramsB,
      sizeGb: catalogById('jepa-anything').sizeGb,
      status: catalogById('jepa-anything').status,
      family: catalogById('jepa-anything').family,
      familyLabel: catalogById('jepa-anything').familyLabel,
      familyColor: catalogById('jepa-anything').familyColor,
      arch: 'Domain encoders → Orthogonal Predictive Factorization → factor predictors → latent recombination',
      speed: 'Latent-space prediction · no pixel decoder',
      route: 'World-model planning & RSI-Anything propose → anticipate → verify → retain',
      reuse: 'Distinct JEPA world-model core · hermes-rsi stop gate',
      repos: catalogById('jepa-anything').repos,
    },
    {
      id: 'gpt-6.3-astra',
      atlas: 'gpt-6.3-astra',
      name: catalogById('gpt-6.3-astra').name,
      paramsB: catalogById('gpt-6.3-astra').paramsB,
      sizeGb: catalogById('gpt-6.3-astra').sizeGb,
      status: catalogById('gpt-6.3-astra').status,
      family: catalogById('gpt-6.3-astra').family,
      familyLabel: catalogById('gpt-6.3-astra').familyLabel,
      familyColor: catalogById('gpt-6.3-astra').familyColor,
      arch: 'Closed weights · 6-stage macro black box (architecture not published)',
      speed: '$8.00 / $40.00 per 1M · 71.74% Vals Index (#1)',
      route: 'Frontier reference for scale & Pareto comparison only (not routed locally)',
      reuse: 'CLOSED-WEIGHT · ESTIMATED SCALE',
      repos: catalogById('gpt-6.3-astra').repos,
    },
    {
      id: 'claude-opus-5.5',
      atlas: 'claude-opus-5.5',
      name: catalogById('claude-opus-5.5').name,
      paramsB: catalogById('claude-opus-5.5').paramsB,
      sizeGb: catalogById('claude-opus-5.5').sizeGb,
      status: catalogById('claude-opus-5.5').status,
      family: catalogById('claude-opus-5.5').family,
      familyLabel: catalogById('claude-opus-5.5').familyLabel,
      familyColor: catalogById('claude-opus-5.5').familyColor,
      arch: 'Closed weights · 6-stage macro black box (architecture not published)',
      speed: '$4.00 / $20.00 per 1M · Fast Mode $8 / $40',
      route: 'Frontier reference for scale & Pareto comparison only (not routed locally)',
      reuse: 'CLOSED-WEIGHT · ESTIMATED SCALE',
      repos: catalogById('claude-opus-5.5').repos,
    },
    {
      id: 'gemini-4-neon',
      atlas: 'gemini-4-neon',
      name: catalogById('gemini-4-neon').name,
      paramsB: catalogById('gemini-4-neon').paramsB,
      sizeGb: catalogById('gemini-4-neon').sizeGb,
      status: catalogById('gemini-4-neon').status,
      family: catalogById('gemini-4-neon').family,
      familyLabel: catalogById('gemini-4-neon').familyLabel,
      familyColor: catalogById('gemini-4-neon').familyColor,
      arch: 'Closed weights · 6-stage macro black box (architecture not published)',
      speed: '$3.00 / $15.00 per 1M · Hydrogen $1.50 / $7.50',
      route: 'Frontier reference for scale & Pareto comparison only (not routed locally)',
      reuse: 'CLOSED-WEIGHT · ESTIMATED SCALE',
      repos: catalogById('gemini-4-neon').repos,
    },
  ]

  for (const spec of extras) {
    const base = existing.get(spec.id) || {}
    const cat = catalogByNetId(spec.id)
    const merged = { ...base, ...spec }
    // Solar-scale fields: open models use their real resident footprint, closed ones an estimate.
    merged.closedWeight = spec.closedWeight ?? cat?.closedWeight ?? false
    merged.scaleMassGb = spec.scaleMassGb ?? cat?.scaleMassGb ?? merged.sizeGb ?? null
    merged.planetKind = spec.planetKind ?? cat?.planetKind ?? null
    out.push(merged)
  }
  return out
}
