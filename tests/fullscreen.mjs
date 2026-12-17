// Full-screen behaviour: iPad (WebKit) must use CSS focus-mode and never enter the native
// Fullscreen API (Safari exits that on any swipe-down); desktop Chrome keeps the native API.
// A real iPad system swipe can't be synthesised, so this proves the code path: on iPad the
// native fullscreen is never requested, so there is nothing for the gesture to dismiss, and
// every surface can be dragged down without leaving focus-mode.
import { chromium, webkit, devices } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { mkdir, readFile } from 'node:fs/promises'

const url = pathToFileURL('index.html').href
await mkdir('artifacts', { recursive: true })
const SPY = () => {
  window.__fs = { request: 0, exit: 0, change: 0 }
  const r = Element.prototype.requestFullscreen
  if (r)
    Element.prototype.requestFullscreen = function (...a) {
      window.__fs.request++
      return r.apply(this, a)
    }
  const x = Document.prototype.exitFullscreen
  if (x)
    Document.prototype.exitFullscreen = function (...a) {
      window.__fs.exit++
      return x.apply(this, a)
    }
  document.addEventListener('fullscreenchange', () => window.__fs.change++)
}
const results = []
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`)
  assert.ok(cond, name + ' ' + extra)
}
const focus = p => p.evaluate(() => document.body.classList.contains('focus-mode'))
const fs = p => p.evaluate(() => ({ ...window.__fs, el: !!document.fullscreenElement }))

async function drag(page, selector, dy) {
  const b = await page.locator(selector).first().boundingBox()
  const x = b.x + b.width / 2,
    y = b.y + Math.min(b.height / 2, 12)
  await page.mouse.move(x, y)
  await page.mouse.down()
  // small first steps so the pointer stays on the element until the drag captures it
  const sgn = Math.sign(dy)
  for (const d of [3, 6, 9]) await page.mouse.move(x, y + sgn * d)
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(x, y + (dy * i) / 10)
    await page.waitForTimeout(16)
  }
  await page.mouse.up()
}

async function ipadRun(label, contextOpts, expectUA) {
  const browser = await webkit.launch({ executablePath: process.env.WEBKIT_PATH, timeout: 20000 })
  const ctx = await browser.newContext({ ...contextOpts, reducedMotion: 'reduce' })
  await ctx.addInitScript(SPY)
  // Playwright WebKit reports 0 touch points; real iPadOS reports 5 (and platform MacIntel in desktop mode)
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 5 }))
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url)
  await page.waitForSelector('[data-action=fullscreen]:visible')
  const ua = await page.evaluate(() => [navigator.userAgent, navigator.platform, navigator.maxTouchPoints])
  ok(`${label}: emulation looks like iPad`, expectUA(ua), JSON.stringify(ua))

  await page.click('[data-action=fullscreen]:visible')
  ok(`${label}: button -> focus-mode`, await focus(page))
  let s = await fs(page)
  ok(`${label}: native requestFullscreen never called`, s.request === 0 && !s.el, JSON.stringify(s))

  // Bottom sheet: drag grabber up then down
  await drag(page, '#sheet-grab', -260)
  ok(`${label}: sheet drag up keeps full screen`, await focus(page))
  await page.waitForTimeout(600)
  const snapUp = await page.evaluate(() => document.querySelector('#sheet').dataset.snap)
  ok(`${label}: sheet drag up opened the sheet`, snapUp !== 'peek', snapUp)
  await drag(page, '#sheet-grab', 360)
  await page.waitForTimeout(600)
  ok(`${label}: sheet drag down keeps full screen`, await focus(page))
  const snapDown = await page.evaluate(() => document.querySelector('#sheet').dataset.snap)
  ok(`${label}: sheet drag down moved it`, snapUp !== snapDown, `${snapUp}->${snapDown}`)
  // Drag in the sheet body
  await page.keyboard.press('i')
  await drag(page, '#sheet-body', 300)
  ok(`${label}: sheet body drag keeps full screen`, await focus(page))

  // Menus / popovers inside the explorer (navbar is hidden in focus-mode)
  for (const sel of ['#now', '#lora-btn', '#layers-menu', '[data-popup=examples]', '[data-popup=speeds]']) {
    const loc = page.locator(sel + ':visible').first()
    if (!(await loc.count())) continue
    await loc.click({ force: true }).catch(() => {})
    const open = await page.evaluate(() => !document.querySelector('#popover').hidden)
    if (open) {
      await drag(page, '#popover', 220)
      ok(`${label}: popover ${sel} swipe-down keeps full screen`, await focus(page))
      await page.keyboard.press('Escape')
      results.push(`  (popover ${sel} opened and swiped)`)
    }
  }
  // Dialog via keyboard shortcut (header buttons are hidden in focus-mode)
  await page.keyboard.press('?')
  const dlg = await page.evaluate(() => !!document.querySelector('dialog[open]'))
  ok(`${label}: dialog opened`, dlg)
  await drag(page, 'dialog[open] .dialog-body', 300)
  await drag(page, 'dialog[open] .dialog-top', 300)
  ok(`${label}: dialog swipe-down keeps full screen`, await focus(page))
  await page.screenshot({ path: `artifacts/fullscreen-${label}-dialog.png` })
  await page.keyboard.press('Escape')
  ok(`${label}: first Esc closes dialog only`, await focus(page))

  s = await fs(page)
  ok(
    `${label}: native fullscreen never entered/changed during drags`,
    s.request === 0 && s.change === 0,
    JSON.stringify(s),
  )

  // Esc exits focus-mode (sheet is back to peek/half first, so loop)
  for (let i = 0; i < 4 && (await focus(page)); i++) await page.keyboard.press('Escape')
  ok(`${label}: Esc exits full screen`, !(await focus(page)))
  // Button toggles on/off
  await page.click('[data-action=fullscreen]:visible')
  ok(`${label}: button re-enters`, await focus(page))
  await page.click('[data-action=fullscreen]:visible', { force: true }).catch(() => {})
  if (await focus(page)) await page.evaluate(() => document.querySelector('[data-action=fullscreen]').click())
  ok(`${label}: button exits`, !(await focus(page)))
  // F key
  await page.keyboard.press('f')
  ok(
    `${label}: F key -> focus-mode, still no native fullscreen`,
    (await focus(page)) && (await fs(page)).request === 0,
  )
  assert.deepEqual(errors, [])
  await browser.close()
}

// 1. iPad Pro, iPadOS Safari UA
await ipadRun('ipad-ua', { ...devices['iPad Pro 11'] }, ([ua]) => /iPad/.test(ua))
// 2. iPad reporting a desktop Mac UA (default Safari "Request Desktop Website")
await ipadRun(
  'ipad-desktop-ua',
  {
    ...devices['iPad Pro 11'],
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
  },
  ([ua, , mtp]) => /Macintosh/.test(ua) && mtp > 1,
)

// 3. Desktop Chrome still uses the native Fullscreen API
{
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
  await ctx.addInitScript(SPY)
  const page = await ctx.newPage()
  await page.goto(url)
  await page.click('[data-action=fullscreen]:visible')
  await page.waitForTimeout(400)
  let s = await fs(page)
  ok('desktop-chrome: button calls native requestFullscreen', s.request === 1 && s.el, JSON.stringify(s))
  ok('desktop-chrome: not focus-mode', !(await focus(page)))
  await page.click('[data-action=fullscreen]:visible')
  await page.waitForTimeout(400)
  s = await fs(page)
  ok('desktop-chrome: button exits native fullscreen', !s.el && s.exit >= 1, JSON.stringify(s))
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  await page.keyboard.press('f')
  await page.waitForTimeout(400)
  s = await fs(page)
  ok('desktop-chrome: F key enters native fullscreen', s.el && s.request === 2, JSON.stringify(s))
  await browser.close()
}

// 4. Installed Home Screen app: button is a no-op
{
  const browser = await webkit.launch({ executablePath: process.env.WEBKIT_PATH, timeout: 20000 })
  const ctx = await browser.newContext({ ...devices['iPad Pro 11'] })
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await ctx.addInitScript(SPY)
  const page = await ctx.newPage()
  await page.goto(url)
  await page.evaluate(() => document.querySelector('[data-action=fullscreen]').click())
  await page.keyboard.press('f')
  const s = await fs(page)
  ok(
    'standalone: full screen button/F is a no-op',
    !(await focus(page)) && s.request === 0,
    JSON.stringify(s),
  )
  await browser.close()
}

// 5. Manifest + head tags + display-mode CSS rule shipped in the built file
{
  const html = await readFile('index.html', 'utf8')
  const man = JSON.parse(await readFile('manifest.webmanifest', 'utf8'))
  ok(
    'manifest fullscreen + standalone fallback',
    man.display === 'fullscreen' && man.display_override.includes('standalone'),
  )
  for (const i of man.icons) await readFile(i.src.slice(1))
  await readFile('apple-touch-icon.png')
  ok(
    'index.html injects manifest link over http(s)',
    html.includes("l.href='/manifest.webmanifest'") ||
      html.includes('l.href = "/manifest.webmanifest"') ||
      /\.href\s*=\s*["']\/manifest\.webmanifest["']/.test(html),
  )
  const { createServer } = await import('node:http')
  const srv = createServer(async (q, r) => {
    const f = q.url === '/' ? 'index.html' : q.url.slice(1)
    try {
      const body = await readFile(f)
      r.setHeader(
        'content-type',
        f.endsWith('.webmanifest')
          ? 'application/manifest+json'
          : f.endsWith('.png')
            ? 'image/png'
            : 'text/html',
      )
      r.end(body)
    } catch {
      r.statusCode = 404
      r.end()
    }
  }).listen(0)
  const port = srv.address().port
  const browser = await webkit.launch({ executablePath: process.env.WEBKIT_PATH, timeout: 20000 })
  const page = await (await browser.newContext({ ...devices['iPad Pro 11'] })).newPage()
  await page.goto(`http://127.0.0.1:${port}/`)
  const href = await page.evaluate(() => document.querySelector('link[rel=manifest]')?.href)
  ok(
    'served over http: <link rel=manifest> present',
    href === `http://127.0.0.1:${port}/manifest.webmanifest`,
    String(href),
  )
  await browser.close()
  srv.close()
  ok(
    'index.html apple web-app meta',
    /apple-mobile-web-app-capable/.test(html) && /apple-mobile-web-app-status-bar-style/.test(html),
  )
  ok(
    'display-mode CSS hides full-screen button',
    /\(display-mode:\s*standalone\)\{\[data-action=fullscreen\]\{display:none/.test(html),
  )
}
console.log(results.join('\n'))
