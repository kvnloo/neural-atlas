// Which part routes surface the flatten whisper? usage: node survey.mjs [index] layers parts
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
const file = process.argv[2] || 'index.html'
const layers = (process.argv[3] || '3').split(',')
const parts = +(process.argv[4] || 12)
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const ctx = await b.newContext({
  viewport: { width: 1440, height: 900 },
  offline: true,
  reducedMotion: 'reduce',
})
const p = await ctx.newPage()
const res = []
for (const l of layers)
  for (let i = 0; i < parts; i++) {
    const hash = `#voltron/layer/${l}/proj-${i}`
    await p.goto(pathToFileURL(file).href + hash)
    await p.waitForTimeout(4500)
    const r = await p.evaluate(() => {
      const s = document.querySelector('.whisper')
      const chip = [...document.querySelectorAll('div')].find(
        d => /BARS & SINKS/i.test(d.textContent) && d.children.length < 6,
      )
      return {
        star: s && !s.hidden ? s.textContent : null,
        chip: chip?.textContent.trim().slice(0, 60) || null,
        title: document.querySelector('h1,h2')?.textContent,
      }
    })
    res.push({ hash, ...r })
    console.log(JSON.stringify(res.at(-1)))
  }
await b.close()
