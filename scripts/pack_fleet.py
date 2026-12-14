#!/usr/bin/env python3
"""Pack verified Voltron-1.3-mini real weights, GCP trace & fleet metadata for Neural Atlas.

Outputs:
  data/fleet_items.bin     - 8 bytes/item x 10,209 items (81,672 B), zero prompts/PII
  data/voltron_weights.bin - Real strided BF16 weight crops from voltron-1.3-mini-v3-bf16/model.safetensors (114,688 B)
  data/fleet_meta.json     - Reconciled benchmarks, TPU slices, engine scaling ladder, fleet models, real Voltron tensor stats
"""
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOSSIER = Path.home() / '.hermes/profiles/tek/workspace/video-director/dossiers/voltron-gcp-swarm-prime'
LFM3_CFG = Path.home() / 'workspace/repos/lfm3-mlx/fixtures/voltron_1_3_config.json'
SAFETENSORS = Path.home() / '.local/share/z0int/models/voltron-1.3-mini-v3-bf16/model.safetensors'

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


def bf16_to_float(u16: int) -> float:
    return struct.unpack('<f', struct.pack('<I', u16 << 16))[0]


def sample_bf16_crop(f, data_base: int, meta: dict, rows: int, cols: int):
    """Read a real strided BF16 crop via f.seek() without mapping the 4 GB checkpoint."""
    shape = meta['shape']
    start, end = meta['data_offsets']
    total_elems = (end - start) // 2
    if len(shape) == 3:
        r_dim, c_dim = shape[0], shape[1] * shape[2]
    elif len(shape) == 2:
        r_dim, c_dim = shape[0], shape[1]
    else:
        r_dim, c_dim = shape[0], 1

    vals = []
    for ri in range(rows):
        src_r = int((ri + 0.5) * r_dim / rows)
        if src_r >= r_dim:
            src_r = r_dim - 1
        row_offset = data_base + start + src_r * c_dim * 2
        f.seek(row_offset)
        raw_row = f.read(c_dim * 2)
        for ci in range(cols):
            src_c = int((ci + 0.5) * c_dim / cols)
            if src_c >= c_dim:
                src_c = c_dim - 1
            u16 = struct.unpack_from('<H', raw_row, src_c * 2)[0]
            v = bf16_to_float(u16)
            if not math.isfinite(v):
                v = 0.0
            vals.append(v)

    n = len(vals)
    mean_abs = sum(abs(v) for v in vals) / max(1, n) or 1e-6
    rms = math.sqrt(sum(v * v for v in vals) / max(1, n))
    max_abs = max((abs(v) for v in vals), default=0.0)
    pos_frac = sum(1 for v in vals if v > 0) / max(1, n)

    encoded = bytearray(n)
    for idx, v in enumerate(vals):
        mag = abs(v) / mean_abs
        q = min(127, max(1, int(round((1.0 - math.exp(-mag * 0.92)) * 127))))
        s = q if v >= 0 else -q
        encoded[idx] = s & 0xFF
    return bytes(encoded), {
        'rms': round(rms, 5),
        'maxAbs': round(max_abs, 5),
        'posFrac': round(pos_frac, 4),
        'shape': shape,
        'params': total_elems,
    }


def extract_voltron_weights(lfm3: dict):
    with SAFETENSORS.open('rb') as f:
        hlen = struct.unpack('<Q', f.read(8))[0]
        hdr = json.loads(f.read(hlen))
        data_base = 8 + hlen

        wbuf = bytearray()
        embed_bytes, embed_stats = sample_bf16_crop(f, data_base, hdr['model.embed_tokens.weight'], 64, 32)
        wbuf.extend(embed_bytes)
        head_bytes, head_stats = sample_bf16_crop(f, data_base, hdr['lm_head.weight'], 64, 32)
        wbuf.extend(head_bytes)

        layer_types = lfm3['layer_types']
        layer_stats = []
        # 1. Main 32x64 face for all 24 layers
        for i, kind in enumerate(layer_types):
            key = f'model.layers.{i}.conv.out_proj.weight' if kind == 'conv' else f'model.layers.{i}.self_attn.q_proj.weight'
            b, st = sample_bf16_crop(f, data_base, hdr[key], 64, 32)
            wbuf.extend(b)
            layer_stats.append({'index': i, 'kind': kind, 'mainKey': key, **st, 'subs': []})

        # 2. Six 16x24 unfolded internal projection crops for each layer
        for i, kind in enumerate(layer_types):
            if kind == 'conv':
                sub_keys = [
                    ('in_proj', f'model.layers.{i}.conv.in_proj.weight'),
                    ('conv_k7', f'model.layers.{i}.conv.conv.weight'),
                    ('out_proj', f'model.layers.{i}.conv.out_proj.weight'),
                    ('ffn_w1', f'model.layers.{i}.feed_forward.w1.weight'),
                    ('ffn_w3', f'model.layers.{i}.feed_forward.w3.weight'),
                    ('ffn_w2', f'model.layers.{i}.feed_forward.w2.weight'),
                ]
            else:
                sub_keys = [
                    ('q_proj', f'model.layers.{i}.self_attn.q_proj.weight'),
                    ('k_proj', f'model.layers.{i}.self_attn.k_proj.weight'),
                    ('v_proj', f'model.layers.{i}.self_attn.v_proj.weight'),
                    ('o_proj', f'model.layers.{i}.self_attn.o_proj.weight'),
                    ('ffn_w1', f'model.layers.{i}.feed_forward.w1.weight'),
                    ('ffn_w2', f'model.layers.{i}.feed_forward.w2.weight'),
                ]
            for label, key in sub_keys:
                b, st = sample_bf16_crop(f, data_base, hdr[key], 24, 16)
                wbuf.extend(b)
                layer_stats[i]['subs'].append({'label': label, 'key': key, **st})

        # 3. 16x16 gate/kernel detail crop for each layer
        for i, kind in enumerate(layer_types):
            key = f'model.layers.{i}.conv.conv.weight' if kind == 'conv' else f'model.layers.{i}.self_attn.gate_proj.weight'
            b, st = sample_bf16_crop(f, data_base, hdr[key], 16, 16)
            wbuf.extend(b)
            layer_stats[i]['gateKey'] = key
            layer_stats[i]['gateStats'] = st

        # Exact parameter inventory from real checkpoint header
        def count_matching(fn):
            tot = 0
            for k, v in hdr.items():
                if k == '__metadata__':
                    continue
                if fn(k):
                    p = 1
                    for d in v['shape']:
                        p *= d
                    tot += p
            return tot

        param_groups = {
            'embed': count_matching(lambda k: k == 'model.embed_tokens.weight'),
            'lmHead': count_matching(lambda k: k == 'lm_head.weight'),
            'shortConv': count_matching(lambda k: '.conv.' in k),
            'slidingAttn': count_matching(
                lambda k: '.self_attn.' in k
                and any(k.startswith(f'model.layers.{i}.') for i, t in enumerate(layer_types) if t == 'sliding_attention')
            ),
            'fullAttn': count_matching(
                lambda k: '.self_attn.' in k
                and any(k.startswith(f'model.layers.{i}.') for i, t in enumerate(layer_types) if t == 'full_attention')
            ),
            'ffn': count_matching(lambda k: '.feed_forward.' in k),
            'norms': count_matching(lambda k: 'norm' in k),
            'total': count_matching(lambda k: True),
        }

    assert len(wbuf) == 2048 + 2048 + 24 * 2048 + 24 * 6 * 384 + 24 * 256, len(wbuf)
    return bytes(wbuf), embed_stats, head_stats, layer_stats, param_groups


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
        flags = 0 | (2 if cl else 0)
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

    assert len(core) == 1583 and len(oe) == 8626
    assert len(buf) == (1583 + 8626) * 8
    assert item_tok_core == 3507517, item_tok_core
    assert item_tok_oe == 15076038, item_tok_oe
    assert item_tok_core + item_tok_oe == 18583555
    assert rescues == [218, 1], rescues
    assert clo_misses == [38, 9], clo_misses
    assert solves == [1239, 2428], solves
    assert rubric_count == 250

    closure_tok_core = 3682962 - item_tok_core
    closure_tok_oe = 15076430 - item_tok_oe
    assert closure_tok_core == 175445 and closure_tok_oe == 392
    assert closure_tok_core + closure_tok_oe == 175837
    assert 18583555 + 175837 == 18759392

    wbytes, embed_stats, head_stats, layer_stats, param_groups = extract_voltron_weights(lfm3)

    meta = {
        'schema': 'neural-atlas-fleet-v2',
        'caption': 'The TPU swarm ran Voltron-1.3-mini (e764b6c2 · Exact BF16). Qwen models appear in the routing network and 40-layer reference atlas.',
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
            {'id': 'voltron-1.3', 'name': 'Voltron-1.3-mini', 'paramsB': 1.99, 'sizeGb': 1.50, 'atlas': 'voltron', 'status': 'LIVE', 'arch': 'LFM3 24L Hybrid (13 ShortConv k=7 · 5 Sliding-256 · 6 Full Attn)', 'speed': '216,014 tok/s (v6e-4) · 317.7 / 6,146 tok/s (M5 MLX)', 'route': 'functional-sr :8749 Shield + GCP TPU Swarm', 'reuse': 'Same-backbone LoRA cartridges + GCP replicas + C2C KV'},
            {'id': 'voltron-1.2', 'name': 'Voltron-1.2-mini', 'paramsB': 1.99, 'sizeGb': 1.50, 'atlas': 'voltron', 'status': 'ACTIVE', 'arch': 'LFM3 24L Hybrid (ShortConv + Sliding + Full Attn)', 'speed': '288.8 Q4 / 310.7 Q3-w2 tok/s (M5 MLX)', 'route': '10-Benchmark Parallel SFT Hill-Climb', 'reuse': 'Same LFM3 family topology'},
            {'id': 'inkling-2', 'name': 'Inkling-2-Mini', 'paramsB': 3.2, 'sizeGb': 3.70, 'atlas': 'inkling', 'status': 'CLIMBING', 'arch': '48-Visit Looped ShortConv + Sink/Window KV + MoE', 'speed': '47.5 tok/s (M5 mlx-dspark) · 113–126 tok/s (3090/4090)', 'route': 'Disagreement escalation pair w/ Voltron (:8749)', 'reuse': 'Intra-model 48-visit looped weight reuse'},
            {'id': 'hobbylm-140m', 'name': 'HobbyLM-Embed-140M', 'paramsB': 0.14, 'sizeGb': 0.084, 'atlas': None, 'status': 'ACTIVE', 'arch': '12L Dense Embedder (d=512, 84 MB quant)', 'speed': '8.13× MLX scheduling · 40/41 MTEB wins', 'route': 'Local Semantic Retrieval & Routing', 'reuse': 'Shared embedding index across fleet'},
            {'id': 'qwen3.5-4b', 'name': 'Qwen3.5-4B', 'paramsB': 4.2, 'sizeGb': 2.73, 'atlas': None, 'status': 'LIVE', 'arch': 'Q4_K_M GGUF (2.73 GB, 248k vocab)', 'speed': '1 ms local health · always-on Studio :11530', 'route': 'com.zer0.local-slm loopback lane', 'reuse': 'Distinct backbone · routed via functional-sr'},
            {'id': 'qwen3.8-27b', 'name': 'Qwen3.8-27B', 'paramsB': 27.0, 'sizeGb': 16.0, 'atlas': None, 'status': 'ACTIVE', 'arch': '4-bit MLX (~16 GB UMA)', 'speed': 'Studio mlx-dspark + free saturation cascade', 'route': 'Primary local synthesizer + Stoa clinical', 'reuse': 'Distinct backbone · routed via functional-sr'},
            {'id': 'qwen4-35b', 'name': 'Qwen4-35B-A3B', 'paramsB': 35.0, 'sizeGb': 32.15, 'atlas': 'qwen4', 'status': 'REFERENCE', 'arch': '40L Hybrid DeltaNet + Sparse Attn · 256 MoE Experts (3B active)', 'speed': '40-layer Neural Atlas recorded reference', 'route': 'Offline recorded traces in Model / Layer views', 'reuse': 'Distinct backbone · upstream reference'},
            {'id': 'zaya', 'name': 'Zaya (Target)', 'paramsB': 2.0, 'sizeGb': 1.5, 'atlas': None, 'status': 'TARGET', 'arch': 'Next-gen expansion beyond Voltron line', 'speed': 'Target: 216k tok/s GCP TPU parity', 'route': 'Queued post-training track', 'reuse': 'Planned TPU parity line'},
        ],
        'cartridges': [
            {'id': 'shield', 'name': 'Known-State Shield', 'sizeMb': 48, 'role': 'Loopback fast reflex resolver (:8749, <80ms target)', 'targets': 'Full-Attn Q/V + FFN w1/w2', 'layerFilter': 'full_attention'},
            {'id': 'clinical', 'name': 'Stoa Clinical Evidence', 'sizeMb': 96, 'role': 'Multi-pass clinical synthesis & citation grounding', 'targets': 'Full-Attn Q/K/V/O + Sliding + FFN', 'layerFilter': 'attention'},
            {'id': 'reasoning', 'name': 'Math & Code Closure', 'sizeMb': 64, 'role': 'Structured verification & closure repair', 'targets': 'ShortConv out_proj + Full-Attn + FFN', 'layerFilter': 'all'},
            {'id': 'personal', 'name': 'z0 Personal Policy', 'sizeMb': 32, 'role': 'Provenance-backed personal routing & memory', 'targets': 'Full-Attn Q/V adapters', 'layerFilter': 'full_attention'},
        ],
        'voltron': {
            'name': 'Voltron-1.3-mini',
            'revision': 'e764b6c2',
            'params': param_groups['total'],
            'paramGroups': param_groups,
            'hidden': lfm3['hidden_size'],
            'ff': lfm3['intermediate_size'],
            'heads': lfm3['num_attention_heads'],
            'kvHeads': lfm3['num_key_value_heads'],
            'headDim': lfm3['head_dim'],
            'vocab': lfm3['vocab_size'],
            'convK': lfm3['conv_L_cache'],
            'slidingWindow': lfm3['sliding_window'],
            'layerTypes': lfm3['layer_types'],
            'embedStats': embed_stats,
            'headStats': head_stats,
            'layerStats': layer_stats,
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
    (ROOT / 'data/voltron_weights.bin').write_bytes(wbytes)
    (ROOT / 'data/fleet_meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(
        f'Packed data/fleet_items.bin ({len(buf):,} B), data/voltron_weights.bin ({len(wbytes):,} B, '
        f'{param_groups["total"]:,} exact Voltron params), and data/fleet_meta.json'
    )


if __name__ == '__main__':
    main()
