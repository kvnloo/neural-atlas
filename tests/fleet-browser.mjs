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
  // 1. Offline file:// verification — lands directly on Voltron-1.3-mini in the REAL Neural Atlas!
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
  await page.locator('#network[data-backend]').waitFor()
  await page.waitForTimeout(450)

  assert.deepEqual(requests, [], 'Expected zero network requests before clicking Connect')
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Voltron-1.3-mini')
  assert.ok((await page.locator('#inspector').innerText()).includes('MATH-500 Closure Inflection'))
  assert.match(await page.locator('#inspector').innerText(), /real exam i\/o/i)
  await page.screenshot({ path: `${outDir}/01-voltron-model-1440.png` })

  // 1b. Play the real GCP trace directly on the MAIN Model view page at 0.125x slow-motion!
  await page.locator('#speed').click()
  await page.locator('#popover [data-val="0.125"]').click()
  assert.equal((await page.locator('#speed span').innerText()).trim(), '0.125×')
  const tStartMain = parseFloat((await page.locator('#now-text').innerText()).trim())
  await page.locator('.play:not(#trace-play)').click()
  await page.waitForTimeout(600)
  const tAfterMain = parseFloat((await page.locator('#now-text').innerText()).trim())
  assert.ok(
    tAfterMain > tStartMain && tAfterMain < tStartMain + 2.0,
    `Expected main Model view 0.125x slow-mo playback advance from ${tStartMain}s, got ${tAfterMain}s`,
  )
  await page.locator('.play:not(#trace-play)').click()

  // 2. Voltron 24L + Stoa Clinical 96 MB golden LoRA sheets + LFM3-Audio-2B 6 Full-Attn C2C KV
  await page.locator('[data-cart="1"]').click()
  await page.locator('#audio-btn').click()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${outDir}/02-voltron-lora-audio-1440.png` })

  // 3. Unfold Layer 03 (Full attention) IN PLACE, then step smoothly to Layer 04!
  await page.locator('[data-atlas-unfold]').click()
  await page.waitForTimeout(1050)
  assert.match(await page.locator('#layer-name').innerText(), /Layer 03/)
  await page.screenshot({ path: `${outDir}/03-voltron-layer-unfold-1440.png` })
  await page.locator('[data-action=nextLayer]').click()
  await page.waitForTimeout(1150)
  assert.match(await page.locator('#layer-name').innerText(), /Layer 04/)

  // 4. Switch across LM families: HobbyLM-Embed-140M, CUA-S1, ZAYA1-8B, Inkling-2-Mini!
  await page.locator('[data-view=model]').click()
  await page.waitForTimeout(400)
  for (const [id, expectedName, shot] of [
    ['hobbylm-embed', 'HobbyLM-Embed-140M', '04a-hobbylm-embed-1440.png'],
    ['cua-s1', 'CUA-S1 (Nano & 4B)', '04b-cua-s1-1440.png'],
    ['zaya', 'ZAYA1-8B', '04c-zaya1-8b-1440.png'],
    ['qwen-0.5b', 'Qwen2.5-0.5B', null],
    ['inkling', 'Inkling-2-Mini', '04-inkling-loop-1440.png'],
  ]) {
    await page.locator('#model-picker').click()
    await page.locator(`#popover [data-val="${id}"]`).click()
    await page.waitForTimeout(450)
    assert.equal((await page.locator('#active-model-name').innerText()).trim(), expectedName)
    assert.ok((await page.locator('#inspector a.atlas-repo-btn').count()) >= 1, `Missing repo link on ${id}`)
    if (shot) await page.screenshot({ path: `${outDir}/${shot}` })
  }

  // Verify navbar Repo link & Display settings acoustic micro-ticks toggle
  assert.match((await page.locator('#repo-link').getAttribute('href')) || '', /^https:\/\/github\.com\//)
  await page.locator('[data-action=settings]').click()
  await page.waitForTimeout(250)
  const soundToggle = page.locator('[data-toggle="sound"]')
  assert.equal(await soundToggle.getAttribute('aria-checked'), 'false')
  await soundToggle.click()
  assert.equal(await soundToggle.getAttribute('aria-checked'), 'true')
  await soundToggle.click()
  await page.locator('#modal .close').click()
  await page.waitForTimeout(200)

  // 5. Switch to SLM Network (11 luminous miniature Neural-Atlas weight stacks across 6 LM families)
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=network]').click()
  await page.waitForTimeout(400)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'SLM Network')
  await page.screenshot({ path: `${outDir}/05-slm-network-1440.png` })

  // 6. GCP Trace (10,209-item Dual Galaxies + luminous TPU replica banks + Bend-2 KV fork + slow-mo playback)
  await page.locator('[data-view=trace]').click()
  await page.waitForTimeout(450)
  const eqText = await page.locator('.trace-eq').innerText()
  assert.ok(eqText.includes('18,759,392'), `Missing reconciled total: ${eqText}`)
  await page.screenshot({ path: `${outDir}/06-gcp-trace-1440.png` })

  // Jump to Chapter 4 (MATH-500 Closure Rescue at 348.4s), select 0.125x slow-motion, press Play!
  await page.locator('#inspector [data-trace-chap="348.4"]').click()
  await page.locator('[data-trace-spd="0.125"]').click()
  await page.locator('#trace-play').click()
  await page.waitForTimeout(600)
  const midT = parseFloat(await page.locator('#trace-t').innerText())
  assert.ok(midT > 348.4 && midT < 350.0, `Expected slow-mo 0.125x advance from 348.4s, got ${midT}`)
  assert.ok((await page.locator('#inspector').innerText()).includes('MATH-500 Closure Inflection'))
  await page.screenshot({ path: `${outDir}/06b-gcp-trace-rescue-slowmo-1440.png` })
  await page.locator('#trace-play').click()

  // 7. Voltron Parameters map (1,990,945,536 exact weights)
  await page.locator('[data-view=model]').click()
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=voltron]').click()
  await page.locator('[data-view=scale]').click()
  await page.waitForTimeout(250)
  assert.ok((await page.locator('#parameters').innerText()).includes('1,990,945,536'))
  await page.screenshot({ path: `${outDir}/07-voltron-params-1440.png` })

  // 8. Switch to Qwen4-35B-A3B reference and confirm intact
  await page.locator('[data-view=model]').click()
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=qwen4]').click()
  await page.waitForTimeout(350)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Qwen4-35B-A3B')
  assert.equal((await page.locator('.focus-token').innerText()).trim(), 'fox')
  assert.equal((await page.locator('#token-unit').innerText()).trim(), 'tokens')

  // 9. Mobile 390x844 check on Voltron default
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=voltron]').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(350)
  const mobileOverflow = await page.evaluate(() => {
    const out = []
    for (const sel of ['html', 'body', '.navbar']) {
      const el = document.querySelector(sel)
      if (el && el.scrollWidth > el.clientWidth + 2) out.push([sel, el.clientWidth, el.scrollWidth])
    }
    return out
  })
  assert.deepEqual(mobileOverflow, [], `Mobile overflow: ${JSON.stringify(mobileOverflow)}`)
  await page.screenshot({ path: `${outDir}/08-mobile-390.png` })
  await page.close()

  // 10. Live loopback bridge E2E (same-origin http://127.0.0.1:4185/)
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
    await livePage.locator('#network[data-backend]').waitFor()
    assert.equal((await livePage.locator('#active-model-name').innerText()).trim(), 'Voltron-1.3-mini')
    await livePage.locator('#live-connect').click()
    await livePage.waitForFunction(
      () => {
        const mode = document.querySelector('#live-connect')?.dataset.mode
        return mode === 'live' || mode === 'telemetry'
      },
      null,
      { timeout: 12000 },
    )
    const mode = await livePage.locator('#live-connect').getAttribute('data-mode')
    console.log('Live bridge verified mode:', mode)
    await livePage.waitForTimeout(300)
    await livePage.screenshot({ path: `${outDir}/09-live-connected-1440.png` })
    await livePage.locator('#live-connect').click()
    assert.equal(await livePage.locator('#live-connect').getAttribute('data-mode'), 'offline')
    await livePage.close()
  } finally {
    bridgeProc.kill('SIGTERM')
  }

  assert.deepEqual(errors, [], `Console/page errors: ${JSON.stringify(errors)}`)
  console.log(
    'Unified Neural Atlas Playwright QA passed: 0 errors, 0 offline requests, 9 screenshots captured.',
  )
} finally {
  await browser.close()
}
