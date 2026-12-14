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
  // 1. Offline file:// verification — lands on full-bleed Voltron-1.3-mini with Music Glide dock at peek!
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
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'peek')
  assert.equal(await page.locator('#depth-reel .reel-bar').count(), 24)
  await page.screenshot({ path: `${outDir}/01-voltron-peek-1440.png` })

  // 1b. Switch to GCP Trace tab inside Music Glide bottom deck -> springs to half & plays 0.125x slow-mo!
  await page.locator('[data-sheet-tab="trace"]').click()
  await page.waitForTimeout(450)
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'half')
  assert.ok((await page.locator('#inspector').innerText()).includes('MATH-500 Closure Inflection'))
  assert.match(await page.locator('#inspector').innerText(), /real exam i\/o/i)
  await page.locator('#speed').click()
  await page.locator('#popover [data-val="0.125"]').click()
  assert.equal((await page.locator('#speed span').innerText()).trim(), '0.125×')
  const tStartMain = parseFloat((await page.locator('#now-text').innerText()).trim())
  await page.locator('.play:not(#trace-play)').click()
  await page.waitForTimeout(550)
  const tAfterMain = parseFloat((await page.locator('#now-text').innerText()).trim())
  assert.ok(
    tAfterMain > tStartMain && tAfterMain < tStartMain + 2.0,
    `Expected main Model view 0.125x slow-mo playback advance from ${tStartMain}s, got ${tAfterMain}s`,
  )
  await page.locator('.play:not(#trace-play)').click()

  // 2. Back to Layer tab: toggle Stoa Clinical 96 MB golden LoRA + Audio C2C, hover matrix remote -> spotlight!
  await page.locator('[data-sheet-tab="layer"]').click()
  await page.waitForTimeout(300)
  await page.locator('[data-cart="1"]').click()
  await page.locator('#audio-btn').click()
  await page.waitForTimeout(350)
  await page.locator('[data-plate-id="proj-0"]').hover()
  await page.waitForTimeout(180)
  await page.screenshot({ path: `${outDir}/02-voltron-half-lora-audio-1440.png` })

  // 3. Click Depth Reel bar L03 -> unfold in 3D, click matrix row q_proj, step smoothly to Layer 04!
  await page.locator('[data-atlas-unfold]').click()
  await page.waitForTimeout(1050)
  assert.match(await page.locator('#layer-name').innerText(), /Layer 03/)
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'half')
  await page.locator('[data-plate-id="proj-0"]').click()
  await page.waitForTimeout(250)
  assert.ok(
    await page.locator('[data-plate-id="proj-0"]').evaluate(el => el.classList.contains('is-picked')),
    'Expected clicked matrix row to mark is-picked',
  )
  await page.screenshot({ path: `${outDir}/03-voltron-layer-unfold-1440.png` })
  await page.locator('[data-deck-step="1"]').click()
  await page.waitForTimeout(1150)
  assert.match(await page.locator('#layer-name').innerText(), /Layer 04/)

  // 4. Test universal 3D Layer Unfold + strict model data isolation across HobbyLM, CUA-S1, ZAYA, Inkling!
  await page.locator('.navbar [data-view=model]').click()
  await page.waitForTimeout(450)
  for (const [id, expectedName, expectedBench, shot] of [
    ['hobbylm-embed', 'HobbyLM-Embed-140M', '62.33', '04a-hobbylm-embed-1440.png'],
    ['cua-s1', 'CUA-S1 (Nano & 4B)', '706K', '04b-cua-s1-1440.png'],
    ['zaya', 'ZAYA1-8B', '760M', '04c-zaya1-8b-1440.png'],
    ['inkling', 'Inkling-2-Mini', '47.5 tok/s', '04-inkling-unfold-1440.png'],
  ]) {
    await page.locator('#model-picker').click()
    await page.locator(`#popover [data-val="${id}"]`).click()
    await page.waitForTimeout(450)
    assert.equal((await page.locator('#active-model-name').innerText()).trim(), expectedName)

    // Verify strict model data separation: ZERO Voltron MedXpertQA / RareBench leakage!
    await page.locator('[data-sheet-tab="bench"]').click()
    await page.waitForTimeout(250)
    const benchText = await page.locator('#inspector').innerText()
    assert.ok(benchText.includes(expectedBench), `Missing ${expectedBench} on ${id} Benchmarks tab`)
    assert.equal(
      /MedXpertQA|RareBench|10,209/i.test(benchText),
      false,
      `Found Voltron benchmark leakage on ${id}: ${benchText}`,
    )

    // Verify Layer Unfold actually unfolds THAT model in 3D (never hijacking back to Voltron!)
    await page.locator('[data-sheet-tab="layer"]').click()
    await page.waitForTimeout(200)
    await page.locator('[data-atlas-unfold]').click()
    await page.waitForTimeout(950)
    assert.equal(
      await page.locator('#viewport').getAttribute('data-state'),
      'layer',
      `${id} failed to unfold`,
    )
    assert.equal(
      await page
        .locator('#active-model-name')
        .innerText()
        .then(s => s.trim()),
      expectedName,
      `Unfolding ${id} hijacked activeModel!`,
    )
    if (shot) await page.screenshot({ path: `${outDir}/${shot}` })
    await page.locator('.navbar [data-view=model]').click()
    await page.waitForTimeout(450)
  }

  // 4b. Test direct Deep Links via URL hash (#hobbylm-embed/layer/7, #exp/math500-rescue, #trace/item/4200, #exp/inkling-48)!
  await page.evaluate(() => {
    location.hash = '#hobbylm-embed/layer/7'
  })
  await page.waitForTimeout(950)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'HobbyLM-Embed-140M')
  assert.equal(await page.locator('#viewport').getAttribute('data-state'), 'layer')
  assert.match(await page.locator('#deck-title').innerText(), /Layer 07/)
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'half')

  await page.evaluate(() => {
    location.hash = '#exp/math500-rescue'
  })
  await page.waitForTimeout(550)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'GCP Spot TPU Swarm')
  assert.equal((await page.locator('#trace-t').innerText()).trim(), '348.4s')
  assert.ok((await page.locator('#inspector').innerText()).includes('MATH-500'))

  await page.evaluate(() => {
    location.hash = '#trace/item/4200'
  })
  await page.waitForTimeout(550)
  assert.ok((await page.locator('#inspector').innerText()).includes('4,200'))

  await page.evaluate(() => {
    location.hash = '#exp/inkling-48'
  })
  await page.waitForTimeout(550)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Inkling-2-Mini')
  assert.equal(await page.locator('#depth-reel .reel-bar').count(), 48)

  // Verify single-tap on #sheet-grab advances cleanly by ONE detent (never double-firing!)
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=voltron]').click()
  await page.waitForTimeout(350)
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'peek')
  await page.locator('#sheet-grab').click()
  await page.waitForTimeout(400)
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'half')

  // Verify navbar Share popover (URL preview, Copy link, Post on X, Copy Markdown) & Repo link
  assert.equal(
    await page.locator('#visitor-pill').isHidden(),
    true,
    'Visitor counter must stay hidden on offline file://',
  )
  await page.locator('#share-link-btn').click()
  await page.waitForTimeout(180)
  assert.ok(
    (await page.locator('#popover .share-preview code').innerText()).includes('voltron-atlas.vercel.app/#'),
  )
  assert.equal(await page.locator('#popover [data-val="copy-url"]').count(), 1)
  assert.equal(await page.locator('#popover [data-val="share-x"]').count(), 1)
  assert.equal(await page.locator('#popover [data-val="copy-md"]').count(), 1)
  await page.locator('#popover [data-val="copy-url"]').click()
  await page.waitForTimeout(150)
  assert.match((await page.locator('#repo-link').getAttribute('href')) || '', /^https:\/\/github\.com\//)

  // 5. Switch to SLM Network
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=network]').click()
  await page.waitForTimeout(400)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'SLM Network')
  await page.screenshot({ path: `${outDir}/05-slm-network-1440.png` })

  // 6. GCP Trace
  await page.locator('.navbar [data-view=trace]').click()
  await page.waitForTimeout(450)
  const eqText = await page.locator('.trace-eq').innerText()
  assert.ok(eqText.includes('18,759,392'), `Missing reconciled total: ${eqText}`)
  await page.screenshot({ path: `${outDir}/06-gcp-trace-1440.png` })

  // 7. Voltron Parameters map
  await page.locator('.navbar [data-view=model]').click()
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=voltron]').click()
  await page.locator('.navbar [data-view=scale]').click()
  await page.waitForTimeout(250)
  assert.ok((await page.locator('#parameters').innerText()).includes('1,990,945,536'))
  await page.screenshot({ path: `${outDir}/07-voltron-params-1440.png` })

  // 8. Switch to Qwen4-35B-A3B reference and confirm intact
  await page.locator('.navbar [data-view=model]').click()
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=qwen4]').click()
  await page.waitForTimeout(350)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Qwen4-35B-A3B')
  await page.locator('[data-sheet-tab="layer"]').click()
  await page.waitForTimeout(350)
  assert.equal((await page.locator('.focus-token').innerText()).trim(), 'fox')

  // 9. Mobile 390x844 touch check on Voltron peek & half!
  await page.locator('#model-picker').click()
  await page.locator('#popover [data-val=voltron]').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(350)
  const mobileOverflow = await page.evaluate(() => {
    const out = []
    for (const sel of ['html', 'body', '.navbar', '#sheet']) {
      const el = document.querySelector(sel)
      if (el && el.scrollWidth > el.clientWidth + 2) out.push([sel, el.clientWidth, el.scrollWidth])
    }
    return out
  })
  assert.deepEqual(mobileOverflow, [], `Mobile overflow: ${JSON.stringify(mobileOverflow)}`)
  await page.screenshot({ path: `${outDir}/08a-mobile-390-peek.png` })
  await page.locator('#deck-now').click()
  await page.waitForTimeout(450)
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'half')
  await page.screenshot({ path: `${outDir}/08b-mobile-390-half.png` })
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
    'Music Glide Neural Atlas Playwright QA passed: 0 errors, 0 offline requests, all deep links + universal 3D unfolds + isolated benchmarks verified!',
  )
} finally {
  await browser.close()
}
