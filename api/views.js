// Privacy-first visitor counter for Neural Atlas (https://tensor-atlas.vercel.app).
// Stores ONE integer total in a private Vercel Blob — no IPs, no cookies, no user agents, no IDs.
//   GET  /api/views -> { "views": n }     (read-only)
//   POST /api/views -> { "views": n + 1 } (called once per browser session)
// Writes use conditional ETag matching (ifMatch) with jittered backoff so concurrent visits never race.
import { get, put, BlobNotFoundError, BlobPreconditionFailedError } from '@vercel/blob'

const PATH = process.env.VERCEL_ENV === 'production' ? 'counter/views-v1.json' : 'counter/views-preview.json'
const ALLOWED_ORIGINS = new Set([
  'https://tensor-atlas.vercel.app',
  'https://voltron-atlas.vercel.app',
  'https://kvnloo.github.io',
])

function isAllowedOrigin(origin) {
  if (!origin) return false
  if (ALLOWED_ORIGINS.has(origin)) return true
  return /^https:\/\/(tensor-atlas|voltron-atlas)-[a-z0-9-]+-kvnloos-projects\.vercel\.app$/.test(origin)
}

async function read() {
  try {
    const r = await get(PATH, { access: 'private', useCache: false })
    if (!r || r.statusCode !== 200) return { n: 0, etag: null }
    const text = await new Response(r.stream).text()
    const n = Number(JSON.parse(text).views)
    return { n: Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0, etag: r.blob.etag }
  } catch (e) {
    if (e instanceof BlobNotFoundError) return { n: 0, etag: null }
    throw e
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function bump() {
  for (let attempt = 0; attempt < 12; attempt++) {
    if (attempt) await sleep(Math.min(800, 25 * 2 ** attempt) * (0.5 + Math.random()))
    const { n, etag } = await read()
    try {
      await put(PATH, JSON.stringify({ views: n + 1 }), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        allowOverwrite: etag !== null,
        cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag } : {}),
      })
      return n + 1
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || /already exists/i.test(String(e && e.message))) continue
      throw e
    }
  }
  throw new Error('counter busy')
}

export default async function handler(req, res) {
  const origin = req.headers.origin
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST')
    return res.status(204).end()
  }
  try {
    if (req.method === 'POST') {
      if (origin && !isAllowedOrigin(origin)) return res.status(403).json({ error: 'origin' })
      return res.status(200).json({ views: await bump() })
    }
    if (req.method === 'GET') return res.status(200).json({ views: (await read()).n })
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'method' })
  } catch {
    return res.status(503).json({ error: 'unavailable' })
  }
}
