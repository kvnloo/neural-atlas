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

  // Verify default sound ON + 1-tap mute toggle synced with Settings + distinct Center vs Fullscreen icons!
  assert.equal(await page.locator('#sound-toggle-btn').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('#sound-toggle-btn svg.Volume2').count(), 1)
  assert.equal(await page.locator('[data-action="resetView"] svg.Crosshair').count(), 1)
  assert.equal(await page.locator('[data-action="fullscreen"] svg.Maximize2').count(), 1)
  await page.locator('#sound-toggle-btn').click()
  assert.equal(await page.locator('#sound-toggle-btn').getAttribute('aria-pressed'), 'false')
  assert.equal(await page.locator('#sound-toggle-btn svg.VolumeX').count(), 1)
  await page.locator('[data-action="settings"]').click()
  assert.equal(await page.locator('#modal [data-toggle="sound"]').getAttribute('aria-checked'), 'false')
  await page.locator('#modal [data-toggle="sound"]').click()
  assert.equal(await page.locator('#modal [data-toggle="sound"]').getAttribute('aria-checked'), 'true')
  await page.locator('#modal [data-do="close"]').click()
  assert.equal(await page.locator('#sound-toggle-btn').getAttribute('aria-pressed'), 'true')

  // Verify full-pane swipe UP directly on #deck-now (not just the tiny top pill!) opens peek -> half,
  // and swipe DOWN directly inside #sheet-body folds half -> peek!
  const deckBox = await page.locator('#deck-now').boundingBox()
  await page.mouse.move(deckBox.x + deckBox.width / 2, deckBox.y + deckBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(deckBox.x + deckBox.width / 2, deckBox.y - 120, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(450)
  assert.equal(
    await page.locator('#sheet').getAttribute('data-snap'),
    'half',
    'Expected vertical drag on #deck-now to expand bottom pane to half',
  )
  const bodyBox = await page.locator('#sheet-body').boundingBox()
  await page.mouse.move(bodyBox.x + bodyBox.width * 0.5, bodyBox.y + 80)
  await page.mouse.down()
  await page.mouse.move(bodyBox.x + bodyBox.width * 0.5, bodyBox.y + 240, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(450)
  assert.equal(
    await page.locator('#sheet').getAttribute('data-snap'),
    'peek',
    'Expected vertical drag down inside #sheet-body to fold bottom pane back to peek',
  )
  // Verify first-time user discovery hint pill is visible above #stage-foot on fresh load and can be dismissed!
  assert.equal(await page.locator('#first-time-hint').isVisible(), true)
  assert.equal(await page.locator('#first-time-hint').getAttribute('data-hint-step'), 'orbit')
  await page.screenshot({ path: `${outDir}/01-voltron-peek-1440.png` })
  await page.locator('[data-hint-dismiss]').click()
  await page.waitForTimeout(180)
  assert.equal(await page.locator('#first-time-hint').isVisible(), false)
  // Re-enable hints via Settings switch to confirm full round-trip, then dismiss for clean subsequent shots
  await page.locator('[data-action=settings]').click()
  await page.waitForTimeout(180)
  await page.locator('#modal [data-toggle=hints]').click()
  await page.locator('#modal [data-do=close]').click()
  await page.waitForTimeout(200)
  assert.equal(await page.locator('#first-time-hint').isVisible(), true)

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

  // 3. Unfold Layer 03 -> expand individual component q_proj (Level-3 deep dive + interactive heatmap!) -> pan to neighbor -> collapse -> step to Layer 04!
  await page.locator('[data-atlas-unfold]').click()
  await page.waitForTimeout(1050)
  assert.match(await page.locator('#layer-name').innerText(), /Layer 03/)
  assert.equal(await page.locator('#sheet').getAttribute('data-snap'), 'half')
  await page.locator('[data-plate-id="proj-0"]').click()
  await page.waitForTimeout(450)
  assert.match(await page.locator('#deck-title').innerText(), /L03 .*q_proj/i)
  assert.equal(await page.locator('#comp-heat').count(), 1, 'Expected interactive component heatmap canvas')
  const heatBox = await page.locator('#comp-heat').boundingBox()
  assert.ok(heatBox && heatBox.width > 120 && heatBox.height > 80)
  await page.mouse.move(heatBox.x + heatBox.width * 0.42, heatBox.y + heatBox.height * 0.35)
  await page.waitForTimeout(120)
  assert.match(
    await page.locator('#comp-cell-readout').innerText(),
    /^\[r\d{2}, c\d{2}\] · [+\u2212]\d/,
    'Expected live coordinate and signed weight readout on heatmap hover',
  )
  await page.screenshot({ path: `${outDir}/03-voltron-component-expand-1440.png` })
  // Click downstream neighbor ("Full Attn" -> memory) inside Component Deep-Dive!
  await page.locator('.comp-flow-chip[data-plate-id="memory"]').click()
  await page.waitForTimeout(350)
  assert.match(await page.locator('#deck-title').innerText(), /Global Full GQA Attention/i)
  // Collapse Component back to Layer 03 overview cleanly!
  await page.locator('[data-collapse-component]').first().click()
  await page.waitForTimeout(350)
  assert.equal(await page.locator('#comp-heat').count(), 0)
  assert.match(await page.locator('#deck-title').innerText(), /Layer 03 \/ 24/)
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

  // 4b. Test direct Deep Links including @shinboson LookAtMyQuant (#c/inkling-lookatmyquant), Leaderboard (#leaderboard/1gb), and Level-3 component!
  await page.evaluate(() => {
    location.hash = '#c/inkling-lookatmyquant'
  })
  await page.waitForTimeout(700)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Inkling-2-Mini')
  assert.ok((await page.locator('#active-model-stats').innerText()).includes('617.6 MB'))
  assert.ok((await page.locator('#inspector').innerText()).includes('@shinboson'))
  assert.ok((await page.locator('#inspector').innerText()).includes('95.7%'))
  assert.equal(await page.locator('.bt-card.is-active').count(), 1)
  await page.screenshot({ path: `${outDir}/04d-shinboson-lookatmyquant-1440.png` })

  // Switch LookAtMyQuant memory preset to 1.62 GB live and confirm stats update!
  await page.locator('[data-bt-tier="1.6gb"]').click()
  await page.waitForTimeout(250)
  assert.ok((await page.locator('#active-model-stats').innerText()).includes('1.62'))

  // Test @pranavkarra Halo BF16 LoRA Kernels breakthrough deep link (#c/inkling-halo-bf16)!
  await page.evaluate(() => {
    location.hash = '#c/inkling-halo-bf16'
  })
  await page.waitForTimeout(700)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Inkling-2-Mini')
  assert.ok((await page.locator('#active-model-stats').innerText()).includes('@pranavkarra'))
  assert.ok((await page.locator('#inspector').innerText()).includes('5.0944×'))
  assert.ok((await page.locator('#inspector').innerText()).includes('15,990'))
  assert.equal(await page.locator('.bt-card.is-active').count(), 1)
  await page.screenshot({ path: `${outDir}/04f-pranavkarra-halo-bf16-1440.png` })

  // Test @abhibuilds Halo H200 LoRA SFT breakthrough deep link (#c/inkling-halo-h200)!
  await page.evaluate(() => {
    location.hash = '#c/inkling-halo-h200'
  })
  await page.waitForTimeout(700)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Inkling-2-Mini')
  assert.ok((await page.locator('#active-model-stats').innerText()).includes('@abhibuilds'))
  assert.ok((await page.locator('#inspector').innerText()).includes('3.2030×'))
  assert.ok((await page.locator('#inspector').innerText()).includes('7,772'))
  assert.ok((await page.locator('#inspector').innerText()).includes('123.2 GiB'))
  assert.equal(await page.locator('.bt-card.is-active').count(), 1)
  await page.screenshot({ path: `${outDir}/04g-abhibuilds-halo-h200-1440.png` })

  // Test @clasher11102 Meta Muse-Glimmer-30B Halo BF16 breakthrough deep link (#c/muse-glimmer-halo-bf16)!
  await page.evaluate(() => {
    location.hash = '#c/muse-glimmer-halo-bf16'
  })
  await page.waitForTimeout(700)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Muse-Glimmer-30B')
  assert.ok((await page.locator('#active-model-stats').innerText()).includes('@clasher11102'))
  assert.ok((await page.locator('#inspector').innerText()).includes('2.034×'))
  assert.ok((await page.locator('#inspector').innerText()).includes('7,689'))
  assert.ok((await page.locator('#inspector').innerText()).includes('155 ms'))
  assert.equal(await page.locator('.bt-card.is-active').count(), 1)
  await page.screenshot({ path: `${outDir}/04h-clasher11102-muse-glimmer-1440.png` })

  // Test Leaderboard + <= 1 GB Pareto Crown!
  await page.evaluate(() => {
    location.hash = '#leaderboard/1gb'
  })
  await page.waitForTimeout(550)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'SLM Network')
  assert.ok((await page.locator('.crown-spotlight').innerText()).includes('LookAtMyQuant'))
  await page.screenshot({ path: `${outDir}/04e-leaderboard-1gb-crown-1440.png` })

  // Test RAM-tier Pareto Crown, Sort/Tag Organizer, Focus-Blur Modal & Bottom Dock inside #model-picker!
  await page.locator('#model-picker').click()
  await page.waitForTimeout(200)
  assert.equal(await page.locator('#popover-backdrop').isVisible(), true, 'Focus blur backdrop must appear')
  assert.equal(
    await page.evaluate(
      () =>
        document.body.classList.contains('has-model-focus') &&
        document.querySelector('#app').inert === true &&
        document.querySelector('#popover').getAttribute('aria-modal') === 'true',
    ),
    true,
    'Model picker must engage modal focus isolation',
  )
  const desktopDockCheck = await page.evaluate(() => {
    const list = document.querySelector('#popover .pop-list').getBoundingClientRect()
    const dock = document.querySelector('#popover .pop-dock').getBoundingClientRect()
    const cta = document.querySelector('#popover .pop-timeline-cta')
    return {
      listBottom: list.bottom,
      dockTop: dock.top,
      topCloseVis: getComputedStyle(document.querySelector('#popover .pop-close-top')).display !== 'none',
      dockCloseVis: getComputedStyle(document.querySelector('#popover .pop-close-dock')).display !== 'none',
      grabVis: getComputedStyle(document.querySelector('#popover .pop-grab')).display !== 'none',
      ctaOverflow: cta.scrollWidth - cta.clientWidth,
    }
  })
  assert.ok(
    desktopDockCheck.dockTop >= desktopDockCheck.listBottom - 2,
    `Expected bottom-docked controls below list, got dockTop=${desktopDockCheck.dockTop} listBottom=${desktopDockCheck.listBottom}`,
  )
  assert.equal(desktopDockCheck.topCloseVis, true, 'Desktop modal must show top close button')
  assert.equal(desktopDockCheck.dockCloseVis, false, 'Desktop modal must hide mobile dock close button')
  assert.equal(desktopDockCheck.grabVis, false, 'Desktop modal must hide mobile drag grabber')
  assert.ok(
    desktopDockCheck.ctaOverflow <= 1,
    `Desktop timeline CTA overflowed by ${desktopDockCheck.ctaOverflow}px`,
  )
  assert.equal(await page.locator('#popover .pop-tier-btn[data-ram-tier="1gb"].active').count(), 1)
  assert.ok(
    (await page.locator('#popover button[data-val="inkling"]').innerText()).includes('◆'),
    'Expected Inkling-2-Mini to display ◆ <=1 GB Pareto Crown in model picker',
  )
  await page.locator('#popover [data-ram-tier="all"]').click()
  await page.waitForTimeout(160)
  // Test Sort by RAM + Tech Tag filter in-place
  await page.locator('#popover [data-picker-sort="ram"]').click()
  await page.waitForTimeout(160)
  const firstRamRow = await page.locator('#popover button[data-val]').first().getAttribute('data-val')
  assert.equal(firstRamRow, 'cua-s1', 'Expected CUA-S1 (2.8 MB) first when sorted by RAM')
  await page.screenshot({ path: `${outDir}/04g-picker-organizer-1440.png` })

  await page.locator('#popover [data-picker-tag="shortconv"]').click()
  await page.waitForTimeout(150)
  assert.equal(await page.locator('#popover button[data-val]').count(), 2, 'Expected 2 ShortConv models')
  await page.locator('#popover [data-picker-tag="all"]').click()
  await page.locator('#popover [data-picker-sort="family"]').click()
  await page.waitForTimeout(140)

  // Click Maximize Timeline button -> verify interactive sticky X-axis timeline (1900 -> Dec 2026)
  await page.locator('#popover [data-open-timeline]').click()
  await page.waitForTimeout(260)
  assert.equal(await page.locator('#popover-backdrop').isHidden(), true)
  assert.equal(await page.evaluate(() => document.querySelector('#app').inert), false)
  assert.equal(await page.locator('#timeline-overlay').isVisible(), true)
  assert.equal(await page.locator('.tl-tick').count(), 46)
  // Click 2017 Transformer major landmark & verify SVG parent/child arcs + hard stick state
  await page.locator('.tl-tick[data-tl-tick="transformer-2017"]').click()
  await page.waitForTimeout(220)
  assert.ok((await page.locator('.tl-title').innerText()).includes('The Transformer'))
  // hard stick is behavioural: the active major node owns the cursor, aria value and tick position
  const stuck = await page.evaluate(() => {
    const rail = document.querySelector('#tl-rail')
    const tick = document.querySelector('.tl-tick.is-active')
    return {
      id: tick?.dataset.tlTick,
      now: rail.getAttribute('aria-valuenow'),
      railPos: parseFloat(rail.style.getPropertyValue('--tl-pos')),
      tickLeft: parseFloat(tick.style.left),
    }
  })
  assert.equal(stuck.id, 'transformer-2017')
  assert.equal(stuck.now, '2017')
  assert.ok(Math.abs(stuck.railPos - stuck.tickLeft) < 0.05, 'cursor sits on the major tick')
  assert.equal(await page.locator('.tl-year-badge').count(), 1, 'year is shown once on the card')
  assert.equal(await page.locator('.tl-cursor-yr').count(), 0, 'no duplicate year on the cursor')
  assert.ok((await page.locator('.tl-arc.is-parent').count()) >= 3)
  assert.ok((await page.locator('.tl-arc.is-child').count()) >= 4)
  await page.screenshot({ path: `${outDir}/04h-timeline-desktop-1440.png` })

  // Step backward to 1982 Hopfield via Built on chip, then jump directly to 3D from Explore CTA!
  await page.locator('.tl-node-chip[data-tl-jump="hopfield-1982"]').click()
  await page.waitForTimeout(180)
  assert.ok((await page.locator('.tl-title').innerText()).includes('Hopfield'))
  await page.locator('.tl-dom-btn[data-tl-domain="physics"]').click()
  await page.waitForTimeout(180)
  assert.equal(await page.locator('.tl-dom-btn[data-tl-domain="physics"].active').count(), 1)
  await page.locator('.tl-dom-btn[data-tl-domain="all"]').click()
  await page.locator('[data-tl-explore]').click()
  await page.waitForTimeout(450)
  assert.equal(await page.locator('#timeline-overlay').isHidden(), true)
  assert.ok((await page.locator('#active-model-name').innerText()).includes('Hopfield'))
  assert.ok((await page.locator('#first-time-hint').innerText()).includes('See this technology in'))

  await page.evaluate(() => {
    location.hash = '#cua-s1/layer/2/memory'
  })
  await page.locator('#viewport[data-state="layer"]').waitFor({ timeout: 5000 })
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'CUA-S1 (Nano & 4B)')
  assert.equal(await page.locator('#viewport').getAttribute('data-state'), 'layer')
  assert.match(await page.locator('#deck-title').innerText(), /Option-Attention/i)
  assert.equal(await page.locator('#comp-heat').count(), 1)

  await page.evaluate(() => {
    location.hash = '#hobbylm-embed/layer/7'
  })
  await page.locator('#viewport[data-state="layer"]').waitFor({ timeout: 5000 })
  await page.waitForTimeout(200)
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
    (await page.locator('#popover .share-preview code').innerText()).includes('tensor-atlas.vercel.app/#'),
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
  // Mobile Level-3 component expand + zero-overflow verification!
  await page.evaluate(() => {
    location.hash = '#voltron/layer/3/proj-0'
  })
  await page.waitForTimeout(950)
  assert.equal(await page.locator('#comp-heat').count(), 1)
  const mobileCompOverflow = await page.evaluate(() => {
    const out = []
    for (const sel of ['html', 'body', '.navbar', '#sheet', '#inspector']) {
      const el = document.querySelector(sel)
      if (el && el.scrollWidth > el.clientWidth + 2) out.push([sel, el.clientWidth, el.scrollWidth])
    }
    return out
  })
  assert.deepEqual(mobileCompOverflow, [], `Mobile component overflow: ${JSON.stringify(mobileCompOverflow)}`)
  await page.screenshot({ path: `${outDir}/08c-mobile-390-component.png` })

  // Mobile 390x844 maximized Timeline deep link & zero-overflow check!
  await page.evaluate(() => {
    location.hash = '#timeline/transformer-2017'
  })
  await page.waitForTimeout(350)
  assert.equal(await page.locator('#timeline-overlay').isVisible(), true)
  const mobileTlOverflow = await page.evaluate(() => {
    const out = []
    for (const sel of ['html', 'body', '#timeline-overlay', '.tl-shell', '.tl-card']) {
      const el = document.querySelector(sel)
      if (el && el.scrollWidth > el.clientWidth + 2) out.push([sel, el.clientWidth, el.scrollWidth])
    }
    return out
  })
  assert.deepEqual(mobileTlOverflow, [], `Mobile timeline overflow: ${JSON.stringify(mobileTlOverflow)}`)
  await page.screenshot({ path: `${outDir}/08d-mobile-390-timeline.png` })
  await page.locator('[data-close-timeline]').click()
  await page.waitForTimeout(200)
  // 8b. Verify Fish Realtime-1 Mini (@pratikg), Pareto IQ/$ + IQ/Joule, Solar Planet Scale, Synergy & Closed Frontier refs at 1440×900
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => {
    location.hash = '#c/fish-realtime1-mini-pratikg'
  })
  await page.waitForTimeout(450)
  assert.equal((await page.locator('#active-model-name').innerText()).trim(), 'Fish Realtime-1 Mini')
  const fishStats = await page.locator('#active-model-stats').innerText()
  assert.equal(
    fishStats.includes('LookAtMyQuant'),
    false,
    'Fish Realtime-1 header must not say LookAtMyQuant',
  )
  assert.ok((await page.locator('#inspector').innerText()).includes('@pratikg'))
  assert.equal(/\bNaN\b|\bundefined\b/.test(await page.locator('#inspector').innerText()), false)
  await page.screenshot({ path: `${outDir}/10-fish-realtime1-1440.png` })

  await page.evaluate(() => {
    location.hash = '#pareto/cost'
  })
  await page.waitForTimeout(450)
  assert.equal(await page.locator('#pareto-card svg.pareto-svg').count(), 1)
  assert.ok((await page.locator('#pareto-card .pareto-node').count()) >= 5)
  assert.ok((await page.locator('.commons-card').innerText()).includes('kvnloo/neural-commons'))
  await page.screenshot({ path: `${outDir}/11-pareto-cost-1440.png` })
  await page.locator('.pareto-pill[data-pareto-axis="joule"]').click()
  await page.waitForTimeout(220)
  assert.ok(await page.evaluate(() => location.hash.includes('pareto/joule')))
  await page.locator('.pareto-pill[data-pareto-bench="lcb"]').click()
  await page.waitForTimeout(220)
  assert.ok(await page.evaluate(() => location.hash.includes('bench=lcb')))
  await page.screenshot({ path: `${outDir}/12-pareto-joule-1440.png` })

  await page.evaluate(() => {
    location.hash = '#network?scale=solar'
  })
  await page.waitForTimeout(550)
  assert.equal(await page.locator('#solar-scale-btn').getAttribute('aria-pressed'), 'true')
  assert.ok(/CLOSED/i.test(await page.locator('.labels').innerText()))
  await page.screenshot({ path: `${outDir}/13-solar-planets-1440.png` })

  for (const [h, shot] of [
    ['#synergy', '14-synergy-dc-1440.png'],
    ['#jepa-anything', null],
    ['#gpt-6.3-astra', '15-gpt63-astra-1440.png'],
  ]) {
    await page.evaluate(x => {
      location.hash = x
    }, h)
    await page.waitForTimeout(400)
    const txt = await page.locator('#sheet').innerText()
    assert.equal(/\bNaN\b|\bundefined\b/.test(txt), false, `Found NaN/undefined on ${h}`)
    if (shot) await page.screenshot({ path: `${outDir}/${shot}` })
  }

  await page.close()

  // 9b. Real touch-enabled mobile 390x844 full-pane swipe UP & swipe DOWN verification!
  const touchCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const touchPage = await touchCtx.newPage()
  touchPage.on('pageerror', e => errors.push(String(e)))
  await touchPage.goto(fileUrl, { timeout: 25000 })
  await touchPage.locator('#network[data-backend]').waitFor()
  await touchPage.waitForTimeout(350)
  const cdp = await touchCtx.newCDPSession(touchPage)
  const touchSwipe = async (x, y0, y1, steps = 8) => {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y: y0, id: 1 }],
    })
    for (let s = 1; s <= steps; s++) {
      const y = y0 + ((y1 - y0) * s) / steps
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y, id: 1 }],
      })
      await touchPage.waitForTimeout(16)
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await touchPage.waitForTimeout(450)
  }
  // Swipe UP starting directly on the tab bar (NOT the tiny top pill!) -> peek -> half
  const tabBox = await touchPage.locator('.sheet-tabs').boundingBox()
  await touchSwipe(tabBox.x + tabBox.width * 0.5, tabBox.y + tabBox.height * 0.5, tabBox.y - 130)
  assert.equal(
    await touchPage.locator('#sheet').getAttribute('data-snap'),
    'half',
    'Mobile touch swipe UP on .sheet-tabs must open peek -> half',
  )
  // Swipe UP starting directly inside #sheet-body -> half -> full
  const tBodyBox = await touchPage.locator('#sheet-body').boundingBox()
  await touchSwipe(tBodyBox.x + 195, tBodyBox.y + 90, tBodyBox.y - 90)
  assert.equal(
    await touchPage.locator('#sheet').getAttribute('data-snap'),
    'full',
    'Mobile touch swipe UP inside #sheet-body must open half -> full',
  )
  // Swipe DOWN starting directly inside #sheet-body (at scrollTop=0) -> full -> half -> peek
  const tBodyFull = await touchPage.locator('#sheet-body').boundingBox()
  await touchSwipe(tBodyFull.x + 195, tBodyFull.y + 120, tBodyFull.y + 280)
  assert.equal(
    await touchPage.locator('#sheet').getAttribute('data-snap'),
    'half',
    'Mobile touch swipe DOWN inside #sheet-body must fold full -> half',
  )
  const tBodyHalf = await touchPage.locator('#sheet-body').boundingBox()
  await touchSwipe(tBodyHalf.x + 195, tBodyHalf.y + 100, tBodyHalf.y + 270)
  assert.equal(
    await touchPage.locator('#sheet').getAttribute('data-snap'),
    'peek',
    'Mobile touch swipe DOWN inside #sheet-body must fold half -> peek',
  )
  // Verify mobile brand stays single-line even with live visitor pill shown
  await touchPage.evaluate(() => {
    const vp = document.querySelector('#visitor-pill')
    const vc = document.querySelector('#visitor-count')
    if (vp && vc) {
      vc.textContent = '98'
      vp.hidden = false
    }
  })
  await touchPage.waitForTimeout(120)
  const brandBox = await touchPage.locator('.brand span').boundingBox()
  assert.ok(
    brandBox.height <= 30,
    `Expected single-line Neural Atlas brand on 390px phone, got height=${brandBox.height}px`,
  )
  await touchPage.screenshot({ path: `${outDir}/09b-mobile-nav-single-line-390.png` })

  // Verify mobile focus-blur model picker anchors to bottom thumb zone & dismisses on backdrop tap
  await touchPage.locator('#model-picker').click()
  await touchPage.waitForTimeout(260)
  const mobilePickerGeom = await touchPage.evaluate(() => {
    const pop = document.querySelector('#popover').getBoundingClientRect()
    const list = document.querySelector('#popover .pop-list').getBoundingClientRect()
    const dock = document.querySelector('#popover .pop-dock').getBoundingClientRect()
    const closeDock = document.querySelector('#popover .pop-close-dock').getBoundingClientRect()
    const cta = document.querySelector('#popover .pop-timeline-cta')
    return {
      popTop: pop.top,
      popBottom: pop.bottom,
      listBottom: list.bottom,
      dockTop: dock.top,
      dockBottom: dock.bottom,
      closeH: closeDock.height,
      topCloseVis: getComputedStyle(document.querySelector('#popover .pop-close-top')).display !== 'none',
      ctaOverflow: cta.scrollWidth - cta.clientWidth,
      backdropVisible: !document.querySelector('#popover-backdrop').hidden,
      hasFocus: document.body.classList.contains('has-model-focus'),
    }
  })
  assert.equal(mobilePickerGeom.backdropVisible, true, 'Mobile backdrop must be visible')
  assert.equal(mobilePickerGeom.hasFocus, true, 'Mobile focus class must be active')
  assert.equal(mobilePickerGeom.topCloseVis, false, 'Mobile sheet must hide top-corner close button')
  assert.ok(
    mobilePickerGeom.popTop >= 90,
    `Expected blurred backdrop headroom at top, got top=${mobilePickerGeom.popTop}`,
  )
  assert.ok(
    mobilePickerGeom.popBottom >= 825,
    `Expected bottom-anchored sheet, got bottom=${mobilePickerGeom.popBottom}`,
  )
  assert.ok(
    mobilePickerGeom.dockTop >= mobilePickerGeom.listBottom - 2,
    'Controls dock must sit below model list',
  )
  assert.ok(
    mobilePickerGeom.closeH >= 44,
    `Expected >=44px mobile close button, got ${mobilePickerGeom.closeH}`,
  )
  assert.ok(
    mobilePickerGeom.ctaOverflow <= 1,
    `Mobile timeline CTA overflowed by ${mobilePickerGeom.ctaOverflow}px`,
  )
  await touchPage.screenshot({ path: `${outDir}/09c-mobile-picker-focus-390.png` })
  await touchPage.mouse.click(195, 22)
  await touchPage.waitForTimeout(220)
  assert.equal(
    await touchPage.locator('#popover').isHidden(),
    true,
    'Tapping blurred backdrop must close picker',
  )
  assert.equal(await touchPage.evaluate(() => document.body.classList.contains('has-model-focus')), false)
  await touchCtx.close()

  // 9c. iPad (1024x768) long-press loupe scrub across model layers: zero text selection & WebKit callout suppression
  const ipadCtx = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    isMobile: true,
  })
  const ipadPage = await ipadCtx.newPage()
  ipadPage.on('pageerror', e => errors.push(String(e)))
  await ipadPage.goto(fileUrl, { timeout: 25000 })
  await ipadPage.locator('#network[data-backend]').waitFor()
  await ipadPage.waitForTimeout(400)
  const guardAudit = await ipadPage.evaluate(() => {
    const net = document.querySelector('#network')
    const vp = document.querySelector('#viewport')
    const stage = document.querySelector('#explorer .stage')
    const labels = document.querySelector('.labels')
    const touchEvt = new Event('touchstart', { bubbles: true, cancelable: true })
    const selEvt = new Event('selectstart', { bubbles: true, cancelable: true })
    net.dispatchEvent(touchEvt)
    net.dispatchEvent(selEvt)
    const activeDuring = document.body.classList.contains('is-canvas-touch')
    net.dispatchEvent(new Event('touchend', { bubbles: true }))
    const activeAfter = document.body.classList.contains('is-canvas-touch')
    return {
      touchPrevented: touchEvt.defaultPrevented,
      selectPrevented: selEvt.defaultPrevented,
      activeDuring,
      activeAfter,
      netSel: getComputedStyle(net).webkitUserSelect || getComputedStyle(net).userSelect,
      vpSel: getComputedStyle(vp).webkitUserSelect || getComputedStyle(vp).userSelect,
      stageSel: getComputedStyle(stage).webkitUserSelect || getComputedStyle(stage).userSelect,
      labelsSel: getComputedStyle(labels).webkitUserSelect || getComputedStyle(labels).userSelect,
    }
  })
  assert.equal(
    guardAudit.touchPrevented,
    true,
    'touchstart on #network must call preventDefault() for iPadOS Safari',
  )
  assert.equal(guardAudit.selectPrevented, true, 'selectstart on #network must call preventDefault()')
  assert.equal(guardAudit.activeDuring, true, 'body.is-canvas-touch must activate on canvas touchstart')
  assert.equal(guardAudit.activeAfter, false, 'body.is-canvas-touch must clear on canvas touchend')
  assert.equal(guardAudit.netSel, 'none')
  assert.equal(guardAudit.vpSel, 'none')
  assert.equal(guardAudit.stageSel, 'none')
  assert.equal(guardAudit.labelsSel, 'none')

  const ipadCdp = await ipadCtx.newCDPSession(ipadPage)
  const netBox = await ipadPage.locator('#network').boundingBox()
  const yMid = netBox.y + netBox.height * 0.48
  const xStart = netBox.x + netBox.width * 0.34
  const xEnd = netBox.x + netBox.width * 0.68
  await ipadCdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: xStart, y: yMid, id: 1 }],
  })
  await ipadPage.waitForTimeout(520) // > HOLD_MS (420ms) to activate held-finger loupe
  assert.equal(
    await ipadPage.evaluate(() => document.body.classList.contains('is-canvas-touch')),
    true,
    'body.is-canvas-touch must stay active during long-press loupe hold',
  )
  const seenLoupeParts = new Set()
  for (let s = 0; s <= 12; s++) {
    const x = xStart + ((xEnd - xStart) * s) / 12
    await ipadCdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x, y: yMid, id: 1 }],
    })
    await ipadPage.waitForTimeout(28)
    const part = await ipadPage.evaluate(() => document.querySelector('#network-hint')?.dataset?.part || '')
    if (part) seenLoupeParts.add(part)
  }
  const selDuringScrub = await ipadPage.evaluate(() => String(window.getSelection?.() || ''))
  await ipadCdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await ipadPage.waitForTimeout(160)
  assert.equal(selDuringScrub, '', 'Long-press loupe scrub on iPad must never activate text selection')
  assert.ok(
    seenLoupeParts.size >= 3,
    `Expected iPad long-press scrub to glide across >=3 distinct layers, saw ${seenLoupeParts.size}: ${[...seenLoupeParts].join(', ')}`,
  )
  assert.equal(
    await ipadPage.evaluate(() => document.body.classList.contains('is-canvas-touch')),
    false,
    'body.is-canvas-touch must clear after releasing iPad long-press scrub',
  )
  await ipadCtx.close()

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
