// Deterministic real-Chrome capture of hash routes. usage: node capture.mjs outDir [indexPath] [only=route,route]
// Interaction routes drive the real UI (clicks/taps), never test hooks.
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const out = process.argv[2],
  file = process.argv[3] || 'index.html'
const only = (process.argv[4] || '').split(',').filter(Boolean)
const routes = {
  voltron: ['#voltron'],
  layer3: ['#voltron/layer/3'],
  proj0: ['#voltron/layer/3/proj-0'],
  network: ['#network'],
  scale: [
    '#network',
    async p => {
      await p.click('.scale-lens', { timeout: 8000 })
      await p.waitForTimeout(2500)
    },
  ],
}
const sizes = { desktop: [1440, 900, false], phone: [390, 844, true] }
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const problems = []
for (const [sn, [w, h, m]] of Object.entries(sizes))
  for (const [rn, [hash, act]] of Object.entries(routes)) {
    if (only.length && !only.includes(rn)) continue
    const ctx = await b.newContext({
      viewport: { width: w, height: h },
      hasTouch: m,
      isMobile: m,
      offline: true,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    })
    const p = await ctx.newPage()
    p.on('pageerror', e => problems.push(rn + ' ' + e.message))
    p.on('console', c => c.type() === 'error' && problems.push(rn + ' ' + c.text()))
    p.on('requestfailed', r => problems.push(rn + ' request ' + r.url().slice(0, 80)))
    p.on(
      'request',
      r => !/^(file|data|blob):/.test(r.url()) && problems.push(rn + ' net ' + r.url().slice(0, 80)),
    )
    await p.goto(pathToFileURL(file).href + hash, { timeout: 60000 })
    await p.waitForTimeout(6000)
    if (act) await act(p)
    await p.screenshot({ path: `${out}/${rn}-${sn}.png` })
    if (rn === 'voltron' && sn === 'desktop')
      console.log(
        await p.evaluate(() => {
          const c = document.createElement('canvas').getContext('webgl2')
          const e = c.getExtension('WEBGL_debug_renderer_info')
          return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'
        }),
      )
    await ctx.close()
  }
await b.close()
console.log('problems', JSON.stringify(problems))
