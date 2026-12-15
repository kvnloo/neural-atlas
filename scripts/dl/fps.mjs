// rAF fps receipts, idle vs wheel-orbit, real Chrome (Metal). usage: node fps.mjs index.html [headed]
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const file = process.argv[2] || 'index.html'
const headed = process.argv[3] === 'headed'
const b = await chromium.launch({
  channel: 'chrome',
  headless: !headed,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist'],
})
const routes = ['#voltron', '#voltron/layer/3/proj-0', '#network']
const sizes = { desktop: [1440, 900, false], phone: [390, 844, true] }
const out = {}
const probe = ms =>
  new Promise(res => {
    const t = []
    const f = now => {
      t.push(now)
      if (now - t[0] < ms) requestAnimationFrame(f)
      else {
        const d = t
          .slice(1)
          .map((v, i) => v - t[i])
          .sort((a, b) => a - b)
        res({
          fps: +((d.length * 1000) / (t.at(-1) - t[0])).toFixed(1),
          p95: +d[Math.floor(d.length * 0.95)].toFixed(1),
        })
      }
    }
    requestAnimationFrame(f)
  })
for (const [sn, [w, h, m]] of Object.entries(sizes))
  for (const r of routes) {
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      hasTouch: m,
      isMobile: m,
      offline: true,
    })
    const p = await ctx.newPage()
    await p.goto(pathToFileURL(file).href + r)
    await p.waitForTimeout(6000)
    const idle = await p.evaluate(probe, 2500)
    // Continuous orbit through the page's own pointer handlers, dispatched in-page
    // (no CDP round trips competing with frames).
    const moving = await p.evaluate(async ms => {
      const c = document.querySelector('canvas')
      const bx = c.getBoundingClientRect()
      const ev = (type, x, y) =>
        c.dispatchEvent(
          new PointerEvent(type, {
            clientX: x,
            clientY: y,
            bubbles: true,
            pointerId: 1,
            pointerType: 'mouse',
            buttons: type === 'pointerup' ? 0 : 1,
            isPrimary: true,
          }),
        )
      const cx = bx.left + bx.width / 2,
        cy = bx.top + bx.height * 0.35
      ev('pointerdown', cx, cy)
      const t0 = performance.now()
      const t = []
      await new Promise(res => {
        const f = now => {
          t.push(now)
          const k = (now - t0) / 400
          ev('pointermove', cx + Math.sin(k) * 140, cy + Math.cos(k) * 30)
          if (now - t0 < ms) requestAnimationFrame(f)
          else res()
        }
        requestAnimationFrame(f)
      })
      ev('pointerup', cx, cy)
      const d = t
        .slice(1)
        .map((v, i) => v - t[i])
        .sort((a, b) => a - b)
      return {
        fps: +((d.length * 1000) / (t.at(-1) - t[0])).toFixed(1),
        p95: +d[Math.floor(d.length * 0.95)].toFixed(1),
      }
    }, 2500)
    out[`${sn} ${r}`] = { idle, moving }
    await ctx.close()
  }
await b.close()
console.log(JSON.stringify(out))
