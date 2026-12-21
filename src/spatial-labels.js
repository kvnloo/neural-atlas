import { Vector3 } from 'three'
import { clamp, clean, count, layerName, N, num, pct, short, sparse, two } from './model.js'
import { mix, windowed } from './unfold.js'
import { titleFor } from './network.js'
import { icon } from './icons.js'

function labelButton(item) {
  const btn = document.createElement('button')
  btn.className = 'annotation ' + (item.side > 0 ? 'above' : 'below') + (item.token ? ' word' : '')
  btn.style.setProperty('--tint', item.color)
  btn.dataset.part = item.id || item.target.id
  btn.innerHTML = `<span class="callout">${item.token ? '' : '<i></i>'}${item.title}${item.subtitle ? ' <b>' + item.subtitle + '</b>' : ''}</span>${item.token ? '<strong></strong>' : ''}<span class="leader"></span>`
  return btn
}

export class Labels {
  constructor(el, view) {
    this.el = el
    this.view = view
    this.banks = []
  }
  mount(graph) {
    if (graph?.mode === 'model') {
      this.el.innerHTML = ''
      this.banks = []
      this.detail = null
      this.stack = null
      this.active = null
      this.model = graph
      for (const item of graph.labels) {
        this.el.append((item.element = labelButton(item)))
        if (item.id === 'stack') this.stack = item
      }
      if (!graph.staticLayout && (graph.layerCount || N)) {
        for (const side of [-1, 1]) {
          const element = labelButton({
            id: 'bank',
            side: 1,
            title: '',
            color: side < 0 ? '#73c9fa' : '#bb9bff',
          })
          element.classList.add('bank-label')
          element.hidden = true
          this.banks.push({ element, side })
          this.el.append(element)
        }
      }
      return
    }
    if (this.detail) for (const item of this.detail.labels) item.element?.remove()
    this.detail = graph
    if (graph)
      for (const item of graph.labels) {
        if (!item.element) item.element = labelButton(item)
        this.el.append(item.element)
      }
  }
  token(pass, customInput, customOutput) {
    if (!this.model) return
    for (const label of this.model.labels) {
      if (!label.token) continue
      const t =
        customInput != null
          ? label.token === 'input'
            ? customInput
            : customOutput
          : label.token === 'input'
            ? pass.text
            : pass.choices[0][1]
      const strong = label.element?.querySelector('strong')
      if (strong) strong.textContent = clean(t)
      label.element?.setAttribute('aria-label', label.title + ' ' + clean(t))
    }
  }
  mark(layer) {
    if (!this.stack) return
    const btn = this.stack.element
    const total = this.model?.layerCount || N
    if (btn.dataset.active === String(layer) && btn.dataset.total === String(total)) return
    btn.dataset.active = layer
    btn.dataset.total = total
    this.active = layer ? this.model.byId.get('layer-' + layer) : null
    btn.style.setProperty('--tint', this.active?.color ?? '#a999ff')
    btn.querySelector('.callout').innerHTML = layer
      ? `<i></i> Layer ${two(layer)} <b>/ ${total}</b>`
      : `<i></i>Decoder <b>× ${total}</b>`
    this.view.cameraDirty = true
  }
  avoid(card) {
    for (const { el, left, right, top, bottom } of this.boxes || []) {
      const blocked =
        card &&
        left < card.right + 8 &&
        right > card.left - 8 &&
        bottom > card.top - 3 &&
        top < card.bottom + 3
      el.classList.toggle('obscured', !!blocked && !el.matches(':hover,:focus-visible'))
    }
  }
  // Canvas chrome (zoom / center / full-screen cluster) is a fixed obstacle:
  // a leader label that would land under it hides instead of colliding.
  // Measured once per viewport/sheet geometry so the frame loop stays read-free.
  chrome(view, w, h) {
    const key = `${w}x${h}:${Math.round(view.visH || 0)}`
    if (this._chromeKey === key) return this._chrome
    this._chromeKey = key
    this._chrome = []
    const host = view.el?.getBoundingClientRect?.()
    // .camera is a sibling overlay of the viewport, not a child of it.
    const cam = (view.el?.closest?.('section') || document).querySelector('.camera')
    if (host && cam && cam.offsetParent) {
      const r = cam.getBoundingClientRect()
      if (r.width && r.height)
        this._chrome.push({
          left: r.left - host.left,
          right: r.right - host.left,
          top: r.top - host.top,
          bottom: r.bottom - host.top,
        })
    }
    return this._chrome
  }
  position() {
    const view = this.view
    if (!view.showLabels || !view.plan) return
    const { w, h, focus, plan, open, solo } = view
    const topMin = view.topSafe || 64
    const visH = Math.max(topMin + 120, view.visH || h)
    const narrow = w < 650,
      micro = w < 490
    const boxes = (this.boxes = [])
    const fixed = this.chrome(view, w, h)
    // Bars & Sinks owns the stage at full depth: neighbors are culled, so the
    // stack/bank leaders fade out with the extrusion instead of sitting on it.
    const clear = 1 - clamp((view.terrainBlend || 0) * 1.6, 0, 1)
    const helpers = [
      [this.model, (1 - windowed(open, 0.018, 0.25)) * clear],
      [this.detail, windowed(open, 0.53, 0.94) * clear],
    ]
    const place = (el, point, side, width, size, length, opacity, bank = false) => {
      const { x, y } = point
      width = Math.max(width, el.offsetWidth || 0)
      const px = clamp(x, width / 2 + 2, w - width / 2 - 2)
      const left = px - width / 2,
        right = px + width / 2
      const hit = py => b =>
        left < b.right + 4 && right > b.left - 4 && py - size / 2 < b.bottom + 5 && py + size / 2 > b.top - 5
      const hits = py => boxes.some(hit(py)) || fixed.some(hit(py))
      let py = clamp(y - side * length, topMin + size / 2 + 4, visH - size / 2 - 8)
      if (bank && hits(py)) {
        // Tiny banks can sit directly beneath QKV or N-grams on a phone.
        // Switch the leader to the lower face if its first choice is crowded.
        side = -1
        py = clamp(point.bottom + length, topMin + size / 2 + 4, visH - size / 2 - 8)
      }
      const anchor = bank && side < 0 ? point.bottom : y
      if (bank) {
        el.classList.toggle('below', side < 0)
        el.classList.toggle('above', side > 0)
      }
      el.hidden = hits(py) || Math.abs(x - px) > 50 || (anchor - py) * side < size / 2
      if (el.hidden) return
      boxes.push({ el, left, top: py - size / 2, right, bottom: py + size / 2 })
      el.classList.remove('obscured')
      el.style.opacity = String(opacity)
      el.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%)`
      el.style.setProperty('--stem', Math.max(0, Math.abs(anchor - py) - size / 2 - 2) + 'px')
    }
    for (const [graph, opacity] of helpers) {
      if (!graph) continue
      const inner = graph === this.detail
      const items = [...graph.labels].sort((a, b) => Number(!!b.token) - Number(!!a.token))
      for (const item of items) {
        const { target, element: el, side } = item
        const omit = inner && narrow && ['mix', 'moeMix', 'attnOut', 'shared', 'collect'].includes(target.id)
        if (opacity < 0.015 || omit) {
          el.hidden = true
          continue
        }
        const active = !narrow && item === this.stack && this.active
        const p = (active || target).pose
        let x = p.x
        if (item.x != null && !active) {
          x = inner ? mix(this.model.byId.get('layer-' + focus).x, plan.x(item.x), open) : item.x
        }
        const point = view.screen(x, p.y + (side * p.h) / 2, p.z)
        const length = item.token && narrow ? 47 : (item.length || 32) * (micro ? 0.76 : narrow ? 0.84 : 1)
        const width = item.token ? (micro ? 72 : 112) : item.title.length * 7 + (item.subtitle ? 52 : 23)
        const size = (item.token ? 58 : 24) * (micro ? 0.82 : 1)
        place(el, point, side, width, size, length, opacity)
      }
    }
    const show = windowed(open, 0.6, 1) * (1 - windowed(solo, 0, 0.57)) * clear
    const total = this.model?.layerCount || N
    for (const { element: el, side } of this.banks) {
      const start = side < 0 ? 1 : focus + 1,
        end = side < 0 ? focus - 1 : total
      const neighbor = focus + side
      if (start > end || show < 0.02 || !this.model.byId.get('layer-' + start)) {
        el.hidden = true
        continue
      }
      const a = this.model.byId.get('layer-' + start).pose
      const b = this.model.byId.get('layer-' + end).pose
      const slug = start === end ? two(start) : two(start) + '–' + two(end)
      if (el.dataset.part !== 'layer-' + neighbor) {
        el.dataset.part = 'layer-' + neighbor
        el.querySelector('.callout').innerHTML = icon('Layers', 13) + slug
        el.setAttribute('aria-label', `${start === end ? 'Layer' : 'Layers'} ${slug}. Open layer ${neighbor}`)
      }
      const center = (a.x + b.x) / 2,
        radius = Math.max(a.h, b.h) * 0.5
      const point = view.screen(center, radius, 0)
      point.bottom = view.screen(center, -radius, 0).y
      place(el, point, 1, micro ? 47 : 66, 21, micro ? 23 : 32, show, true)
    }
  }
}

const nameOf = text => {
  const label = clean(text)
  return label.length > 21 ? label.slice(0, 20) + '…' : label
}
export function explain(id, pass, layer, example) {
  const token = '“' + nameOf(pass.text) + '”'
  if (id.startsWith('layer-')) {
    const n = +id.slice(6)
    const info = pass.layers[n - 1]
    const weights = count('common') + count(sparse(n) ? 'sparse' : 'delta') + (n === 2 ? count('ple') : 0)
    let body
    if (n === 1)
      body = `Starts a running memory of the text. It updates that memory with ${token} and passes the result to the next layer.`
    else if (n === 2)
      body =
        'Looks up pairs and triples of recent tokens, then adds those short phrase patterns to the running memory.'
    else if (sparse(n)) {
      const seen = pass.index + 1
      const head = info.memory.subarray(0, seen)
      const best = head.indexOf(Math.max(...head))
      const lead = example?.steps[best]?.text
      body =
        seen === 1
          ? 'Looks back at individual tokens. At the start of the text it can only read the first token.'
          : `Reads ${seen} tokens, including ${token}. The first attention head focuses most on ${lead == null ? 'position ' + (best + 1) : '“' + nameOf(lead) + '”'} (${pct(head[best])}).`
      if (n === 40)
        body =
          'Makes the final check of earlier tokens. After its experts update the result, the output head scores possible next tokens.'
    } else {
      const retention = info.memory.subarray(0, 32).reduce((sum, gate) => sum + gate, 0) / 32
      body =
        pass.index === 0
          ? `Starts a running memory for ${token}. Each of the 32 heads writes its own summary for later tokens.`
          : `Updates a running memory for ${token}. On average, its 32 heads keep ${pct(retention)} of their previous state before writing.`
    }
    return {
      eyebrow: 'Layer ' + two(n) + ' / 40',
      meta: short(weights) + ' weights',
      title: n === 2 ? 'Gated DeltaNet + n-grams' : layerName(n),
      body,
      stat: `8 experts chosen · #${info.ids[0]} leads at ${pct(info.scores[0])}`,
      weights,
    }
  }
  const info = pass.layers[layer - 1]
  if (id.startsWith('expert-') || id === 'shared') {
    const shared = id === 'shared'
    const rank = Number(id.slice(7))
    return {
      eyebrow: 'Layer ' + two(layer),
      meta: '3.15M weights',
      title: shared ? 'Shared expert' : titleFor(id, pass, layer),
      body: shared
        ? 'This network runs for every token. Its own gate decides how much of the result to add.'
        : `One of eight small networks chosen for ${token}. It expands features through two projections, then sends a weighted update back.`,
      stat: shared
        ? 'Shared gate · ' + pct(info.shared)
        : `Rank ${rank + 1} of 8 · ${pct(info.scores[rank])} of the routed mix`,
    }
  }
  const qsa = sparse(layer)
  const descriptions = {
    token: [
      `The text is split into small pieces. This piece, ${token}, has its own number in the vocabulary.`,
      'Token ID ' + num(pass.id),
    ],
    next: [
      `The model gives ${token} a possible continuation. The highest score belongs to “${nameOf(pass.choices[0][1])}”.`,
      'Probability · ' + pct(pass.choices[0][2]),
    ],
    embed: [
      'Finds the row for this token and turns it into a list of numbers. These are the starting values for the four streams.',
      '1 token ID → 2,048 numbers',
    ],
    output: [
      'Compares the final vector with every vocabulary row to score possible next tokens.',
      '2,048 numbers → 248,320 scores',
    ],
    stack: [
      'Each layer reads the context, asks a few small networks for updates and passes the result onward. Zoom in on a sheet to open it.',
      '30 memory layers · 10 attention layers',
    ],
    mix: [
      'Four copies of the token’s running state travel through the model. A gate blends them into one input for attention.',
      '4 streams → 2,048 numbers',
    ],
    ple: [
      'Checks the last two and three token IDs together so common patterns can contribute to this layer.',
      '16 rows × 128 numbers',
    ],
    'projection-0': qsa
      ? [
          'Builds questions about what earlier tokens matter and gates that control how much of each answer passes through.',
          '16 queries and 16 output gates',
        ]
      : [
          'Prepares what to look for, how to find it and the information to write into memory.',
          '16 queries · 16 keys · 32 values',
        ],
    'projection-1': qsa
      ? ['Gives this position a searchable key so future tokens can find it.', '2 keys × 256 numbers']
      : [
          'Controls how much of the existing memory each head keeps before writing new information.',
          '32 retention gates',
        ],
    'projection-2': qsa
      ? ['Stores information from this token for later positions to read.', '2 values × 256 numbers']
      : [
          'Controls how strongly each head corrects its memory when the new value differs from its prediction.',
          '32 update gates',
        ],
    'projection-3': [
      'Lets the model choose which parts of the memory readout to pass on.',
      '4,096 output gates',
    ],
    memory: qsa
      ? [
          'Compares questions with cached keys, then blends the matching values. Each head can focus on different tokens.',
          `16 heads · ${pass.index + 1} visible positions`,
        ]
      : [
          'Reads and updates a compact memory. The memory stays the same size even as more words arrive.',
          '32 memory matrices · 128 × 128 each',
        ],
    attnOut: [
      'Combines the heads and brings their answer back to the width used by the residual streams.',
      '4,096 → 2,048 numbers',
    ],
    moeMix: [
      'Blends the four streams again after attention. The result goes to the router and the active experts.',
      '4 streams → 2,048 numbers',
    ],
    router: [
      `Scores 256 small networks for ${token}. The top eight share the work, while one shared expert always runs.`,
      `Expert #${info.ids[0]} leads at ${pct(info.scores[0])}`,
    ],
    collect: [
      'Adds together the eight weighted answers and the shared expert’s answer. Each stream gets its own scaled copy.',
      layer === N ? 'Next · Final readout' : 'Next · Layer ' + two(layer + 1),
    ],
  }
  const [body, stat] = descriptions[id] || ['Choose this operation to inspect it.', '']
  return {
    title: titleFor(id, pass, layer),
    body,
    stat,
    eyebrow: ['next', 'token', 'output', 'embed', 'stack'].includes(id)
      ? 'Model view'
      : 'Layer ' + two(layer),
    meta: '',
  }
}

export class HoverLabel {
  constructor(el, view) {
    this.el = el
    this.view = view
    this.screenPoint = new Vector3()
  }
  hide() {
    this.id = null
    this.el.hidden = true
    this.el.removeAttribute('data-part')
    this.view.labels.avoid(null)
  }
  show(id) {
    const now = performance.now()
    // Let a settled card fly out, while a quick sweep through neighboring
    // sheets keeps the text readable without restarting at zero opacity.
    const fresh = !this.id || now - this.shownAt > 180
    this.id = id
    this.shownAt = now
    this.refresh(fresh)
  }
  refresh(fresh = false) {
    if (!this.id) return
    const v = this.view
    const id = this.id === 'stack' && v.current ? 'layer-' + v.current : this.id
    const expanded = v.detail && id === 'layer-' + v.focus
    const primary = expanded ? v.detail.byId.get('mix') : v.model.byId.get(id)
    const part =
      primary ||
      (id === 'stack'
        ? v.model.byId.get('layer-' + Math.min(12, v.model.layerCount || 20))
        : v.detail?.byId.get(id))
    if (!part) return this.hide()
    this.target = part
    const detail = part.explain || explain(id, v.pass, v.focus, v.example)
    const card = this.el
    card.dataset.part = id
    card.style.setProperty('--tone', part.color)
    card.classList.toggle('instant', v.reduce)
    if (fresh || !this.panel) {
      card.innerHTML = `<svg class="tether" aria-hidden="true">
          <path pathLength="1"></path><circle r="7" class="pin-halo"></circle><circle r="3" class="pin"></circle>
        </svg>
        <div class="tip-card">
          <div class="tip-meta"><span></span><span></span></div>
          <strong></strong><p></p>
          <div class="tip-fact"></div>
        </div>`
      this.panel = card.querySelector('.tip-card')
      this.path = card.querySelector('path')
      this.pins = card.querySelectorAll('circle')
    }
    // Keep the same animated box when sweeping across a stack of thin faces.
    // Updating its content in place preserves the progress of the transition.
    const field = s => this.panel.querySelector(s)
    field('.tip-meta span:first-child').textContent = detail.eyebrow
    field('.tip-meta span:last-child').textContent = detail.meta
    field('strong').textContent = detail.title
    field('p').textContent = detail.body
    const stat = field('.tip-fact')
    stat.innerHTML = icon(detail.weights ? 'Grid2x2' : 'Activity', 14)
    stat.append(detail.stat)
    card.hidden = false
    this.cardW = this.panel.offsetWidth || 240
    this.cardH = this.panel.offsetHeight || 110
    this.position()
  }
  position() {
    if (!this.id || !this.panel) return
    const { w, h, scale, camera, labels } = this.view
    const visH = Math.max(150, this.view.visH || h)
    const pose = this.target.pose
    // The pin is a point on the actual animated sheet. Extend a camera-facing
    // label from it in world space, then project both to the overlay. Clamp
    // the readable text independently at the edge of a small screen.
    const center = this.view.screen(pose.x, pose.y, pose.z)
    const card = this.panel
    const width = this.cardW || 240,
      height = this.cardH || 110
    const side = center.x >= w / 2 ? -1 : 1
    const sideRoom = (side > 0 ? w - center.x : center.x) - width
    const horizontal = sideRoom >= 40
    const below = !horizontal && center.y < visH / 2
    const up = horizontal || below ? 1 : -1
    const anchor = new Vector3(pose.x, pose.y + up * pose.h * 0.43, pose.z)
    // At high magnification the nominal pin may be off screen. Move it along
    // the face's own depth and height axes to a visible point on that sheet.
    const pxPerDepth = this.view.screen(pose.x, pose.y, pose.z + 1).x - center.x
    if (Math.abs(pxPerDepth) > 0.001) {
      const dz = (clamp(center.x, 14, w - 14) - center.x) / pxPerDepth
      anchor.z += clamp(dz, -pose.d * 0.49, pose.d * 0.49)
    }
    const topY = this.view.screen(anchor.x, anchor.y, anchor.z).y
    const pxPerHeight = this.view.screen(pose.x, pose.y + 1, pose.z).y - center.y
    const dy = (clamp(topY, 16, visH - 16) - topY) / pxPerHeight
    anchor.y = clamp(anchor.y + dy, pose.y - pose.h * 0.49, pose.y + pose.h * 0.49)
    const pin = this.view.screen(anchor.x, anchor.y, anchor.z)
    const reach = horizontal ? Math.min(74, Math.max(26, sideRoom * 0.53)) : 0
    const endpoint = anchor
      .clone()
      .addScaledVector(
        this.screenPoint.setFromMatrixColumn(camera.matrixWorld, 0),
        horizontal ? (side * (reach + width / 2)) / scale : 0,
      )
    const lift = horizontal ? 44 : (below ? -1 : 1) * (height / 2 + 40)
    endpoint.addScaledVector(this.screenPoint.setFromMatrixColumn(camera.matrixWorld, 1), lift / scale)
    const pos = this.view.screen(endpoint.x, endpoint.y, endpoint.z)
    const x = clamp(pos.x - width / 2, 7, w - width - 7)
    const y = clamp(pos.y - height / 2, 7, Math.max(7, visH - height - 10))
    const endX = horizontal ? (side > 0 ? x : x + width) : clamp(pin.x, x + 16, x + width - 16)
    const endY = horizontal ? y + height * 0.54 : below ? y : y + height
    const midX = horizontal ? mix(pin.x, endX, 0.48) : endX
    const midY = horizontal ? endY : mix(pin.y, endY, 0.5)
    this.path.setAttribute('d', `M ${pin.x} ${pin.y} L ${midX} ${midY} L ${endX} ${endY}`)
    for (const c of this.pins) {
      c.setAttribute('cx', pin.x)
      c.setAttribute('cy', pin.y)
    }
    card.style.left = x + 'px'
    card.style.top = y + 'px'
    card.style.transformOrigin = `${endX - x}px ${endY - y}px`
    card.style.setProperty('--fly', pin.x - endX + 'px')
    card.style.setProperty('--rise', pin.y - endY + 'px')
    card.style.setProperty('--tilt', side * 19 + 'deg')
    labels.avoid({ left: x, right: x + width, top: y, bottom: y + height })
  }
}
