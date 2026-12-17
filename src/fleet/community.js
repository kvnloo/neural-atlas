// Verified Community Breakthroughs, Finetunes, Task-Class Leaderboards,
// Hardware-Tier Pareto Crowns, and Subtle Field Stamps (Node-testable pure module).
// Strict honesty rules (Council Seats 1 & 2):
//   - Credit sits above every claim with direct creator HF / X / GitHub links.
//   - Never compare across incompatible task classes (Reasoning vs Embedder vs GUI).
//   - Every metric names its baseline, eval harness, hardware, and provenance tag.

export const RETRIEVED_DATE = '2026-12-17'

export const SUBMIT_BREAKTHROUGH_URL =
  'https://github.com/kvnloo/neural-atlas/issues/new?title=Community+breakthrough+submission&body=Model+family%3A+%0ACreator+handle+%26+links+(HF%2FX%2FGitHub)%3A+%0AExact+technique+(%E2%89%A49+words)%3A+%0ABenchmark+%26+harness+(with+baseline)%3A+%0ARun+command%3A+'

export const REPORT_CORRECTION_URL =
  'https://github.com/kvnloo/neural-atlas/issues/new?title=Benchmark+or+credit+correction&body=Entry+slug%3A+%0ACorrected+number+or+credit%3A+%0ASource+URL%3A+'

export const PROVENANCE_META = Object.freeze({
  'self-reported': { label: 'self-reported', tone: 'schematic' },
  independent: { label: 'independent', tone: 'verified' },
  'kvnloo-reproduced': { label: 'kvnloo-reproduced', tone: 'verified' },
  paper: { label: 'paper', tone: 'verified' },
})

export const TASK_CLASSES = Object.freeze({
  reasoning: { id: 'reasoning', label: 'Reasoning & Code', short: 'Reasoning' },
  edge: { id: 'edge', label: 'Edge & Throughput', short: 'Edge RAM' },
  specialists: { id: 'specialists', label: 'Embedders & GUI', short: 'Specialists' },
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
  {
    slug: 'inkling-nibbling-r3-jax',
    modelId: 'inkling',
    taskClass: 'reasoning',
    kind: 'lora',
    creator: '@baselabs',
    creatorName: 'Base Labs (Baseten) Nibbling recipe · kvnloo Inkling-2-Mini port',
    title: 'Nibbling p75 Length-Penalized GRPO + Exact R3 Replay',
    trick: 'p75 length-penalized GRPO + R3 exact MoE routing replay + peft_attn',
    deltaPill: '+8.3 pp live math · −24.9% pass tokens · 38,000× smoother grad norm ($5.96)',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'Live Held-Out Math (Arm 4A)',
      value: 33.3,
      unit: '%',
      baseline: '25.0% Inkling-2-Mini base, same 12-item live math split (n=12: 3/12 → 4/12)',
    },
    metrics: [
      {
        k: 'Live Held-Out Math (Arm 4A)',
        v: '25.0% → 33.3% (+8.3 pp)',
        sub: 'n=12 live split (3/12 → 4/12) · 0 regressions · KL 0.0078 · 13.37M trainable (51 MiB PEFT) · $5.96 on 4× A100',
        pct: 33,
      },
      {
        k: 'Pass-Token Compression',
        v: '−24.9% paired passes',
        sub: '−16.0% non-saturated (Arm 4A peft_attn) · Arm 4B core_loop_plus −25.1%, finish rate 33% → 50%',
        pct: 75,
      },
      {
        k: 'R3 Routing Replay Stability',
        v: 'grad_norm 0.025 vs 949.9',
        sub: 'Median grad norm ~38,000× smoother than legacy routing · zero-drop tiled EP MoE (_ep_tiled_body) · 3.27× less temp VRAM',
        pct: 92,
      },
      {
        k: 'TPU ↔ GPU Resume',
        v: 'Gate-0 KL 5.11e-5',
        sub: 'TPU v6e-4 ↔ 4× A100 resume · 664.5 tok/s peak on 4× A100',
        pct: 88,
      },
    ],
    provenance: 'kvnloo-reproduced',
    harness:
      'kvnloo port of Base Labs’ Nibbling recipe (built for Inkling-2-Small) to Inkling-2-Mini 26.4B: 6 procedural envs (Causal Structure Lab, Graph Navigation, Exact Math, Parametric CAD, Structured Authoring, Visual Block Counting), debate-audited SWE (1,568/13,698 = 11.4% kept), multi-teacher on-policy distillation (MOPD); 12-item live held-out math split on 4× A100 ($5.96)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/baselabs/nibbling' },
      { label: 'Envs', url: 'https://huggingface.co/datasets/baselabs/nibbling-environments' },
      { label: 'Article', url: 'https://labs.baseten.co/articles/nibbling-open-source-post-training' },
    ],
    tryCmd: 'huggingface-cli download baselabs/nibbling',
    fx: {
      mode: 'nibbling-r3',
      label: 'Nibbling p75 GRPO · R3 Routing Replay · peft_attn',
      badge: '+8.3 pp math · −24.9% tok',
      bitNote:
        'peft_attn LoRA (13.37M trainable) while R3 replays rollout-time top-8 MoE routing exactly inside the GRPO update',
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
  {
    slug: 'voltron-1.4-transmute-m85',
    modelId: 'voltron',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@RoliumGens',
    creatorName: 'Akahsizrr (Voltron-1.4-mini) · kvnloo forensic diff & 2×2×2 ablation',
    title: 'Voltron-1.4 Mini + TransmuteLM M8.5 (2×2×2 Ablation)',
    trick: 'L10–L22 1-ULP polish (49/287 tensors) + 4096×r16 Topos morphisms + 6-view N-gram',
    deltaPill: '24K+Calm-Close +28.25 items (p=6.2e-25) · v1.3 @24K+CC 80.7% beats v1.4',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: '24K vs 16K Budget (2×2×2)',
      value: 28.25,
      unit: 'items',
      baseline: '16K-token budget, same 1,583-item dev 6-bench (83W/0L, p=6.2e-25)',
    },
    metrics: [
      {
        k: 'Author 24K + M8.5 (self-reported)',
        v: '61.7% AIME26 · 47.7% LCB',
        sub: 'Author card: AIME 2026 80.0% @4 · LCB test6 p@5 61.7% · HumanEval 97.0% · GPQA 63.6% · IFEval 93.8% strict',
        pct: 62,
      },
      {
        k: 'Forensic Weight Diff (1.4 vs 1.3)',
        v: '49/287 tensors moved',
        sub: '238 bit-identical (L0–L9, L11, L23, all conv/sliding/embed/lm_head) · rel L2 5.47e-4 · 59–66% are 1 BF16 ULP · m8_morphisms.npz is 4,096×r16 (README says 2,048×r8)',
        pct: 17,
      },
      {
        k: 'Budget 24K vs 16K',
        v: '+28.25 items · KEEP',
        sub: '83W/0L, p=6.2e-25 on n=1,583 dev · Calm-Close @16K +14..+26 (4/4 KEEP)',
        pct: 90,
      },
      {
        k: 'Model v1.4 vs v1.3',
        v: '−15.25 items · DISCARD',
        sub: 'v1.3 @24K+CC 1,278/1,583 = 80.7% beats v1.4 1,254–1,262 · M8.5 +2.75 INCONCLUSIVE (3× slower)',
        pct: 81,
      },
    ],
    provenance: 'kvnloo-reproduced',
    harness:
      'kvnloo preregistered 16-cell 2×2×2 + Calm-Close ablation on n=1,583 dev 6-bench (A100 Spot, <$3, ledger-verified); live telemetry audit caught zone_router_think16.pt misrouting 560/560 math items to gpqa (s=0.0) and an un-fingerprinted 6-gram hash collision inversion (83.3% occupied)',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/Akahsizrr/voltron-1.4-mini' },
      { label: 'GGUF', url: 'https://huggingface.co/Akahsizrr/voltron-1.4-mini-GGUF' },
      { label: 'X', url: 'https://x.com/RoliumGens' },
    ],
    tryCmd: 'huggingface-cli download Akahsizrr/voltron-1.4-mini-GGUF',
    fx: {
      mode: 'voltron-transmute',
      label: 'L10–L22 1-ULP Polish · 49/287 Tensors Moved',
      badge: '+28.25 items @24K · v1.3 80.7%',
      bitNote:
        'Only L10 and L12–L22 tensors moved (1-ULP polish); conv, sliding, embed & lm_head stay bit-identical',
    },
  },
  {
    slug: 'cyber-prime-p2-gated-ple',
    modelId: 'voltron',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@RoliumGens',
    creatorName: 'Akahsizrr (Cyber-Prime-1.2, LFM2-2.6B base) · kvnloo P2 gate',
    title: 'Cyber-Prime-1.2 P2 Learned Context-Gated Per-Layer Embeddings',
    trick: 'Learned scalar context gate over frozen base (zero router, 300 steps on 1× L4)',
    deltaPill: '+4.33 pp APTNER · +1.60 pp MCQ-500 · 0.00 pp protected regressions',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'APTNER NER',
      value: 50.72,
      unit: '%',
      baseline: '46.39% frozen Cyber-Prime-1.2 base, same APTNER split',
    },
    metrics: [
      {
        k: 'Macro-7 (val)',
        v: '68.69% → 69.28% (+0.59 pp)',
        sub: '95% CI [+0.14, +1.03], p=0.0051 · ungated per-layer embedding −2.34 pp · P2 vs B3-frozen +2.93 pp (p=0.0001) · KL-SFT B2-v2-kl −1.67 pp',
        pct: 69,
      },
      {
        k: 'APTNER NER',
        v: '46.39% → 50.72% (+4.33 pp)',
        sub: 'Learned scalar gate over frozen base · zero router',
        pct: 51,
      },
      {
        k: 'Held-out MCQ-500',
        v: '81.80% → 83.40% (+1.60 pp)',
        sub: 'Held-out cyber multiple-choice set',
        pct: 83,
      },
      {
        k: 'Off-Domain Tax',
        v: '0.00 pp protected',
        sub: 'cynews / cyquiz / secmmlu exact 0.00 pp · http +0.02 pp (FP 75 vs 206) · gate 0.590 on aptner vs 0.264 on http',
        pct: 100,
      },
    ],
    provenance: 'kvnloo-reproduced',
    harness:
      '1× L4, 300 steps, learned scalar context gate over a frozen base, zero router; Cyber-Prime-1.2 is an LFM2-2.6B finetune, drawn on the shared Liquid hybrid schematic',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/Akahsizrr/Cyber-Prime-1.2' },
      { label: 'X', url: 'https://x.com/RoliumGens' },
    ],
    tryCmd: 'huggingface-cli download Akahsizrr/Cyber-Prime-1.2',
    fx: {
      mode: 'cyber-gate',
      label: 'Learned Context Gate over Frozen Base',
      badge: '+4.33 pp APTNER · 0.00 pp tax',
      bitNote:
        'One learned scalar gate blends the per-layer embedding path into a frozen base (0.590 aptner vs 0.264 http)',
    },
  },
  {
    slug: 'voltron-a1-qat-sidecars',
    modelId: 'voltron',
    taskClass: 'edge',
    kind: 'lora',
    creator: '@kvnloo',
    creatorName: 'Kevin Rajan (kvnloo)',
    title: 'VOLTRON-A1 Q4 STE QAT + Unmerged FP16 Sidecars',
    trick: 'r=32 LoRA on 24 w2 layers + MLX Q4 g64 STE QAT · unmerged FP16 sidecars (0% merge loss)',
    deltaPill: '0% → 98.97% Q4 coverage ($1.48) · 0% merge erasure vs 99.9998% naive merge',
    minGb: null,
    diskGb: null,
    primaryMetric: {
      name: 'Q4 Accepted Coverage',
      value: 98.97,
      unit: '%',
      baseline: '0.00% Q4 without QAT · blind 1,024-world eval · MLX Q4 g64 · Apple M5 Max',
    },
    metrics: [
      {
        k: 'Blind 1,024-World Coverage',
        v: '0.00% → 98.97%',
        sub: '0/1,024 unsafe worlds · Q4 vs BF16 gap −0.34 pp (vs −24.61 pp without QAT) · $1.48',
        pct: 99,
      },
      {
        k: 'MLX Q4 Decode (M5 Max)',
        v: '291 tok/s B=1',
        sub: '25.65 ms p50 · general 96-item sanity (MATH-500/IFEval/HumanEval) 68/96 → 74/96',
        pct: 80,
      },
      {
        k: 'Unmerged FP16 Sidecars',
        v: '143/143 bit-exact',
        sub: 'r=16, ~32 MB · FP32 KL 1.27e-10 · 0% merge erasure vs 99.9998% erased on naive Q4 merge',
        pct: 100,
      },
      {
        k: 'Octave-Field Wave 3 (sealed)',
        v: '−44.4% per-layer embed RAM',
        sub: '1.71 GB → 948 MB (vo_cayley + recon_kl16 + Q2 per-layer embeddings) · Q4 KL −46.3% (UB 0.000156 < 0.001)',
        pct: 56,
      },
    ],
    provenance: 'kvnloo-reproduced',
    harness:
      'Blind 1,024-world eval on MLX Q4 g64 (Apple M5 Max) · r=32 LoRA on 24 w2 layers with STE QAT ($1.48) · 96-item MATH-500/IFEval/HumanEval sanity 68/96 → 74/96',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/Akahsizrr/voltron-1.3-mini' },
      { label: 'GitHub', url: 'https://github.com/kvnloo/lfm3-mlx' },
    ],
    tryCmd: 'git clone https://github.com/kvnloo/lfm3-mlx',
    fx: {
      mode: 'voltron-qat',
      label: 'MLX Q4 g64 STE QAT + Unmerged FP16 Sidecars',
      badge: '98.97% Q4 coverage · 291 tok/s M5',
      bitNote:
        'FP16 r=16 sidecars stay unmerged beside the Q4 g64 backbone, so quantization never erases the adapter',
    },
  },
  {
    slug: 'voltron-tpu-v6e-ttc-swarm',
    modelId: 'voltron',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@kvnloo',
    creatorName: 'Kevin Rajan (kvnloo)',
    title: 'Voltron-1.3 Exact-BF16 Test-Time Scaling + 216K tok/s TPU Swarm',
    trick: 'State-preserving Calm-Close + K=64 diverse vote + LCB diff/stress ranker + JAX TPU v6e-4',
    deltaPill: 'AIME26 80.0% (24/30) · LCB 56.0% (Oracle 65.7%) · 216,014 tok/s v6e-4 ($0.0024/M)',
    minGb: 3.98,
    diskGb: 3.98,
    primaryMetric: {
      name: 'Sealed AIME 2026',
      value: 80.0,
      unit: '%',
      baseline: '14/30 Voltron-1.3-mini exact BF16 before K=8..64 diverse vote',
    },
    metrics: [
      {
        k: 'Sealed AIME 2026',
        v: '14 → 24/30 (80.0%)',
        sub: 'W10/L0, p=0.00195 · K=8..64 diverse weighted vote · Oracle@64 25/30',
        pct: 80,
      },
      {
        k: 'Sealed LCB test6',
        v: '47 → 89/175 (50.9%)',
        sub: 'W42/L0, p=4.55e-13 · W8 locked 98/175 (56.0%) · Oracle@64 115/175 (65.7%) · public + diff + stress selection',
        pct: 56,
      },
      {
        k: 'MATH-500',
        v: '205 → 446/500 vote@16',
        sub: '420/500 at K=1 via state-preserving </think> closure (W215/L0) · vote@16 W243/L2, p=1.07e-69',
        pct: 89,
      },
      {
        k: 'Pure-JAX TPU v6e (exact BF16)',
        v: '216,014 tok/s v6e-4',
        sub: '95.9% scaling · 56,322 tok/s/chip v6e-1 (418.9M tok/$) · 256/256 greedy parity · KL ≤ 0.000375',
        pct: 96,
      },
    ],
    provenance: 'kvnloo-reproduced',
    harness:
      'Sealed AIME 2026 (30) / LCB test6 (175) / MATH-500 (500) on exact-BF16 Voltron-1.3-mini; pure-JAX Cloud TPU v6e + Bend-2 shared-prefix 30,883 tok/s/chip (B=128@4K) + M5 Max MLX 318 tok/s B=1 / 6,146 B=64',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'GitHub', url: 'https://github.com/kvnloo/lfm3-mlx' },
      { label: 'Atlas', url: 'https://github.com/kvnloo/neural-atlas' },
      { label: 'HF', url: 'https://huggingface.co/Akahsizrr/voltron-1.3-mini' },
    ],
    tryCmd: 'git clone https://github.com/kvnloo/lfm3-mlx',
    fx: {
      mode: 'voltron-ttc-swarm',
      label: 'K=64 Diverse Vote · TPU v6e-4 Swarm',
      badge: '24/30 AIME26 · 216,014 tok/s v6e-4',
      bitNote:
        'Same exact-BF16 weights; accuracy comes from test-time compute (Calm-Close + K=64 vote) sharded over 4 TPU v6e chips',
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
  {
    slug: 'zaya-1.5-diffusion-vnext',
    modelId: 'zaya',
    taskClass: 'reasoning',
    kind: 'finetune',
    creator: '@ZyphraAI',
    creatorName: 'Zyphra (ZAYA1.5-8B-Diffusion) · kvnloo ZAYA-vNext harness',
    title: 'ZAYA1.5-8B-Diffusion + TiDAR & ZAYA-vNext Harness',
    trick: '40L CCA + 16E top-1 MoE (1.3B active) · TiDAR b16 · Calm-Close + #-monologue breaker',
    deltaPill: '79.2% AIME26 · 88.3% finished LCB · +16.8 pp code / +18.3 pp dev AIME (0 weight drift)',
    minGb: 17.6,
    diskGb: 19.0,
    primaryMetric: {
      name: 'AIME 2026 (avg@4)',
      value: 79.17,
      unit: '%',
      baseline: 'Zyphra/ZAYA1.5-8B-Diffusion BF16 base at a sealed 32K budget (83.3% @4) · A100-40GB',
    },
    metrics: [
      {
        k: 'Sealed 32K Base (BF16)',
        v: '79.17% AIME26 · 97.56% HE',
        sub: 'GPQA-D 66.67% (71.4% finished) · ~17.6 GB BF16 weights · 40 KiB/tok KV · 131K ctx',
        pct: 79,
      },
      {
        k: 'LiveCodeBench test6',
        v: '57.71%',
        sub: '88.3% on finished-only · 302/370 fails are 32K truncations',
        pct: 58,
      },
      {
        k: 'ZAYA-vNext Harness (0 weights)',
        v: '+18.33 pp dev AIME · +16.82 pp code',
        sub: 'dev_aime(60) 65.0% → 83.33% 11W/0L · dev_392_code(107) 50.47% → 67.29% 19W/1L p=4.0e-5 · dev_lcb(120) 76.67% → 80.83% · IFEval(541) 93.16% → 95.75% 14W/0L p=0.00012 · $8.23',
        pct: 83,
      },
      {
        k: 'TiDAR b16 Throughput',
        v: '269 tok/s B=1 (1.49× AR)',
        sub: '181 tok/s AR baseline · 2,097 tok/s at B=32 (3.65–3.95 tok/pass) · dspark_markov r256 · A100-40GB BF16',
        pct: 70,
      },
    ],
    provenance: 'kvnloo-reproduced',
    harness:
      'Base metrics at a sealed 32K budget (A100-40GB BF16); ZAYA-vNext harness deltas measured on dev splits only. Negative result: naive KL-SFT/DPO/D1/D2 regressed −2.2 to −5.0 pp via length drift + un-replayed top-1 MoE routing',
    retrieved: RETRIEVED_DATE,
    links: [
      { label: 'HF', url: 'https://huggingface.co/Zyphra/ZAYA1.5-8B-Diffusion' },
      { label: 'X', url: 'https://x.com/ZyphraAI' },
    ],
    tryCmd: 'huggingface-cli download Zyphra/ZAYA1.5-8B-Diffusion',
    fx: {
      mode: 'zaya-tidar',
      label: 'ZAYA1.5 TiDAR b16 · Calm-Close Harness',
      badge: '79.2% AIME26 · 269 tok/s TiDAR',
      bitNote: 'Calm-Close + live #-comment monologue breaker + IFEval numeric guard · zero weight drift',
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
      id: 'zaya15-diffusion-vnext',
      modelId: 'zaya',
      breakthroughSlug: 'zaya-1.5-diffusion-vnext',
      name: 'ZAYA1.5-8B-Diffusion (1.3B active · BF16)',
      creator: '@ZyphraAI',
      ramGb: 17.6,
      scoreNum: 79.17,
      scoreLabel: "79.2% AIME'26 avg@4 · 66.7% GPQA-D · ~17.6 GB BF16",
      provenance: 'kvnloo-reproduced',
      harness:
        'Sealed 32K budget on A100-40GB BF16 (8.8B core weights; 19.0 GB checkpoint incl. 0.67B draft heads)',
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
      id: 'voltron-ttc-aime',
      modelId: 'voltron',
      breakthroughSlug: 'voltron-tpu-v6e-ttc-swarm',
      name: 'Voltron-1.3-mini (Exact BF16 · K=64 Vote)',
      creator: '@kvnloo',
      ramGb: 3.98,
      scoreNum: 80.0,
      scoreLabel: "80.0% AIME'26 (24/30) · 3.98 GB BF16",
      provenance: 'kvnloo-reproduced',
      harness: 'Sealed AIME 2026 (30 items) · K=8..64 diverse weighted vote · exact BF16',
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
  const reasonFit = LEADERBOARD_ROWS.reasoning.filter(r => r.ramGb <= limit && r.scoreNum != null)
  if (reasonFit.length) {
    // At <=1 GB or <=4 GB prefer highest verified score fitting in budget (tie-break: smaller RAM)
    const sorted = [...reasonFit].sort((a, b) => b.scoreNum - a.scoreNum || a.ramGb - b.ramGb)
    crowns.reasoning = sorted[0]
  }
  // Edge crown: best MEASURED decode throughput within tier (never races HF download counts against tok/s!)
  const edgeFit = LEADERBOARD_ROWS.edge.filter(r => r.ramGb <= limit && r.scoreNum != null)
  if (edgeFit.length) {
    crowns.edge = [...edgeFit].sort((a, b) => b.scoreNum - a.scoreNum || a.ramGb - b.ramGb)[0]
  }
  // Specialists (Embedder & GUI) fit in every tier (>= 0.084 GB)
  const specFit = LEADERBOARD_ROWS.specialists.filter(r => r.ramGb <= limit)
  if (specFit.length) {
    crowns.specialists = specFit[0]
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
