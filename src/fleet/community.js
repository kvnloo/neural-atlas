// Verified Community Breakthroughs, Finetunes, Task-Class Leaderboards,
// Hardware-Tier Pareto Crowns, and Subtle Field Stamps (Node-testable pure module).
// Strict honesty rules (Council Seats 1 & 2):
//   - Credit sits above every claim with direct creator HF / X / GitHub links.
//   - Never compare across incompatible task classes (Reasoning vs Embedder vs GUI).
//   - Every metric names its baseline, eval harness, hardware, and provenance tag.

export const RETRIEVED_DATE = '2026-12-14'

export const SUBMIT_BREAKTHROUGH_URL =
  'https://github.com/kvnloo/neural-atlas/issues/new?title=Community+breakthrough+submission&body=Model+family%3A+%0ACreator+handle+%26+links+(HF%2FX%2FGitHub)%3A+%0AExact+technique+(%E2%89%A49+words)%3A+%0ABenchmark+%26+harness+(with+baseline)%3A+%0ARun+command%3A+'

export const REPORT_CORRECTION_URL =
  'https://github.com/kvnloo/neural-atlas/issues/new?title=Benchmark+or+credit+correction&body=Entry+slug%3A+%0ACorrected+number+or+credit%3A+%0ASource+URL%3A+'

export const PROVENANCE_META = Object.freeze({
  'self-reported': { label: 'self-reported', tone: 'schematic' },
  independent: { label: 'independent', tone: 'verified' },
  'kvnloo-reproduced': { label: 'kvnloo-reproduced', tone: 'verified' },
  paper: { label: 'paper', tone: 'verified' },
  // Closed-weight frontier references: public API pricing / public leaderboards only (never internal weights)
  'public-api': { label: 'public API', tone: 'schematic' },
})

export const CLOSED_WEIGHT_TAG = 'CLOSED-WEIGHT · PUBLIC API'

export const TASK_CLASSES = Object.freeze({
  reasoning: { id: 'reasoning', label: 'Reasoning & Code', short: 'Reasoning' },
  edge: { id: 'edge', label: 'Edge & Throughput', short: 'Edge RAM' },
  specialists: { id: 'specialists', label: 'Embedders & GUI', short: 'Specialists' },
  voice: { id: 'voice', label: 'Voice & Multimodal', short: 'Voice' },
})

export const RAM_TIERS = Object.freeze([
  { id: 'all', gb: null, label: 'All RAM' },
  { id: '1gb', gb: 1.0, label: '≤ 1 GB' },
  { id: '4gb', gb: 4.0, label: '≤ 4 GB' },
  { id: '16gb', gb: 16.0, label: '≤ 16 GB' },
  { id: '32gb', gb: 32.0, label: '≤ 32 GB' },
])

export const COMMUNITY_BREAKTHROUGHS = Object.freeze([
  // ── INKLING-2-MINI (thinkingmachines/Inkling-2-Mini: 26.4B total / 5.4B active / 18.89 GB native) ──
  {
    slug: 'inkling-lookatmyquant',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'quant',
    creator: '@shinboson',
    creatorName: 'Shin Megami Boson',
    title: 'LookAtMyQuant 0.5b + 2b Stacked Trellis',
    trick: '0.5-bit rotated row-trellis + 2-bit residual for hot active experts',
    deltaPill: '18.89 GB BF16 → 617.6 MB GPU RAM (8.69 GB disk) · 95.7% of BF16',
    minGb: 0.62,
    diskGb: 8.69,
    primaryMetric: { name: '6-Suite Macro', value: 72.91, unit: '%', baseline: '76.16% untouched BF16' },
    metrics: [
      {
        k: '6-Suite Macro (1,022 items)',
        v: '72.91% (95.7% of BF16)',
        sub: 'vs 76.16% untouched 18.89 GB BF16 baseline',
        pct: 96,
      },
      {
        k: 'MATH-500 (8k budget)',
        v: '79.0% (vs 77.0% BF16)',
        sub: 'High-effort thinking · 8,192 tok · temp 1.0',
        pct: 79,
      },
      {
        k: 'HumanEval / GSM8K',
        v: '96.3% / 95.0%',
        sub: 'Identical logits across 617.6 MB → 8.33 GB GPU RAM presets',
        pct: 96,
      },
      {
        k: 'Zero-Byte QAD (37m B200)',
        v: '+3.27 pp · −41% KL',
        sub: 'Weight-recovery pass with zero extra bytes on disk (8.69 GB)',
        pct: 88,
      },
    ],
    provenance: 'self-reported',
    harness:
      '1,022 held-out high-effort problems (AIME, MATH-500, GPQA-D, HumanEval, MMLU-Pro, GSM8K · 8,192 tok · temp 1.0) · GPU/MLX residency 617.6 MB (1.27 GB macOS physical RAM; 8.69 GB disk download)',
    retrieved: RETRIEVED_DATE,
    links: [
      {
        label: 'HF',
        url: 'https://huggingface.co/shinmegamiboson/Inkling-2-Mini-LookAtMyQuant-0.6-8.7GB',
      },
      { label: 'X', url: 'https://x.com/shinboson/status/2132185216613540127' },
      { label: 'GitHub', url: 'https://github.com/ShinMegamiBoson/lookatmyquant' },
    ],
    tryCmd:
      'lamq generate shinmegamiboson/Inkling-2-Mini-LookAtMyQuant-0.6-8.7GB --memory-preset 0.6gb --thinking --max-tokens 128 --stats -p "Compute 17 * 23 + 41 and give only the final integer."',
    fx: {
      mode: 'trellis',
      label: '0.5b Cold Trellis · 2.5b Hot Active Experts',
      badge: '617.6 MB GPU · 0.5b+2b',
      bitNote:
        'Conditional expansion adds 2-bit residual on top active experts (weight > 0.8836); cache tiers stream uncached experts from disk with identical logits',
    },
    tiers: [
      {
        id: '0.6gb',
        shortLabel: '617.6 MB',
        label: '617.6 MB GPU RAM (1.27 GB macOS RAM)',
        gpuGb: 0.62,
        m5TokS: '11.0 tok/s',
        cudaTokS: '20.5 A10G / 28.4 H100',
        nvmeMbTok: '697 MB/tok',
        macro: '72.91% (95.7%)',
        note: 'Zero expert cache (1.27 GB macOS physical RAM, 8.69 GB disk) — streams experts on demand',
      },
      {
        id: '1.6gb',
        shortLabel: '1.62 GB',
        label: '1.62 GB GPU RAM (default)',
        gpuGb: 1.62,
        m5TokS: '22.8 tok/s',
        cudaTokS: '27.6 A10G / 37.8 H100',
        nvmeMbTok: '169 MB/tok',
        macro: '72.91% (95.7%)',
        note: '1.0 GB hot-expert cache — identical logits & answers',
      },
      {
        id: '3.4gb',
        shortLabel: '3.40 GB',
        label: '3.40 GB GPU RAM',
        gpuGb: 3.4,
        m5TokS: '30.0 tok/s',
        cudaTokS: '—',
        nvmeMbTok: '43.9 MB/tok',
        macro: '72.91% (95.7%)',
        note: '50% pinned + 2.0 GB cache — minimal NVMe traffic',
      },
      {
        id: 'all',
        shortLabel: '8.33 GB',
        label: '8.33 GB GPU RAM (all resident)',
        gpuGb: 8.33,
        m5TokS: '55.0 tok/s',
        cudaTokS: '40.8 A10G / 67.2 H100',
        nvmeMbTok: '0.0 MB/tok',
        macro: '72.91% (95.7%)',
        note: '100% resident in RAM — zero streaming latency',
      },
    ],
  },
  {
    slug: 'inkling-gsq-rco',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'quant',
    creator: 'ISTA-DASLab',
    creatorName: 'ISTA-DASLab',
    title: 'GSQ-RCO Non-Uniform GGUF (IQ3_S)',
    trick: 'Riemannian per-tensor bit allocation keeping BF16 embeddings on disk',
    deltaPill: '18.89 GB → 11.43 GB (3.50 bpw) · 99.2% recovery',
    minGb: 8.98,
    diskGb: 11.43,
    primaryMetric: { name: '3-Suite Avg', value: 87.86, unit: '%', baseline: '88.61% NVFP4/MXFP8 base' },
    metrics: [
      {
        k: 'AIME25 (IQ3_S 3.50 bpw)',
        v: '98.33% (base 99.33%)',
        sub: 'HF card · vs NVFP4/MXFP8 base',
        pct: 98,
      },
      {
        k: 'GPQA-Diamond (IQ3_S)',
        v: '86.20% (base 86.87%)',
        sub: 'HF card · 99.2% base recovery',
        pct: 86,
      },
      {
        k: 'LiveCodeBench v6 (IQ3_S)',
        v: '79.05% (base 79.62%)',
        sub: 'HF card · BF16 embeddings kept off VRAM',
        pct: 79,
      },
      {
        k: 'Smallest IQ2_S (2.75 bpw)',
        v: '8.98 GB · 94.3% recovery',
        sub: 'Fits inside 12 GB unified memory',
        pct: 94,
      },
    ],
    provenance: 'self-reported',
    harness:
      'ISTA-DASLab HF card eval (AIME25, GPQA-Diamond, LiveCodeBench v6 vs NVFP4/MXFP8 release; method papers arXiv:2604.18556 & 2605.00649)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF' },
      { label: 'Paper', url: 'https://arxiv.org/abs/2605.00649' },
      { label: 'GitHub', url: 'https://github.com/IST-DASLab/GSQ-RCO-eval' },
    ],
    tryCmd:
      'huggingface-cli download ISTA-DASLab/Inkling-2-Mini-GSQ-RCO-GGUF Inkling-2-Mini-GSQ-RCO-IQ3_S.gguf',
    fx: {
      mode: 'rco',
      label: 'GSQ-RCO Non-Uniform Bit Allocation (3.50 bpw)',
      badge: '11.43 GB · 99.2% rec',
      bitNote: 'BF16 embeddings + high-bit attention/global blocks; IQ1–IQ3 routed MoE experts',
    },
  },
  {
    slug: 'inkling-halo-bf16',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@pranavkarra',
    creatorName: 'Pranav Karra',
    title: 'Halo BF16 LoRA Kernels (5.09× on 1× B200)',
    trick: 'Triton fwd + FA4 bwd + split-block BF16 MoE kernels',
    deltaPill: '3,139 → 15,990 tok/s (5.09× BF16) · 32K fit on 1× B200',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'BF16 LoRA Speedup',
      value: 5.0944,
      unit: '×',
      baseline: '3,138.6 tok/s Halo baseline (1× B200)',
    },
    metrics: [
      {
        k: 'Geomean Speedup (9 workloads)',
        v: '5.0944× (3,139 → 15,990 tok/s)',
        sub: '1× NVIDIA B200 · BF16 experts · 3 interleaved runs/side (up from 4.89× tweet wave)',
        pct: 96,
      },
      {
        k: 'Peak Throughput (1K × 16)',
        v: '20,182 tok/s (5.54×)',
        sub: 'Short-input speedup hit 8.72× at 1K × 1 (1,166 → 10,170 tok/s)',
        pct: 94,
      },
      {
        k: '32K Context Fit (1× B200)',
        v: '14,671 tok/s (base OOM)',
        sub: '163.2 GiB peak · excluded from 5.09× geomean · mean loss Δ −0.14% to +0.10%',
        pct: 88,
      },
      {
        k: 'FP8 Gradient Audit (kept separate)',
        v: '26° med / 78° max angle',
        sub: 'FP8 hit 4.62× with +0.28% loss, but 78° grad shift kept BF16 as entry',
        pct: 74,
      },
    ],
    provenance: 'self-reported',
    harness:
      'White Circle Halo Competition opt-inkling (commit 1788fb66) · 1× NVIDIA B200 · UltraChat train_sft · 9 paired workloads × 3 interleaved runs (25 steps, seed 42, all 7 reference checks passed)',
    retrieved: RETRIEVED_DATE,
    links: [
      {
        label: 'HF Space',
        url: 'https://huggingface.co/spaces/pranavkarra/halo-opt-inkling-writeup',
      },
      { label: 'X', url: 'https://x.com/pranavkarra/status/2132206654053613650' },
      { label: 'GitHub', url: 'https://github.com/Pranav-Karra-3301/halo/tree/opt-inkling-wave6a' },
      { label: 'Report', url: 'https://halo.pranavkarra.me/' },
    ],
    tryCmd: 'git clone -b opt-inkling-wave6a https://github.com/Pranav-Karra-3301/halo',
    fx: {
      mode: 'halo',
      label: 'Halo BF16 LoRA Kernels (5.09× on 1× B200)',
      badge: '5.09× BF16 · 15,990 tok/s',
      bitNote:
        'Skips redundant interior sliding-window masks (Triton fwd + FA4 bwd), splits short MoE expert blocks in BF16, and fits 32K where baseline OOMs',
    },
  },
  {
    slug: 'inkling-halo-h200',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@abhibuilds',
    creatorName: 'Abhinandan',
    title: 'Halo H200 LoRA SFT (3.20× + 32K Fit)',
    trick: 'Hopper Split-FA3 + Selective GC + CUDA Graphs + Fused SwiGLU',
    deltaPill: '2,427 → 7,772 tok/s (3.20× H200) · 32K fit (123.2 GiB)',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'H200 LoRA Speedup',
      value: 3.203,
      unit: '×',
      baseline: '2,426.6 tok/s Halo 1.3.0 baseline (1× H200)',
    },
    metrics: [
      {
        k: 'Geomean Speedup (9 paired)',
        v: '3.2030× (2,427 → 7,772 tok/s)',
        sub: '1× NVIDIA H200 · Halo 1.3.0 · +220.3% across 3 interleaved repeats',
        pct: 92,
      },
      {
        k: 'Peak Speedup / Throughput',
        v: '4.52× (1K×1) · 9,172 tok/s (8K×1)',
        sub: '1,115 → 5,038 tok/s at 1K×1 · 3.36× at 8K×1 · historical B300 v2 hit 10,618 tok/s',
        pct: 95,
      },
      {
        k: '32K×1 Context Unlock (H200)',
        v: '7,282 tok/s · 123.2 GiB VRAM',
        sub: 'Baseline OOMs · Selective GC (84% cap) + MoEWeightedUnpermute inv_map.contiguous() fix',
        pct: 90,
      },
      {
        k: 'Loss & Gradient Parity',
        v: '≤0.0741% mean Δ · 240/240 grads',
        sub: 'Max step-1 Δ 0.1898% · 241/241 Gate-1 unit tests · 11/11 VRAM probe 0 OOMs',
        pct: 99,
      },
    ],
    provenance: 'self-reported',
    harness:
      'White Circle Halo Competition opt-inkling (commit 796d7214, Halo 1.3.0) · 1× NVIDIA H200 (Modal) · 9 paired workloads + 32K×1 fit × 3 interleaved repeats (all parity & 241/241 unit tests passed)',
    retrieved: RETRIEVED_DATE,
    links: [
      {
        label: 'HF Space',
        url: 'https://huggingface.co/spaces/abhinandanbuilds/halo-opt-inkling-writeup',
      },
      { label: 'X', url: 'https://x.com/abhibuilds/status/2132168303334629734' },
      { label: 'GitHub', url: 'https://github.com/awesome-pro/halo/tree/opt-inkling' },
    ],
    tryCmd: 'git clone -b opt-inkling https://github.com/awesome-pro/halo',
    fx: {
      mode: 'halo-h200',
      label: 'Halo H200 Split-FA3 + CUDA Graphs (3.20×)',
      badge: '3.20× H200 · 7,772 tok/s',
      bitNote:
        'Hopper Split-FA3 (_SplitFA3FarAndMerge), Selective GC (84% cap), Static CUDA Graphs, Fused SwiGLU, and MoEWeightedUnpermute inv_map.contiguous() fix unlocking 32K×1 in 123.2 GiB',
    },
  },
  {
    slug: 'inkling-halo-cynoder',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@amw720386',
    creatorName: 'Cynoder',
    title: 'Halo RTX PRO 6000 LoRA SFT (9.72×)',
    trick: 'LoRA kernel stack unlocking 9.72× geomean + 16K/32K',
    deltaPill: '9.72× geomean on 1× RTX PRO 6000 · unlocks 16K & 32K',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'LoRA Training Speedup',
      value: 9.72,
      unit: '×',
      baseline: 'Halo 1.3.0 (commit 4a6c0a60) on 1× RTX PRO 6000',
    },
    metrics: [
      {
        k: 'Geomean Speedup (7 shapes)',
        v: '9.72× vs Halo 1.3.0',
        sub: '1× NVIDIA RTX PRO 6000 · 3 repeats/setting · all kit loss checks passed',
        pct: 99,
      },
      {
        k: 'Long-Context Unlock',
        v: '16K & 32K seqs fit',
        sub: 'Both 16K and 32K OOM on stock Halo 1.3.0',
        pct: 94,
      },
      {
        k: 'Loss Window Verification',
        v: '100% pass (3/3 repeats)',
        sub: 'Step-1, per-step, and mean loss tolerances passed at every shape',
        pct: 98,
      },
    ],
    provenance: 'self-reported',
    harness:
      'White Circle Halo Competition opt-inkling · 1× RTX PRO 6000 vs Halo 1.3.0 (commit 4a6c0a60) across 7 seq×batch shapes × 3 repeats (Dec 13, 2026)',
    retrieved: RETRIEVED_DATE,
    links: [{ label: 'HF Space', url: 'https://huggingface.co/spaces/Cynoder/halo-inkling-writeup' }],
    tryCmd: 'open https://huggingface.co/spaces/Cynoder/halo-inkling-writeup',
    fx: {
      mode: 'halo-cynoder',
      label: 'Halo 9.72× LoRA Kernel Stack (1× RTX PRO 6000)',
      badge: '9.72× LoRA · 16K/32K fit',
      bitNote:
        '9.72× geometric mean LoRA training speedup across 7 shapes on 1× RTX PRO 6000 while unlocking 16K & 32K sequences',
    },
  },
  {
    slug: 'inkling-halo-ihansel',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@ihansel',
    creatorName: 'ihansel',
    title: 'Halo B300 LoRA SFT (4.22× · 13,501 tok/s)',
    trick: '48-visit dedup + bias-edge attn split + FP8 frozen experts',
    deltaPill: '3,200 → 13,501 tok/s (4.22× B300) · −40.8 GiB at 49K',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'B300 LoRA Speedup',
      value: 4.2187,
      unit: '×',
      baseline: '3,200 tok/s stock Halo on 1× NVIDIA B300',
    },
    metrics: [
      {
        k: 'Geomean Throughput (11 shapes)',
        v: '4.2187× (3,200 → 13,501 tok/s)',
        sub: '1× NVIDIA B300 · UltraChat steps 6–25, seed 42, 3 repeats/side',
        pct: 95,
      },
      {
        k: 'Peak Short-Seq Speedup',
        v: '5.856× at 1K×1 (1,158 → 6,781 tok/s)',
        sub: '4.379× at 16K×1 · 4.320× at 32K×1 · 3.64×–5.86× across all 11 workloads',
        pct: 94,
      },
      {
        k: '49K Batch Memory Savings',
        v: '−40.0 to −40.8 GiB',
        sub: 'All three 49,152-token batches saved memory at 3.72× geomean',
        pct: 90,
      },
      {
        k: 'Max Mean Loss Shift',
        v: '0.296% (limit 0.50%)',
        sub: 'All 11 workloads passed reference loss checks',
        pct: 96,
      },
    ],
    provenance: 'self-reported',
    harness:
      'White Circle Halo Competition opt-inkling · 1× NVIDIA B300 · 11 distinct seq×batch shapes × 3 repeats (steps 6–25, seed 42)',
    retrieved: RETRIEVED_DATE,
    links: [{ label: 'HF Space', url: 'https://huggingface.co/spaces/ihansel/halo-opt-inkling' }],
    tryCmd: 'open https://huggingface.co/spaces/ihansel/halo-opt-inkling',
    fx: {
      mode: 'halo-ihansel',
      label: 'Halo B300 FP8 Frozen Experts + Bias Split (4.22×)',
      badge: '4.22× B300 · 13,501 tok/s',
      bitNote:
        'Eliminates repeated work across 48 layer calls, splits attention at the learned-bias boundary, and stores frozen MoE experts in FP8',
    },
  },
  {
    slug: 'inkling-hermes-adapted',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'lora',
    creator: '@harness-hub',
    creatorName: 'harness-hub',
    title: 'Hermes-Adapted AsyncGRPO LoRA (+12.0 pp SWE-Pro)',
    trick: 'TRL AsyncGRPO LoRA tuned for Hermes Agent tool loops',
    deltaPill: '72.0% → 84.0% SWE-Pro pass@3 · −37% tokens · −25% calls',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'SWE-bench Pro pass@3',
      value: 84.0,
      unit: '%',
      baseline: '72.0% stock Inkling-2-Mini under Hermes Agent',
    },
    metrics: [
      {
        k: 'SWE-bench Pro (hard 51, 2h)',
        v: '84.0% pass@3 (+12.0 ± 10.7 pp)',
        sub: 'avg@3 59.5% → 64.1% · solve time 42 → 31 min (−27%)',
        pct: 84,
      },
      {
        k: 'Output Token Efficiency',
        v: '−37% SWE-Pro · −40% TB-2.1',
        sub: '25% fewer tool calls on SWE-bench Pro · 22% fewer on Terminal-Bench 2.1',
        pct: 92,
      },
      {
        k: 'Terminal-Bench 2.1 (1h)',
        v: '73.3% pass@3 (base 69.8%)',
        sub: 'avg@3 60.9% unchanged; solve time drops 19 → 16 min (−18%)',
        pct: 73,
      },
    ],
    provenance: 'self-reported',
    harness:
      'harness-hub HF card (Apache 2.0 PEFT LoRA trained with TRL AsyncGRPO inside Hermes Agent at default high reasoning effort)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/harness-hub/Inkling-2-Mini-hermes-adapted' },
      {
        label: 'Recipe',
        url: 'https://trl-lib-trl-recipes.static.hf.space/recipes/harness-adapters/Inkling-2-Mini/index.html',
      },
      { label: 'Dataset', url: 'https://huggingface.co/datasets/harness-hub/UltraTerminal' },
    ],
    tryCmd: 'huggingface-cli download harness-hub/Inkling-2-Mini-hermes-adapted',
    fx: {
      mode: 'hermes-lora',
      label: 'Hermes-Adapted AsyncGRPO LoRA (+12.0 pp SWE-Pro)',
      badge: '84.0% SWE-Pro · −37% tok',
      bitNote:
        'Apache 2.0 PEFT LoRA riding on frozen Inkling-2-Mini weights, cutting output tokens 37% and tool calls 25% under Hermes Agent',
    },
  },
  {
    slug: 'inkling-harmonic-84',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@rapid-mlx',
    creatorName: 'rapid-mlx & @Tonykip',
    title: 'Period-3 Harmonic Depth Scaling (48 → 84 Layers)',
    trick: '4.04 MB Orbit-2 sidecar cycling Period-3 attractor K=3→6',
    deltaPill: '48 → 84 effective layers · 4.04 MB sidecar · 74.2 tok/s MLX',
    minGb: 15.7,
    diskGb: 15.7,
    primaryMetric: {
      name: 'Harmonic Effective Depth',
      value: 84,
      unit: ' layers',
      baseline: '48 effective layers (K=3 fixed core passes)',
    },
    metrics: [
      {
        k: 'Test-Time Latent Depth',
        v: '48 → 84 layers (K=3 → K=6)',
        sub: '4.04 MB zero-drift Orbit-2 sidecar; reuses stock Inkling-2-Mini weights',
        pct: 95,
      },
      {
        k: 'Period-3 Attractor Proof (@Tonykip)',
        v: '10/10 cycles (p < 0.001)',
        sub: 'Cosine distance drops 3.1× at Δ=3 (98.75% of tokens); 0.1077% gate-only unlock',
        pct: 99,
      },
      {
        k: 'Apple Silicon 4-bit MLX',
        v: '15.7 GB UMA · 74.2 tok/s',
        sub: 'Turnkey rapid-mlx checkpoint + out-of-tree SGLang / vLLM / Transformers plugins',
        pct: 88,
      },
    ],
    provenance: 'self-reported',
    harness:
      'rapid-mlx/Adaptive-Harmonic-Inkling-2-Mini + Tonykip/inkling-2-mini-base-varloop-gate-adapter (80 held-out prompts, 240 trajectories, Apache 2.0)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF (Sidecar)', url: 'https://huggingface.co/rapid-mlx/Adaptive-Harmonic-Inkling-2-Mini' },
      {
        label: 'HF (4-bit MLX)',
        url: 'https://huggingface.co/rapid-mlx/Adaptive-Harmonic-Inkling-2-Mini-4bit-MLX',
      },
      {
        label: 'HF (@Tonykip)',
        url: 'https://huggingface.co/Tonykip/inkling-2-mini-base-varloop-gate-adapter',
      },
    ],
    tryCmd: 'huggingface-cli download rapid-mlx/Adaptive-Harmonic-Inkling-2-Mini',
    fx: {
      mode: 'harmonic-orbit',
      label: 'Period-3 Harmonic Limit-Cycle (K=3 → K=6 · 84 Visits)',
      badge: '48 → 84 layers · 4.04 MB',
      bitNote:
        'Unlocks Orbit-2 harmonic cycling (K=6 passes through the 12-layer looped core = 84 effective layers) via a 4.04 MB zero-drift sidecar',
    },
  },
  {
    slug: 'inkling-loop-surgery',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@NatanFreeman',
    creatorName: 'Natan Freeman',
    title: 'Surgical Reasoning-Loop Patch (Heads 12–17 · L17 & L23)',
    trick: '22.2 MB offset to 10 weight slices in layers 17 & 23',
    deltaPill: '78.9% → 20.9% loop rate · 0.031 nats/tok clean drift',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'Loop Rate Reduction',
      value: 58.0,
      unit: ' pp cut',
      baseline: '78.9% held-out reasoning-loop rate on stock Inkling-2-Mini',
    },
    metrics: [
      {
        k: 'Held-Out Loop Rate (8 contexts)',
        v: '78.9% → 20.9% (−58.0 pp)',
        sub: 'loops2 surgical patch; eliminates runaway phrase repetition loops',
        pct: 94,
      },
      {
        k: 'Anatomical Localization',
        v: 'Heads 12–17 · Layers 17 & 23',
        sub: '22.2 MB targeted offset across exactly 10 attention weight slices',
        pct: 98,
      },
      {
        k: 'Clean Agent Text Drift',
        v: '0.031 nats / token',
        sub: 'Near-zero perturbation outside pathological repetition states',
        pct: 97,
      },
    ],
    provenance: 'self-reported',
    harness:
      'NatanFreeman/inkling-2-mini-loops technical report (loops2 patch, 8 held-out loop contexts + clean agent text KL audit, Docker vLLM stack)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'GitHub', url: 'https://github.com/NatanFreeman/inkling-2-mini-loops' },
      { label: 'Docker', url: 'https://hub.docker.com/r/natanfreeman/inkling-2-mini-vllm' },
    ],
    tryCmd: 'docker pull natanfreeman/inkling-2-mini-vllm:a24a5cf80a7e954a-loops2',
    fx: {
      mode: 'loop-surgery',
      label: 'Surgical Loop Patch · Attention Heads 12–17 (L17 & L23)',
      badge: '78.9% → 20.9% loops · 22.2 MB',
      bitNote:
        'Spotlights the exact two physical blocks (Block 17 & Block 23, attention heads 12–17) where 10 surgical weight offsets stop runaway repetition',
    },
  },
  {
    slug: 'inkling-selfspec',
    modelId: 'inkling',
    taskClass: 'edge',
    kind: 'finetune',
    creator: '@tarat122',
    creatorName: 'Tarun Tomar',
    title: 'Exact Self-Speculation + 6.3M Halo KV Bridge (2.26×)',
    trick: 'Loop 1 drafts for Loops 2–3 + 6.3M KV Bridge (no drafter)',
    deltaPill: '1.92× lossless (435 items) · 2.00×–2.26× w/ 6.3M KV Bridge',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'Self-Speculative Speedup',
      value: 2.26,
      unit: '×',
      baseline: '1.00× stock 3-loop Inkling-2-Mini (zero external draft model)',
    },
    metrics: [
      {
        k: 'Part 1: Lossless Loop-1 Draft',
        v: '1.92×–1.96× (249/300 exact)',
        sub: '435 paired questions · Loop 1 drafts, all 3 loops verify · zero external drafter',
        pct: 92,
      },
      {
        k: 'Part 2: 6.3M KV Bridge v2',
        v: '2.00× at stock accuracy (46/50)',
        sub: 'Confident tokens skip Loops 2–3 while KV Bridge fills attention cache (fixes 92%→22% naive drop)',
        pct: 95,
      },
      {
        k: 'Peak Speedup (Bridge v1)',
        v: '2.26× (45/50 accuracy)',
        sub: 'Recovers 89% of naive loop-skip accuracy collapse with 6.3M bridge params',
        pct: 96,
      },
    ],
    provenance: 'self-reported',
    harness:
      'TarunTomar122/inkling-selfspec (2 Halo distillation trainers · 435 paired items & 300-item sealed test + interactive HF Space)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF Space', url: 'https://huggingface.co/spaces/tarat122/inkling-selfspec' },
      { label: 'GitHub', url: 'https://github.com/TarunTomar122/inkling-selfspec' },
    ],
    tryCmd: 'git clone https://github.com/TarunTomar122/inkling-selfspec',
    fx: {
      mode: 'selfspec-bridge',
      label: 'Loop-1 Self-Speculation + 6.3M KV Bridge (1.92×–2.26×)',
      badge: '1.92× lossless · 2.26× bridge',
      bitNote:
        'Loop 1 drafts tokens internally while Loops 2–3 verify; a 6.3M-parameter KV Bridge repairs skipped-pass caches for up to 2.26× speedup',
    },
  },
  {
    slug: 'inkling-dlsa',
    modelId: 'inkling',
    taskClass: 'edge',
    kind: 'finetune',
    creator: '@injaneity',
    creatorName: 'injaneity',
    title: 'D-LSA Sparse Global Attention Router (4.21 MB)',
    trick: '4.21 MB frozen sparse router across 8 global attn passes',
    deltaPill: '4.21 MB (0.008% params) · 3.1 min distill · beats dense 4/4',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: '1M-Context Attention Speedup',
      value: 12.0,
      unit: '×',
      baseline: 'Dense global attention across Inkling’s 8 logical global passes',
    },
    metrics: [
      {
        k: 'Drop-In Router Footprint',
        v: '4.21 MB (2.11M params · 0.008%)',
        sub: 'Apache 2.0 router.safetensors · 100% frozen Inkling-2-Mini base weights',
        pct: 99,
      },
      {
        k: 'Self-Supervised Distillation',
        v: '3.1 min on 36 unlabeled docs',
        sub: 'FineWeb-Edu unlabeled distillation · BF16 Triton local + far-field sparse kernels',
        pct: 96,
      },
      {
        k: 'Quality & Long-Ctx Scaling',
        v: 'Beats dense 4/4 · 12× at 1M ctx',
        sub: 'Replaces all 8 logical global attention visits (physical blocks 6, 12, 18, 24)',
        pct: 94,
      },
    ],
    provenance: 'self-reported',
    harness:
      'injaneity/inkling-dlsa (BF16 Triton sparse router on 8 logical global attention passes; frozen base weights; Apache 2.0)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'GitHub', url: 'https://github.com/injaneity/inkling-dlsa' },
      { label: 'HF', url: 'https://huggingface.co/injaneity/Inkling-2-Mini-D-LSA' },
    ],
    tryCmd: 'pip install git+https://github.com/injaneity/inkling-dlsa.git',
    fx: {
      mode: 'dlsa-sparse',
      label: 'D-LSA 4.21 MB Sparse Router (8 Global Visits)',
      badge: '4.21 MB · 12× @ 1M ctx',
      bitNote:
        'Replaces Inkling’s 8 logical global attention passes (physical blocks 6, 12, 18, 24) with BF16 Triton local + sparse far-field attention',
    },
  },
  {
    slug: 'inkling-unsloth-gguf',
    modelId: 'inkling',
    taskClass: 'edge',
    kind: 'quant',
    creator: '@unslothai',
    creatorName: 'Unsloth',
    title: 'Inkling-2-Mini Dynamic GGUF',
    trick: 'Dynamic per-layer llama.cpp quant suite (8.12M HF downloads)',
    deltaPill: '8.12M downloads · 2,301 likes · llama.cpp ready',
    minGb: 9.8,
    diskGb: 10.5,
    primaryMetric: {
      name: 'Community Adoption',
      value: 8.12,
      unit: 'M dl',
      baseline: 'HF downloads (Dec 2026)',
    },
    provenance: 'self-reported',
    harness: 'Hugging Face Hub download & like metadata',
    retrieved: RETRIEVED_DATE,
    links: [{ label: 'HF', url: 'https://huggingface.co/unsloth/Inkling-2-Mini-GGUF' }],
    tryCmd: 'llama-cli -hf unsloth/Inkling-2-Mini-GGUF:UD-Q2_K_XL --jinja',
    fx: {
      mode: 'glow',
      label: 'Unsloth Dynamic GGUF Quantization',
      badge: '8.12M dl · GGUF',
      bitNote: 'Dynamic bit allocation across sensitive attention & norm layers',
    },
  },

  // ── VOLTRON-1.3-MINI / LIQUID LFM3 ──
  {
    slug: 'voltron-shared-lora-c2c',
    modelId: 'voltron',
    taskClass: 'reasoning',
    kind: 'lora',
    creator: '@kvnloo',
    creatorName: 'Kevin Rajan (kvnloo)',
    title: 'Shared-Backbone LoRA + Audio C2C + Spot TPU',
    trick: '96 MB LoRA cartridges + 6-layer Audio C2C on one 1.50 GB base',
    deltaPill: '1.50 GB Q4+Q3w2 · 83.4% MATH-500 · 317.7 tok/s M5',
    minGb: 1.5,
    diskGb: 1.5,
    primaryMetric: { name: 'MATH-500 Closure', value: 83.4, unit: '%', baseline: '39.8% raw before closure' },
    provenance: 'kvnloo-reproduced',
    harness: '10,209-item Spot TPU v6e-4 eval ($2.76) + Apple Silicon M5 MLX single-stream (317.7 tok/s)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'GitHub', url: 'https://github.com/kvnloo/lfm3-mlx' },
      { label: 'Atlas', url: 'https://github.com/kvnloo/neural-atlas' },
    ],
    tryCmd: 'git clone https://github.com/kvnloo/lfm3-mlx',
    fx: {
      mode: 'voltron-lora',
      cartridge: 1,
      showAudio: true,
      label: 'Stoa 96 MB LoRA ΔW + 6-Layer Audio C2C KV',
      badge: '1.50 GB · 317.7 tok/s M5',
      bitNote: 'Low-rank ΔW sheets float above stationary 1.50 GB Q4+Q3w2 backbone',
    },
  },
  {
    slug: 'liquid-lfm3-1.7b-edge',
    modelId: 'voltron',
    taskClass: 'edge',
    kind: 'finetune',
    creator: '@LiquidAI_',
    creatorName: 'Liquid AI',
    title: 'LFM3-1.7B & LFM3-Omni-2B Edge Lineage',
    trick: '1 GB 4-bit phone/laptop hybrid ShortConv + GQA family',
    deltaPill: '~1.0 GB 4-bit MLX · 1,452 likes · 256K context',
    minGb: 1.0,
    diskGb: 1.05,
    primaryMetric: {
      name: '4-Bit Edge RAM',
      value: 1.0,
      unit: 'GB',
      baseline: 'LiquidAI/LFM3-1.7B-MLX-4bit',
    },
    provenance: 'self-reported',
    harness: 'LiquidAI HF model card (156k downloads, 1,452 likes)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF 1.7B', url: 'https://huggingface.co/LiquidAI/LFM3-1.7B' },
      { label: 'MLX 4-bit', url: 'https://huggingface.co/LiquidAI/LFM3-1.7B-MLX-4bit' },
      { label: 'Omni 2B', url: 'https://huggingface.co/LiquidAI/LFM3-Omni-2B' },
    ],
    tryCmd: 'mlx_lm.generate --model LiquidAI/LFM3-1.7B-MLX-4bit --prompt "Explain ShortConv."',
    fx: {
      mode: 'glow',
      label: 'LFM3-1.7B Edge Lineage (~1 GB 4-bit)',
      badge: '~1.0 GB MLX · 1.7B',
      bitNote: 'Same ShortConv + Sliding/Full GQA lineage powering Voltron-1.3-mini',
    },
  },

  // ── HOBBYLM · FUEL LABS ──
  {
    slug: 'hobbylm-embed-moe',
    modelId: 'hobbylm-embed',
    taskClass: 'specialists',
    kind: 'finetune',
    creator: 'Fuel Labs',
    creatorName: 'Fuel Labs (harims95)',
    title: 'Dropless Sigmoid MoE Embedder (36M Active)',
    trick: 'Top-8 of 32 SwiGLU experts with aux-loss-free sigmoid routing',
    deltaPill: '84 MB Q4 · 36M active → 62.33 MTEB(eng, v2)',
    minGb: 0.084,
    diskGb: 0.084,
    primaryMetric: { name: 'MTEB(eng, v2)', value: 62.33, unit: '', baseline: '41 English tasks mean' },
    provenance: 'kvnloo-reproduced',
    harness: 'MTEB(eng, v2) 41-task suite (512-d L2 mean pool)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/harims95/hobbylm-embed-140m' },
      { label: 'Upstream', url: 'https://github.com/fuellabs-ai/hobbylm-embed-140m' },
      { label: 'Fork', url: 'https://github.com/kvnloo/hobbylm-embed-140m' },
    ],
    tryCmd: 'git clone https://github.com/kvnloo/hobbylm-embed-140m',
    fx: {
      mode: 'glow',
      label: '36M Active / 140M Sparse MoE Embedder',
      badge: '84 MB · 62.33 MTEB',
      bitNote: '1 dense entry layer + 11 top-8/32 bidirectional MoE layers',
    },
  },
  {
    slug: 'hobbylm-1b-computer-use',
    modelId: 'hobbylm-1b',
    taskClass: 'specialists',
    kind: 'finetune',
    creator: 'HobbyLM',
    creatorName: 'HobbyLM / Fuel Labs',
    title: 'HobbyLM-1B-Computer-Use',
    trick: 'Compact 1B computer-use specialist hitting 1,860 tok/s prefill',
    deltaPill: '0.72 GB · 1,860 tok/s prefill · 47 tok/s decode',
    minGb: 0.72,
    diskGb: 0.72,
    primaryMetric: { name: 'CUA Stage-0.5', value: 71.0, unit: '%', baseline: 'vs 29.0% Qwen2.5-0.5B' },
    provenance: 'self-reported',
    harness: 'HobbyLM HF card throughput + kvnloo 31-task Stage-0.5 grounding ablation (22/31 vs 9/31)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF CUA', url: 'https://huggingface.co/Hobbylm/hobbylm-1B-computer-use' },
      { label: 'HF Base', url: 'https://huggingface.co/harims95/hobbylm-1b' },
    ],
    tryCmd: 'huggingface-cli download Hobbylm/hobbylm-1B-computer-use',
    fx: {
      mode: 'glow',
      label: 'HobbyLM-1B Computer-Use Specialist',
      badge: '0.72 GB · 47 tok/s',
      bitNote: 'Sparse 1B causal decoder tuned for grounded computer-use decisions',
    },
  },

  // ── CUA-S1 ──
  {
    slug: 'cua-s1-forms-2mb',
    modelId: 'cua-s1',
    taskClass: 'specialists',
    kind: 'finetune',
    creator: 'cua-ai',
    creatorName: 'CUA (trycua)',
    title: 'CUA-S1-Forms & Nano (2.8 MB Byte Scorer)',
    trick: 'Zero token loop — raw UTF-8 a11y bytes scored in 1 forward pass',
    deltaPill: '2.8 MB (706K params) · 1-pass closed-option GUI',
    minGb: 0.003,
    diskGb: 0.003,
    primaryMetric: { name: 'Forward Passes', value: 1, unit: 'pass', baseline: 'vs N-token JSON decode' },
    provenance: 'self-reported',
    harness: 'cua-ai HF card (2L × 4H d=128 raw UTF-8 Option-Attention)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF Forms', url: 'https://huggingface.co/cua-ai/cua-s1-forms' },
      { label: 'HF 4B LoRA', url: 'https://huggingface.co/cua-ai/cua-s1-4b-0.2' },
      { label: 'GitHub', url: 'https://github.com/kvnloo/cua' },
    ],
    tryCmd: 'git clone https://github.com/kvnloo/cua',
    fx: {
      mode: 'glow',
      label: '2.8 MB Single-Pass Option-Attention',
      badge: '2.8 MB · 1 forward pass',
      bitNote: 'Reads up to 224 raw UTF-8 DOM bytes with zero subword tokenizer',
    },
  },

  // ── ZYPHRA ZAYA1-8B ──
  {
    slug: 'zyphra-zaya1-cca',
    modelId: 'zaya',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@ZyphraAI',
    creatorName: 'Zyphra',
    title: 'ZAYA1-8B CCA MoE (760M Active)',
    trick: 'Convolutional latent attention + 3L non-linear MoE activating 9.2%',
    deltaPill: '760M active / 8.3B · 89.1% AIME’26 · 71.0% GPQA-D',
    minGb: 5.2,
    diskGb: 5.2,
    primaryMetric: { name: "AIME'26", value: 89.1, unit: '%', baseline: 'Zyphra harness (vs 77.5% / 84.5%)' },
    metrics: [
      { k: "AIME'26 (Zyphra harness)", v: '89.1%', sub: '760M active / 8.3B CCA MoE', pct: 89 },
      { k: "HMMT Feb'26 / IMO-Answer", v: '71.6% / 59.3%', sub: 'Competition math reasoning', pct: 72 },
      { k: 'LiveCodeBench-v6', v: '65.8%', sub: 'Competitive coding suite', pct: 66 },
      { k: 'GPQA-Diamond / MMLU-Pro', v: '71.0% / 74.2%', sub: 'Graduate STEM & general reasoning', pct: 74 },
    ],
    provenance: 'self-reported',
    harness:
      "Zyphra evaluation harness (AIME'26, HMMT'26, IMO-AnswerBench, LCB-v6, GPQA-D, MMLU-Pro, IFEval)",
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF 8B', url: 'https://huggingface.co/Zyphra/ZAYA1-8B' },
      { label: 'Diffusion', url: 'https://huggingface.co/Zyphra/ZAYA1.5-8B-Diffusion' },
    ],
    tryCmd: 'huggingface-cli download Zyphra/ZAYA1-8B',
    fx: {
      mode: 'glow',
      label: 'CCA Latent Space · 760M Active / 8.3B',
      badge: '760M act · 89.1% AIME26',
      bitNote: 'Compressed Convolutional Attention slashes KV cache across 40 layers',
    },
  },

  // ── QWEN FAMILY ──
  {
    slug: 'qwen25-coder-0.5b',
    modelId: 'qwen-0.5b',
    taskClass: 'edge',
    kind: 'finetune',
    creator: '@Alibaba_Qwen',
    creatorName: 'Qwen Team',
    title: 'Qwen2.5-Coder-0.5B-Instruct',
    trick: 'Sub-400 MB code-specialized dense 24-layer GQA transformer',
    deltaPill: '380 MB Q4 · 596k HF downloads · instant CPU',
    minGb: 0.38,
    diskGb: 0.38,
    primaryMetric: { name: 'Quantized RAM', value: 0.38, unit: 'GB', baseline: '494M params Q4' },
    provenance: 'self-reported',
    harness: 'Hugging Face Hub metadata (596k downloads, 92 likes)',
    retrieved: RETRIEVED_DATE,
    links: [{ label: 'HF', url: 'https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct' }],
    tryCmd: 'ollama run qwen2.5-coder:0.5b',
    fx: {
      mode: 'glow',
      label: 'Qwen2.5-Coder-0.5B (380 MB Q4)',
      badge: '380 MB · Code 0.5B',
      bitNote: '24 uniform 14Q/2KV GQA layers with tied embeddings',
    },
  },
  {
    slug: 'qwen35-3d-coder',
    modelId: 'qwen3.5-4b',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@ccore',
    creatorName: 'ccore',
    title: 'Qwen3.5-4B-3D-Coder',
    trick: 'Community 3D/spatial code specialist finetune on 4B dense base',
    deltaPill: '2.73 GB Q4 · 1,069 HF likes · 586k downloads',
    minGb: 2.73,
    diskGb: 2.73,
    primaryMetric: {
      name: 'Base MMLU-Pro',
      value: 80.8,
      unit: '%',
      baseline: 'Qwen/Qwen3.5-4B official card',
    },
    provenance: 'self-reported',
    harness: 'HF community card (ccore/Qwen3.5-4B-3D-Coder) + Qwen3.5-4B MMLU-Pro 80.8 / MMLU-Redux 91.0',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF 3D-Coder', url: 'https://huggingface.co/ccore/Qwen3.5-4B-3D-Coder' },
      { label: 'Unsloth GGUF', url: 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF' },
      { label: 'CUA-S1 LoRA', url: 'https://huggingface.co/cua-ai/cua-s1-4b-0.2' },
    ],
    tryCmd: 'huggingface-cli download ccore/Qwen3.5-4B-3D-Coder',
    fx: {
      mode: 'glow',
      label: 'ccore 3D-Coder Community Finetune',
      badge: '1,069 likes · 2.73 GB',
      bitNote: 'Community finetune riding the 36L Qwen3.5-4B backbone (schematic glow)',
    },
  },
  {
    slug: 'qwen38-dspark-unsloth',
    modelId: 'qwen3.8-27b',
    taskClass: 'reasoning',
    kind: 'quant',
    creator: '@unslothai & @kvnloo',
    creatorName: 'Unsloth + kvnloo mlx-dspark',
    title: 'Qwen3.8-27B Dynamic GGUF + Lossless 4× DSpark',
    trick: '9.4M-dl dynamic GGUF & parallel MLX speculative verifier (up to 4×)',
    deltaPill: '~16 GB 4-bit · up to 4.0× lossless MLX · 9.4M GGUF dl',
    minGb: 16.0,
    diskGb: 16.0,
    primaryMetric: {
      name: 'Coding / MLX Boost',
      value: 78.2,
      unit: '%',
      baseline: 'Qwen3.8-27B card · 6,228 Unsloth likes',
    },
    provenance: 'kvnloo-reproduced',
    harness: 'Qwen3.8-27B official card + Unsloth GGUF (9.4M dl) + kvnloo/mlx-dspark lossless parity',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'Unsloth GGUF', url: 'https://huggingface.co/unsloth/Qwen3.8-27B-GGUF' },
      { label: 'mlx-dspark', url: 'https://github.com/kvnloo/mlx-dspark' },
      { label: 'HF Base', url: 'https://huggingface.co/Qwen/Qwen3.8-27B' },
    ],
    tryCmd: 'git clone https://github.com/kvnloo/mlx-dspark',
    fx: {
      mode: 'glow',
      label: 'Lossless DSpark Speculative Verifier (up to 4×)',
      badge: '~16 GB · up to 4× MLX',
      bitNote: 'Parallel draft bursts verified in 1 pass with exact distribution parity',
    },
  },
  {
    slug: 'qwen4-lookatmyquant',
    modelId: 'qwen4',
    taskClass: 'reasoning',
    kind: 'quant',
    creator: '@shinboson',
    creatorName: 'Shin Megami Boson',
    title: 'Qwen4-35B-A3B LookAtMyQuant 3.5-bit (10.6 GB)',
    trick: '3.5-bit trellis compression shrinking 35B MoE to 10.6 GB',
    deltaPill: '32.15 GB → 10.6 GB · 87k downloads · 298 likes',
    minGb: 10.6,
    diskGb: 10.6,
    primaryMetric: { name: 'Resident RAM', value: 10.6, unit: 'GB', baseline: 'vs 32.15 GB 4-bit/mixed ref' },
    provenance: 'self-reported',
    harness: 'Hugging Face Hub metadata (87,206 downloads, 298 likes)',
    retrieved: RETRIEVED_DATE,
    links: [
      {
        label: 'HF',
        url: 'https://huggingface.co/shinmegamiboson/Qwen4-35B-A3B-LookAtMyQuant-3.5-10.6GB',
      },
      { label: 'GitHub', url: 'https://github.com/ShinMegamiBoson/lookatmyquant' },
    ],
    tryCmd: 'lamq generate shinmegamiboson/Qwen4-35B-A3B-LookAtMyQuant-3.5-10.6GB -p "The quick brown fox"',
    fx: {
      mode: 'trellis',
      label: '3.5-Bit Trellis Quant (10.6 GB)',
      badge: '10.6 GB · 35B MoE',
      bitNote: 'Compresses 256-expert Qwen4-35B-A3B to fit inside 16 GB unified memory',
    },
  },

  // ── META · MUSE-GLIMMER-30B (52L 39-Sliding RoPE + 13-Full NoPE · 32Q/2KV · 202k vocab) ──
  {
    slug: 'muse-glimmer-halo-bf16',
    modelId: 'muse-glimmer-30b',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@clasher11102',
    creatorName: 'BrightyBrainiac (Arshgill01)',
    title: 'Halo BF16 Muse Glimmer 30B (2.03× on 1× B200)',
    trick: 'Triton Philox LoRA dropout + 52L knapsack + fused norms/QK-RoPE',
    deltaPill: '3,781 → 7,689 tok/s (2.034× BF16) · 550 → 155 ms (1k×1)',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'BF16 LoRA Speedup',
      value: 2.034,
      unit: '×',
      baseline: '3,781 tok/s Halo baseline (1× B200, 11 points)',
    },
    metrics: [
      {
        k: 'Geomean Speedup (11 points)',
        v: '2.034× (3,781 → 7,689 tok/s)',
        sub: '1× NVIDIA B200 · 100% pure BF16 · 1.64×–3.54× across 3 repeats (~36 vs 73 B200-hrs/1B tok)',
        pct: 94,
      },
      {
        k: '1K × 1 Step Time (52L Live)',
        v: '550 → 155 ms (3.54×)',
        sub: '+6.8 GiB peak alloc keeping all 52 layers live (base left >110 GiB B200 HBM idle)',
        pct: 96,
      },
      {
        k: 'Dropout Wall & Knapsack Plan',
        v: '−168 KiB/tok/layer saved',
        sub: '7-round Triton Philox bwd mask regen + CUDA graph ≤8k + async pinned-RAM MLP offload',
        pct: 91,
      },
      {
        k: 'Correctness & Patch Surface',
        v: '7/7 Halo checks × 11 pts',
        sub: '2 new files + 4-line hook · compacted 202k head rows · commit cc19cf05',
        pct: 99,
      },
    ],
    provenance: 'self-reported',
    harness:
      'White Circle Halo Competition opt-meta (muse-glimmer-30b-sft-lora-1gpu, commit cc19cf05) · 1× NVIDIA B200 · 100% pure BF16 · 11 sweep points × 3 repeats (all 7 correctness checks passed)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF Space', url: 'https://huggingface.co/spaces/BrightyBrainiac/halo-opt-meta' },
      { label: 'X', url: 'https://x.com/clasher11102/status/2132374257170870278' },
      { label: 'GitHub', url: 'https://github.com/Arshgill01/halo/tree/opt-meta-submission' },
      { label: 'Explorer', url: 'https://halo-performance-atlas.lovable.app' },
    ],
    tryCmd: 'git clone -b opt-meta-submission https://github.com/Arshgill01/halo',
    fx: {
      mode: 'halo-meta',
      label: 'Halo BF16 52L Knapsack + Triton Philox (2.034× B200)',
      badge: '2.03× BF16 · 7,689 tok/s',
      bitNote:
        'Regenerates LoRA dropout masks in backward via 7-round Triton Philox (saving 168 KiB/tok/layer), fuses 4× (1+w) RMSNorms + QK-RoPE + sigmoid gate, compacts masked 202k head rows, and runs a dynamic 52-layer knapsack planner',
    },
  },

  // ── FISH AUDIO · REALTIME-1 MINI (36B / 3B active · 32L causal audio encoder + 40L DeltaNet-MoE) ──
  {
    slug: 'fish-realtime1-mini-pratikg',
    modelId: 'realtime1-mini',
    taskClass: 'voice',
    kind: 'quant',
    creator: '@pratikg',
    creatorName: 'Pratik Gandhi',
    title: 'MLX 4-bit & 8-bit Audio+MoE Port (M5 Pro)',
    trick: 'Custom MLX 32L causal audio encoder + Q4/Q8 36B-A3B shim',
    deltaPill: '67.4 GB BF16 → 22.1 GB peak (4-bit) · 153 ms TTFT · 105 tok/s',
    minGb: 22.1,
    diskGb: 19.5,
    primaryMetric: {
      name: 'Decode Speed',
      value: 105,
      unit: 'tok/s',
      baseline: '4-bit g64 MLX · 22.1 GB peak (8-bit: 65–67 tok/s @ 39.5 GB)',
    },
    metrics: [
      {
        k: 'TTFT (8.4 s / 3.5 s tool / 57.3 s)',
        v: '153 ms / 257 ms / 437 ms',
        sub: '4-bit · 8-bit: 198 / 329 / 516 ms',
        pct: 94,
      },
      {
        k: 'Decode Speed & Memory',
        v: '105–106 tok/s @ 22.1 GB',
        sub: '4-bit g64, 19.5 GB weights · 8-bit: 65–67 tok/s @ 39.5 GB',
        pct: 90,
      },
      {
        k: '57.3 s Gettysburg Clip',
        v: '2.5 s total (23× real-time)',
        sub: 'Word-for-word exact + valid tool call + spoken math',
        pct: 96,
      },
      {
        k: 'Turn Detector (ATD)',
        v: '126 ms / 320 ms chunk (RTF 0.39)',
        sub: 'Thinking-on reply starts at 1.32 s (4-bit)',
        pct: 88,
      },
    ],
    provenance: 'independent',
    harness:
      '@pratikg public M5 Pro Mac mini bench (HF dataset + code + CC BY 4.0 field notes) · MLX 4-bit g64 / 8-bit · 8.4 s, 3.5 s tool-call and 57.3 s Gettysburg clips · fishaudio/realtime1-mini-atd 320 ms chunks',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'X', url: 'https://x.com/pratikg/status/2132582191402263000' },
      { label: 'HF Model', url: 'https://huggingface.co/pratikgx/realtime1-mini-thinker-mlx-4bit' },
      {
        label: 'HF Dataset',
        url: 'https://huggingface.co/datasets/pratikgx/fish-realtime1-mini-m5-pro-mac-mini-bench',
      },
      {
        label: 'GitHub',
        url: 'https://github.com/pratikgx/local-ai-field-notes/blob/main/notes/2026-12-14-fish-audio-realtime1-mini.md',
      },
    ],
    tryCmd: 'huggingface-cli download pratikgx/realtime1-mini-thinker-mlx-4bit',
    fx: {
      mode: 'voice-duplex',
      label: '128-Mel Causal Audio Stream + ATD Turn Pulse',
      badge: '22.1 GB · 153 ms TTFT',
      bitNote:
        '16 kHz speech → 128-bin log-mel → 32L causal audio encoder (past-only ~20 s window) → 40L DeltaNet-MoE (256 experts top-8) with a 126 ms / 320 ms-chunk turn detector',
    },
    tiers: [
      {
        id: '4bit',
        shortLabel: '4-bit',
        label: '4-bit (19.5 GB weights / 22.1 GB peak)',
        gpuGb: 22.1,
        m5TokS: '105 tok/s',
        cudaTokS: '—',
        nvmeMbTok: '153 ms',
        speedLabel: 'M5 Pro',
        nvmeLabel: 'TTFT',
        macro: '22.1 GB peak',
        note: '4-bit g64 MLX on M5 Pro Mac mini — 105 tok/s decode, 153 ms TTFT',
      },
      {
        id: '8bit',
        shortLabel: '8-bit',
        label: '8-bit (36.8 GB weights / 39.5 GB peak)',
        gpuGb: 39.5,
        m5TokS: '66 tok/s',
        cudaTokS: '—',
        nvmeMbTok: '198 ms',
        speedLabel: 'M5 Pro',
        nvmeLabel: 'TTFT',
        macro: '39.5 GB peak',
        note: '8-bit MLX — 65–67 tok/s decode, 198 ms TTFT',
      },
      {
        id: 'bf16',
        shortLabel: 'BF16',
        label: 'BF16 (67.4 GB)',
        gpuGb: 67.4,
        m5TokS: '—',
        cudaTokS: '—',
        nvmeMbTok: '> 64 GB',
        speedLabel: 'M5 Pro',
        nvmeLabel: 'Mac mini',
        macro: '67.4 GB',
        note: 'BF16 reference — exceeds the 64 GB Mac mini',
      },
    ],
  },
])

export function breakthroughsForModel(modelId) {
  return COMMUNITY_BREAKTHROUGHS.filter(b => b.modelId === modelId)
}

export function breakthroughBySlug(slug) {
  if (!slug) return null
  const needle = String(slug).toLowerCase()
  return (
    COMMUNITY_BREAKTHROUGHS.find(b => b.slug.toLowerCase() === needle) ||
    COMMUNITY_BREAKTHROUGHS.find(b => b.slug.toLowerCase().includes(needle)) ||
    COMMUNITY_BREAKTHROUGHS.find(b => b.creator.replace(/^@/, '').toLowerCase() === needle) ||
    null
  )
}

export function commandForBreakthrough(bt, tierId = '0.6gb') {
  if (!bt?.tryCmd) return ''
  if (bt.slug !== 'inkling-lookatmyquant') return bt.tryCmd
  const t = bt.tiers?.find(x => x.id === tierId) || bt.tiers?.[0]
  const presetFlag = t && t.id !== '1.6gb' ? ` --memory-preset ${t.id}` : ''
  return `lamq generate shinmegamiboson/Inkling-2-Mini-LookAtMyQuant-0.6-8.7GB${presetFlag} --thinking --max-tokens 128 --stats -p "Compute 17 * 23 + 41 and give only the final integer."`
}

// Strict task-class-separated leaderboard rows (NEVER cross-comparing incompatible tasks or hardware!)
export const LEADERBOARD_ROWS = Object.freeze({
  reasoning: [
    {
      id: 'inkling-gsq-rco',
      modelId: 'inkling',
      breakthroughSlug: 'inkling-gsq-rco',
      name: 'Inkling-2-Mini · GSQ-RCO IQ3_S',
      creator: 'ISTA-DASLab',
      ramGb: 11.43,
      scoreNum: 87.86,
      scoreLabel: '87.9% 3-suite [AIME25/GPQA/LCB] · 11.43 GB',
      provenance: 'self-reported',
      harness:
        'ISTA-DASLab HF card (AIME25, GPQA-D, LCB v6; 99.2% of NVFP4/MXFP8 base; methods arXiv:2604.18556 & 2605.00649)',
    },
    {
      id: 'zaya-8b',
      modelId: 'zaya',
      breakthroughSlug: 'zyphra-zaya1-cca',
      name: 'ZAYA1-8B (760M active CCA)',
      creator: '@ZyphraAI',
      ramGb: 5.2,
      scoreNum: 89.1,
      scoreLabel: "89.1% AIME'26 · 71.0% GPQA-D · 65.8% LCB",
      provenance: 'self-reported',
      harness: 'Zyphra harness (8.3B total / 760M active; retrieved 2026-12-14)',
    },
    {
      id: 'voltron-math',
      modelId: 'voltron',
      breakthroughSlug: 'voltron-shared-lora-c2c',
      name: 'Voltron-1.3-mini (Closure Rescue)',
      creator: '@kvnloo',
      ramGb: 1.5,
      scoreNum: 83.4,
      scoreLabel: '83.4% MATH-500 · 1.50 GB Q4+Q3w2',
      provenance: 'kvnloo-reproduced',
      harness: '10,209-item Spot TPU v6e-4 eval ($2.76; 39.8% raw → 83.4% after closure)',
    },
    {
      id: 'qwen35-4b',
      modelId: 'qwen3.5-4b',
      breakthroughSlug: 'qwen35-3d-coder',
      name: 'Qwen3.5-4B (+ 3D-Coder)',
      creator: 'Qwen / @ccore',
      ramGb: 2.73,
      scoreNum: 80.8,
      scoreLabel: '80.8% MMLU-Pro · 91.0% MMLU-Redux',
      provenance: 'self-reported',
      harness: 'Qwen/Qwen3.5-4B HF card (dense 4.2B; 2.73 GB Q4_K_M)',
    },
    {
      id: 'inkling-lookatmyquant',
      modelId: 'inkling',
      breakthroughSlug: 'inkling-lookatmyquant',
      name: 'Inkling-2-Mini · LookAtMyQuant 0.5b+2b',
      creator: '@shinboson',
      ramGb: 0.62,
      scoreNum: 79.0,
      scoreLabel: '79.0% MATH-500 · 96.3% HumanEval · 0.62 GB!',
      provenance: 'self-reported',
      harness: '1,022 held-out items (72.91% macro-6 = 95.7% of 18.89 GB BF16 base; identical 0.62–8.53 GB)',
    },
    {
      id: 'qwen38-27b',
      modelId: 'qwen3.8-27b',
      breakthroughSlug: 'qwen38-dspark-unsloth',
      name: 'Qwen3.8-27B (+ mlx-dspark)',
      creator: 'Qwen / Unsloth',
      ramGb: 16.0,
      scoreNum: 78.2,
      scoreLabel: '78.2% Coding · ~16 GB 4-bit MLX',
      provenance: 'self-reported',
      harness: 'Qwen/Qwen3.8-27B HF card (27B dense; up to 4× lossless decode via mlx-dspark)',
    },
    // Closed-weight frontier references (never crowned: public API only, no local RAM footprint)
    {
      id: 'gpt-6.3-astra-api',
      modelId: 'gpt-6.3-astra',
      breakthroughSlug: '',
      modelHash: '#gpt-6.3-astra',
      name: 'GPT-6.3 Astra',
      creator: `OpenAI · ${CLOSED_WEIGHT_TAG}`,
      closedWeight: true,
      ramGb: 950,
      ramLabel: 'EST. ~950 GB',
      scoreNum: 71.74,
      scoreLabel: '71.74% Vals Index (#1) · 89.6% Code Migration · 78.9% TB-Science',
      provenance: 'public-api',
      harness:
        'Public Vals Index 71.74% (#1), Terminal-Bench 4.1 67.3%, Vals Code Migration v1.1 89.6%, Terminal-Bench-Science 0.1 78.9% · $8.00 / $40.00 per 1M (in/out) · scale is an estimated envelope, not a disclosed size',
    },
    {
      id: 'claude-opus-5.5-api',
      modelId: 'claude-opus-5.5',
      breakthroughSlug: '',
      modelHash: '#claude-opus-5.5',
      name: 'Claude Opus 5.5',
      creator: `Anthropic · ${CLOSED_WEIGHT_TAG}`,
      closedWeight: true,
      ramGb: 720,
      ramLabel: 'EST. ~720 GB',
      scoreNum: null,
      scoreLabel: '$4.00 / $20.00 per 1M (in/out) · unranked: no shared public suite here',
      provenance: 'public-api',
      harness:
        'Public API pricing only ($4.00 in · $0.20 cached · $20.00 out per 1M; Fast Mode $8/$40) · scale is an estimated envelope, not a disclosed size',
    },
    {
      id: 'gemini-4-neon-api',
      modelId: 'gemini-4-neon',
      breakthroughSlug: '',
      modelHash: '#gemini-4-neon',
      name: 'Gemini 4 Neon',
      creator: `Google DeepMind · ${CLOSED_WEIGHT_TAG}`,
      closedWeight: true,
      ramGb: 1200,
      ramLabel: 'EST. ~1.2 TB',
      scoreNum: null,
      scoreLabel: '$3.00 / $15.00 per 1M (in/out) · unranked: no shared public suite here',
      provenance: 'public-api',
      harness:
        'Public API pricing only ($3.00 in · $0.15 cached · $15.00 out per 1M; Gemini 4 Hydrogen $1.50/$7.50) · scale is an estimated envelope, not a disclosed size',
    },
  ],
  edge: [
    {
      id: 'voltron-m5',
      modelId: 'voltron',
      breakthroughSlug: 'voltron-shared-lora-c2c',
      name: 'Voltron-1.3-mini (Q4+Q3w2)',
      creator: '@kvnloo',
      ramGb: 1.5,
      scoreNum: 317.7,
      scoreLabel: '317.7 tok/s [M5 MLX] · 1.50 GB (216k TPU peak)',
      provenance: 'kvnloo-reproduced',
      harness: 'Single-stream Apple Silicon M5 MLX (317.7 tok/s); TPU v6e-4 B=2048 engine peak is separate',
    },
    {
      id: 'inkling-lamq-all',
      modelId: 'inkling',
      breakthroughSlug: 'inkling-lookatmyquant',
      name: 'Inkling-2-Mini · LookAtMyQuant',
      creator: '@shinboson',
      ramGb: 0.62,
      scoreNum: 55.0,
      scoreLabel: '11.0 (0.62 GB) → 55.0 tok/s (8.33 GB) [M5 Max]',
      provenance: 'self-reported',
      harness: 'Apple Silicon M5 Max MLX; NVIDIA CUDA 20.5–40.8 A10G / 28.4–67.2 H100',
    },
    {
      id: 'hobbylm-1b-cua',
      modelId: 'hobbylm-1b',
      breakthroughSlug: 'hobbylm-1b-computer-use',
      name: 'HobbyLM-1B-Computer-Use',
      creator: 'HobbyLM',
      ramGb: 0.72,
      scoreNum: 47.0,
      scoreLabel: '47 tok/s decode · 1,860 prefill · 0.72 GB',
      provenance: 'self-reported',
      harness: 'Hobbylm/hobbylm-1B-computer-use HF card',
    },
    {
      id: 'liquid-lfm3-edge',
      modelId: 'voltron',
      breakthroughSlug: 'liquid-lfm3-1.7b-edge',
      name: 'LFM3-1.7B (MLX 4-bit)',
      creator: '@LiquidAI_',
      ramGb: 1.0,
      scoreNum: null,
      scoreLabel: '~1.0 GB 4-bit · 256K context (unranked: no tok/s)',
      provenance: 'self-reported',
      harness: 'LiquidAI/LFM3-1.7B HF card (156k downloads, 1,452 likes; excluded from tok/s crown)',
    },
    {
      id: 'qwen4-lamq',
      modelId: 'qwen4',
      breakthroughSlug: 'qwen4-lookatmyquant',
      name: 'Qwen4-35B-A3B · LookAtMyQuant',
      creator: '@shinboson',
      ramGb: 10.6,
      scoreNum: null,
      scoreLabel: '10.6 GB (3.5-bit trellis · unranked: no tok/s)',
      provenance: 'self-reported',
      harness:
        'shinmegamiboson/Qwen4-35B-A3B-LookAtMyQuant-3.5-10.6GB (87k HF downloads; excluded from tok/s crown)',
    },
    // Closed-weight frontier cost references (hosted only — never raced against local tok/s)
    {
      id: 'gemini-4-neon-cost',
      modelId: 'gemini-4-neon',
      breakthroughSlug: '',
      modelHash: '#gemini-4-neon',
      name: 'Gemini 4 Neon (hosted)',
      creator: `Google DeepMind · ${CLOSED_WEIGHT_TAG}`,
      closedWeight: true,
      ramGb: 1200,
      ramLabel: 'EST. ~1.2 TB',
      scoreNum: null,
      scoreLabel: '$15.00 / 1M out · Hydrogen $7.50 (unranked: hosted, no local tok/s)',
      provenance: 'public-api',
      harness: 'Public API pricing ($3.00 in · $0.15 cached · $15.00 out per 1M) · excluded from tok/s crown',
    },
    {
      id: 'claude-opus-5.5-cost',
      modelId: 'claude-opus-5.5',
      breakthroughSlug: '',
      modelHash: '#claude-opus-5.5',
      name: 'Claude Opus 5.5 (hosted)',
      creator: `Anthropic · ${CLOSED_WEIGHT_TAG}`,
      closedWeight: true,
      ramGb: 720,
      ramLabel: 'EST. ~720 GB',
      scoreNum: null,
      scoreLabel: '$20.00 / 1M out · Fast Mode $40 (unranked: hosted, no local tok/s)',
      provenance: 'public-api',
      harness: 'Public API pricing ($4.00 in · $0.20 cached · $20.00 out per 1M) · excluded from tok/s crown',
    },
    {
      id: 'gpt-6.3-astra-cost',
      modelId: 'gpt-6.3-astra',
      breakthroughSlug: '',
      modelHash: '#gpt-6.3-astra',
      name: 'GPT-6.3 Astra (hosted)',
      creator: `OpenAI · ${CLOSED_WEIGHT_TAG}`,
      closedWeight: true,
      ramGb: 950,
      ramLabel: 'EST. ~950 GB',
      scoreNum: null,
      scoreLabel: '$40.00 / 1M out · 1.1M ctx · 128k max out (unranked: hosted, no local tok/s)',
      provenance: 'public-api',
      harness:
        'Public API pricing ($8.00 in · $0.40 cached · $40.00 out per 1M; 1.1M context, 128k max output) · excluded from tok/s crown',
    },
  ],
  specialists: [
    {
      id: 'hobbylm-embed-mteb',
      modelId: 'hobbylm-embed',
      breakthroughSlug: 'hobbylm-embed-moe',
      name: 'HobbyLM-Embed-140M (36M active)',
      creator: 'Fuel Labs',
      ramGb: 0.084,
      scoreNum: 62.33,
      scoreLabel: '62.33 MTEB(eng, v2) · 84 MB Q4 (Embedder)',
      provenance: 'kvnloo-reproduced',
      harness: '41-task MTEB(eng, v2) — Embedder class only',
    },
    {
      id: 'hobbylm-1b-grounding',
      modelId: 'hobbylm-1b',
      breakthroughSlug: 'hobbylm-1b-computer-use',
      name: 'HobbyLM-1B vs Qwen2.5-0.5B',
      creator: 'Fuel Labs / kvnloo',
      ramGb: 0.72,
      scoreNum: 71.0,
      scoreLabel: '71.0% vs 29.0% CUA-0.5 (22/31 vs 9/31)',
      provenance: 'kvnloo-reproduced',
      harness: '31-task local commonsense grounding ablation (~1.19s p50 local)',
    },
    {
      id: 'cua-s1-forms',
      modelId: 'cua-s1',
      breakthroughSlug: 'cua-s1-forms-2mb',
      name: 'CUA-S1-Forms / Nano',
      creator: 'cua-ai',
      ramGb: 0.003,
      scoreNum: 100.0,
      scoreLabel: '2.8 MB · 1-pass UTF-8 GUI selector (zero loop)',
      provenance: 'self-reported',
      harness: 'Closed-option GUI action scoring — GUI classifier class only',
    },
  ],
  // Voice lane: ranked by MEASURED local decode tok/s only; hosted quality scores stay unranked
  voice: [
    {
      id: 'fish-realtime1-mlx4',
      modelId: 'realtime1-mini',
      breakthroughSlug: 'fish-realtime1-mini-pratikg',
      name: 'Fish Realtime-1 Mini (MLX 4-bit · @pratikg)',
      creator: '@pratikg',
      ramGb: 22.1,
      scoreNum: 105,
      scoreLabel: '105 tok/s · 153 ms TTFT · 22.1 GB peak [M5 Pro MLX]',
      provenance: 'independent',
      harness:
        'Public M5 Pro Mac mini bench (HF dataset + code); 8-bit 65–67 tok/s @ 39.5 GB; ATD 126 ms / 320 ms chunk',
    },
    {
      id: 'fish-realtime1-s2s-api',
      modelId: 'realtime1-mini',
      breakthroughSlug: 'fish-realtime1-mini-pratikg',
      name: 'Fish Realtime-1 Mini (S2S v2.1 API)',
      creator: 'Fish Audio',
      ramGb: 67.4,
      scoreNum: null,
      scoreLabel: '84.9 AA S2S v2.1 · 99.7 Big Bench Audio · 80.7 τ-Voice 2.0 (unranked: hosted quality)',
      provenance: 'self-reported',
      harness:
        'Artificial Analysis S2S v2.1 84.9 (#5 overall) · Big Bench Audio 99.7 · τ-Voice 2.0 80.7 (95.3 telecom) · MMSU 84.3 · MMAR 72.0 · Audio MultiChallenge 63.6% · ~$1.20 / conversation hr · 67.4 GB is the BF16 open-weight size',
    },
    {
      id: 'voltron-audio-c2c',
      modelId: 'voltron',
      breakthroughSlug: 'voltron-shared-lora-c2c',
      name: 'Voltron-1.3 Audio C2C Bridge',
      creator: '@kvnloo',
      ramGb: 1.5,
      scoreNum: null,
      scoreLabel: '6-layer Audio C2C KV on 1.50 GB base (unranked: no S2S benchmark)',
      provenance: 'kvnloo-reproduced',
      harness:
        'Shared 1.50 GB Q4+Q3w2 LFM3 backbone with a 6-layer Audio C2C KV bridge; no speech-to-speech suite run yet',
    },
  ],
})

// Lowest verified resident RAM for a model (including community breakthrough quants like 0.62 GB LookAtMyQuant!)
export function minResidentGbForModel(model) {
  const bts = breakthroughsForModel(model.id)
  const btMin = bts.reduce((acc, b) => (b.minGb != null && b.minGb < acc ? b.minGb : acc), Infinity)
  const base = model.sizeGb != null ? model.sizeGb : Infinity
  const best = Math.min(base, btMin)
  return Number.isFinite(best) ? best : null
}

// Compute the ◆ Pareto Crown holder(s) for a given RAM tier (within each task class ONLY!)
// Efficiency score = verified primary reasoning accuracy per log-bounded GB within that RAM budget.
export function paretoCrownsForTier(tierGb) {
  const limit = tierGb == null ? Infinity : tierGb
  const crowns = {}

  // Reasoning & Code crown: highest verified score among entries fitting within tierGb!
  // Closed-weight frontier rows are public-API references only and never take a local hardware crown.
  const local = rows => rows.filter(r => !r.closedWeight)
  const reasonFit = local(LEADERBOARD_ROWS.reasoning).filter(r => r.ramGb <= limit && r.scoreNum != null)
  if (reasonFit.length) {
    // At <=1 GB or <=4 GB prefer highest verified score fitting in budget (tie-break: smaller RAM)
    const sorted = [...reasonFit].sort((a, b) => b.scoreNum - a.scoreNum || a.ramGb - b.ramGb)
    crowns.reasoning = sorted[0]
  }
  // Edge crown: best MEASURED decode throughput within tier (never races HF download counts against tok/s!)
  const edgeFit = local(LEADERBOARD_ROWS.edge).filter(r => r.ramGb <= limit && r.scoreNum != null)
  if (edgeFit.length) {
    crowns.edge = [...edgeFit].sort((a, b) => b.scoreNum - a.scoreNum || a.ramGb - b.ramGb)[0]
  }
  // Specialists (Embedder & GUI) fit in every tier (>= 0.084 GB)
  const specFit = LEADERBOARD_ROWS.specialists.filter(r => r.ramGb <= limit)
  if (specFit.length) {
    crowns.specialists = specFit[0]
  }
  // Voice crown: best MEASURED local decode tok/s within tier (hosted S2S quality scores stay unranked)
  const voiceFit = local(LEADERBOARD_ROWS.voice).filter(r => r.ramGb <= limit && r.scoreNum != null)
  if (voiceFit.length) {
    crowns.voice = [...voiceFit].sort((a, b) => b.scoreNum - a.scoreNum || a.ramGb - b.ramGb)[0]
  }
  return crowns
}

export function crownModelIdsForTier(tierGb) {
  const c = paretoCrownsForTier(tierGb)
  const map = new Map()
  for (const [lane, row] of Object.entries(c)) {
    if (!row) continue
    if (!map.has(row.modelId)) map.set(row.modelId, { lane, row })
  }
  return map
}

// =========================================================================
// Subtle Atlas Field Stamps (zero popups, zero XP bars — quiet local memory)
// =========================================================================
const STAMP_KEY = 'atlas-field-stamps-v1'

export function loadStamps(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    const raw = storage?.getItem?.(STAMP_KEY)
    if (!raw) return { models: {}, breakthroughs: {} }
    const parsed = JSON.parse(raw)
    return {
      models: parsed?.models && typeof parsed.models === 'object' ? parsed.models : {},
      breakthroughs:
        parsed?.breakthroughs && typeof parsed.breakthroughs === 'object' ? parsed.breakthroughs : {},
    }
  } catch {
    return { models: {}, breakthroughs: {} }
  }
}

export function recordStamp(
  { modelId = null, stage = null, breakthroughSlug = null },
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
) {
  const data = loadStamps(storage)
  let changed = false
  if (modelId && stage) {
    const cur = data.models[modelId] || {}
    if (!cur[stage]) {
      cur[stage] = 1
      data.models[modelId] = cur
      changed = true
    }
  }
  if (breakthroughSlug && !data.breakthroughs[breakthroughSlug]) {
    data.breakthroughs[breakthroughSlug] = 1
    changed = true
  }
  if (changed) {
    try {
      storage?.setItem?.(STAMP_KEY, JSON.stringify(data))
    } catch {}
  }
  return data
}

export function stampSummary(stamps, totalModels = 11) {
  const models = stamps?.models || {}
  const exploredModels = Object.keys(models).filter(id => id !== 'network').length
  // A model earns a full field stamp once the user has inspected both its layer/3D view AND its records/community
  const stampedModels = new Set(
    Object.entries(models)
      .filter(([id, s]) => id !== 'network' && s.layer && (s.bench || s.try))
      .map(([id]) => id),
  )
  const seenBreakthroughs = Object.keys(stamps?.breakthroughs || {}).length
  return {
    exploredModels,
    stampedCount: stampedModels.size,
    stampedModels,
    seenBreakthroughs,
    totalBreakthroughs: COMMUNITY_BREAKTHROUGHS.length,
    totalModels,
  }
}
