#!/usr/bin/env node
// Public-safe Research Radar candidate exporter for Neural Atlas.
// Reads a research_radar STATE_SUMMARY.json (passed explicitly via --radar <file>),
// strips all internal lane/kanban metadata and local paths, deduplicates against
// COMMUNITY_BREAKTHROUGHS, and emits a clean shortlist of untracked public HTTPS candidates
// awaiting primary-source verification.
//
// Usage:
//   node scripts/sync_radar_candidates.mjs --radar path/to/STATE_SUMMARY.json [--out candidates.json]

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { COMMUNITY_BREAKTHROUGHS } from '../src/fleet/community.js'

const PUBLIC_HOSTS = new Set([
  'huggingface.co',
  'github.com',
  'arxiv.org',
  'x.com',
  'trl-lib-trl-recipes.static.hf.space',
])

const PRIVATE_LEAK_RE = /\/Users\/|\bt_[0-9a-f]{8}\b|:11530\b|mbp_live|\bP[L]E\b/i

export function normalizePublicUrl(raw) {
  if (!raw || typeof raw !== 'string') return null
  let u
  try {
    u = new URL(raw.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:') return null
  const host = u.hostname.toLowerCase()
  if (!PUBLIC_HOSTS.has(host)) return null
  // Normalize HF Space raw/main/index.html URLs back to clean public Space root
  let pathname = u.pathname.replace(/\/+$/, '')
  if (host === 'huggingface.co') {
    pathname = pathname.replace(/\/raw\/main\/.*$/, '')
  }
  return `https://${host}${pathname}`.toLowerCase()
}

export function cleanPublicTitle(raw) {
  const s = String(raw || '')
    .replace(/^\[(HF model|GH Repo|arXiv)\]\s*/i, '')
    .replace(/\s*·\s*Hugging Face$/i, '')
    .replace(/\/raw\/main\/.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!s || PRIVATE_LEAK_RE.test(s)) return null
  return s.slice(0, 140)
}

export function extractPublicRadarCandidates(summary, existing = COMMUNITY_BREAKTHROUGHS) {
  const trackedUrls = new Set()
  for (const bt of existing || []) {
    for (const lnk of bt.links || []) {
      const norm = normalizePublicUrl(lnk.url)
      if (norm) trackedUrls.add(norm)
    }
  }

  const seen = new Set()
  const candidates = []
  const rows = Array.isArray(summary?.top_10)
    ? summary.top_10
    : Array.isArray(summary?.items)
      ? summary.items
      : []

  for (const row of rows) {
    const normUrl = normalizePublicUrl(row?.url)
    if (!normUrl || seen.has(normUrl)) continue
    seen.add(normUrl)
    const title = cleanPublicTitle(row?.title) || normUrl.replace(/^https:\/\//, '')
    candidates.push({
      id: String(row?.id || '').replace(/[^a-zA-Z0-9_-]/g, ''),
      score: Number.isFinite(Number(row?.score)) ? Number(row.score) : null,
      title,
      url: normUrl,
      alreadyTracked: trackedUrls.has(normUrl),
      requiresPrimaryVerification: true,
    })
  }

  return {
    schema: 'neural-atlas-radar-candidates/1',
    totalScanned: Number(summary?.total_items) || rows.length,
    trackedCount: candidates.filter(c => c.alreadyTracked).length,
    newCandidateCount: candidates.filter(c => !c.alreadyTracked).length,
    newCandidates: candidates.filter(c => !c.alreadyTracked),
    alreadyTracked: candidates.filter(c => c.alreadyTracked),
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2)
  const getArg = flag => {
    const i = args.indexOf(flag)
    return i >= 0 && args[i + 1] ? args[i + 1] : null
  }
  const radarPath = getArg('--radar')
  const outPath = getArg('--out')
  if (!radarPath) {
    console.error(
      'Usage: node scripts/sync_radar_candidates.mjs --radar <STATE_SUMMARY.json> [--out <file.json>]',
    )
    process.exit(2)
  }
  const summary = JSON.parse(readFileSync(radarPath, 'utf8'))
  const result = extractPublicRadarCandidates(summary)
  const payload = JSON.stringify(result, null, 2) + '\n'
  if (outPath) {
    writeFileSync(outPath, payload, 'utf8')
    console.log(
      `Wrote ${result.newCandidateCount} new public candidates (${result.trackedCount} already tracked) to ${outPath}`,
    )
  } else {
    process.stdout.write(payload)
  }
}
