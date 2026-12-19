import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import passes from '../recordings/voltron.json' with { type: 'json' }
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const out = process.env.ATLAS_CHECKS || '.dream-loop/checks'
mkdirSync(out, { recursive: true })
try {
  for (const live of process.argv.includes('--live') ? [true] : [false])
    for (const [width, height] of [
      [1440, 900],
      [390, 844],
    ]) {
      const mode = live ? 'live' : 'offline',
        p = await b.newPage({
          viewport: { width, height },
          offline: !live,
          reducedMotion: 'reduce',
          hasTouch: width === 390,
        })
      const errors = [],
        requests = []
      p.on('pageerror', e => errors.push(e.message))
      p.on('console', m => {
        if (m.type() === 'error') errors.push(m.text())
      })
      p.on('request', r => {
        if (/^https?:/.test(r.url())) requests.push(new URL(r.url()).pathname)
      })
      p.setDefaultTimeout(9000)
      const click = s => p.locator(s).first().click(),
        snap = async name => {
          await p.waitForTimeout(550)
          await p.screenshot({ path: `${out}/${name}-${width}.png` })
        }
      await p.addInitScript(() => {
        window.events = []
        window.positions = []
        window.EventSource = class extends EventSource {
          constructor(url) {
            super(url)
            if (url.includes('/voltron/'))
              this.addEventListener('message', e => {
                const f = JSON.parse(e.data)
                if (f.layers) window.events.push([f.position, f.layers.length, f.layers[2].norm, f.token])
              })
          }
        }
        new MutationObserver(() => {
          const n = document.querySelector('[data-position]')?.dataset.position
          if (n && window.positions.at(-1) !== n) window.positions.push(n)
        }).observe(document, { childList: true, subtree: true })
      })
      try {
        await p.goto(live ? 'http://127.0.0.1:4175/' : pathToFileURL('index.html').href, { timeout: 30000 })
        await p.waitForSelector('#network[data-backend=webgl2]')
        await click('[data-sheet-tab=try]')
        await snap(mode + '-entry')
        assert(!requests.some(x => x.startsWith('/api/')))
        if (live) {
          await click('#live-connect')
          await p.waitForSelector('#voltron-rt-form')
          assert.match(await p.innerText('.rt .atlas-kv'), /OK|Degraded/)
          await p.locator('#voltron-rt-prompt').fill(passes[1].prompt)
          await p.locator('#voltron-rt-form button').scrollIntoViewIfNeeded()
          await snap('network')
          await click('#voltron-rt-form button')
          await p.waitForSelector('[data-position="14"]', { timeout: 40000 })
          await snap('live')
          const events = await p.evaluate(() => window.events)
          assert.equal(events.length, 15)
          events.forEach(([pos, n, norm, token], i) => {
            assert.equal(pos, i)
            assert.equal(n, 24)
            if (i < 9) assert.equal(token, passes[1].frames[i].token)
            assert(norm > 0)
          })
          assert((await p.innerText('[data-operator]')).includes(events.at(-1)[2].toFixed(4)))
          assert(requests.includes('/api/slm/events'))
        } else {
          for (const [i, pass] of passes.entries()) {
            await click(`[data-replay="${i}"]`)
            await p.waitForSelector('[data-position="8"]')
            assert(
              (await p.innerText('.rt .trace-beat-title')).includes(pass.frames.map(f => f.token).join('')),
            )
            await snap('pass' + i)
            await p.locator('[data-seek]').press('ArrowLeft')
            await p.waitForSelector('[data-position="7"]')
            await p.locator('[data-rate]').press('Home')
            await click('[data-play]')
            await p.waitForSelector('[data-position="8"]')
          }
          assert.deepEqual(requests, [])
        }
        for (const n of [1, 3, 5]) {
          await p.evaluate(n => (location.hash = '#voltron/layer/' + n), n)
          await p.waitForSelector(`#viewport[data-state=layer][data-layer="${n}"]`)
          await snap(mode + '-layer' + n)
        }
        await click('[data-action=settings]')
        await click('[data-toggle=theme]')
        await click('#modal [data-do=close]')
        await p.waitForSelector('html[data-theme=living-night]')
        await snap(mode + '-night')
        if (live) await click('#live-connect')
        await p.evaluate(() => (location.hash = '#qwen4'))
        await snap(mode + '-qwen')
        assert.deepEqual(errors, [])
        const positions = await p.evaluate(() => window.positions)
        assert(positions.length >= 9)
        const report = {
          mode,
          width,
          height,
          errors,
          requests,
          positions,
          events: await p.evaluate(() => window.events.length),
        }
        console.log(report)
        writeFileSync(`${out}/${mode}-${width}.json`, JSON.stringify(report))
      } catch (e) {
        console.error(
          width,
          errors,
          requests,
          await p.evaluate(() => window.positions),
          (await p.innerText('#inspector')).slice(0, 500),
        )
        await snap('failure')
        throw e
      } finally {
        await p.close()
      }
    }
} finally {
  await b.close()
}
