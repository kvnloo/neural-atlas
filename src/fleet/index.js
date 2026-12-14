import { loadFleetData, OUTCOME_META } from './data.js'
import { createLiveBridge } from './live.js'
import { FleetScene } from './scene.js'

const STOPS = [
  {
    id: 'network',
    num: '01',
    label: 'Network',
    sub: 'Distinct backbones · dashed routing & disagreement only',
  },
  {
    id: 'swarm',
    num: '02',
    label: 'GCP Swarm & Trace',
    sub: '10,209 real items · 18.76M tokens · $2.76 Spot TPU (aligned at launch)',
  },
  {
    id: 'backbone',
    num: '03',
    label: 'Backbone & LoRA',
    sub: '1.50 GB stationary Voltron backbone + sliding 30–120 MB cartridges + C2C audio KV',
  },
  {
    id: 'live',
    num: '04',
    label: 'Loop & 24L Live',
    sub: 'Voltron-1.3-mini 24L hybrid RT unfold & Inkling-2-Mini 48-visit looped depth',
  },
]

const fmt = n => (n == null ? '—' : Math.round(n).toLocaleString('en-US'))

export function mountFleet(container) {
  let mounted = false
  let data = null
  let scene = null
  let bridge = null
  let currentStop = 'network'
  let subModel = 'voltron'
  let inklingMode = 'physical'
  let selectedModelId = 'voltron-1.3'
  let selectedCartridge = 0
  let selectedLayer = 2
  let selectedItem = -1
  let benchFilter = -1
  let frontierS = 797.5

  function renderShell() {
    container.innerHTML = `
      <div class="fleet-stage">
        <div class="fleet-head">
          <div class="fleet-title-group">
            <h1>Architecture of Reuse</h1>
            <p class="fleet-subtitle" id="fleet-sub">${STOPS[0].sub}</p>
          </div>
          <div class="fleet-rail" role="tablist" aria-label="Architecture zoom stops">
            ${STOPS.map(
              (s, i) =>
                `<button type="button" class="fleet-stop" data-stop="${s.id}" ${i === 0 ? 'aria-current="step"' : ''}><span class="num">${s.num}</span>${s.label}</button>`,
            ).join('')}
            <button type="button" class="fleet-chip" id="fleet-connect" data-mode="offline" title="Connect to local Studio Voltron RT bridge (127.0.0.1:4175)">
              <i class="dot"></i><span id="fleet-chip-text">Offline · Connect</span>
            </button>
          </div>
        </div>

        <div class="fleet-viewport" id="fleet-viewport">
          <div class="fleet-labels" id="fleet-labels"></div>
          <div class="fleet-overlay-bottom">
            <div class="fleet-legend" id="fleet-legend"></div>
            <div class="fleet-subbar" id="fleet-subbar" hidden></div>
          </div>
        </div>

        <div class="fleet-caption-bar">
          <span id="fleet-caption">${data.meta.caption}</span>
          <span class="fleet-equation" title="Item tokens + closure tokens = grand total">
            <span>18,583,555 item + 175,837 closure = <b>18,759,392</b> tok · $2.76</span>
            <span class="fleet-eq-bar" aria-hidden="true"><span class="fleet-eq-item"></span><span class="fleet-eq-closure"></span></span>
          </span>
        </div>
      </div>

      <aside class="fleet-inspector" aria-label="Fleet architecture inspector">
        <div class="fleet-ins-head">
          <h2 id="fleet-ins-title">Heterogeneous SLM Network</h2>
          <span class="fleet-badge" id="fleet-ins-badge">8 models</span>
        </div>
        <div class="fleet-ins-body" id="fleet-ins-body"></div>
      </aside>
    `
  }

  function renderLegend() {
    const leg = container.querySelector('#fleet-legend')
    const sub = container.querySelector('#fleet-subbar')
    if (currentStop === 'network') {
      leg.innerHTML = `
        <span><i class="solid" style="background:#5be9d6"></i>Weights (distinct silhouettes)</span>
        <span><i class="dashed"></i>Routing / escalation messages</span>
        <span><i class="solid" style="border:1px dashed #f6c674;background:transparent"></i>Target model</span>
      `
      sub.hidden = true
    } else if (currentStop === 'swarm') {
      leg.innerHTML = OUTCOME_META.map(
        o => `<span><i style="background:${o.color}"></i>${o.label}</span>`,
      ).join('')
      sub.hidden = false
      sub.innerHTML = `
        <label class="fleet-scrubber">
          <span>Frontier</span>
          <input type="range" id="fleet-frontier" min="50" max="797.5" step="0.5" value="${frontierS}" aria-label="Batch frontier elapsed seconds" />
          <span id="fleet-frontier-val">${frontierS.toFixed(1)}s</span>
        </label>
        <button type="button" class="fleet-pill ${benchFilter === -1 ? 'active' : ''}" data-bf="-1">All 16</button>
        <button type="button" class="fleet-pill ${benchFilter === 1 ? 'active' : ''}" data-bf="1">MATH-500</button>
        <button type="button" class="fleet-pill ${benchFilter === 15 ? 'active' : ''}" data-bf="15">RareBench</button>
      `
      sub.querySelector('#fleet-frontier').addEventListener('input', e => {
        frontierS = parseFloat(e.target.value)
        sub.querySelector('#fleet-frontier-val').textContent = `${frontierS.toFixed(1)}s`
        scene.setSwarmControls({ frontierS })
      })
      sub.querySelectorAll('[data-bf]').forEach(btn =>
        btn.addEventListener('click', () => {
          benchFilter = +btn.dataset.bf
          selectedItem = -1
          scene.setSwarmControls({ benchFilter, selectedItem })
          renderLegend()
          renderInspector()
        }),
      )
    } else if (currentStop === 'backbone') {
      leg.innerHTML = `
        <span><i class="solid" style="background:#4de6cf"></i>ShortConv (13)</span>
        <span><i class="solid" style="background:#60b9ff"></i>Sliding-256 (5)</span>
        <span><i class="solid" style="background:#b191ff"></i>Full Attn (6)</span>
        <span><i class="solid" style="background:#ffc578"></i>LoRA Cartridge (W + ΔW)</span>
        <span><i class="band" style="background:#c084fc"></i>C2C Audio KV</span>
      `
      sub.hidden = false
      sub.innerHTML = data.meta.cartridges
        .map(
          (c, i) =>
            `<button type="button" class="fleet-pill ${i === selectedCartridge ? 'active' : ''}" data-cart="${i}">${c.name}</button>`,
        )
        .join('')
      sub.querySelectorAll('[data-cart]').forEach(btn =>
        btn.addEventListener('click', () => {
          selectedCartridge = +btn.dataset.cart
          scene.setCartridge(selectedCartridge)
          renderLegend()
          renderInspector()
        }),
      )
    } else {
      leg.innerHTML =
        subModel === 'voltron'
          ? `<span><i class="solid" style="background:#4de6cf"></i>ShortConv k=7 (13)</span>
             <span><i class="solid" style="background:#60b9ff"></i>Sliding w=256 (5)</span>
             <span><i class="solid" style="background:#b191ff"></i>Full Attn RoPE 0.5 (6)</span>`
          : `<span><i class="solid" style="background:#4de6cf"></i>Prelude (6)</span>
             <span><i class="solid" style="background:#68c4ff"></i>Looped Core (12 × 3 passes)</span>
             <span><i class="solid" style="background:#b191ff"></i>Epilogue (6)</span>`
      sub.hidden = false
      sub.innerHTML = `
        <button type="button" class="fleet-pill ${subModel === 'voltron' ? 'active' : ''}" data-subm="voltron">Voltron-1.3 (24L)</button>
        <button type="button" class="fleet-pill ${subModel === 'inkling' ? 'active' : ''}" data-subm="inkling">Inkling-2 (48-Visit Loop)</button>
        ${
          subModel === 'inkling'
            ? `<button type="button" class="fleet-pill ${inklingMode === 'physical' ? 'active' : ''}" data-imode="physical">Physical (24)</button>
               <button type="button" class="fleet-pill ${inklingMode === 'unrolled' ? 'active' : ''}" data-imode="unrolled">Unrolled (48)</button>`
            : ''
        }
      `
      sub.querySelectorAll('[data-subm]').forEach(btn =>
        btn.addEventListener('click', () => {
          subModel = btn.dataset.subm
          scene.setSubModel(subModel)
          renderLegend()
          renderInspector()
        }),
      )
      sub.querySelectorAll('[data-imode]').forEach(btn =>
        btn.addEventListener('click', () => {
          inklingMode = btn.dataset.imode
          scene.setInklingMode(inklingMode)
          renderLegend()
          renderInspector()
        }),
      )
    }
  }

  function renderInspector() {
    const title = container.querySelector('#fleet-ins-title')
    const badge = container.querySelector('#fleet-ins-badge')
    const body = container.querySelector('#fleet-ins-body')
    const { meta, items } = data

    if (currentStop === 'network') {
      const m = meta.models.find(x => x.id === selectedModelId) || meta.models[0]
      title.textContent = 'Heterogeneous SLM Network'
      badge.textContent = m.status
      badge.className = `fleet-badge ${m.status === 'LIVE' ? 'live' : m.status === 'CLIMBING' ? 'warn' : ''}`
      body.innerHTML = `
        <div class="fleet-card">
          <h3>${m.name}</h3>
          <dl class="fleet-kv">
            <dt>Parameters</dt><dd>${m.paramsB}B (${m.sizeGb} GB)</dd>
            <dt>Measured Speed</dt><dd>${m.speed}</dd>
            <dt>Route</dt><dd>${m.route}</dd>
          </dl>
          <p class="fleet-note" style="margin-top:8px"><b>Architecture:</b> ${m.arch}</p>
          <p class="fleet-note" style="margin-top:4px"><b>Reuse class:</b> ${m.reuse}</p>
        </div>
        <div class="fleet-card">
          <h3>Active Fleet (Zero Shared Base Weights)</h3>
          <div class="fleet-list">
            ${meta.models
              .map(
                row =>
                  `<button type="button" class="fleet-row-btn ${row.id === m.id ? 'active' : ''}" data-mid="${row.id}"><span>${row.name}</span><span class="mono">${row.status}</span></button>`,
              )
              .join('')}
          </div>
        </div>
      `
      body.querySelectorAll('[data-mid]').forEach(btn =>
        btn.addEventListener('click', () => {
          selectedModelId = btn.dataset.mid
          scene.selectedModelId = selectedModelId
          scene.renderLabels()
          renderInspector()
        }),
      )
      return
    }

    if (currentStop === 'swarm') {
      title.textContent = 'GCP Spot TPU Swarm & Trace'
      badge.textContent = '10,209 items'
      badge.className = 'fleet-badge live'
      const acc = meta.accounting
      const ep = meta.enginePeak

      let pickedHtml = `<p class="fleet-note">Click any of the 10,209 real points in the dual galaxies to inspect its provenance (item order within real batch frontiers; zero per-item timestamps fabricated).</p>`
      if (selectedItem >= 0) {
        const bi = items.bench[selectedItem]
        const sl = items.slice[selectedItem]
        const out = items.outcome[selectedItem]
        const nt = items.tokens[selectedItem]
        const b = meta.benches[bi]
        const s = meta.slices[sl]
        pickedHtml = `
          <dl class="fleet-kv">
            <dt>Item #</dt><dd>${fmt(selectedItem + 1)} / 10,209</dd>
            <dt>Benchmark</dt><dd>${b.name}</dd>
            <dt>Generated tokens</dt><dd>${fmt(nt)}</dd>
            <dt>Outcome</dt><dd style="color:${OUTCOME_META[out].color}">${OUTCOME_META[out].label}</dd>
            <dt>TPU Slice</dt><dd>${s.name} (${s.acc})</dd>
            <dt>Zone · Checkpoint</dt><dd>${s.zone} · ${s.hash}</dd>
            <dt>Slice Wall Time</dt><dd>${s.wallS}s</dd>
          </dl>`
      }

      body.innerHTML = `
        <div class="fleet-card">
          <h3>Selected Item Provenance</h3>
          ${pickedHtml}
        </div>
        <div class="fleet-card">
          <h3>Reconciled Eval Totals ($${acc.spotUsdTotal} Spot TPU)</h3>
          <dl class="fleet-kv">
            <dt>Eval peak (12-chip OE)</dt><dd>${fmt(acc.evalPeakOeConcurrentTokS)} tok/s</dd>
            <dt>Eval peak (Core v6e-4)</dt><dd>${fmt(acc.evalPeakCoreTokS)} tok/s</dd>
            <dt>Item tokens</dt><dd>${fmt(acc.itemTokensTotal)}</dd>
            <dt>Closure tokens (hatched)</dt><dd>+${fmt(acc.closureTokensTotal)}</dd>
            <dt>Grand total tokens</dt><dd>${fmt(acc.grandTotalTokens)}</dd>
            <dt>MATH-500 closures</dt><dd>218 rescued (39.8%→83.4%) · 38 miss</dd>
            <dt>OE closures</dt><dd>1 PubMedQA rescue · 9 MedCalc miss</dd>
            <dt>HealthBench / RareBench</dt><dd>250 rubric · 0.0% (2.96M tok)</dd>
          </dl>
        </div>
        <div class="fleet-card">
          <h3>Separate Engine Peak (t_f14a9829 · Not Eval Envelope)</h3>
          <dl class="fleet-kv">
            <dt>v6e-4 JAX BF16 (B=2048)</dt><dd>${fmt(ep.v6e4TokS)} tok/s</dd>
            <dt>v6e-1 per-chip (B=512)</dt><dd>${fmt(ep.v6e1TokS)} tok/s</dd>
            <dt>Economics · Parity</dt><dd>401.7M tok/$ · KL ${ep.meanKl}</dd>
            <dt>A100 / L4 / Studio M5</dt><dd>24.1k / 6.4k / 6.1k tok/s</dd>
          </dl>
          <div class="fleet-ladder">
            ${ep.ladder
              .map(
                r =>
                  `<div class="fleet-ladder-row"><span>${r.label}</span><div class="fleet-ladder-track"><div class="fleet-ladder-fill" style="width:${((r.jax / ep.v6e4TokS) * 100).toFixed(1)}%"></div></div><span style="text-align:right">${fmt(r.jax)}</span></div>`,
              )
              .join('')}
          </div>
        </div>
        <div class="fleet-card">
          <h3>Filter by Benchmark (16 Suites)</h3>
          <div class="fleet-list">
            <button type="button" class="fleet-row-btn ${benchFilter === -1 ? 'active' : ''}" data-ibf="-1"><span>All 16 Benchmarks</span><span class="mono">10,209</span></button>
            ${meta.benches
              .map(
                (b, i) =>
                  `<button type="button" class="fleet-row-btn ${benchFilter === i ? 'active' : ''}" data-ibf="${i}"><span>${b.name}</span><span class="mono">${b.pct == null ? 'rubric' : b.pct.toFixed(1) + '%'} · ${fmt(b.n)}</span></button>`,
              )
              .join('')}
          </div>
        </div>
      `
      body.querySelectorAll('[data-ibf]').forEach(btn =>
        btn.addEventListener('click', () => {
          benchFilter = +btn.dataset.ibf
          selectedItem = -1
          scene.setSwarmControls({ benchFilter, selectedItem })
          renderLegend()
          renderInspector()
        }),
      )
      return
    }

    if (currentStop === 'backbone') {
      const c = meta.cartridges[selectedCartridge]
      title.textContent = 'Shared Backbone & Cartridges'
      badge.textContent = '1.50 GB + ΔW'
      badge.className = 'fleet-badge live'
      body.innerHTML = `
        <div class="fleet-card">
          <h3>Active LoRA Cartridge · W_eff = W_base + ΔW</h3>
          <dl class="fleet-kv">
            <dt>Cartridge</dt><dd>${c.name}</dd>
            <dt>Adapter size</dt><dd>${c.sizeMb} MB (${((c.sizeMb / 1500) * 100).toFixed(1)}% of base)</dd>
            <dt>Target modules</dt><dd>${c.targets}</dd>
          </dl>
          <p class="fleet-note" style="margin-top:8px">${c.role}</p>
        </div>
        <div class="fleet-card">
          <h3>Same-Lineage Audio C2C KV State</h3>
          <dl class="fleet-kv">
            <dt>Bridge</dt><dd>Voltron ↔ LFM3-Audio-2B</dd>
            <dt>Transferred layers</dt><dd>6 Full-Attention layers only</dd>
            <dt>Measured linear parity</dt><dd>98.3% linear (92.0% identity)</dd>
          </dl>
          <p class="fleet-note" style="margin-top:6px">State transfer across shared LFM3 lineage & 128k tokenizer — distinct from parameter sharing.</p>
        </div>
      `
      return
    }

    // Stop 4: Loop & 24L Live
    const bs = bridge.state
    if (subModel === 'inkling') {
      const ink = meta.inkling
      title.textContent = 'Inkling-2-Mini · Looped Depth'
      badge.textContent = inklingMode === 'physical' ? '24 blocks' : '48 visits'
      badge.className = 'fleet-badge live'
      body.innerHTML = `
        <div class="fleet-card">
          <h3>Intra-Model Weight Reuse (Verified Layout)</h3>
          <dl class="fleet-kv">
            <dt>Unique physical layers</dt><dd>${ink.uniqueBlocks}</dd>
            <dt>Unrolled depth visits</dt><dd>${ink.visits}</dd>
            <dt>Schedule</dt><dd>${ink.prelude} pre + (${ink.coreEnd - ink.coreStart} × ${ink.corePasses}) + ${ink.epilogue} post</dd>
            <dt>Attention mix</dt><dd>${ink.slidingVisits} sliding (w=${ink.slidingWindow}) + ${ink.globalVisits} global</dd>
            <dt>Hidden / KV / ShortConv</dt><dd>${ink.hidden} · ${ink.kvHeads} KV · k=${ink.convK}</dd>
          </dl>
          <p class="fleet-note" style="margin-top:8px">${ink.summary}</p>
        </div>
      `
      return
    }

    const v = meta.voltron
    const kind = v.layerTypes[selectedLayer]
    const frame = bs.activeFrame >= 0 ? bs.frames[bs.activeFrame] : null
    const layerAct = frame?.layers?.[selectedLayer]

    title.textContent = 'Voltron-1.3-mini · 24L RT'
    badge.textContent = bs.mode === 'live' ? 'LIVE MLX' : bs.mode === 'telemetry' ? 'MLX SHED' : 'OFFLINE'
    badge.className = `fleet-badge ${bs.mode === 'live' ? 'live' : bs.mode === 'telemetry' ? 'warn' : ''}`

    const tel = bs.telemetry
    const telHtml =
      tel && tel.connected
        ? `<dl class="fleet-kv">
            <dt>functional-sr :8749</dt><dd>${tel.healthy ? 'OK' : 'Degraded'}</dd>
            <dt>Voltron Shield MLX</dt><dd>${tel.loaded ? 'Loaded' : 'Idle'}</dd>
            <dt>Studio :11530 / mbp_live</dt><dd>${tel.local ? 'UP' : 'DOWN'} / ${tel.mbp_live ? 'UP' : 'DOWN'}</dd>
            <dt>Shield p50 / p99</dt><dd>${tel.lat_p50_ms != null ? tel.lat_p50_ms.toFixed(1) + 'ms' : '—'} / ${tel.lat_p99_ms != null ? tel.lat_p99_ms.toFixed(1) + 'ms' : '—'}</dd>
            <dt>MLX stream gate</dt><dd>${bs.mode === 'telemetry' ? 'llm_gate refused MLX load' : 'Admitted'}</dd>
          </dl>`
        : `<p class="fleet-note">${bs.error || 'Offline by default (zero background network calls). Run <code>npm run rt</code> on Studio and click Connect.'}</p>`

    const liveStreamHtml =
      bs.mode === 'live'
        ? `<form class="fleet-prompt-form" id="fleet-rt-form">
            <textarea id="fleet-rt-prompt" placeholder="Enter a prompt to stream live through Voltron-1.3-mini (M5 Max MLX)...">The quick brown fox</textarea>
            <div class="fleet-prompt-actions">
              <span class="fleet-note">${frame ? `${frame.tps.toFixed(1)} tok/s · ${frame.ms.toFixed(1)} ms` : 'Ready to stream'}</span>
              <button type="submit" class="fleet-btn-primary" ${bs.streaming ? 'disabled' : ''}>${bs.streaming ? 'Streaming…' : 'Stream Live'}</button>
            </div>
          </form>
          ${
            frame
              ? `<div style="margin-top:8px">
                  <div class="fleet-note" style="margin-bottom:4px">Token ${frame.position + 1}: <b>${frame.token.replace(/</g, '&lt;')}</b> (ID ${frame.id})</div>
                  ${frame.top
                    .slice(0, 5)
                    .map(
                      t =>
                        `<div class="fleet-ladder-row"><span>${t.token.replace(/</g, '&lt;').slice(0, 12)}</span><div class="fleet-ladder-track"><div class="fleet-ladder-fill" style="width:${(t.probability * 100).toFixed(1)}%"></div></div><span style="text-align:right">${(t.probability * 100).toFixed(1)}%</span></div>`,
                    )
                    .join('')}
                </div>`
              : ''
          }`
        : bs.mode === 'telemetry'
          ? `<p class="fleet-note"><b>llm_gate refused MLX load</b> — sheets remain static (zero synthetic activations) while live SLM router telemetry continues updating above.</p>`
          : `<p class="fleet-note">Click <b>Offline · Connect</b> in the top bar while running <code>npm run rt</code> locally to stream live activations.</p>`

    body.innerHTML = `
      <div class="fleet-card">
        <h3>Layer ${String(selectedLayer + 1).padStart(2, '0')} / 24 · ${kind.replace('_', ' ')}</h3>
        <dl class="fleet-kv">
          <dt>Hidden / FFN</dt><dd>${v.hidden} → ${v.ff} (SwiGLU)</dd>
          <dt>Operator</dt><dd>${kind === 'conv' ? `ShortConv k=${v.convK}` : kind === 'sliding_attention' ? `Sliding w=${v.slidingWindow} (${v.heads}Q/${v.kvHeads}KV)` : `Full Attn RoPE 0.5 (${v.heads}Q/${v.kvHeads}KV)`}</dd>
          <dt>Live output norm</dt><dd>${layerAct ? Number(layerAct.norm).toFixed(2) : 'Not streaming'}</dd>
        </dl>
        <div class="fleet-layer-chips" style="margin-top:8px">
          ${v.layerTypes
            .map(
              (t, i) =>
                `<button type="button" class="fleet-lchip ${i === selectedLayer ? 'active' : ''}" data-kind="${t}" data-li="${i}">${String(i + 1).padStart(2, '0')}</button>`,
            )
            .join('')}
        </div>
      </div>
      <div class="fleet-card">
        <h3>Live SLM Network (:8749)</h3>
        ${telHtml}
      </div>
      <div class="fleet-card">
        <h3>Real-Time Voltron MLX Stream</h3>
        ${liveStreamHtml}
      </div>
    `

    body.querySelectorAll('[data-li]').forEach(btn =>
      btn.addEventListener('click', () => {
        selectedLayer = +btn.dataset.li
        scene.setLayer(selectedLayer)
        renderInspector()
      }),
    )
    const form = body.querySelector('#fleet-rt-form')
    if (form) {
      form.addEventListener('submit', e => {
        e.preventDefault()
        const prompt = body.querySelector('#fleet-rt-prompt')?.value || ''
        bridge.runPrompt(prompt, 12)
      })
    }
  }

  function updateChip(bs) {
    const chip = container.querySelector('#fleet-connect')
    const txt = container.querySelector('#fleet-chip-text')
    if (!chip || !txt) return
    chip.dataset.mode = bs.mode
    if (bs.mode === 'offline') txt.textContent = 'Offline · Connect'
    else if (bs.mode === 'connecting') txt.textContent = 'Connecting…'
    else if (bs.mode === 'telemetry') txt.textContent = 'Telemetry · MLX shed'
    else txt.textContent = 'Live · Voltron RT'
  }

  function selectStop(stopId) {
    if (!STOPS.some(s => s.id === stopId)) stopId = 'network'
    currentStop = stopId
    const spec = STOPS.find(s => s.id === stopId)
    container.querySelector('#fleet-sub').textContent = spec.sub
    container.querySelectorAll('.fleet-stop').forEach(btn => {
      if (btn.dataset.stop === stopId) btn.setAttribute('aria-current', 'step')
      else btn.removeAttribute('aria-current')
    })
    scene.setStop(stopId)
    renderLegend()
    renderInspector()
  }

  function ensureMounted() {
    if (mounted) return
    mounted = true
    data = loadFleetData()
    renderShell()
    bridge = createLiveBridge(bs => {
      updateChip(bs)
      const frame = bs.activeFrame >= 0 ? bs.frames[bs.activeFrame] : null
      scene?.setLiveFrame(frame)
      if (currentStop === 'live') renderInspector()
    })
    scene = new FleetScene(
      container.querySelector('#fleet-viewport'),
      container.querySelector('#fleet-labels'),
      data,
      {
        onSelectModel: id => {
          selectedModelId = id
          renderInspector()
        },
        onSelectCartridge: idx => {
          selectedCartridge = idx
          renderLegend()
          renderInspector()
        },
        onSelectItem: idx => {
          selectedItem = idx
          renderInspector()
        },
        onSelectLayer: idx => {
          selectedLayer = idx
          renderInspector()
        },
      },
    )
    container
      .querySelectorAll('.fleet-stop')
      .forEach(btn => btn.addEventListener('click', () => selectStop(btn.dataset.stop)))
    container.querySelector('#fleet-connect').addEventListener('click', () => {
      if (bridge.state.mode === 'offline') bridge.connect()
      else bridge.disconnect()
    })
    renderLegend()
    renderInspector()
  }

  return {
    show(stopId) {
      ensureMounted()
      if (stopId) selectStop(stopId)
      scene.start()
    },
    hide() {
      scene?.pause()
    },
    step(dir) {
      if (!mounted) return
      const idx = STOPS.findIndex(s => s.id === currentStop)
      selectStop(STOPS[(idx + dir + STOPS.length) % STOPS.length].id)
    },
    resize() {
      scene?.resize()
    },
  }
}
