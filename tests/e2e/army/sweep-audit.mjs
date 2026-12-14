// Deterministic detectors for the Neural Atlas real-Chrome army.
// Everything here is pure (no Playwright) except auditDOM, which is written to
// run inside a page: AUDIT_DOM_SOURCE concatenates the helpers it needs so the
// runner can evaluate them in the page and unit tests can call them in Node.

export function parseColor(str) {
  const m = /rgba?\(([^)]+)\)/.exec(String(str || ''))
  if (!m) return null
  const p = m[1]
    .split(/[ ,/]+/)
    .filter(Boolean)
    .map(Number)
  if (p.length < 3 || p.some(n => Number.isNaN(n))) return null
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }
}

export function compositeColor(top, under) {
  const a = top.a + under.a * (1 - top.a)
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 }
  const mix = k => (top[k] * top.a + under[k] * under.a * (1 - top.a)) / a
  return { r: mix('r'), g: mix('g'), b: mix('b'), a }
}

export function relativeLuminance(c) {
  const lin = v => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
}

export function contrastRatio(fg, bg) {
  const a = relativeLuminance(fg)
  const b = relativeLuminance(bg)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

export function requiredContrast(fontPx, fontWeight) {
  const large = fontPx >= 24 || (fontPx >= 18.66 && Number(fontWeight) >= 700)
  return large ? 3 : 4.5
}

/** RGBA byte array -> true when the image is not a single flat colour. */
export function hasPixelVariation(rgba, { minDistinct = 24, minSpread = 8 } = {}) {
  const seen = new Set()
  let lo = 255
  let hi = 0
  for (let i = 0; i + 3 < rgba.length; i += 4 * 7) {
    seen.add((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2])
    const l = (rgba[i] + rgba[i + 1] + rgba[i + 2]) / 3
    if (l < lo) lo = l
    if (l > hi) hi = l
  }
  return seen.size >= minDistinct && hi - lo >= minSpread
}

/** before/after = { hash, sig, pressed, open } snapshots; any difference is a real outcome. */
export function controlOutcome(before, after) {
  const changed = []
  for (const k of new Set([...Object.keys(before || {}), ...Object.keys(after || {})])) {
    if (JSON.stringify(before?.[k]) !== JSON.stringify(after?.[k])) changed.push(k)
  }
  return { ok: changed.length > 0, changed }
}

/** samples: [{ t, rects: { name: {y, h?} }, overlayH, scrollH }] -> shifts above tolerance (px). */
export function checkLayoutShift(samples, { tolerance = 1, names = null } = {}) {
  const findings = []
  if (!samples.length) return { ok: false, findings: [{ name: '*', reason: 'no samples' }], worst: 0 }
  let worst = 0
  const keys = names || Object.keys(samples[0].rects)
  for (const name of keys) {
    const ys = samples.map(s => s.rects[name]?.y).filter(Number.isFinite)
    if (ys.length < samples.length) findings.push({ name, reason: 'missing in some samples' })
    if (!ys.length) continue
    const delta = Math.max(...ys) - Math.min(...ys)
    worst = Math.max(worst, delta)
    if (delta > tolerance) findings.push({ name, delta: +delta.toFixed(2), reason: 'y moved' })
  }
  const hs = samples.map(s => s.overlayH).filter(Number.isFinite)
  if (hs.length) {
    const d = Math.max(...hs) - Math.min(...hs)
    worst = Math.max(worst, d)
    if (d > tolerance)
      findings.push({ name: 'overlay-height', delta: +d.toFixed(2), reason: 'height changed' })
  }
  const over = samples.map(s => (s.scrollH ?? 0) - (s.overlayH ?? 0)).filter(Number.isFinite)
  if (over.length && Math.max(...over) > 0.5) {
    findings.push({ name: 'scrollHeight', delta: Math.max(...over), reason: 'content taller than overlay' })
  }
  return { ok: findings.length === 0, findings, worst: +worst.toFixed(2) }
}

const norm = s =>
  String(s || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()

/** texts: strings shown in tips/deck. globals: strings that belong only in #model-title/Try&Repo. */
export function checkGlobalRepetition(texts, globals) {
  const findings = []
  const gs = [...new Set(globals.map(norm).filter(g => g.length >= 3))]
  for (const t of texts) {
    const nt = norm(t)
    for (const g of gs) if (nt.includes(g)) findings.push({ text: String(t).slice(0, 120), global: g })
  }
  return { ok: findings.length === 0, findings }
}

/** rects: [{id, left, right}] label boxes; flags any pair closer than gap px. */
export function checkTickOverlap(rects, { gap = 2 } = {}) {
  const sorted = [...rects].sort((a, b) => a.left - b.left)
  const findings = []
  for (let i = 1; i < sorted.length; i++) {
    const d = sorted[i].left - sorted[i - 1].right
    if (d < gap) findings.push({ a: sorted[i - 1].id, b: sorted[i].id, gap: +d.toFixed(1) })
  }
  return { ok: findings.length === 0, findings }
}

/** Each seed must be found by exactly its detector + selector. */
export function canaryRecall(seeds, findings) {
  const rows = seeds.map(s => ({
    ...s,
    found: findings.some(f => f.detector === s.detector && f.selector === s.selector && f.seed === s.seed),
  }))
  return { found: rows.filter(r => r.found).length, total: seeds.length, ok: rows.every(r => r.found), rows }
}

// ---- in-page DOM audit ------------------------------------------------------------------------

export function auditDOM(opts = {}) {
  const out = []
  const skip = opts.skip || '#network,canvas,.spatial-labels,script,style,#announce,.sr-only'
  const sel = el => {
    if (el.id) return '#' + el.id
    const cls = [...el.classList].slice(0, 2).join('.')
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '')
  }
  const visible = el => {
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    return (
      r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05
    )
  }
  const bgOf = el => {
    let acc = { r: 0, g: 0, b: 0, a: 0 }
    const stack = []
    for (let n = el; n; n = n.parentElement) {
      const cs = getComputedStyle(n)
      if (
        cs.backgroundImage &&
        cs.backgroundImage !== 'none' &&
        !/^linear-gradient|radial-gradient/.test(cs.backgroundImage)
      )
        return null
      stack.push(parseColor(cs.backgroundColor))
      if (cs.backgroundImage && cs.backgroundImage !== 'none') stack.push({ r: 8, g: 13, b: 23, a: 0.6 })
      if ((parseColor(cs.backgroundColor) || {}).a === 1) break
    }
    acc = { r: 5, g: 8, b: 15, a: 1 }
    for (const c of stack.reverse()) if (c && c.a > 0) acc = compositeColor(c, acc)
    return acc
  }

  const doc = document.documentElement
  if (doc.scrollWidth > innerWidth + 1)
    out.push({
      detector: 'horizontal-overflow',
      selector: 'html',
      detail: `${doc.scrollWidth} > ${innerWidth}`,
    })
  if (document.body && document.body.scrollWidth > innerWidth + 1)
    out.push({
      detector: 'horizontal-overflow',
      selector: 'body',
      detail: `${document.body.scrollWidth} > ${innerWidth}`,
    })

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const seenEls = new Set()
  for (let tn = walker.nextNode(); tn; tn = walker.nextNode()) {
    const el = tn.parentElement
    if (!el || seenEls.has(el) || !tn.nodeValue.trim()) continue
    seenEls.add(el)
    if (el.closest(skip) || !visible(el)) continue
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    if (r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight) continue
    // horizontal overflow of an element past the viewport
    const scrolls = n => {
      for (let a = n.parentElement; a && a !== document.body; a = a.parentElement)
        if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) return true
      return false
    }
    if (r.right > innerWidth + 1 && !scrolls(el))
      out.push({
        detector: 'horizontal-overflow',
        selector: sel(el),
        detail: `right ${r.right.toFixed(1)} > ${innerWidth}`,
      })
    // clipped text: ancestor clips and content is wider than its box, no title tooltip
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const acs = getComputedStyle(a)
      const clips = /(hidden|clip)/.test(acs.overflowX)
      if (
        clips &&
        a.scrollWidth > a.clientWidth + 1 &&
        a.clientWidth > 0 &&
        !acs.textOverflow.includes('ellipsis') &&
        !a.title &&
        !el.title
      ) {
        if (
          !/scroll|auto/.test(acs.overflowX) &&
          !a.closest('.tl-tape,.tl-domains,.tl-ticks,.tl-arcs-wrap,.tl-stage')
        )
          out.push({
            detector: 'clipped-text',
            selector: sel(a),
            detail: `${a.scrollWidth} > ${a.clientWidth}`,
          })
        break
      }
    }
    // computed contrast
    const fg = parseColor(cs.color)
    const bg = bgOf(el)
    if (fg && bg) {
      const eff = fg.a < 1 ? compositeColor(fg, bg) : fg
      const ratio = contrastRatio(eff, bg)
      const need = requiredContrast(parseFloat(cs.fontSize), cs.fontWeight)
      if (ratio < need)
        out.push({ detector: 'contrast', selector: sel(el), detail: `${ratio.toFixed(2)} < ${need}`, ratio })
    }
  }
  const seen = new Set()
  return out.filter(f => {
    const k = f.detector + '|' + f.selector
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

export const AUDIT_DOM_SOURCE = [
  parseColor,
  compositeColor,
  relativeLuminance,
  contrastRatio,
  requiredContrast,
  auditDOM,
]
  .map(f => f.toString())
  .join('\n')
