import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const outDir = resolve('artifacts/fleet-qa')
mkdirSync(outDir, { recursive: true })
const fileUrl = pathToFileURL(resolve('index.html')).href
const systemChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const launchOpts = existsSync(systemChrome) ? { executablePath: systemChrome } : {}

const browser = await chromium.launch(launchOpts)
const errors = []
const requests = []

try {
  // 1. Offline file:// verification — zero network requests, all 4 Fleet stops + theme + mobile
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', e => errors.push(String(e)))
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('request', r => {
    if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url())
  })

  await page.goto(fileUrl, { timeout: 25000 })
  await page.evaluate(() => document.fonts.ready)
  await page.locator('[data-view=fleet]').click()
  await page.locator('#fleet-view canvas[data-backend]').waitFor()
  await page.waitForTimeout(350)

  assert.deepEqual(requests, [], 'Expected zero network requests before clicking Connect')
  await page.screenshot({ path: `${outDir}/01-network-1440.png` })

  // Stop 2: GCP Swarm & 10,209-item trace
  await page.locator('[data-stop=swarm]').click()
  await page.waitForTimeout(400)
  const eqText = await page.locator('.fleet-equation').innerText()
  assert.ok(eqText.includes('18,759,392'), `Missing reconciled total: ${eqText}`)
  const swarmBounds = await page.evaluate(() => {
    const vp = document.querySelector('.fleet-viewport')?.getBoundingClientRect()
    const ob = document.querySelector('.fleet-overlay-bottom')?.getBoundingClientRect()
    const cap = document.querySelector('.fleet-caption-bar')?.getBoundingClientRect()
    return {
      vpHeight: vp?.height ?? 0,
      vpBottom: vp?.bottom ?? 9999,
      obBottom: ob?.bottom ?? 9999,
      capBottom: cap?.bottom ?? 9999,
    }
  })
  assert.ok(
    swarmBounds.vpHeight >= 450 &&
      swarmBounds.capBottom <= 902 &&
      swarmBounds.obBottom <= swarmBounds.vpBottom + 2,
    `Swarm desktop layout stretched past 900px viewport: ${JSON.stringify(swarmBounds)}`,
  )
  await page.screenshot({ path: `${outDir}/02-swarm-1440.png` })

  // Filter MATH-500 & scrub frontier
  await page.locator('[data-bf="1"]').click()
  await page.waitForTimeout(200)
  await page.locator('[data-bf="-1"]').click()
  await page.waitForTimeout(200)

  // Stop 3: Stationary Backbone + LoRA cartridges
  await page.locator('[data-stop=backbone]').click()
  await page.waitForTimeout(350)
  await page.locator('[data-cart="1"]').click()
  await page.waitForTimeout(550)
  await page.screenshot({ path: `${outDir}/03-backbone-1440.png` })

  // Stop 4: Voltron 24L + Inkling 48-Visit Loop
  await page.locator('[data-stop=live]').click()
  await page.waitForTimeout(350)
  await page.screenshot({ path: `${outDir}/04-voltron24-1440.png` })

  await page.locator('[data-subm=inkling]').click()
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${outDir}/05-inkling-physical-1440.png` })
  await page.locator('[data-imode=unrolled]').click()
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${outDir}/06-inkling-unrolled-1440.png` })

  // Living Night theme toggle via Settings
  await page.locator('[data-action=settings]').click()
  await page.locator('[data-toggle=theme]').click()
  await page.locator('[data-do=close]').click()
  await page.locator('[data-stop=swarm]').click()
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${outDir}/07-living-night-swarm-1440.png` })

  // Mobile 390x844 check (overflow + readability)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(250)
  const mobileOverflow = await page.evaluate(() => {
    const out = []
    for (const sel of ['html', 'body', '.navbar', '#fleet-view']) {
      const el = document.querySelector(sel)
      if (el && el.scrollWidth > el.clientWidth + 2) out.push([sel, el.clientWidth, el.scrollWidth])
    }
    return out
  })
  assert.deepEqual(mobileOverflow, [], `Mobile overflow: ${JSON.stringify(mobileOverflow)}`)
  await page.screenshot({ path: `${outDir}/08-mobile-390.png` })
  await page.close()

  // 2. Live loopback bridge E2E (same-origin http://127.0.0.1:4185/)
  const venvPy = join(homedir(), '.local/share/z0int/venvs/voltron-mlx/bin/python')
  const pyBin = process.env.VOLTRON_PYTHON || (existsSync(venvPy) ? venvPy : 'python3')
  const bridgeProc = spawn(pyBin, ['scripts/voltron_rt.py', '--port', '4185'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  await new Promise((ok, bad) => {
    const timer = setTimeout(() => bad(new Error('Bridge startup timed out')), 8000)
    bridgeProc.stdout.on('data', chunk => {
      if (String(chunk).includes('Atlas: http://127.0.0.1:4185/')) {
        clearTimeout(timer)
        ok()
      }
    })
    bridgeProc.on('exit', code => {
      clearTimeout(timer)
      bad(new Error(`Bridge exited early with code ${code}`))
    })
  })

  try {
    const livePage = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    livePage.on('pageerror', e => errors.push(String(e)))
    await livePage.goto('http://127.0.0.1:4185/', { timeout: 25000 })
    await livePage.locator('#fleet-view canvas[data-backend]').waitFor()
    // Should land directly on Fleet for http:// origin!
    assert.equal(await livePage.locator('#fleet-view').isVisible(), true)
    await livePage.locator('#fleet-connect').click()
    await livePage.waitForFunction(
      () => {
        const mode = document.querySelector('#fleet-connect')?.dataset.mode
        return mode === 'live' || mode === 'telemetry'
      },
      null,
      { timeout: 12000 },
    )
    const mode = await livePage.locator('#fleet-connect').getAttribute('data-mode')
    console.log('Live bridge verified mode:', mode)
    await livePage.locator('[data-stop=live]').click()
    await livePage.waitForTimeout(300)
    await livePage.screenshot({ path: `${outDir}/09-live-connected-1440.png` })
    await livePage.locator('#fleet-connect').click()
    assert.equal(await livePage.locator('#fleet-connect').getAttribute('data-mode'), 'offline')
    await livePage.close()
  } finally {
    bridgeProc.kill('SIGTERM')
  }

  assert.deepEqual(errors, [], `Console/page errors: ${JSON.stringify(errors)}`)
  console.log('Fleet Playwright QA passed: 0 errors, 0 offline requests, 9 screenshots captured.')
} finally {
  await browser.close()
}
