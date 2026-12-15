// Privacy-first PostHog telemetry client (zero cookies, zero PII, zero offline/localhost calls).
// Strictly gated to hosted HTTPS origins and routed through same-origin `/api/telemetry`
// so offline `file://` builds and automated browser tests make 0 external network requests.
import { PUBLIC_ATLAS_ORIGIN } from './share.js'

export const ALLOWED_TELEMETRY_EVENTS = Object.freeze([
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

const ALLOWED_SET = new Set(ALLOWED_TELEMETRY_EVENTS)
const OPT_OUT_KEY = 'atlas.analytics'
const SESSION_ID_KEY = 'atlas.anon.sid'

export function resolveTelemetryEndpoint(loc = typeof location !== 'undefined' ? location : null) {
  if (!loc || loc.protocol !== 'https:') return null
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(loc.hostname)) return null
  if (loc.hostname === 'kvnloo.github.io') return `${PUBLIC_ATLAS_ORIGIN}/api/telemetry`
  return '/api/telemetry'
}

export function isTelemetryOptedOut({
  nav = typeof navigator !== 'undefined' ? navigator : null,
  storage = null,
} = {}) {
  if (nav && (nav.doNotTrack === '1' || nav.globalPrivacyControl === true)) return true
  try {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null)
    if (store && store.getItem(OPT_OUT_KEY) === 'off') return true
  } catch {
    // blocked storage
  }
  return false
}

export function sanitizeTelemetryPayload(event, props = {}, distinctId = 'anon-session') {
  if (!ALLOWED_SET.has(event)) return null
  const clean = {}
  let count = 0
  for (const [k, v] of Object.entries(props || {})) {
    if (count >= 14) break
    if (!/^[a-z0-9_]{1,32}$/i.test(k)) continue
    if (typeof v === 'string') clean[k] = v.slice(0, 96)
    else if (typeof v === 'number' && Number.isFinite(v)) clean[k] = v
    else if (typeof v === 'boolean') clean[k] = v
    else continue
    count++
  }
  const sid =
    typeof distinctId === 'string' && /^[a-z0-9_-]{8,64}$/i.test(distinctId) ? distinctId : 'anon-session'
  return { event, distinct_id: sid, properties: clean }
}

function getAnonSessionId(sessionStore) {
  try {
    const existing = sessionStore?.getItem(SESSION_ID_KEY)
    if (existing && /^[a-z0-9_-]{8,64}$/i.test(existing)) return existing
    const id = 's_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
    sessionStore?.setItem(SESSION_ID_KEY, id)
    return id
  } catch {
    return 's_ephemeral'
  }
}

export function createAnalytics({
  loc = typeof location !== 'undefined' ? location : null,
  nav = typeof navigator !== 'undefined' ? navigator : null,
  localStore = typeof localStorage !== 'undefined' ? localStorage : null,
  sessionStore = typeof sessionStorage !== 'undefined' ? sessionStorage : null,
  fetchImpl = typeof fetch !== 'undefined' ? fetch : null,
} = {}) {
  let sid = null
  return {
    enabled() {
      return !!resolveTelemetryEndpoint(loc) && !isTelemetryOptedOut({ nav, storage: localStore })
    },
    setOptOut(off) {
      try {
        if (off) localStore?.setItem(OPT_OUT_KEY, 'off')
        else localStore?.removeItem(OPT_OUT_KEY)
      } catch {
        // ignore
      }
    },
    track(event, props = {}) {
      const endpoint = resolveTelemetryEndpoint(loc)
      if (!endpoint || isTelemetryOptedOut({ nav, storage: localStore })) return false
      if (!sid) sid = getAnonSessionId(sessionStore)
      const payload = sanitizeTelemetryPayload(event, props, sid)
      if (!payload) return false
      const body = JSON.stringify(payload)
      try {
        if (nav && typeof nav.sendBeacon === 'function' && endpoint.startsWith('/')) {
          const blob = new Blob([body], { type: 'application/json' })
          if (nav.sendBeacon(endpoint, blob)) return true
        }
        if (typeof fetchImpl === 'function') {
          fetchImpl(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body,
            keepalive: true,
          }).catch(() => {})
          return true
        }
      } catch {
        // non-blocking
      }
      return false
    },
  }
}
