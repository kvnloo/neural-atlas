"""Local Atlas bridge. No request logs, prompt persistence or upstream proxying."""
import argparse
import base64
import gc
import json

import re
import subprocess
import sys
import threading
import time
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
REPOS = Path.home() / 'workspace/repos'
SNAP = Path.home() / '.local/share/z0int/models/voltron-1.3-mini-v3-bf16'
PUBLIC = ('The quick brown fox', 'A neural network is')
LOCAL = '127.0.0.1'


def encode(value):
    return json.dumps(value, separators=(',', ':'), allow_nan=False).encode()


def fetch(path):
    conn = HTTPConnection(LOCAL, 8749, timeout=2)
    try:
        conn.request('GET', path)
        response = conn.getresponse()
        if response.status not in (200, 503):
            raise ValueError('upstream unavailable')
        return json.load(response)
    finally:
        conn.close()


_GATE_CACHE = {'ts': 0.0, 'admitted': None, 'reason': ''}


def gate_status():
    now = time.monotonic()
    if now - _GATE_CACHE['ts'] < 10.0 and _GATE_CACHE['admitted'] is not None:
        return _GATE_CACHE['admitted'], _GATE_CACHE['reason']
    try:
        check = subprocess.run(
            ['python3', str(REPOS / 'home/tools/llm_gate.py'), '--check-only', '--role', 'batch', '--expect-gb', '2.5'],
            capture_output=True,
            text=True,
            timeout=10,
        )
        parsed = json.loads(check.stdout or '{}')
        admitted = check.returncode == 0 and parsed.get('verdict') in ('admit', 'allow')
        reason = '' if admitted else str(parsed.get('reason') or 'llm_gate refused MLX load')
    except Exception:
        admitted, reason = False, 'llm_gate check unavailable'
    _GATE_CACHE.update(ts=now, admitted=admitted, reason=reason)
    return admitted, reason


def status():
    # Explicit numeric/boolean projection; never forward upstream strings.
    mlx_ok, mlx_reason = gate_status()
    try:
        health = fetch('/health')
        shield = fetch('/v1/shield/status')
        models = fetch('/v1/models')['data']
        outcomes = fetch('/v1/outcomes')
        t = shield['telemetry']
        nodes = health['upstreams']
        data = {key: t.get(key) for key in ('total_requests', 'lat_p50_ms', 'lat_p99_ms',
                                            'under_80ms_rate', 'shadow_would_resolve')}
        data.update(connected=True, healthy=health['status'] == 'ok',
                    enabled=shield['enabled'], loaded=shield['backend_loaded'],
                    shadow=shield['shadow_only'], measured=outcomes['endpoints_measured'],
                    free=sum(m['endpoint_kind'] == 'sr_free' for m in models),
                    abstain=sum(n for k, n in t['by_shadow_status'].items() if k.startswith('abstain_')),
                    mlx_admitted=mlx_ok,
                    local=nodes.get('local', {}).get('ok'),
                    peer=nodes.get('mbp_live', {}).get('ok'),
                    backup=nodes.get('mbp_shadow', {}).get('ok'))
        if all(type(v) in (int, float, bool, type(None)) for v in data.values()):
            if not mlx_ok:
                data['mlx_reason'] = 'llm_gate refused MLX load'
            return data
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        pass
    return {'connected': False, 'mlx_admitted': mlx_ok, 'mlx_reason': '' if mlx_ok else 'llm_gate refused MLX load'}


class Refused(Exception):
    pass


def load():
    check = subprocess.run(['python3', str(REPOS / 'home/tools/llm_gate.py'), '--check-only',
                            '--role', 'batch', '--expect-gb', '2.5'],
                           capture_output=True, timeout=15)
    if check.returncode or json.loads(check.stdout).get('verdict') not in ('admit', 'allow'):
        raise Refused('MLX load refused by memory guard')
    sys.path.insert(0, str(REPOS / 'lfm3-mlx'))
    import mlx.core as mx
    from lfm3_mlx.model import build
    from tokenizers import Tokenizer
    tokenizer = Tokenizer.from_file(str(SNAP / 'tokenizer.json'))
    model, _ = build(str(SNAP), maxT=512, bits=4, gs=64)
    gc.collect()
    mx.clear_cache()
    return model, tokenizer


def step(model, tok, cache, token):
    """One causal position, including prompt positions for the triangular map."""
    import mlx.core as mx
    from lfm3_mlx.model import rope
    start = time.perf_counter()
    off = cache['off']
    x = model.embed_tokens(mx.array([[token]]))
    arrays = {'embedding': x}
    samples = []
    for i, layer in enumerate(model.layers):
        state = cache['layers'][i]
        h = layer.operator_norm(x)
        if layer.kind == 'conv':
            op, cache['layers'][i] = layer.conv(h, state)
            b, c, _ = mx.split(layer.conv.in_proj(h), 3, axis=-1)
            row = dict(b=mx.linalg.norm(b.astype(mx.float32)), c=mx.linalg.norm(c.astype(mx.float32)),
                       taps=mx.linalg.norm(layer.conv.full[0].astype(mx.float32), axis=-1))
        else:
            a = layer.self_attn
            cos, sin = (v[off:off+1] for v in model.rt['slide' if a.win else 'full'])
            op = a(h, cos, sin, state, off)
            q = rope(a.q_norm(a.q_proj(h).reshape(1, 1, a.H, a.hd)).transpose(0, 2, 1, 3), cos, sin)
            lo = max(0, off + 1 - a.win) if a.win else 0
            keys = state[0][:, :, lo:off+1, :]
            scores = q.astype(mx.float32) @ mx.repeat(keys, a.H // a.KV, axis=1).astype(mx.float32).swapaxes(-2, -1)
            row = dict(gates=mx.sigmoid(a.gate_proj(h))[0, 0], weights=mx.softmax(scores * a.scale, axis=-1)[0, :, 0])
        x = x + layer.post_operator_norm(op)
        x = x + layer.post_ffn_norm(layer.feed_forward(layer.ffn_norm(x)))
        row.update(norm=mx.linalg.norm(op.astype(mx.float32)), sample=op[0, 0, ::32])
        samples.append(row)
        arrays[str(i)] = x
    cache['off'] += 1
    arrays['readout'] = model.embedding_norm(x)
    logits = model.lm_head(arrays['readout'])[0, 0].astype(mx.float32)
    ids = mx.argsort(-logits)[:10]
    scores, probs = logits[ids], mx.softmax(logits)[ids]
    packed = mx.concatenate([v.reshape(-1) for v in arrays.values()]).astype(mx.float16)
    mx.eval(packed, samples, ids, scores, probs, cache['layers'])
    elapsed = time.perf_counter() - start
    decode = lambda n: tok.decode([n], skip_special_tokens=False)
    return dict(position=off, token=decode(token), id=token, ms=elapsed*1000, tps=1/elapsed,
                vectors=base64.b64encode(memoryview(packed).cast('B')).decode(),
                layers=[{k: v.astype(mx.float32).tolist() for k, v in row.items()} for row in samples],
                top=[dict(id=n, token=decode(n), logit=l, probability=p)
                     for n, l, p in zip(ids.tolist(), scores.tolist(), probs.tolist())])


class Engine:
    def __init__(self, idle):
        self.lock = threading.Lock()
        self.loaded = None
        self.timer = None
        self.idle = idle

    def unload(self):
        with self.lock:
            if self.timer is threading.current_thread() and self.loaded:
                import mlx.core as mx
                self.loaded = None
                gc.collect()
                mx.clear_cache()

    def stream(self, prompt, count):
        if not self.lock.acquire(False):
            raise Refused('Decoder busy')
        try:
            if self.timer:
                self.timer.cancel()
            if not self.loaded:
                self.loaded = load()
            model, tok = self.loaded
            ids = tok.encode(prompt, add_special_tokens=False).ids
            if not ids or len(ids) + count > model.maxT:
                raise Refused('Use a shorter prompt')
            cache = model.new_cache(1)
            for pos in range(len(ids) + count - 1):
                frame = step(model, tok, cache, ids[pos] if pos < len(ids) else nxt)
                nxt = frame['top'][0]['id']
                frame['predicting'] = pos >= len(ids) - 1
                yield frame
                if frame['predicting'] and nxt == 124900:
                    break
        finally:
            if self.loaded:
                self.timer = threading.Timer(self.idle, self.unload)
                self.timer.daemon = True
                self.timer.start()
            self.lock.release()


class Server(ThreadingHTTPServer):
    engine: Engine


class Handler(BaseHTTPRequestHandler):
    server: Server

    def log_message(self, format, *args):
        pass

    def begin(self, mime):
        self.send_response(200)
        if self.headers.get('Origin'):
            self.send_header('Access-Control-Allow-Origin', self.headers['Origin'])
        self.send_header('Content-Type', mime)
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()

    def event(self, value):
        self.wfile.write(b'data: ' + encode(value) + b'\n\n')
        self.wfile.flush()

    def do_GET(self):
        port = self.server.server_port
        origin = self.headers.get('Origin', 'null')
        if self.headers.get('Host') not in (f'{LOCAL}:{port}', f'localhost:{port}') or not re.fullmatch(
                r'null|https?://(?:localhost|127\.0\.0\.1)(?::\d+)?', origin):
            return self.send_error(403)
        self.connection.settimeout(15)
        url = urlsplit(self.path)
        if url.path in ('/', '/index.html'):
            self.begin('text/html; charset=utf-8')
            return self.wfile.write((ROOT / 'index.html').read_bytes())
        if url.path in ('/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'):
            self.begin('image/png' if url.path.endswith('.png') else 'application/manifest+json')
            return self.wfile.write((ROOT / url.path[1:]).read_bytes())
        if url.path == '/api/slm/status':
            self.begin('application/json')
            return self.wfile.write(encode(status()))
        try:
            if url.path == '/api/slm/events':
                self.begin('text/event-stream')
                while True:
                    self.event(status())
                    time.sleep(2)
            if url.path != '/api/voltron/stream':
                return self.send_error(404)
            args = parse_qs(url.query)
            prompt = args.get('prompt', [''])[0]
            count = args.get('max_tokens', ['16'])[0]
            if not 0 < len(prompt.strip()) <= 2048 or len(prompt) > 2048 or not re.fullmatch('[0-9]{1,3}', count) or not 1 <= int(count) <= 128:
                return self.send_error(400)
            self.begin('text/event-stream')
            for frame in self.server.engine.stream(prompt, int(count)):
                self.event(frame)
            self.event({'done': True})
        except (BrokenPipeError, ConnectionResetError, TimeoutError):
            return
        except Refused as exc:
            self.event({'error': str(exc)})
        except Exception:
            self.event({'error': 'Bridge unavailable'})


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('--port', type=int, default=4175)
    cli.add_argument('--idle-unload-s', type=int, default=180)
    cli.add_argument('--export', action='store_true')
    args = cli.parse_args()
    engine = Engine(max(1, args.idle_unload_s))
    if args.export:
        recordings = [dict(prompt=p, frames=list(engine.stream(p, 6))) for p in PUBLIC]
        path = ROOT / 'recordings/voltron.json'
        path.parent.mkdir(exist_ok=True)
        path.write_bytes(encode(recordings))
        return
    with Server((LOCAL, args.port), Handler) as server:
        server.engine = engine
        print(f'Atlas: http://{LOCAL}:{server.server_port}/', flush=True)
        server.serve_forever()


if __name__ == '__main__':
    main()
