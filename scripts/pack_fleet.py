#!/usr/bin/env python3
"""Pack verified public-benchmark Voltron GCP trace & fleet metadata for Neural Atlas.

Outputs:
  data/fleet_items.bin  - 8 bytes per item x 10,209 items (81,672 bytes), zero prompts/PII
  data/fleet_meta.json  - Reconciled benchmarks, TPU slices, engine scaling ladder, fleet models
"""
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOSSIER = Path.home() / '.hermes/profiles/tek/workspace/video-director/dossiers/voltron-gcp-swarm-prime'
LFM3_CFG = Path.home() / 'workspace/repos/lfm3-mlx/fixtures/voltron_1_3_config.json'

BENCHES = [
    # Core 6 (schedule order)
    ('ifeval', 'IFEval', 0, 0, 90.20, 488, 541, 609435, 0, 0, 'us-east1-d · v6e-4 (Slice A)'),
    ('math500', 'MATH-500', 0, 0, 83.40, 417, 500, 865873, 218, 38, 'us-east1-d · v6e-4 (Slice A)'),
    ('humaneval', 'HumanEval', 0, 0, 92.68, 152, 164, 217218, 0, 0, 'us-east1-d · v6e-4 (Slice A)'),
    ('gpqa', 'GPQA', 0, 0, 53.54, 106, 198, 716700, 0, 0, 'us-east1-d · v6e-4 (A+B)'),
    ('dev_aime', 'Dev AIME', 0, 1, 43.33, 26, 60, 504036, 0, 0, 'us-east1-d · v6e-4 (Slice B)'),
    ('dev_lcb', 'LiveCodeBench', 0, 1, 41.67, 50, 120, 769700, 0, 0, 'us-east1-d · v6e-4 (Slice B)'),
    # OpenEvidence Medical 10
    ('ceval', 'C-Eval Clinical', 1, 4, 95.50, 573, 600, 382381, 0, 0, 'asia-ne1-b · v6e-4 (Slice C)'),
    ('pubmedqa', 'PubMedQA', 1, 3, 78.00, 390, 500, 226665, 1, 0, 'asia-ne1-b · v6e-4 (Slice B)'),
    ('limitless', 'Limitless', 1, 3, 72.67, 218, 300, 110895, 0, 0, 'asia-ne1-b · v6e-4 (Slice B)'),
    ('medqa', 'MedQA', 1, 2, 61.40, 307, 500, 601674, 0, 0, 'asia-ne1-b + us-east1-d'),
    ('labbench', 'LAB-Bench', 1, 3, 28.67, 260, 907, 2395175, 0, 0, 'asia-ne1-b · v6e-4 (Slice B)'),
    ('medcalc', 'MedCalc', 1, 3, 24.27, 267, 1100, 1939249, 0, 9, 'asia-ne1-b · v6e-4 (Slice B)'),
    ('medxpertqa', 'MedXpertQA', 1, 2, 13.51, 331, 2450, 4601485, 0, 0, 'asia-ne1-b + us-east1-d'),
    ('medcasereasoning', 'MedCaseReasoning', 1, 4, 9.14, 82, 897, 1760889, 0, 0, 'asia-ne1-b · v6e-4 (Slice C)'),
    ('healthbench', 'HealthBench', 1, 3, None, 250, 250, 94234, 0, 0, 'asia-ne1-b · v6e-4 (Slice B)'),
    ('rarebench', 'RareBench', 1, 4, 0.00, 0, 1122, 2963391, 0, 0, 'asia-ne1-b · v6e-4 (Slice C)'),
]

SLICE_MAP = {
    'core_a': 0,
    'core_b': 1,
    'oe1a': 2,
    'oe1b': 3,
    'oe1c': 4,
    'oe1ar2': 5,
    'arem': 5,
}


def main():
    core = json.loads((DOSSIER / 'core_items_1583.json').read_text())
    oe = json.loads((DOSSIER / 'oe_items_8626.json').read_text())
    lfm3 = json.loads(LFM3_CFG.read_text())

    b_idx = {b[0]: i for i, b in enumerate(BENCHES)}
    buf = bytearray()
    item_tok_core = 0
    item_tok_oe = 0
    bench_item_tok = [0] * len(BENCHES)
    bench_counts = [0] * len(BENCHES)
    rescues = [0, 0]
    clo_misses = [0, 0]
    solves = [0, 0]
    rubric_count = 0

    for item in core:
        bi = b_idx[item['bench']]
        nt = int(item.get('n_tokens') or 0)
        item_tok_core += nt
        bench_item_tok[bi] += nt
        bench_counts[bi] += 1
        sl = 1 if item['bench'] in ('dev_aime', 'dev_lcb') else 0
        cl = bool(item.get('used_closure'))
        ok = bool(item.get('correct'))
        if cl and ok:
            out = 2
            rescues[0] += 1
            solves[0] += 1
        elif cl:
            out = 3
            clo_misses[0] += 1
        elif ok:
            out = 1
            solves[0] += 1
        else:
            out = 0
        flags = (0) | (2 if cl else 0)
        buf.extend(struct.pack('<BBBBI', bi, sl, out, flags, nt))

    for item in oe:
        bi = b_idx[item['bench']]
        nt = int(item.get('n_tokens') or 0)
        item_tok_oe += nt
        bench_item_tok[bi] += nt
        bench_counts[bi] += 1
        raw_sl = str(item.get('tpu_slice') or '')
        if 'arem' in raw_sl or 'ar2' in raw_sl:
            sl = 5
        elif 'oe1a' in raw_sl:
            sl = 2
        elif 'oe1b' in raw_sl:
            sl = 3
        elif 'oe1c' in raw_sl:
            sl = 4
        else:
            sl = BENCHES[bi][3]
        cl = bool(item.get('used_closure'))
        ok = bool(item.get('correct'))
        if item['bench'] == 'healthbench':
            out = 4
            rubric_count += 1
        elif cl and ok:
            out = 2
            rescues[1] += 1
            solves[1] += 1
        elif cl:
            out = 3
            clo_misses[1] += 1
        elif ok:
            out = 1
            solves[1] += 1
        else:
            out = 0
        flags = 1 | (2 if cl else 0)
        buf.extend(struct.pack('<BBBBI', bi, sl, out, flags, nt))

    # Strict accounting assertions
    assert len(core) == 1583 and len(oe) == 8626
    assert len(buf) == (1583 + 8626) * 8
    assert item_tok_core == 3507517, item_tok_core
    assert item_tok_oe == 15076038, item_tok_oe
    assert item_tok_core + item_tok_oe == 18583555
    assert rescues == [218, 1], rescues
    assert clo_misses == [38, 9], clo_misses
    assert solves == [1239, 2428], solves
    assert rubric_count == 250

    closure_tok_core = 3682962 - item_tok_core  # 175,445
    closure_tok_oe = 15076430 - item_tok_oe     # 392
    assert closure_tok_core == 175445 and closure_tok_oe == 392
    assert closure_tok_core + closure_tok_oe == 175837
    assert 18583555 + 175837 == 18759392

    meta = {
        'schema': 'neural-atlas-fleet-v1',
        'caption': 'The TPU swarm ran Voltron-1.3-mini (e764b6c2 · Exact BF16). Qwen models appear in the routing network and upstream 40-layer baseline.',
        'accounting': {
            'totalItems': 10209,
            'coreItems': 1583,
            'oeItems': 8626,
            'itemTokensCore': item_tok_core,
            'itemTokensOe': item_tok_oe,
            'itemTokensTotal': item_tok_core + item_tok_oe,
            'closureTokensCore': closure_tok_core,
            'closureTokensOe': closure_tok_oe,
            'closureTokensTotal': closure_tok_core + closure_tok_oe,
            'grandTotalTokens': 18759392,
            'coreStrictSolves': 1239,
            'oeObjectiveSolves': 2428,
            'healthbenchRubric': 250,
            'math500InitialSolves': 199,
            'math500FinalSolves': 417,
            'math500Rescues': 218,
            'math500ClosureFails': 38,
            'oeRescues': 1,
            'oeClosureFails': 9,
            'spotUsdCore': 0.88,
            'spotUsdOe': 1.89,
            'spotUsdTotal': 2.76,
            'evalPeakCoreTokS': 44328,
            'evalPeakOeConcurrentTokS': 92151,
            'tMaxS': 797.5,
        },
        'enginePeak': {
            'note': 'Separate engine throughput benchmark (t_f14a9829), distinct from the 92,151 tok/s concurrent eval peak.',
            'v6e4TokS': 216014.0,
            'v6e1TokS': 56322.1,
            'v6e4PallasTokS': 175579.5,
            'tokensPerDollar': 401678913,
            'meanKl': 0.000375,
            'greedyMatch': '256/256 forced & autonomous',
            'a100TokS': 24105.0,
            'l4TokS': 6392.5,
            'studioM5B1TokS': 317.7,
            'studioM5B64TokS': 6146.0,
            'ladder': [
                {'label': 'v6e-1 B=1', 'chips': 1, 'b': 1, 'jax': 326.8, 'pallas': 327.1},
                {'label': 'v6e-1 B=8', 'chips': 1, 'b': 8, 'jax': 2461.6, 'pallas': 2464.0},
                {'label': 'v6e-1 B=32', 'chips': 1, 'b': 32, 'jax': 8848.1, 'pallas': 8850.7},
                {'label': 'v6e-1 B=64', 'chips': 1, 'b': 64, 'jax': 15111.1, 'pallas': 15051.4},
                {'label': 'v6e-1 B=128', 'chips': 1, 'b': 128, 'jax': 25056.8, 'pallas': 24913.6},
                {'label': 'v6e-1 B=256', 'chips': 1, 'b': 256, 'jax': 41053.0, 'pallas': 35631.4},
                {'label': 'v6e-1 B=512', 'chips': 1, 'b': 512, 'jax': 56322.1, 'pallas': 44007.3},
                {'label': 'v6e-4 B=512', 'chips': 4, 'b': 512, 'jax': 97315.9, 'pallas': 96348.0},
                {'label': 'v6e-4 B=1024', 'chips': 4, 'b': 1024, 'jax': 157057.5, 'pallas': 138962.8},
                {'label': 'v6e-4 B=2048', 'chips': 4, 'b': 2048, 'jax': 216014.0, 'pallas': 175579.5},
            ],
        },
        'slices': [
            {'id': 'core-a', 'name': 'Core Slice A (r4-a)', 'suite': 0, 'zone': 'us-east1-d', 'acc': 'v6e-4', 'chips': 4, 'items': 1396, 'tokens': 2365117, 'wallS': 690.1, 'peakTokS': 44328, 'usd': 0.50, 'hash': 'e764b6c2', 'status': 'complete', 'note': 'IFEval, MATH-500 (256 closures), HumanEval, GPQA-std'},
            {'id': 'core-b', 'name': 'Core Slice B (r4z2-b)', 'suite': 0, 'zone': 'us-east1-d', 'acc': 'v6e-4', 'chips': 4, 'items': 187, 'tokens': 1317845, 'wallS': 366.0, 'peakTokS': 11712, 'usd': 0.38, 'hash': 'e764b6c2', 'status': 'complete', 'note': 'Long-horizon AIME (8.4k avg tok), LiveCodeBench, GPQA-long'},
            {'id': 'oe-a', 'name': 'OE Slice A (oe1a-a)', 'suite': 1, 'zone': 'asia-northeast1-b', 'acc': 'v6e-4', 'chips': 4, 'items': 2518, 'tokens': 4231606, 'wallS': 333.0, 'peakTokS': 43228, 'usd': 0.15, 'hash': 'e764b6c2', 'status': 'preempted_checkpointed', 'note': 'Bucket S checkpointed to GCS before Spot preemption'},
            {'id': 'oe-b', 'name': 'OE Slice B (oe1bz2-b)', 'suite': 1, 'zone': 'asia-northeast1-b', 'acc': 'v6e-4', 'chips': 4, 'items': 3057, 'tokens': 4766610, 'wallS': 797.5, 'peakTokS': 43467, 'usd': 0.54, 'hash': 'e764b6c2', 'status': 'complete', 'note': 'PubMedQA, Limitless, LAB-Bench, MedCalc, HealthBench'},
            {'id': 'oe-c', 'name': 'OE Slice C (oe1cz2-c)', 'suite': 1, 'zone': 'asia-northeast1-b', 'acc': 'v6e-4', 'chips': 4, 'items': 2619, 'tokens': 5106661, 'wallS': 796.3, 'peakTokS': 43702, 'usd': 0.54, 'hash': 'e764b6c2', 'status': 'complete', 'note': 'C-Eval (95.5%), MedCaseReasoning, RareBench'},
            {'id': 'oe-rec', 'name': 'OE Recovery (oe1ar2)', 'suite': 1, 'zone': 'us-east1-d', 'acc': 'v6e-8', 'chips': 8, 'items': 432, 'tokens': 971553, 'wallS': 70.5, 'peakTokS': 39745, 'usd': 0.32, 'hash': 'e764b6c2', 'status': 'recovered', 'note': 'Spot failover from GCS checkpoint in 70.5s'},
        ],
        'benches': [
            {
                'key': b[0], 'name': b[1], 'suite': b[2], 'slice': b[3],
                'pct': b[4], 'correct': b[5], 'n': b[6],
                'itemTokens': bench_item_tok[i], 'totalTokens': b[7],
                'rescues': b[8], 'closureFails': b[9], 'sliceLabel': b[10],
            }
            for i, b in enumerate(BENCHES)
        ],
        'models': [
            {'id': 'voltron-1.3', 'name': 'Voltron-1.3-mini', 'paramsB': 1.99, 'sizeGb': 1.50, 'silhouette': 'cylinder', 'status': 'LIVE', 'arch': 'LFM3 24L Hybrid (13 ShortConv k=7 · 5 Sliding-256 · 6 Full Attn)', 'speed': '216,014 tok/s (v6e-4) · 317.7 / 6,146 tok/s (M5 MLX)', 'route': 'functional-sr :8749 Shield + GCP TPU Swarm', 'reuse': 'Same-backbone LoRA cartridges + GCP replicas + C2C KV'},
            {'id': 'voltron-1.2', 'name': 'Voltron-1.2-mini', 'paramsB': 1.99, 'sizeGb': 1.50, 'silhouette': 'cylinder', 'status': 'ACTIVE', 'arch': 'LFM3 24L Hybrid (ShortConv + Sliding + Full Attn)', 'speed': '288.8 Q4 / 310.7 Q3-w2 tok/s (M5 MLX)', 'route': '10-Benchmark Parallel SFT Hill-Climb', 'reuse': 'Same LFM3 family topology'},
            {'id': 'inkling-2', 'name': 'Inkling-2-Mini', 'paramsB': 3.2, 'sizeGb': 3.70, 'silhouette': 'torus', 'status': 'CLIMBING', 'arch': '48-Visit Looped ShortConv + Sink/Window KV + MoE', 'speed': '47.5 tok/s (M5 mlx-dspark) · 113–126 tok/s (3090/4090)', 'route': 'Disagreement escalation pair w/ Voltron (:8749)', 'reuse': 'Intra-model 48-visit looped weight reuse'},
            {'id': 'hobbylm-140m', 'name': 'HobbyLM-Embed-140M', 'paramsB': 0.14, 'sizeGb': 0.084, 'silhouette': 'prism', 'status': 'ACTIVE', 'arch': '12L Dense Embedder (d=512, 84 MB quant)', 'speed': '8.13× MLX scheduling · 40/41 MTEB wins', 'route': 'Local Semantic Retrieval & Routing', 'reuse': 'Shared embedding index across fleet'},
            {'id': 'qwen3.5-4b', 'name': 'Qwen3.5-4B', 'paramsB': 4.2, 'sizeGb': 2.73, 'silhouette': 'stack', 'status': 'LIVE', 'arch': 'Q4_K_M GGUF (2.73 GB, 248k vocab)', 'speed': '1 ms local health · always-on Studio :11530', 'route': 'com.zer0.local-slm loopback lane', 'reuse': 'Distinct backbone · routed via functional-sr'},
            {'id': 'qwen3.8-27b', 'name': 'Qwen3.8-27B', 'paramsB': 27.0, 'sizeGb': 16.0, 'silhouette': 'stack', 'status': 'ACTIVE', 'arch': '4-bit MLX (~16 GB UMA)', 'speed': 'Studio mlx-dspark + free saturation cascade', 'route': 'Primary local synthesizer + Stoa clinical', 'reuse': 'Distinct backbone · routed via functional-sr'},
            {'id': 'qwen4-35b', 'name': 'Qwen4-35B-A3B', 'paramsB': 35.0, 'sizeGb': 32.15, 'silhouette': 'stack', 'status': 'FORKED', 'arch': '40L Hybrid DeltaNet + Sparse Attn · 256 MoE Experts (3B active)', 'speed': 'Upstream 40-layer Neural Atlas baseline (Model view)', 'route': 'Offline recorded traces in Model / Layer views', 'reuse': 'Distinct backbone · upstream visualizer'},
            {'id': 'zaya', 'name': 'Zaya (Target)', 'paramsB': 2.0, 'sizeGb': 1.5, 'silhouette': 'wireframe', 'status': 'TARGET', 'arch': 'Next-gen expansion beyond Voltron line', 'speed': 'Target: 216k tok/s GCP TPU parity', 'route': 'Queued post-training track', 'reuse': 'Planned TPU parity line'},
        ],
        'cartridges': [
            {'id': 'shield', 'name': 'Known-State Shield', 'sizeMb': 48, 'role': 'Loopback fast reflex resolver (:8749, <80ms target)', 'targets': 'Full-Attn Q/V + FFN w1/w2'},
            {'id': 'clinical', 'name': 'Stoa Clinical Evidence', 'sizeMb': 96, 'role': 'Multi-pass clinical synthesis & citation grounding', 'targets': 'Full-Attn Q/K/V/O + FFN'},
            {'id': 'reasoning', 'name': 'Math & Code Closure', 'sizeMb': 64, 'role': 'Structured verification & closure repair', 'targets': 'ShortConv out_proj + Full-Attn + FFN'},
            {'id': 'personal', 'name': 'z0 Personal Policy', 'sizeMb': 32, 'role': 'Provenance-backed personal routing & memory', 'targets': 'Full-Attn Q/V adapters'},
        ],
        'voltron': {
            'name': 'Voltron-1.3-mini',
            'revision': 'e764b6c2',
            'params': 1990000000,
            'hidden': lfm3['hidden_size'],
            'ff': lfm3['intermediate_size'],
            'heads': lfm3['num_attention_heads'],
            'kvHeads': lfm3['num_key_value_heads'],
            'headDim': lfm3['head_dim'],
            'vocab': lfm3['vocab_size'],
            'convK': lfm3['conv_L_cache'],
            'slidingWindow': lfm3['sliding_window'],
            'layerTypes': lfm3['layer_types'],
            'counts': {
                'conv': sum(1 for t in lfm3['layer_types'] if t == 'conv'),
                'sliding_attention': sum(1 for t in lfm3['layer_types'] if t == 'sliding_attention'),
                'full_attention': sum(1 for t in lfm3['layer_types'] if t == 'full_attention'),
            },
        },
        'inkling': {
            'name': 'Inkling-2-Mini',
            'hidden': 2304,
            'kvHeads': 8,
            'headDim': 128,
            'slidingWindow': 1024,
            'convK': 4,
            'visits': 48,
            'uniqueBlocks': 24,
            'prelude': 6,
            'coreStart': 6,
            'coreEnd': 18,
            'corePasses': 3,
            'epilogue': 6,
            'slidingVisits': 40,
            'globalVisits': 8,
            'summary': '24 unique physical blocks unrolled into 48 visits: 6 prelude + 12 core layers looped 3x (36 visits) + 6 epilogue = 48 visits (40 sliding w=1024 + 8 global, ShortConv k=4).',
        },
    }

    (ROOT / 'data/fleet_items.bin').write_bytes(bytes(buf))
    (ROOT / 'data/fleet_meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(f'Packed data/fleet_items.bin ({len(buf):,} bytes, 10,209 items) and data/fleet_meta.json')


if __name__ == '__main__':
    main()
