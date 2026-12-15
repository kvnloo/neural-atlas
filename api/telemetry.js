// Privacy-first PostHog telemetry proxy for Neural Atlas (https://tensor-atlas.vercel.app).
// Zero cookies, zero IP storage ($ip: null), zero PII, strict event allowlist, 2 KB payload cap.
// Forwards sanitized events to `${POSTHOG_HOST || 'https://us.i.posthog.com'}/capture/` using
// server-side `POSTHOG_API_KEY`. Returns 204 quietly when POSTHOG_API_KEY is not configured.
const ALLOWED_ORIGINS = new Set([
  'https://tensor-atlas.vercel.app',
  'https://voltron-atlas.vercel.app',
  'https://kvnloo.github.io',
])

const ALLOWED_EVENTS = new Set([
  'atlas_view',
  'model_switch',
  'layer_inspect',
  'xray_open',
  'terrain_zoom',
  'pareto_view',
  'solar_scale_toggle',
  'timeline_open',
  'concept_open',
  'breakthrough_open',
  'puzzle_complete',
  'share_copy',
  'try_cmd_copy',
  'repo_click',
])

function isAllowedOrigin(origin) {
  if (!origin) return false
  if (ALLOWED_ORIGINS.has(origin)) return true
  return /^https:\/\/(tensor-atlas|voltron-atlas)-[a-z0-9-]+-kvnloos-projects\.vercel\.app$/.test(origin)
}

function sanitizeProps(raw) {
  const out = { $ip: null, app: 'neural-atlas' }
  if (!raw || typeof raw !== 'object') return out
  let count = 0
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 16) break
    if (!/^[a-z0-9_]{1,32}$/i.test(k)) continue
    if (typeof v === 'string') out[k] = v.slice(0, 96)
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v
    else if (typeof v === 'boolean') out[k] = v
    else continue
    count++
  }
  return out
}

export default async function handler(req, res) {
  const origin = req.headers.origin
  if (isAllowedOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Vary', 'Origin')
  }
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    return res.status(204).end()
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'method' })
  }
  if (origin && !isAllowedOrigin(origin)) return res.status(403).json({ error: 'origin' })

  const apiKey = (process.env.POSTHOG_API_KEY || '').trim()
  if (!apiKey) return res.status(204).end()

  let payload = req.body
  if (typeof payload === 'string') {
    if (payload.length > 2048) return res.status(413).json({ error: 'too_large' })
    try {
      payload = JSON.parse(payload)
    } catch {
      return res.status(400).json({ error: 'invalid_json' })
    }
  }
  if (!payload || typeof payload !== 'object') return res.status(400).json({ error: 'invalid_body' })

  const event = typeof payload.event === 'string' ? payload.event.trim() : ''
  if (!ALLOWED_EVENTS.has(event)) return res.status(400).json({ error: 'unknown_event' })

  const distinctId =
    typeof payload.distinct_id === 'string' && /^[a-z0-9_-]{8,64}$/i.test(payload.distinct_id)
      ? payload.distinct_id
      : 'anon-session'

  const host = (process.env.POSTHOG_HOST || 'https://us.i.posthog.com').replace(/\/+$/, '')
  try {
    await fetch(`${host}/capture/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        event,
        distinct_id: distinctId,
        properties: sanitizeProps(payload.properties),
      }),
    })
  } catch {
    // Non-blocking best-effort capture — never fail UX on telemetry outage
  }
  return res.status(204).end()
}
