// Onion whispers + 30-second puzzles. One quiet ✦ per scene, anchored in-world:
//   network  -> "how big?"       lesson that opens the Scale lens
//   stack    -> "32K memory?"    tap the layer whose memory grows with context
//   terrain  -> "skyscrapers?"   flatten outlier bars with a Hadamard rotation
//                                so 3-bit quantization stops wrecking them
// Everything runs on the existing canvas; no pages, no network, no mode buttons.

import { haptic } from './haptics.js'

// ---------- pure math (unit-tested) ----------

export function hadamardBlock(n) {
  for (const b of [64, 32, 16, 8, 4, 2]) if (n % b === 0) return b
  return 1
}

// Orthonormal blockwise fast Walsh-Hadamard transform (self-inverse).
export function hadamard(x, block = hadamardBlock(x.length)) {
  const y = Float32Array.from(x)
  if (block < 2) return y
  const k = 1 / Math.sqrt(block)
  for (let o = 0; o < y.length; o += block) {
    for (let h = 1; h < block; h *= 2)
      for (let i = o; i < o + block; i += 2 * h)
        for (let j = i; j < i + h; j++) {
          const a = y[j],
            b = y[j + h]
          y[j] = a + b
          y[j + h] = a - b
        }
    for (let j = o; j < o + block; j++) y[j] *= k
  }
  return y
}

// Symmetric per-tensor absmax quantization to `bits` (sign included).
export function quantize(x, bits) {
  let m = 0
  for (const v of x) m = Math.max(m, Math.abs(v))
  const levels = Math.pow(2, bits - 1) - 1
  const s = m / levels || 1
  return Float32Array.from(x, v => Math.round(v / s) * s)
}

export function relError(x, q) {
  let e = 0,
    p = 0
  for (let i = 0; i < x.length; i++) {
    e += (q[i] - x[i]) ** 2
    p += x[i] ** 2
  }
  return Math.sqrt(e / (p || 1))
}

export function kurtosis(x) {
  const n = x.length || 1
  let m = 0
  for (const v of x) m += v
  m /= n
  let s2 = 0,
    s4 = 0
  for (const v of x) {
    const d = (v - m) ** 2
    s2 += d
    s4 += d * d
  }
  s2 /= n
  return s2 ? s4 / n / (s2 * s2) : 0
}

// The puzzle model: error is measured in the rotated basis, which equals the
// original-basis error because the transform is orthonormal.
export function flattenState(raw, bits, rotated) {
  const y = rotated ? hadamard(raw) : Float32Array.from(raw)
  const q = quantize(y, bits)
  return { y, q, error: relError(y, q), kurtosis: kurtosis(y) }
}

export function flattenGoal(raw, bits = 3) {
  const best = flattenState(raw, bits, true).error
  const naive = flattenState(raw, bits, false).error
  // Solvable with the rotation; ask for a whole-percent bar just above it.
  const target = Math.ceil(best * 110) / 100
  return { bits, target, naive, best, needsRotation: naive > target }
}

// Near-Gaussian crops (most real checkpoints at this sample size) have no
// skyscrapers, so the honest lesson there is the bit cliff: the lowest width
// whose error stays under `target`, and how hard error jumps one bit below.
export function cliffGoal(raw, target = 0.15) {
  const err = b => flattenState(raw, b, false).error
  let bits = 8
  while (bits > 2 && err(bits - 1) <= target) bits--
  return { bits, target, at: err(bits), below: bits > 2 ? err(bits - 1) : null }
}

// ---------- copy (distilled: two sentences each) ----------

const COPY = {
  scale: {
    whisper: 'how big?',
    title: 'Model sizes, as planets',
    body: 'Each sphere’s radius grows with the log of its parameter count, so every 10× more weights looks 1.5× wider. The three giants are public order-of-magnitude estimates; their weights are not open.',
    cta: 'Show the Scale',
  },
  kv: {
    whisper: '32K memory?',
    title: 'Fix the 32K bottleneck',
    body: 'At 32K tokens of context, one kind of layer has to keep a key and value for every past token. Tap the layer that does.',
    win: 'Full attention keeps all 32K tokens, so its KV cache grows with context. Voltron uses only 6 of them, which is why its memory stays small.',
    wrong: {
      sliding_attention:
        'Close. Sliding attention only keeps the last 256 tokens, so its memory stays fixed.',
      conv: 'Not this one. A ShortConv layer keeps a 7-tap state, the same size at any length.',
    },
  },
  cliff: {
    whisper: 'how few bits?',
    title: 'Find the bit cliff',
    body: 'Every bar is a weight from this crop. Lower the bit width as far as it goes while error stays under {target}.',
    win: 'At {bits} bits the grid still fits these weights; one bit fewer and error jumps to {below}. This crop has no outlier skyscrapers, so a rotation would barely help here.',
  },
  flatten: {
    whisper: 'skyscrapers?',
    title: 'Flatten the skyscrapers',
    body: 'A few tall outlier bars set the quantization scale, so at low bits most small weights round to zero. Get to {bits} bits with error under {target}.',
    win: 'The Hadamard rotation spreads each outlier across its block, so the tallest bar shrinks and the grid fits the rest. Rotated low-bit formats rely on the same idea.',
  },
}

const fmtPct = v => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}%`

function solvedSet() {
  try {
    return new Set(JSON.parse(localStorage.getItem('atlas.puzzles') || '[]'))
  } catch {
    return new Set()
  }
}
function markSolved(id) {
  try {
    const s = solvedSet()
    s.add(id)
    localStorage.setItem('atlas.puzzles', JSON.stringify([...s]))
  } catch {}
}

// ---------- controller ----------

// opts.makeRoom(): host hook to clear space over the canvas (e.g. lower a phone sheet)
// so a puzzle that drives the 3D terrain stays visible while you play it.
export function mountPuzzles(scene, root, opts = {}) {
  const star = document.createElement('button')
  star.type = 'button'
  star.className = 'whisper'
  star.hidden = true
  star.innerHTML = '<i aria-hidden="true">✦</i><span></span>'
  const card = document.createElement('div')
  card.className = 'puzzle-card'
  card.hidden = true
  card.setAttribute('role', 'dialog')
  card.setAttribute('aria-live', 'polite')
  root.append(star, card)

  let context = null // which whisper is showing
  let open = null // active card {kind, ...}
  let anim = 0
  let goalCache = { raw: null, ok: false }

  const layerKind = id => {
    const m = /^layer-(\d+)$/.exec(id || '')
    if (!m) return null
    for (const g of scene.renderer?.groups || []) {
      const e = g.plates.find(x => x.p.id === id)
      if (e?.p.kind) return e.p.kind
    }
    return scene.model?.byId?.get(id)?.kind || null
  }
  const plateEntry = pred => {
    for (const g of scene.renderer?.groups || []) {
      if (!g.graph.visible) continue
      const e = g.plates.find(pred)
      if (e) return e
    }
    return null
  }

  function whichContext() {
    if (open) return open.kind
    // Only offer the puzzle where its lesson is true for this crop's real numbers.
    const ts = scene.renderer?.terrain?.samples
    if ((scene.terrainBlend || 0) > 0.95 && ts) {
      if (goalCache.raw !== ts.raw) goalCache = { raw: ts.raw, ok: flattenGoal(ts.raw, 3).needsRotation }
      return goalCache.ok ? 'flatten' : 'cliff'
    }
    if (scene.planets && !scene.lensOn && scene.mode === 'model') return 'scale'
    if (scene.mode === 'model' && plateEntry(e => e.p.kind === 'full_attention')) return 'kv'
    return null
  }

  function anchor(kind) {
    if (kind === 'flatten' || kind === 'cliff') {
      // Clear air just above the field's left shoulder, never on the bars.
      // (the star is centered on its point, so offset by half its width).
      const half = (star.offsetWidth || 110) / 2
      if (scene.w < 650) {
        // Phones: ride beside the Bars & Sinks chip, the one band that is always clear.
        const chip = root.querySelector('.terrain-chip')
        if (!chip || chip.hidden) return null
        const r = chip.getBoundingClientRect(),
          o = root.getBoundingClientRect()
        const x = r.right - o.left + 10 + half
        return x + half < scene.w - 6 ? { x, y: r.top - o.top + r.height / 2 } : null
      }
      const b = scene.terrainBox?.()
      if (!b) return null
      const top = (scene.topSafe || 64) + 8
      return { x: Math.max(12 + half, b.x0 + half), y: Math.max(top, b.y0 - 26) }
    }
    if (kind === 'kv') {
      const e = plateEntry(x => x.p.kind === 'full_attention')
      if (!e) return null
      const { x, y, z, h } = e.p.pose
      return scene.screen(x, y + h / 2, z)
    }
    if (kind === 'scale') {
      const pill = root.querySelector('.scale-lens')
      if (!pill || pill.hidden) return null
      const r = pill.getBoundingClientRect(),
        b = root.getBoundingClientRect()
      return { x: r.left - b.left - 18, y: r.top - b.top + r.height + 26 }
    }
    return null
  }

  function place(el, pt) {
    el.style.left = Math.round(pt.x) + 'px'
    el.style.top = Math.round(pt.y) + 'px'
  }

  function tick() {
    const ctx = whichContext()
    if (ctx !== context) {
      context = ctx
      const c = ctx && COPY[ctx]
      star.hidden = !c || !!open
      if (c) {
        star.querySelector('span').textContent = c.whisper
        star.classList.toggle('solved', solvedSet().has(ctx))
        star.setAttribute('aria-label', `${c.whisper} — ${c.title}`)
      }
    }
    if (!star.hidden && !scene.motion) {
      const pt = anchor(context)
      if (
        pt &&
        pt.x > 8 &&
        pt.x < scene.w - 40 &&
        pt.y > 60 &&
        pt.y < scene.h - (scene.bottomOcc || 0) - 20
      ) {
        place(star, pt)
        star.style.visibility = ''
      } else star.style.visibility = 'hidden'
    }
    if (open) {
      const occ = Math.max(0, scene.bottomOcc || 0)
      card.style.bottom = occ + 14 + 'px'
      if (open.kind === 'kv') pollKv()
      if (open.terrain && scene.terrainId !== open.id) close()
    }
    anim = requestAnimationFrame(tick)
  }

  function close() {
    if (open?.terrain) {
      scene.terrainOverride = null
      scene.dirty = true
    }
    open = null
    card.hidden = true
    context = null
  }

  function frame(kind, inner) {
    const c = COPY[kind]
    card.dataset.kind = kind
    card.innerHTML =
      `<header><i aria-hidden="true">✦</i><b>${c.title}</b><button type="button" class="x" aria-label="Close">×</button></header>` +
      inner
    card.querySelector('.x').addEventListener('click', close)
    card.hidden = false
    star.hidden = true
    if (kind === 'flatten' || kind === 'cliff') opts.makeRoom?.()
  }

  function win(kind, text) {
    markSolved(kind)
    haptic('land')
    const msg = card.querySelector('.msg')
    msg.className = 'msg win'
    msg.textContent = text
  }

  // --- "how big?" lesson ---
  function openScale() {
    open = { kind: 'scale' }
    frame(
      'scale',
      `<p>${COPY.scale.body}</p><div class="row"><button type="button" class="go">${COPY.scale.cta}</button></div>`,
    )
    card.querySelector('.go').addEventListener('click', () => {
      markSolved('scale')
      close()
      scene.toggleLens(true)
    })
  }

  // --- 32K KV bottleneck ---
  function openKv() {
    open = { kind: 'kv', seen: scene.selectedId || null, t0: performance.now() }
    frame('kv', `<p>${COPY.kv.body}</p><p class="msg">Tap a layer in the stack.</p>`)
  }
  function pollKv() {
    const id = scene.selectedId || null
    if (id === open.seen) return
    open.seen = id
    judgeKv(id)
  }
  // While the card is open, a stack tap is answered in place (highlight + verdict)
  // instead of diving into that layer, so a wrong guess never loses the stack.
  // Re-tapping the already-selected layer the whisper points at still answers.
  // After the win, taps navigate normally again.
  scene.onPlateTap = id => {
    if (open?.kind !== 'kv' || open.won || scene.mode !== 'model' || !layerKind(id)) return false
    scene.setSelected(id)
    open.seen = id
    judgeKv(id)
    return true
  }
  function judgeKv(id) {
    if (!open || open.kind !== 'kv' || open.won) return
    const kind = layerKind(id)
    if (!kind) return
    if (kind === 'full_attention') {
      open.won = true
      win('kv', COPY.kv.win)
    } else {
      haptic('micro')
      const msg = card.querySelector('.msg')
      msg.className = 'msg nope'
      msg.textContent = COPY.kv.wrong[kind] || 'Not quite. Try another layer.'
    }
  }

  // --- Flatten the skyscrapers ---
  function openFlatten(kind = 'flatten') {
    const t = scene.renderer.terrain
    const raw = t.samples.raw
    const goal = kind === 'cliff' ? cliffGoal(raw) : flattenGoal(raw, 3)
    open = {
      kind,
      terrain: true,
      id: scene.terrainId,
      raw,
      goal,
      top: t.samples.top || 1,
      bits: 8,
      rot: 0,
      version: 1,
    }
    const body = COPY[kind].body.replace('{bits}', goal.bits).replace('{target}', fmtPct(goal.target))
    const rotBtn =
      kind === 'flatten'
        ? '<button type="button" class="rot" aria-pressed="false">Rotate (Hadamard)</button>'
        : ''
    frame(
      kind,
      `<p>${body}</p>
       <label class="bits"><span>Bits</span><input type="range" min="2" max="8" step="1" value="8" aria-label="Bit width"><output>8</output></label>
       <div class="row">${rotBtn}<span class="err"></span></div>
       <p class="msg">Lower the bits, then watch the error.</p>`,
    )
    const range = card.querySelector('input')
    range.addEventListener('input', () => {
      open.bits = +range.value
      card.querySelector('output').textContent = range.value
      updateFlatten()
    })
    const rot = card.querySelector('.rot')
    rot?.addEventListener('click', () => {
      const on = rot.getAttribute('aria-pressed') !== 'true'
      rot.setAttribute('aria-pressed', String(on))
      animateRot(on ? 1 : 0)
    })
    updateFlatten()
  }
  function animateRot(to) {
    const from = open.rot
    const t0 = performance.now()
    const dur = scene.reduce ? 0 : 650
    const step = now => {
      if (!open || !open.terrain) return
      const k = dur ? Math.min(1, (now - t0) / dur) : 1
      const e = k * k * (3 - 2 * k)
      open.rot = from + (to - from) * e
      updateFlatten()
      if (k < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  function updateFlatten() {
    const o = open
    const rotated = hadamard(o.raw)
    const mixed = Float32Array.from(o.raw, (v, i) => v + (rotated[i] - v) * o.rot)
    const q = quantize(mixed, o.bits)
    // Heights stay on the original scale, so flattened skyscrapers visibly drop.
    o.values = Float32Array.from(q, v => Math.max(-1, Math.min(1, v / o.top)))
    o.version++
    scene.terrainOverride = { id: o.id, values: o.values, version: o.version }
    scene.dirty = true
    const err = relError(mixed, q)
    const errEl = card.querySelector('.err')
    errEl.textContent = `error ${fmtPct(err)}`
    errEl.classList.toggle('ok', err <= o.goal.target)
    if (o.kind === 'cliff') {
      if (o.bits === o.goal.bits) {
        if (!o.won) {
          o.won = true
          const below = fmtPct(o.goal.below ?? err)
          win('cliff', COPY.cliff.win.replace('{bits}', o.goal.bits).replace('{below}', below))
        }
        return
      }
      o.won = false
      const msg = card.querySelector('.msg')
      const past = err > o.goal.target
      msg.className = past ? 'msg nope' : 'msg'
      msg.textContent = past
        ? 'Past the cliff: most small bars round to zero. Step back up.'
        : 'Still under. Keep going down.'
      return
    }
    const solved = o.rot > 0.99 && o.bits <= o.goal.bits && err <= o.goal.target
    if (solved && !o.won) {
      o.won = true
      win('flatten', COPY.flatten.win)
    } else if (!o.won) {
      const msg = card.querySelector('.msg')
      msg.className = 'msg'
      msg.textContent =
        o.bits > o.goal.bits
          ? 'Lower the bits, then watch the error.'
          : err > o.goal.target
            ? o.rot < 0.5
              ? 'The tall bars set the scale, so small weights round to zero. Try the rotation.'
              : 'Almost there.'
            : 'Now go all the way down.'
    }
  }

  star.addEventListener('click', e => {
    e.stopPropagation()
    haptic('micro')
    if (context === 'scale') openScale()
    else if (context === 'kv') openKv()
    else if (context === 'flatten' || context === 'cliff') openFlatten(context)
  })
  card.addEventListener('pointerdown', e => e.stopPropagation())
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && open) close()
  })
  anim = requestAnimationFrame(tick)
  return {
    close,
    destroy() {
      cancelAnimationFrame(anim)
      star.remove()
      card.remove()
    },
  }
}
