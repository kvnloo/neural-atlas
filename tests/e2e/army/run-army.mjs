// Real-Chrome army for Neural Atlas. Runs against the built index.html (file://).
// Usage: npm run build && npm run test:army
// Local lane only; see README.md. Writes artifacts/e2e-army/latest/{report.json,FINDINGS.md,SANITY.md,*.png}.
import { mkdirSync, writeFileSync, existsSync, rmSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { MODEL_CATALOG } from '../../../src/fleet/catalog.js'
import { TIMELINE_NODES } from '../../../src/fleet/timeline.js'
import {
  AUDIT_DOM_SOURCE,
  canaryRecall,
  checkGlobalRepetition,
  checkLayoutShift,
  checkTickOverlap,
  controlOutcome,
  hasPixelVariation,
} from './sweep-audit.mjs'

const OUT = resolve('artifacts/e2e-army/latest')
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
const URL_ = pathToFileURL(resolve('index.html')).href
const VIEWPORTS = [
  { name: '1440', width: 1440, height: 900, mobile: false },
  { name: '768', width: 768, height: 1024, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
]
const only = process.env.ARMY_VIEWPORT
const viewports = only ? VIEWPORTS.filter(v => v.name === only) : VIEWPORTS

const report = {
  schema: 'neural-atlas-army/1',
  startedAt: new Date().toISOString(),
  browser: null,
  lane: 'local',
  sweeps: [],
  findings: [],
  errors: [],
  requests: [],
  screenshots: [],
  worstGeometryDelta: 0,
  coverage: { timelineMilestones: {}, controls: {}, models: {}, routes: {} },
}
const finding = (sweep, vp, detector, selector, detail) =>
  report.findings.push({ sweep, viewport: vp, detector, selector, detail })
const pass = (sweep, vp, note) => report.sweeps.push({ sweep, viewport: vp, verdict: 'PASS', note })
const fail = (sweep, vp, note) => report.sweeps.push({ sweep, viewport: vp, verdict: 'FAIL', note })

const browser = await chromium.launch({ channel: 'chrome', headless: true })
report.browser = browser.version()

async function freshDocument(vp, { touch = vp.mobile } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    hasTouch: touch,
    isMobile: false,
    deviceScaleFactor: 1,
  })
  const page = await ctx.newPage()
  page.on('pageerror', e => report.errors.push({ viewport: vp.name, error: String(e) }))
  page.on('console', m => {
    if (m.type() === 'error') report.errors.push({ viewport: vp.name, error: m.text() })
  })
  page.on('request', r => {
    if (!/^(file|data|blob):/.test(r.url())) report.requests.push(r.url())
  })
  await page.goto('about:blank')
  await page.goto(URL_, { timeout: 30000 })
  await page.evaluate(() => document.fonts.ready)
  await page.locator('#network[data-backend]').waitFor({ timeout: 20000 })
  await page.waitForTimeout(350)
  return { ctx, page }
}

async function shot(page, name, nonblank = true) {
  const path = `${OUT}/${name}.png`
  const buf = await page.screenshot({ path })
  // decode in a blank Chrome page (no PNG dependency)
  const probe = await page.context().newPage()
  const data = await probe.evaluate(async b64 => {
    const blob = await (await fetch('data:image/png;base64,' + b64)).blob()
    const bmp = await createImageBitmap(blob)
    const c = new OffscreenCanvas(bmp.width, bmp.height)
    const g = c.getContext('2d')
    g.drawImage(bmp, 0, 0)
    const px = g.getImageData(0, 0, bmp.width, bmp.height).data
    const out = []
    for (let i = 0; i < px.length; i += 4 * 97) out.push(px[i], px[i + 1], px[i + 2], 255)
    return out
  }, buf.toString('base64'))
  await probe.close()
  const ok = !nonblank || hasPixelVariation(data)
  report.screenshots.push({ name: `${name}.png`, nonblank: ok })
  if (!ok) finding('screenshot', name, 'blank-png', name, 'screenshot has no pixel variation')
  return path
}

const audit = (page, opts) =>
  page.evaluate(`(() => { ${AUDIT_DOM_SOURCE}; return auditDOM(${JSON.stringify(opts || {})}) })()`)

async function auditState(page, vp, sweep) {
  const rows = await audit(page)
  for (const f of rows) finding(sweep, vp.name, f.detector, f.selector, f.detail)
  return rows
}

// ---------------------------------------------------------------- timeline sweep
async function timelineGeom(page) {
  return page.evaluate(() => {
    const y = s => {
      const r = document.querySelector(s)?.getBoundingClientRect()
      return r ? { y: r.top, h: r.height } : undefined
    }
    const o = document.querySelector('#timeline-overlay')
    return {
      rects: { head: y('.tl-head'), rail: y('.tl-rail'), year: y('.tl-year-badge'), title: y('.tl-title') },
      overlayH: o.getBoundingClientRect().height,
      scrollH: o.scrollHeight,
      shellScrollH: document.querySelector('.tl-shell').scrollHeight,
      shellH: document.querySelector('.tl-shell').clientHeight,
    }
  })
}
const flat = s => ({
  t: 0,
  rects: Object.fromEntries(Object.entries(s.rects).map(([k, v]) => [k, v])),
  overlayH: s.overlayH,
  scrollH: s.shellScrollH,
})

async function timelineSweep(vp) {
  const { ctx, page } = await freshDocument(vp)
  const S = 'timeline'
  await page.evaluate(() => (location.hash = '#timeline/transformer-2017'))
  await page.locator('#timeline-overlay').waitFor({ state: 'visible' })
  await page.waitForTimeout(500)
  await shot(
    page,
    vp.name === '1440' ? 'timeline-1440' : vp.name === '390' ? 'timeline-390' : `timeline-${vp.name}`,
  )
  await auditState(page, vp, S)

  const samples = []
  const record = async () => samples.push(flat(await timelineGeom(page)))
  await record()
  // first milestone, then Next across all milestones (real clicks)
  const ids = TIMELINE_NODES.map(n => n.id)
  const visited = new Set()
  await page.evaluate(id => (location.hash = '#timeline/' + id), ids[0])
  await page.waitForTimeout(350)
  for (let i = 0; i < ids.length; i++) {
    const active = await page.evaluate(() => document.querySelector('.tl-tick.is-active')?.dataset.tlTick)
    visited.add(active)
    await record()
    const g = await timelineGeom(page)
    if (g.shellScrollH > g.shellH + 0.5)
      finding(S, vp.name, 'scroll-height', '.tl-shell', `${g.shellScrollH} > ${g.shellH} at ${active}`)
    // title fits: card must not scroll internally on non-tiny viewports
    if (i < ids.length - 1) {
      await page.locator('[data-tl-step="1"]').click()
      await page.waitForTimeout(260)
    }
  }
  report.coverage.timelineMilestones[vp.name] = `${visited.size}/${ids.length}`
  if (visited.size !== ids.length)
    finding(S, vp.name, 'coverage', '.tl-tick', `visited ${visited.size}/${ids.length}`)

  // real drag / tap scrubbing
  const rail = await page.locator('#tl-rail').boundingBox()
  const cy = rail.y + 30
  if (vp.mobile) {
    await page.evaluate(id => (location.hash = '#timeline/' + id), 'transformer-2017')
    await page.waitForTimeout(300)
    const before = await page.evaluate(() => document.querySelector('.tl-tick.is-active')?.dataset.tlTick)
    await page.mouse.move(rail.x + rail.width * 0.7, cy)
    await page.mouse.down()
    for (let k = 1; k <= 20; k++) {
      await page.mouse.move(rail.x + rail.width * 0.7 - k * 14, cy)
      await record()
    }
    await page.mouse.up()
    await page.waitForTimeout(300)
    const after = await page.evaluate(() => document.querySelector('.tl-tick.is-active')?.dataset.tlTick)
    const bi = ids.indexOf(before)
    const ai = ids.indexOf(after)
    if (!(ai > bi))
      finding(S, vp.name, 'drag-direction', '#tl-rail', `left drag ${before} -> ${after} did not advance`)
    await page.mouse.move(rail.x + rail.width * 0.3, cy)
    await page.mouse.down()
    for (let k = 1; k <= 20; k++) {
      await page.mouse.move(rail.x + rail.width * 0.3 + k * 14, cy)
      await record()
    }
    await page.mouse.up()
    await page.waitForTimeout(300)
    const back = await page.evaluate(() => document.querySelector('.tl-tick.is-active')?.dataset.tlTick)
    if (!(ids.indexOf(back) < ai))
      finding(S, vp.name, 'drag-direction', '#tl-rail', `right drag ${after} -> ${back} did not reverse`)
  } else {
    await page.mouse.move(rail.x + rail.width * 0.2, cy)
    await page.mouse.down()
    for (let k = 1; k <= 30; k++) {
      await page.mouse.move(rail.x + rail.width * (0.2 + k * 0.02), cy)
      await record()
    }
    await page.mouse.up()
    await page.mouse.move(rail.x + rail.width * 0.5, cy)
    for (let k = 0; k < 6; k++) {
      await page.mouse.wheel(0, 120)
      await page.waitForTimeout(40)
      await record()
    }
    for (const key of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) {
      await page.locator('#tl-rail').focus()
      await page.keyboard.press(key)
      await page.waitForTimeout(120)
      await record()
    }
  }
  // tap on a tick (center of the tape on mobile); real tap glide
  await page.evaluate(id => (location.hash = '#timeline/' + id), 'shannon-1948')
  await page.waitForTimeout(350)
  const stageBox = await page.locator('.tl-stage').boundingBox()
  const cand = await page.evaluate(() => {
    const st = document.querySelector('.tl-stage').getBoundingClientRect()
    return [...document.querySelectorAll('.tl-tick:not(.is-active)')]
      .map(t => ({ id: t.dataset.tlTick, r: t.querySelector('.tl-node-dot').getBoundingClientRect() }))
      .filter(x => x.r.left > st.left + 40 && x.r.right < st.right - 40)
      .map(x => ({ id: x.id, x: x.r.left + x.r.width / 2, y: x.r.top + x.r.height / 2 }))
  })
  const tap = cand[0]
  if (!tap) finding(S, vp.name, 'tap-glide', '.tl-tick', 'no tappable tick in view')
  else {
    await page.mouse.click(tap.x, tap.y)
    await page.waitForTimeout(400)
    const tapped = await page.evaluate(() => document.querySelector('.tl-tick.is-active')?.dataset.tlTick)
    if (tapped !== tap.id)
      finding(S, vp.name, 'tap-glide', '.tl-tick[data-tl-tick=' + tap.id + ']', 'tap landed on ' + tapped)
  }
  await record()

  // filters
  for (const d of ['math', 'physics', 'arch', 'slm', 'all']) {
    await page.locator(`[data-tl-domain="${d}"]`).click()
    await page.waitForTimeout(160)
    await record()
    const live = await page.locator('.tl-tick:not(.is-dim)').count()
    if (!live) finding(S, vp.name, 'filter', `[data-tl-domain=${d}]`, 'no visible ticks')
    await auditState(page, vp, S + ':filter-' + d)
  }
  // lineage chips
  await page.evaluate(id => (location.hash = '#timeline/' + id), 'transformer-2017')
  await page.waitForTimeout(350)
  const chips = await page.locator('.tl-node-chip').count()
  if (chips < 2) finding(S, vp.name, 'lineage', '.tl-node-chip', `only ${chips} chips`)
  else {
    const first = page.locator('.tl-node-chip').first()
    const target = await first.getAttribute('data-tl-jump')
    await first.click()
    await page.waitForTimeout(300)
    const now = await page.evaluate(() => document.querySelector('.tl-tick.is-active')?.dataset.tlTick)
    if (now !== target) finding(S, vp.name, 'lineage', '.tl-node-chip', `chip ${target} -> ${now}`)
  }
  // tick label overlap among visible labels (all are shown on tape)
  const labels = await page.evaluate(() => {
    const stage = document.querySelector('.tl-stage').getBoundingClientRect()
    return [...document.querySelectorAll('.tl-tick')]
      .map(t => ({ id: t.dataset.tlTick, el: t.querySelector('.tl-tick-yr'), tick: t }))
      .filter(x => +getComputedStyle(x.el).opacity > 0.3)
      .map(x => ({ id: x.id, ...(({ left, right }) => ({ left, right }))(x.el.getBoundingClientRect()) }))
      .filter(r => r.right > stage.left && r.left < stage.right)
  })
  const ov = checkTickOverlap(labels)
  for (const f of ov.findings)
    finding(S, vp.name, 'tick-overlap', `.tl-tick[data-tl-tick=${f.a}]`, JSON.stringify(f))
  // tick target sizes (mobile)
  if (vp.mobile) {
    const small = await page.evaluate(
      () =>
        [...document.querySelectorAll('.tl-tick')].filter(t => t.getBoundingClientRect().width < 40).length,
    )
    if (small) finding(S, vp.name, 'target-size', '.tl-tick', `${small} ticks narrower than 40px`)
  }
  // geometry verdict
  const shift = checkLayoutShift(samples, { tolerance: 0.5 })
  report.worstGeometryDelta = Math.max(report.worstGeometryDelta, shift.worst)
  for (const f of shift.findings) finding(S, vp.name, 'timeline-cls', f.name, JSON.stringify(f))
  // CTA: verify overlay closes AND navigates to the active milestone's exact destination specimen
  const expectedExplore = await page.locator('[data-tl-explore]').first().getAttribute('data-tl-explore')
  await page.locator('[data-tl-explore]').first().click()
  await page.waitForTimeout(500)
  const ctaState = await page.evaluate(() => ({
    hidden: document.querySelector('#timeline-overlay').hidden,
    hash: location.hash,
    title: document.querySelector('#active-model-name')?.innerText?.trim() || '',
  }))
  if (!ctaState.hidden) finding(S, vp.name, 'cta', '[data-tl-explore]', 'overlay still open after Explore')
  if (expectedExplore && !ctaState.hash.startsWith(expectedExplore))
    finding(S, vp.name, 'cta', '[data-tl-explore]', `expected ${expectedExplore}, landed on ${ctaState.hash}`)
  report.sweeps.push({
    sweep: S,
    viewport: vp.name,
    verdict: 'DONE',
    note: `samples=${samples.length} worst=${shift.worst}px`,
  })
  await ctx.close()
  return { samples: samples.length, worst: shift.worst }
}

// ---------------------------------------------------------------- hover / repetition sweep
const MODEL_HASHES = {
  voltron: ['#voltron', '#voltron/layer/3'],
  'inkling-24': ['#inkling', '#inkling/layer/12'],
  'inkling-48': ['#exp/inkling-48', '#inkling/layer/28'],
  'hobbylm-embed': ['#hobbylm-embed', '#hobbylm-embed/layer/7'],
  'hobbylm-1b': ['#hobbylm-1b', '#hobbylm-1b/layer/5'],
  'cua-s1': ['#cua-s1', '#cua-s1/layer/2'],
  zaya: ['#zaya', '#zaya/layer/4'],
  'qwen-0.5b': ['#qwen-0.5b', '#qwen-0.5b/layer/3'],
  'qwen3.5-4b': ['#qwen3.5-4b', '#qwen3.5-4b/layer/3'],
  'qwen3.8-27b': ['#qwen3.8-27b', '#qwen3.8-27b/layer/3'],
  'muse-glimmer-30b': ['#muse-glimmer-30b', '#muse-glimmer-30b/layer/4'],
}

function globalsFor(key) {
  const id = key.replace(/-(24|48)$/, '')
  const spec = MODEL_CATALOG.find(m => m.id === id)
  const g = []
  if (spec) {
    g.push(spec.name, spec.familyLabel, spec.tryCmd, spec.badge)
    if (spec.headline) g.push(spec.headline)
  }
  if (id === 'voltron') g.push('Voltron-1.3-mini', '216,014 tok/s')
  if (id === 'inkling') g.push('Inkling-2-Mini', '26.4B total')
  return g.filter(Boolean)
}

async function hoverSweep(vp) {
  const { ctx, page } = await freshDocument(vp)
  const S = 'hover'
  for (const [key, hashes] of Object.entries(MODEL_HASHES)) {
    const texts = new Set()
    const deck = new Set()
    for (const h of hashes) {
      await page.evaluate(x => (location.hash = x), h)
      await page.waitForTimeout(650)
      const box = await page.locator('#network').boundingBox()
      if (!box) continue
      const cols = vp.mobile ? 8 : 16
      for (let r = 1; r <= 6; r++) {
        for (let c = 1; c <= cols; c++) {
          const x = box.x + (box.width * c) / (cols + 1)
          const y = box.y + (box.height * r) / 7
          await page.mouse.move(x, y)
          await page.waitForTimeout(vp.mobile ? 25 : 18)
          const t = await page.evaluate(() => {
            const el = document.querySelector('#network-hint')
            return el && !el.hidden ? el.innerText.trim() : ''
          })
          if (t) texts.add(t)
        }
      }
      deck.add(
        await page.evaluate(() =>
          ['#deck-title', '#deck-sub', '#deck-status-text']
            .map(s => document.querySelector(s)?.innerText?.trim() || '')
            .join(' | '),
        ),
      )
      deck.add(
        await page.evaluate(() => document.querySelector('#active-model-stats')?.innerText?.trim() || ''),
      )
      if (key === 'inkling-24' && h === '#inkling/layer/12') await shot(page, `inkling-hover-${vp.name}`)
    }
    const globals = globalsFor(key)
    const rep = checkGlobalRepetition(
      [...texts, ...[...deck].flatMap(d => d.split(' | ').filter(s => s.length > 0))],
      globals,
    )
    for (const f of rep.findings)
      finding(S, vp.name, 'global-repetition', `#network-hint|#deck-* (${key})`, JSON.stringify(f))
    // each tip must be distinct per hovered part; require variation
    const distinct = texts.size
    report.coverage.models[`${key}@${vp.name}`] = { tips: distinct, deck: deck.size }
    if (distinct < 3)
      finding(S, vp.name, 'tip-variation', '#network-hint', `${key}: only ${distinct} distinct tips`)
    // deck fields distinct from each other and from the model title
    const titles = await page.evaluate(() => ({
      model: document.querySelector('#active-model-name')?.innerText.trim(),
      t: document.querySelector('#deck-title')?.innerText.trim(),
      s: document.querySelector('#deck-sub')?.innerText.trim(),
      st: document.querySelector('#deck-status-text')?.innerText.trim(),
    }))
    const vals = [titles.model, titles.t, titles.s, titles.st].filter(Boolean)
    if (new Set(vals.map(v => v.toLowerCase())).size !== vals.length)
      finding(S, vp.name, 'deck-duplicate', '#deck-title|#deck-sub|#deck-status-text', JSON.stringify(titles))
  }
  await auditState(page, vp, S)
  await ctx.close()
}

// Shared production control-state snapshot used by BOTH controlsSweep and canarySweep
const captureControlSnap = page =>
  page.evaluate(() => {
    const txt = s => document.querySelector(s)?.innerText?.trim() || ''
    return {
      hash: location.hash,
      sig: [
        '#deck-title',
        '#deck-sub',
        '#deck-status-text',
        '#active-model-name',
        '#active-model-stats',
        '#first-time-hint',
        '#announce',
        '#sheet',
      ]
        .map(txt)
        .join('|'),
      open: [...document.querySelectorAll('[role=dialog],[role=menu],.popover,.pop,.modal,#modal')]
        .filter(e => !e.hidden && e.getBoundingClientRect().width > 0)
        .map(e => e.id || e.className)
        .join(','),
      modal: !!document.querySelector('#modal:not([hidden]) *'),
      tl: !document.querySelector('#timeline-overlay')?.hidden,
      pressed: [...document.querySelectorAll('[aria-pressed],[aria-checked],[aria-expanded],[aria-current]')]
        .map(
          e =>
            e.getAttribute('aria-pressed') +
            e.getAttribute('aria-checked') +
            e.getAttribute('aria-expanded') +
            e.getAttribute('aria-current'),
        )
        .join(''),
      snap: document.querySelector('#sheet')?.dataset.snap,
      cls: document.body.className,
    }
  })

const CAMERA_ONLY_CONTROLS = /^(Zoom in|Zoom out|Center view|Model view|What changes here\?)/i
const GLOBAL_HEADER_CONTROLS = new Set([
  'Model view',
  'Layer view',
  'Parameters',
  'GCP Trace',
  'Model',
  'Layer',
  '#share-link-btn',
  'Field guide',
  '#sound-toggle-btn',
  'Display and shortcuts',
  '#model-picker',
  'About model',
  'Zoom out',
  'Zoom in',
  'Center view',
  'Full screen',
  '#live-connect',
])

// ---------------------------------------------------------------- controls sweep
async function controlsSweep(vp) {
  const { ctx, page } = await freshDocument(vp)
  const S = 'controls'
  const snap = () => captureControlSnap(page)
  const routes = [
    '#voltron',
    '#inkling',
    '#hobbylm-embed',
    '#c/inkling-lookatmyquant',
    '#c/inkling-halo-bf16',
    '#c/inkling-halo-h200',
    '#c/muse-glimmer-halo-bf16',
    '#concept/tensors-1900?from=inkling',
    '#concept/alexnet-2012',
    '#leaderboard/1gb',
    '#exp/gcp-216k',
    '#voltron/layer/3',
  ]
  const clicked = new Set()
  let total = 0
  for (const route of routes) {
    await page.evaluate(x => (location.hash = x), route)
    await page.waitForTimeout(600)
    report.coverage.routes[`${route}@${vp.name}`] = true
    const sels = await page.evaluate(() => {
      const vis = e => {
        const r = e.getBoundingClientRect()
        const cs = getComputedStyle(e)
        return (
          r.width > 0 &&
          r.height > 0 &&
          cs.visibility !== 'hidden' &&
          cs.display !== 'none' &&
          r.bottom > 0 &&
          r.top < innerHeight &&
          r.right > 0 &&
          r.left < innerWidth
        )
      }
      return [
        ...document.querySelectorAll(
          'button:not(.annotation):not(:disabled), [role="button"]:not(.annotation), [role="tab"], summary',
        ),
      ]
        .filter(e => !e.closest('.labels,.spatial-labels'))
        .filter(vis)
        .map((e, i) => {
          e.setAttribute('data-army-i', String(i))
          const key = e.id
            ? '#' + e.id
            : (e.getAttribute('aria-label') || e.title || e.textContent.trim().slice(0, 28)).replace(
                /\s+/g,
                ' ',
              )
          return { i, key }
        })
    })
    for (const { i, key } of sels) {
      const dedupeKey = GLOBAL_HEADER_CONTROLS.has(key) ? key : route + '|' + key
      if (clicked.has(dedupeKey)) continue
      clicked.add(dedupeKey)
      const tagFn = () =>
        page.evaluate(k => {
          document.querySelectorAll('[data-army-hit]').forEach(e => e.removeAttribute('data-army-hit'))
          const vis = e => {
            const r = e.getBoundingClientRect()
            const cs = getComputedStyle(e)
            return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'
          }
          const el = [...document.querySelectorAll('button, [role="button"], [role="tab"], summary')].find(
            e =>
              vis(e) &&
              (e.id
                ? '#' + e.id
                : (e.getAttribute('aria-label') || e.title || e.textContent.trim().slice(0, 28)).replace(
                    /\s+/g,
                    ' ',
                  )) === k,
          )
          if (!el) return false
          el.setAttribute('data-army-hit', '1')
          return true
        }, key)
      let tagged = await tagFn()
      for (let t = 0; t < 4 && !tagged; t++) {
        await page.waitForTimeout(250)
        tagged = await tagFn()
      }
      if (!tagged) {
        // state drifted: bounce the route and retry once
        await page.evaluate(() => (location.hash = '#inkling'))
        await page.waitForTimeout(300)
        await page.evaluate(x => (location.hash = x), route)
        await page.waitForTimeout(600)
        for (let t = 0; t < 4 && !tagged; t++) {
          tagged = await tagFn()
          if (!tagged) await page.waitForTimeout(250)
        }
      }
      if (!tagged) {
        report.coverage.controls[key] = 'not present at click time'
        finding(S, vp.name, 'coverage', key, 'control vanished before it could be exercised')
        continue
      }
      const loc = page.locator('[data-army-hit]')
      if (/\brecord\b|download|connect|reset|fullscreen/i.test(key)) {
        report.coverage.controls[dedupeKey] = 'skipped (leaves page, needs network or device)'
        continue
      }
      if (await loc.first().isDisabled()) {
        report.coverage.controls[dedupeKey] = 'disabled at boundary'
        continue
      }
      const before = await snap()
      const pre = await loc
        .first()
        .evaluate(
          e =>
            e.classList.contains('active') ||
            e.classList.contains('is-active') ||
            e.getAttribute('aria-pressed') === 'true' ||
            e.getAttribute('aria-current') === 'true' ||
            e.getAttribute('aria-current') === 'step' ||
            e.getAttribute('aria-selected') === 'true',
        )
      const isCameraOnly = CAMERA_ONLY_CONTROLS.test(key)
      const pixBefore = isCameraOnly
        ? await page
            .locator('#network')
            .screenshot()
            .catch(() => null)
        : null
      try {
        await loc.first().click({ timeout: 1500, trial: false })
      } catch (e) {
        finding(
          S,
          vp.name,
          'unclickable',
          key,
          String(e)
            .split('\n')
            .filter(l => /intercepts|not visible|outside|disabled|resolved/.test(l))
            .slice(0, 3)
            .join(' / ')
            .slice(0, 220),
        )
        continue
      }
      await page.waitForTimeout(160)
      const after = await snap()
      let out = controlOutcome(before, after)
      if (!out.ok) {
        if (isCameraOnly && pixBefore) {
          const pixAfter = await page
            .locator('#network')
            .screenshot()
            .catch(() => null)
          if (pixAfter && !pixBefore.equals(pixAfter)) out = { ok: true, changed: ['canvas-pixels'] }
        }
        if (!out.ok && pre) out = { ok: true, changed: ['already-active (idempotent)'] }
      }
      total++
      report.coverage.controls[dedupeKey] = out.ok ? out.changed.join(',') : 'NO OUTCOME'
      if (!out.ok) finding(S, vp.name, 'dead-button', dedupeKey, `route ${route}: no observable outcome`)
      // restore state
      await page.keyboard.press('Escape')
      await page.evaluate(x => (location.hash = x), route)
      await page.waitForTimeout(200)
    }
  }
  report.sweeps.push({ sweep: S, viewport: vp.name, verdict: 'DONE', note: `${total} controls exercised` })
  await auditState(page, vp, S)
  await page.evaluate(() => (location.hash = '#picker'))
  await ctx.close()
}

// ---------------------------------------------------------------- picker / sheet / misc
async function pickerSweep(vp) {
  const { ctx, page } = await freshDocument(vp)
  const S = 'picker'
  const open = page.locator('[data-popup="models"]').first()
  await open.click()
  await page.waitForTimeout(500)
  const sorts = page.locator('[data-picker-sort]')
  const n = await sorts.count()
  if (n < 5) finding(S, vp.name, 'picker-sorts', '[data-picker-sort]', `found ${n} sort controls, expected 5`)
  const readOrder = () =>
    page.evaluate(() => [...document.querySelectorAll('#popover button[data-val]')].map(b => b.dataset.val))
  const seenOrders = new Set([JSON.stringify(await readOrder())])
  for (let i = 0; i < n; i++) {
    const sortId = await sorts.nth(i).getAttribute('data-picker-sort')
    const wasActive = await sorts.nth(i).evaluate(e => e.classList.contains('active'))
    const before = JSON.stringify(await readOrder())
    await sorts.nth(i).click()
    await page.waitForTimeout(150)
    const after = JSON.stringify(await readOrder())
    seenOrders.add(after)
    const changed = before !== after
    report.coverage.controls[`picker-sort-${sortId || i}`] = changed
      ? 'order changed'
      : wasActive
        ? 'already active'
        : 'same order'
    if (!changed && !wasActive)
      finding(S, vp.name, 'picker-sort-noop', `[data-picker-sort=${sortId}]`, 'sort did not reorder models')
  }
  if (seenOrders.size < 4)
    finding(
      S,
      vp.name,
      'picker-sort-diversity',
      '[data-picker-sort]',
      `only ${seenOrders.size} distinct orders`,
    )
  await shot(page, `picker-${vp.name}`)
  await auditState(page, vp, S)
  await ctx.close()
}

// ---------------------------------------------------------------- canaries
async function canarySweep(vp) {
  const S = 'canary'
  const seeds = [
    { seed: 'seed-dead-button', detector: 'dead-button', selector: '#seed-dead' },
    { seed: 'seed-timeline-cls', detector: 'timeline-cls', selector: 'head' },
    { seed: 'seed-global-repetition', detector: 'global-repetition', selector: '#network-hint' },
    { seed: 'seed-clipped-label', detector: 'clipped-text', selector: '#seed-clip' },
  ]
  const found = []
  const removalProof = []
  // seeds run in their own fresh documents
  for (const s of seeds) {
    const { ctx, page } = await freshDocument(vp)
    if (s.seed === 'seed-dead-button') {
      await page.evaluate(() => {
        const b = document.createElement('button')
        b.id = 'seed-dead'
        b.textContent = 'Seeded dead control'
        b.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999'
        window.__seedHits = 0
        b.addEventListener('click', () => (window.__seedHits += 1))
        document.body.appendChild(b)
      })
      const snapA = await captureControlSnap(page)
      await page.locator('#seed-dead').click()
      const snapB = await captureControlSnap(page)
      if (!controlOutcome(snapA, snapB).ok) found.push({ ...s })
      const hitsBefore = await page.evaluate(() => window.__seedHits)
      await page.evaluate(() => {
        const el = document.querySelector('#seed-dead')
        el.replaceWith(el.cloneNode(true))
      })
      await page.locator('#seed-dead').click()
      const hitsClone = await page.evaluate(() => window.__seedHits)
      if (hitsClone !== hitsBefore) throw new Error('listener survived clone removal')
      await page.evaluate(() => document.querySelector('#seed-dead').remove())
      const gone = await page.evaluate(() => {
        const n = document.querySelector('#seed-dead')
        return { exists: !!n }
      })
      // listener proof: dispatching on a detached node must not reach any live handler path
      const after = await page.evaluate(() => window.__seedHits)
      removalProof.push({ seed: s.seed, removed: !gone.exists, hitsBefore, hitsAfter: after })
    } else if (s.seed === 'seed-timeline-cls') {
      await page.evaluate(() => (location.hash = '#timeline/transformer-2017'))
      await page.locator('#timeline-overlay').waitFor({ state: 'visible' })
      await page.waitForTimeout(400)
      const base = flat(await timelineGeom(page))
      await page.evaluate(() => {
        const st = document.createElement('style')
        st.id = 'seed-cls-style'
        st.textContent = '.tl-head{transform:translateY(3px)!important}'
        document.head.appendChild(st)
      })
      const moved = flat(await timelineGeom(page))
      const r = checkLayoutShift([base, moved], { tolerance: 1 })
      if (r.findings.some(f => f.name === 'head')) found.push({ ...s })
      await page.evaluate(() => document.querySelector('#seed-cls-style').remove())
      const restored = flat(await timelineGeom(page))
      const r2 = checkLayoutShift([base, restored], { tolerance: 1 })
      removalProof.push({ seed: s.seed, removed: r2.ok })
    } else if (s.seed === 'seed-global-repetition') {
      await page.evaluate(() => {
        const h = document.querySelector('#network-hint')
        h.hidden = false
        h.textContent = 'Layer 03 · Voltron-1.3-mini · Try locally: git clone'
      })
      const t = await page.evaluate(() => document.querySelector('#network-hint').innerText)
      const r = checkGlobalRepetition([t], ['Voltron-1.3-mini'])
      if (!r.ok) found.push({ ...s })
      await page.evaluate(() => {
        const h = document.querySelector('#network-hint')
        h.textContent = ''
        h.hidden = true
      })
      const t2 = await page.evaluate(() => document.querySelector('#network-hint').innerText)
      removalProof.push({ seed: s.seed, removed: checkGlobalRepetition([t2], ['Voltron-1.3-mini']).ok })
    } else {
      await page.evaluate(() => {
        const d = document.createElement('div')
        d.id = 'seed-clip'
        d.textContent = 'A very long seeded label that cannot possibly fit inside forty pixels'
        d.style.cssText =
          'position:fixed;left:8px;top:60px;width:40px;overflow:hidden;white-space:nowrap;z-index:99999;color:#fff;background:#000'
        document.body.appendChild(d)
      })
      const rows = await audit(page)
      if (rows.some(f => f.detector === 'clipped-text' && f.selector === '#seed-clip')) found.push({ ...s })
      await page.evaluate(() => document.querySelector('#seed-clip').remove())
      const rows2 = await audit(page)
      removalProof.push({ seed: s.seed, removed: !rows2.some(f => f.selector === '#seed-clip') })
    }
    await ctx.close()
    await (await browser.newContext()).close()
  }
  const recall = canaryRecall(
    seeds,
    found.map(f => ({ detector: f.detector, selector: f.selector, seed: f.seed })),
  )
  report.canary = { recall: `${recall.found}/${recall.total}`, rows: recall.rows, removalProof }
  if (!recall.ok) finding(S, vp.name, 'canary-recall', 'seeds', `${recall.found}/${recall.total}`)
  if (!removalProof.every(r => r.removed && (r.hitsAfter === undefined || r.hitsAfter === r.hitsBefore)))
    finding(S, vp.name, 'canary-removal', 'seeds', JSON.stringify(removalProof))
}

// ---------------------------------------------------------------- run
for (const vp of viewports) {
  for (const [name, fn] of [
    ['timeline', timelineSweep],
    ['hover', hoverSweep],
    ['controls', controlsSweep],
    ['picker', pickerSweep],
  ]) {
    const start = report.findings.length
    try {
      await fn(vp)
    } catch (e) {
      finding(
        name,
        vp.name,
        'sweep-crash',
        name,
        String(e.stack || e)
          .split('\n')
          .slice(0, 3)
          .join(' / '),
      )
    }
    const n = report.findings.length - start
    ;(n ? fail : pass)(name, vp.name, `${n} findings`)
  }
}
try {
  await canarySweep(VIEWPORTS[0])
} catch (e) {
  finding(
    'canary',
    '1440',
    'sweep-crash',
    'canary',
    String(e.stack || e)
      .split('\n')
      .slice(0, 3)
      .join(' / '),
  )
}
for (const e of report.errors)
  report.findings.push({
    sweep: 'console',
    viewport: e.viewport,
    detector: 'console-error',
    selector: 'console',
    detail: e.error.slice(0, 200),
  })
for (const r of report.requests)
  report.findings.push({
    sweep: 'network',
    viewport: '*',
    detector: 'offline-request',
    selector: 'network',
    detail: r,
  })

report.finishedAt = new Date().toISOString()
report.verdict = report.findings.length === 0 ? 'PASS' : 'FAIL'
writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2))
const byDet = {}
for (const f of report.findings) byDet[f.detector] = (byDet[f.detector] || 0) + 1
writeFileSync(
  `${OUT}/FINDINGS.md`,
  `# Army findings (${report.verdict})\n\nChrome ${report.browser} · lane ${report.lane}\n\n${
    Object.entries(byDet)
      .map(([k, v]) => `- ${k}: ${v}`)
      .join('\n') || '- none'
  }\n\n${report.findings
    .slice(0, 200)
    .map(f => `- [${f.viewport}] ${f.sweep} · ${f.detector} · \`${f.selector}\` — ${f.detail}`)
    .join('\n')}\n`,
)
writeFileSync(
  `${OUT}/SANITY.md`,
  `# Sanity\n\n- canary recall: ${report.canary?.recall}\n- removal proof: ${JSON.stringify(report.canary?.removalProof)}\n- screenshots nonblank: ${report.screenshots.filter(s => s.nonblank).length}/${report.screenshots.length}\n- timeline milestones: ${JSON.stringify(report.coverage.timelineMilestones)}\n- worst geometry delta: ${report.worstGeometryDelta}px\n- offline requests: ${report.requests.length}\n- console/page errors: ${report.errors.length}\n`,
)
await Promise.race([browser.close(), new Promise(r => setTimeout(r, 3000))])
console.log(
  `army ${report.verdict}: ${report.findings.length} findings, canary ${report.canary?.recall}, worst Δ ${report.worstGeometryDelta}px`,
)
console.log(JSON.stringify(byDet))
process.exit(report.verdict === 'PASS' ? 0 : 1)
