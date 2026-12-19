import { deflateRawSync } from 'node:zlib'
import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export async function bundle() {
  const common = { bundle: true, minify: true, write: false, target: 'es2022', legalComments: 'inline' }
  const [js, css, template] = await Promise.all([
    build({ ...common, entryPoints: ['src/main.js'], format: 'iife', treeShaking: true }),
    build({
      ...common,
      stdin: {
        contents:
          '@import "./src/style.css"; @import "./src/responsive.css"; @import "./src/fleet/fleet.css";',
        resolveDir: process.cwd(),
        loader: 'css',
      },
      loader: { '.woff2': 'dataurl' },
    }),
    readFile('src/index.html', 'utf8'),
  ])
  const licenses = []
  for (const name of [
    'three',
    'fflate',
    'lucide',
    '@fontsource-variable/inter',
    '@fontsource-variable/space-grotesk',
    '@fontsource/ibm-plex-mono',
  ]) {
    licenses.push(name + '\n\n' + (await readFile('node_modules/' + name + '/LICENSE', 'utf8')))
  }
  licenses.push(
    'Qwen4-35B-A3B · model configuration, weight crops and derived recordings\n' +
      (await readFile('data/LICENSE-QWEN.txt', 'utf8')),
  )
  const manifest = JSON.parse(await readFile('scripts/examples.json', 'utf8'))
  const binaries = await Promise.all(
    ['crops', ...Object.keys(manifest)].map(async id => {
      // Separate the FP16 sign/exponent bytes from the less compressible
      // mantissas. The interleaved bit patterns are restored exactly on read.
      const raw = await readFile('data/' + id + '.bin')
      const planar = Buffer.alloc(raw.length)
      for (let i = 0; i < raw.length / 2; i++) {
        planar[i] = raw[i * 2]
        planar[i + raw.length / 2] = raw[i * 2 + 1]
      }
      const data = deflateRawSync(planar, { level: 6 }).toString('base64')
      return `<script type="application/octet-stream" id="bin-${id}">${data}</script>`
    }),
  )
  const [fleetRaw, voltronWeightsRaw, fleetMeta] = await Promise.all([
    readFile('data/fleet_items.bin'),
    readFile('data/voltron_weights.bin'),
    readFile('data/fleet_meta.json', 'utf8'),
  ])
  const fleetBin = `<script type="application/octet-stream" id="bin-fleet">${deflateRawSync(fleetRaw, { level: 6 }).toString('base64')}</script>`
  const voltronBin = `<script type="application/octet-stream" id="bin-voltron">${deflateRawSync(voltronWeightsRaw, { level: 6 }).toString('base64')}</script>`
  const fleetMetaTag = `<script type="application/json" id="fleet-meta">${fleetMeta.replace(/<\/script/gi, '<\\/script')}</script>`

  const content = template
    .replace('/* STYLES */', () => css.outputFiles[0].text)
    .replace('/* JS */', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
    .replace(
      '<!-- BINARY -->',
      () =>
        binaries.join('\n') +
        '\n' +
        fleetBin +
        '\n' +
        voltronBin +
        '\n' +
        fleetMetaTag +
        '\n<script type="text/plain" id="licenses">\n' +
        licenses.join('\n\n') +
        '\n</script>',
    )
  // Preserve upstream lowercase tensor names, but reject restricted catalog identifiers.
  if (/\b\x50LE\b|[-_]\x70le\b/.test(content))
    throw new Error('Sanitization gate failed: restricted catalog token in bundle')
  if (/\/Users\/[a-zA-Z0-9._-]+/.test(content))
    throw new Error('Sanitization gate failed: local /Users/ path found in bundle')
  await writeFile('index.html', content)
  console.log('Built offline index.html (' + (Buffer.byteLength(content) / 1e6).toFixed(2) + ' MB)')
}
if (fileURLToPath(import.meta.url) === resolve(process.argv[1])) await bundle()
