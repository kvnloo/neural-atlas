import { webkit, devices } from 'playwright'
const b = await webkit.launch()
const ctx = await b.newContext({ ...devices['iPad Pro 11'] })
const p = await ctx.newPage()
const errs = []
p.on('pageerror', e => errs.push(String(e)))
await p.goto('https://tensor-atlas.vercel.app/', { waitUntil: 'load', timeout: 120000 })
await p.waitForTimeout(4000)
await p.click('[data-action=fullscreen]')
await p.waitForTimeout(500)
const r = await p.evaluate(() => ({
  focus: document.body.classList.contains('focus-mode'),
  native: !!document.fullscreenElement,
  manifest: !!document.querySelector('link[rel=manifest]'),
}))
console.log(JSON.stringify({ ...r, pageErrors: errs }))
await p.screenshot({ path: '<private:local-path>/.hermes/profiles/<private:profile-name>/cache/scratch/atlas-ipad-live.png' })
await b.close()
