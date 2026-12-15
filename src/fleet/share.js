// Share payload builder & privacy-first visitor counter client.
// Strictly zero network requests on file:// or local loopback previews.
import { catalogById } from './catalog.js'
import { breakthroughBySlug, RAM_TIERS } from './community.js'
import { timelineNodeById } from './timeline.js'
import { serializeRoute } from './routes.js'
import { two } from '../model.js'

export const PUBLIC_ATLAS_ORIGIN = 'https://tensor-atlas.vercel.app'

export function resolvePublicUrl(hash, loc = typeof location !== 'undefined' ? location : null) {
  const cleanHash = String(hash || '').startsWith('#') ? String(hash) : '#' + String(hash || '')
  if (loc && /^https?:$/.test(loc.protocol) && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(loc.hostname)) {
    return `${loc.origin}${loc.pathname}${cleanHash}`
  }
  return `${PUBLIC_ATLAS_ORIGIN}/${cleanHash}`
}

export function buildSharePayload(
  state,
  fleetData = null,
  loc = typeof location !== 'undefined' ? location : null,
) {
  const hash = serializeRoute(state, fleetData)
  const url = resolvePublicUrl(hash, loc)
  const cat = catalogById(state.activeModel)
  let title = 'Neural Atlas · ' + cat.name
  let text = `Explore ${cat.name} (${cat.familyLabel}) in interactive 3D`

  if (state.timelineOpen) {
    const node = timelineNodeById(state.timelineNodeId)
    title = node
      ? `Neural Atlas · ${node.yearLabel} ${node.title}`
      : 'Neural Atlas · Research & Model Timeline'
    text = node
      ? `Trace ${node.yearLabel} ${node.title} → modern SLMs & Voltron on the interactive Neural Atlas timeline`
      : 'Scrub from 1900 Tensor Calculus & 2017 Transformer to Voltron & Inkling on Neural Atlas'
  } else if (state.view === 'concept' && state.conceptId) {
    const node = timelineNodeById(state.conceptId)
    title = node ? `Neural Atlas · ${node.yearLabel} ${node.title}` : 'Neural Atlas · Component Specimen'
    text = node
      ? `Inspect ${node.yearLabel} ${node.title} (${node.equation}) as a standalone 3D component on Neural Atlas`
      : 'Inspect foundational neural network primitives in standalone 3D on Neural Atlas'
  } else if (state.view === 'trace') {
    title = 'Neural Atlas · GCP Spot TPU Swarm Trace'
    text =
      state.traceSelectedItem >= 0
        ? `Inspect real GCP Spot TPU eval item #${(state.traceSelectedItem + 1).toLocaleString('en-US')} / 10,209 on Voltron-1.3-mini`
        : `Replay the full 10,209-item Voltron GCP Spot TPU trace (${state.traceFrontier.toFixed(1)}s · 216k tok/s peak)`
  } else if (state.activeModel === 'network') {
    if (state.sheetTab === 'fleet') {
      const axisLabel =
        state.paretoAxis === 'joule'
          ? 'Intelligence per Joule'
          : state.paretoAxis === 'ram'
            ? 'Intelligence per GB RAM'
            : 'Intelligence per $'
      const tier = RAM_TIERS.find(t => t.id === state.ramTier)
      title =
        tier && tier.gb
          ? `Neural Atlas · Pareto Frontier (${axisLabel} · ${tier.label})`
          : `Neural Atlas · Pareto Frontier (${axisLabel})`
      text = `Compare open SLMs, voice agents & frontier giants on ${axisLabel} in interactive 3D`
    } else if (state.netScale === 'solar') {
      title = 'Neural Atlas · Solar-System Model Scale'
      text =
        'Compare SLMs from 2.8 MB CUA-S1 up to GPT-6.3 Astra, Claude Opus 5.5 & Gemini 4 Neon as planets in 3D'
    } else {
      title = 'Neural Atlas · Multi-Family Neural Network'
      text = 'Explore open SLMs, voice agents, JEPA world models & frontier scale anchors in 3D'
    }
  } else if (state.view === 'scale') {
    title = `Neural Atlas · ${cat.name} Parameter Map`
    text = `Inspect exact weight distribution for ${cat.name}`
  } else {
    const bt = state.activeBreakthrough ? breakthroughBySlug(state.activeBreakthrough) : null
    const l =
      state.activeModel === 'voltron'
        ? state.voltronStage
        : state.activeModel === 'qwen4'
          ? state.cursor
          : state.sel?.layer
    if (bt && bt.modelId === state.activeModel && state.view === 'model') {
      title = `${cat.name} · ${bt.creator} ${bt.title}`
      text = `Explore ${bt.creator}’s ${bt.title} on ${cat.name} (${bt.deltaPill}) in interactive 3D`
    } else if (state.view === 'layer' && l >= 1) {
      title = `${cat.name} · Layer ${two(l)} in 3D`
      text = `Inspect ${cat.name} Layer ${two(l)}${state.sel?.part ? ` (${state.sel.part})` : ''} unfolded in interactive 3D`
    } else if (state.activeModel === 'voltron' && (state.cartridge >= 0 || state.showAudio)) {
      const tags = []
      if (state.cartridge >= 0 && fleetData?.meta?.cartridges?.[state.cartridge]) {
        tags.push(fleetData.meta.cartridges[state.cartridge].name + ' LoRA')
      }
      if (state.showAudio) tags.push('LFM3-Audio-2B C2C KV')
      title = `Voltron-1.3-mini · ${tags.join(' + ')}`
      text = `Explore Voltron-1.3-mini with ${tags.join(' & ')} on a shared 24-layer backbone`
    }
  }

  const xIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`
  const markdown = `[${title}](${url})`
  return { title, text, hash, url, xIntentUrl, markdown }
}

export function resolveViewsEndpoint(loc = typeof location !== 'undefined' ? location : null) {
  if (!loc || !/^https?:$/.test(loc.protocol)) return null
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(loc.hostname)) return null
  if (loc.hostname === 'kvnloo.github.io') return `${PUBLIC_ATLAS_ORIGIN}/api/views`
  return '/api/views'
}

export function formatVisitorCount(n) {
  const v = Number(n)
  if (!Number.isFinite(v) || v < 0) return ''
  return Math.floor(v).toLocaleString('en-US')
}

// One POST per browser session on hosted origins; zero cookies, zero IPs, zero file:// calls.
export async function initVisitorCounter({
  pillEl,
  countEl,
  loc = location,
  storage = sessionStorage,
  fetchImpl = fetch,
} = {}) {
  const endpoint = resolveViewsEndpoint(loc)
  if (!endpoint || !pillEl || !countEl || typeof fetchImpl !== 'function') return null
  let seen = false
  try {
    seen = storage.getItem('neural-atlas-counted') === '1'
  } catch {
    seen = false
  }
  try {
    const res = await fetchImpl(endpoint, { method: seen ? 'GET' : 'POST' })
    if (!res.ok) return null
    const data = await res.json()
    const formatted = formatVisitorCount(data?.views)
    if (!formatted) return null
    if (!seen) {
      try {
        storage.setItem('neural-atlas-counted', '1')
      } catch {
        // private browsing / blocked storage
      }
    }
    countEl.textContent = formatted
    pillEl.hidden = false
    pillEl.setAttribute('aria-label', `${formatted} total views`)
    return Number(data.views)
  } catch {
    return null
  }
}
