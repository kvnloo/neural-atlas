// Real-UI click-through of whisper stars + puzzles, plus rAF fps under a live drag.
// usage: node puzzles.mjs outDir [indexPath]
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const out = process.argv[2],
  file = process.argv[3] || 'index.html'
const sizes = { desktop: [1440, 900, false], phone: [390, 844, true] }
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const problems = [],
  receipts = {}
async function page(sn, hash) {
  const [w, h, m] = sizes[sn]
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    hasTouch: m,
    isMobile: m,
    offline: true,
    deviceScaleFactor: 1,
  })
  const p = await ctx.newPage()
  p.on('pageerror', e => problems.push(`${sn}${hash} ${e.message}`))
  p.on('console', c => c.type() === 'error' && problems.push(`${sn}${hash} ${c.text()}`))
  p.on(
    'request',
    r => !/^(file|data|blob):/.test(r.url()) && problems.push(`${sn}${hash} net ${r.url().slice(0, 80)}`),
  )
  await p.goto(pathToFileURL(file).href + hash, { timeout: 60000 })
  await p.waitForTimeout(6000)
  return { p, ctx, w, h, m }
}
const tap = async (pg, x, y) => (pg.m ? pg.p.touchscreen.tap(x, y) : pg.p.mouse.click(x, y))
async function fps(pg, label) {
  // Drag-orbit for 3s so the scene re-renders every frame; count rAF and long frames.
  const { p, w, h } = pg
  const probe = p.evaluate(
    () =>
      new Promise(res => {
        const t = []
        const f = now => {
          t.push(now)
          if (now - t[0] < 3000) requestAnimationFrame(f)
          else {
            const d = t.slice(1).map((v, i) => v - t[i])
            d.sort((a, b) => a - b)
            res({
              fps: +((d.length * 1000) / (t.at(-1) - t[0])).toFixed(1),
              p95ms: +d[Math.floor(d.length * 0.95)].toFixed(1),
            })
          }
        }
        requestAnimationFrame(f)
      }),
  )
  await p.mouse.move(w * 0.5, h * 0.4)
  await p.mouse.down()
  for (let i = 0; i < 60; i++) {
    await p.mouse.move(w * 0.5 + Math.sin(i / 6) * 120, h * 0.4 + Math.cos(i / 6) * 30)
    await p.waitForTimeout(40)
  }
  await p.mouse.up()
  receipts[label] = await probe
}
async function star(pg) {
  const s = pg.p.locator('.whisper')
  await s.waitFor({ state: 'visible', timeout: 10000 })
  const box = await s.boundingBox()
  const text = await s.innerText()
  await tap(pg, box.x + box.width / 2, box.y + box.height / 2)
  await pg.p.waitForTimeout(400)
  return { box, text }
}
for (const sn of Object.keys(sizes)) {
  // 1) Flatten the skyscrapers on the Bars & Sinks terrain.
  let pg = await page(sn, '#voltron/layer/3/proj-0')
  await pg.p.screenshot({ path: `${out}/flatten-0-terrain-${sn}.png` })
  const s1 = await star(pg)
  await pg.p.screenshot({ path: `${out}/flatten-1-open-${sn}.png` })
  const kind = await pg.p.locator('.puzzle-card').getAttribute('data-kind')
  const range = pg.p.locator('.puzzle-card input[type=range]')
  const errAt = async () => pg.p.locator('.puzzle-card .err').innerText()
  const msgCls = async () => (await pg.p.locator('.puzzle-card .msg').getAttribute('class')) || ''
  const trail = []
  if (kind === 'flatten') {
    await range.fill('3')
    await pg.p.waitForTimeout(500)
    trail.push(['3bit', await errAt()])
    await pg.p.screenshot({ path: `${out}/flatten-2-3bit-${sn}.png` })
    await pg.p.locator('.puzzle-card .rot').click()
    await pg.p.waitForTimeout(1200)
    trail.push(['rotated', await errAt()])
  } else {
    // Walk down like a person: until past the cliff, then one step back up.
    let b = 8
    while (b > 2) {
      b--
      await range.fill(String(b))
      await pg.p.waitForTimeout(250)
      trail.push([b, await errAt(), await msgCls()])
      if (/win/.test(await msgCls())) {
        await pg.p.screenshot({ path: `${out}/flatten-2-at-cliff-${sn}.png` })
        continue
      }
      if (/nope/.test(await msgCls())) break
    }
    await pg.p.screenshot({ path: `${out}/flatten-2-past-cliff-${sn}.png` })
    await range.fill(String(b + 1))
    await pg.p.waitForTimeout(400)
    trail.push([b + 1, await errAt(), await msgCls()])
  }
  const msg = await msgCls()
  await pg.p.screenshot({ path: `${out}/flatten-3-solved-${sn}.png` })
  receipts[`terrain-puzzle-${sn}`] = {
    kind,
    whisper: s1.text,
    trail,
    won: /win/.test(msg),
    text: await pg.p.locator('.puzzle-card .msg').innerText(),
  }
  await pg.p.keyboard.press('Escape')
  await fps(pg, `fps-terrain-${sn}`)
  await pg.ctx.close()
  // 2) 32K KV bottleneck: tap the full-attention plate the whisper points at.
  pg = await page(sn, '#voltron')
  const s2 = await star(pg)
  await pg.p.screenshot({ path: `${out}/kv-1-open-${sn}.png` })
  const kmsgs = []
  const kread = async () => [
    (await pg.p
      .locator('.puzzle-card .msg')
      .getAttribute('class')
      .catch(() => '')) || '',
    await pg.p
      .locator('.puzzle-card .msg')
      .innerText()
      .catch(() => ''),
  ]
  // Wrong neighbor first (a plate left of the anchored one), then the anchored plate.
  const ax = s2.box.x + s2.box.width / 2,
    ay = s2.box.y + s2.box.height / 2
  await tap(pg, ax - (pg.m ? 22 : 70), ay + (pg.m ? 40 : 90))
  await pg.p.waitForTimeout(900)
  kmsgs.push(await kread())
  await pg.p.screenshot({ path: `${out}/kv-2-wrong-${sn}.png` })
  await tap(pg, ax, ay + (pg.m ? 30 : 60))
  await pg.p.waitForTimeout(1200)
  kmsgs.push(await kread())
  await pg.p.screenshot({ path: `${out}/kv-3-right-${sn}.png` })
  receipts[`kv-${sn}`] = { whisper: s2.text, won: /win/.test(kmsgs.at(-1)[0]), msgs: kmsgs }
  await fps(pg, `fps-stack-${sn}`)
  await pg.ctx.close()
  // 3) Scale lesson → planets lens.
  pg = await page(sn, '#network')
  const s3 = await star(pg).catch(e => ({ text: 'none: ' + e.message.slice(0, 60) }))
  if (s3.box) {
    await pg.p.screenshot({ path: `${out}/scale-1-open-${sn}.png` })
    await pg.p.locator('.puzzle-card .go').click()
    await pg.p.waitForTimeout(2500)
  }
  await pg.p.screenshot({ path: `${out}/scale-2-planets-${sn}.png` })
  receipts[`scale-${sn}`] = {
    whisper: s3.text,
    lensOn: await pg.p.evaluate(() => document.body.classList.contains('lens-on')),
  }
  await fps(pg, `fps-planets-${sn}`)
  await pg.ctx.close()
}
await b.close()
console.log(JSON.stringify({ receipts, problems }, null, 1))
