import { liveKey } from './recordings.js'
import { icon } from './icons.js'
import { examples, esc, NAMES, two, N, A, sparse, FINAL, STAGES } from './model.js'

import { MODEL_CATALOG, LM_FAMILIES, catalogById } from './fleet/panels.js'
import { RAM_TIERS, crownModelIdsForTier, minResidentGbForModel, stampSummary } from './fleet/community.js'
import { buildSharePayload } from './fleet/share.js'
import { haptic } from './fleet/haptics.js'

const speeds = [0.05, 0.125, 0.25, 0.5, 1, 4, 16, 40]
const units = { token: 'Token', word: 'Word', layer: 'Layer', operation: 'Operation' }

export function attachMenus({
  state,
  playing,
  read,
  choose,
  seek,
  record,
  join,
  onModel,
  onLora,
  onVoltronStage,
  onSelectLayer,
  onTraceChapter,
  onShare,
  onRamTier,
  fleetData,
}) {
  const el = document.querySelector('#popover')
  let trigger = null
  let wasPlaying = false
  function close(focus = false, resume = false) {
    if (!trigger) return
    trigger.setAttribute('aria-expanded', 'false')
    if (focus) trigger.focus({ preventScroll: true })
    trigger = null
    el.hidden = true
    if (resume && wasPlaying) playing(true)
  }
  function place() {
    if (!trigger) return
    const r = trigger.getBoundingClientRect(),
      gap = 9
    const max = window.innerWidth - el.offsetWidth - gap
    el.style.left = Math.max(gap, Math.min(max, r.left)) + 'px'
    const above = r.top > el.offsetHeight + gap
    const top = above
      ? r.top - el.offsetHeight - gap
      : Math.min(r.bottom + gap, innerHeight - el.offsetHeight - gap)
    el.style.top = Math.max(gap, top) + 'px'
  }
  function open(btn) {
    if (trigger === btn) return close(true, true)
    close(false, true)
    const isTraceModel = state.view === 'trace' || state.activeModel === 'voltron'
    wasPlaying =
      state.activeModel === 'qwen4' ? state.playing : isTraceModel ? state.tracePlaying : state.tourPlaying
    playing(false)
    trigger = btn
    btn.setAttribute('aria-expanded', 'true')
    const { frame } = read()
    const option = (val, label, active, note = '') =>
      `<button data-val="${val}" class="${active ? 'active' : ''}" aria-pressed="${active}"><span>${label}${note ? '<small>' + note + '</small>' : ''}</span>${active ? icon('Check', 15) : ''}</button>`
    let title = '',
      body = ''
    switch (btn.dataset.popup) {
      case 'examples':
        if ((state.view === 'trace' || state.activeModel === 'voltron') && fleetData) {
          title = 'GCP Trace Chapters & Real Exams (797.5s)'
          body = fleetData.meta.chapters
            .map((ch, idx) =>
              option(
                'chap:' + ch.t,
                `${idx + 1}. ${esc(ch.title)}`,
                state.traceFrontier >= ch.t && state.traceFrontier <= ch.tEnd + 0.05,
                `t = ${ch.t.toFixed(1)}s–${ch.tEnd.toFixed(1)}s`,
              ),
            )
            .join('')
          body += '<span class="eyebrow" style="margin-top:8px">Real Public Exam Samples</span>'
          body += fleetData.meta.samples
            .map((s, idx) =>
              option(
                'sample:' + idx,
                `${esc(s.bench)} · ${esc(s.outcome)}`,
                state.traceSampleIndex === idx,
                `${esc(s.slice)} · ${s.tokens} tok @ ${s.t}s`,
              ),
            )
            .join('')
          break
        }
        title = 'Recorded prompts'
        body = Object.entries(examples)
          .map(([key, ex]) =>
            option(
              key,
              esc(ex.prompt),
              state.example === key,
              NAMES[key] + ' · ' + ex.steps.length + ' tokens',
            ),
          )
          .join('')
        body += `<button class="record-link" data-val="local-record">${liveKey() ? 'Record a prompt' : 'Local recordings'} ${icon(liveKey() ? 'Activity' : 'FileText', 15)}</button>`
        break
      case 'speeds':
        title = state.activeModel !== 'qwen4' ? 'GCP Trace timescale (slow-mo to fast)' : 'Playback speed'
        body = speeds
          .map(n =>
            option(
              n,
              n + '×',
              n === (state.activeModel !== 'qwen4' ? state.traceSpeed : state.speed),
              state.activeModel !== 'qwen4'
                ? n <= 0.125
                  ? 'Ultra slow-motion · watch individual exams'
                  : n < 1
                    ? 'Slow-motion'
                    : n === 1
                      ? 'Real GCP wall-clock speed (797.5s)'
                      : `${Math.round(797.5 / n)}s full-run playback`
                : '',
            ),
          )
          .join('')
        break
      case 'steps':
        title = 'Step by'
        body = Object.keys(units)
          .map(key =>
            option(
              key,
              units[key],
              key === state.step,
              {
                token: 'Move to the next token',
                word: 'Group pieces between spaces',
                layer: 'Visit each decoder layer',
                operation: 'Separate attention and experts',
              }[key],
            ),
          )
          .join('')
        break
      case 'models': {
        const activeTierId = state.ramTier || 'all'
        const activeTier = RAM_TIERS.find(t => t.id === activeTierId) || RAM_TIERS[0]
        const crowns = crownModelIdsForTier(activeTier.gb)
        const stSum = stampSummary(state.stamps)
        title = `Select model · ${stSum.exploredModels}/${stSum.totalModels} explored`
        const tierBar =
          `<div class="pop-tier-bar" role="group" aria-label="Filter by RAM budget">` +
          RAM_TIERS.map(
            t =>
              `<button type="button" class="pop-tier-btn ${t.id === activeTierId ? 'active' : ''}" data-ram-tier="${t.id}" aria-pressed="${t.id === activeTierId}">${t.label}</button>`,
          ).join('') +
          `</div>`
        body =
          tierBar +
          LM_FAMILIES.map(fam => {
            const items = MODEL_CATALOG.filter(m => m.family === fam.id)
            if (!items.length) return ''
            return (
              `<div class="pop-fam-head"><i style="background:${fam.color}"></i><span>${esc(fam.name)}</span></div>` +
              items
                .map(m => {
                  const minGb = minResidentGbForModel(m)
                  const exceeds = activeTier.gb != null && minGb != null && minGb > activeTier.gb
                  const hasCrown = crowns.has(m.id)
                  const stamped = stSum.stampedModels.has(m.id)
                  const active = state.activeModel === m.id
                  const note = hasCrown
                    ? `${activeTier.gb ? activeTier.label + ' crown' : 'Pareto crown'} · ${m.badge}`
                    : m.badge
                  return `<button data-val="${m.id}" class="${active ? 'active' : ''}${exceeds ? ' is-dim' : ''}${hasCrown ? ' has-crown' : ''}" aria-pressed="${active}"><span>${stamped ? '<i class="stamp-dot" title="Field-stamped"></i>' : ''}${esc(m.name)}${hasCrown ? '<b class="crown-mark" title="Best verified score in this RAM tier">◆</b>' : ''}<small>${esc(note)}</small></span>${active ? icon('Check', 15) : ''}</button>`
                })
                .join('')
            )
          }).join('')
        break
      }
      case 'lora':
        title = 'Shared-backbone LoRA (W + ΔW)'
        body = option(
          -1,
          'Stationary backbone only',
          state.cartridge < 0,
          '1.50 GB base · zero adapter delta',
        )
        if (fleetData) {
          body += fleetData.meta.cartridges
            .map((c, idx) => option(idx, c.name, state.cartridge === idx, `${c.sizeMb} MB · ${c.targets}`))
            .join('')
        }
        break
      case 'layers': {
        title = 'Jump to a layer'
        if (state.activeModel === 'voltron' && fleetData) {
          const types = fleetData.meta.voltron.layerTypes
          body = option(0, 'Token embedding', state.voltronStage === 0)
          body +=
            '<div class="layer-grid">' +
            types
              .map(
                (t, i) =>
                  `<button data-val="${i + 1}" aria-label="Layer ${i + 1}" class="${t === 'full_attention' ? 'sparse ' : ''}${state.voltronStage === i + 1 ? 'active' : ''}">${two(i + 1)}</button>`,
              )
              .join('') +
            '</div>'
          body +=
            '<div class="layer-key"><span>ShortConv / Sliding</span><span>Full attention (C2C)</span></div>'
          body += option(25, 'LM head readout', state.voltronStage === 25)
        } else if (state.activeModel === 'qwen4') {
          body = option(0, 'Token embedding', frame.stage === 0)
          body +=
            '<div class="layer-grid">' +
            Array.from(
              { length: N },
              (_, i) =>
                `<button data-val="${A(i + 1)}" aria-label="Layer ${i + 1}" class="${sparse(i + 1) ? 'sparse ' : ''}${frame.stage > 0 && frame.stage < FINAL && frame.layer === i + 1 ? 'active' : ''}">${two(i + 1)}</button>`,
            ).join('') +
            '</div>'
          body += '<div class="layer-key"><span>Gated DeltaNet</span><span>Sparse attention</span></div>'
          body += option(FINAL, 'Final readout', frame.stage === FINAL)
        } else {
          const cat = catalogById(state.activeModel)
          const total =
            state.activeModel === 'inkling' ? (state.inklingUnrolled ? 48 : 24) : cat?.archSpec?.layers || 24
          const cur = state.sel?.layer || 1
          body =
            '<div class="layer-grid">' +
            Array.from({ length: total }, (_, i) => {
              const kind =
                state.activeModel === 'inkling'
                  ? i % 6 === 5
                    ? 'full'
                    : 'sliding'
                  : cat?.archSpec?.kindAt?.(i) || 'dense'
              const hi = kind === 'full' || kind === 'option' || (kind === 'moe' && i % 4 === 0)
              return `<button data-val="${i + 1}" aria-label="Layer ${i + 1}" class="${hi ? 'sparse ' : ''}${cur === i + 1 ? 'active' : ''}">${two(i + 1)}</button>`
            }).join('') +
            '</div>'
          body += `<div class="layer-key"><span>${esc(cat.name)}</span><span>${total} ${state.activeModel === 'inkling' && state.inklingUnrolled ? 'visits' : 'layers'}</span></div>`
        }
        break
      }
      case 'share': {
        const payload = buildSharePayload(state, fleetData)
        const shortUrl = payload.url.replace(/^https?:\/\//, '')
        const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
        title = 'Share this view'
        body =
          `<div class="share-preview"><b>${esc(payload.title)}</b><code title="${esc(payload.url)}">${esc(shortUrl)}</code></div>` +
          option('copy-url', 'Copy direct link', false, 'Deep link to this exact view') +
          (canNative ? option('native-share', 'Share via device…', false, 'AirDrop, Messages, Slack') : '') +
          option('share-x', 'Post on X', false, 'Pre-filled with model & link') +
          option('copy-md', 'Copy Markdown link', false, 'For GitHub PRs or docs')
        break
      }
    }
    el.innerHTML = `<span class="eyebrow">${title}</span>${body}`
    el.hidden = false
    place()
    const selected = el.querySelector('button.active') || el.querySelector('button')
    selected.focus({ preventScroll: true })
    el.scrollTop = Math.max(0, selected.offsetTop - el.clientHeight / 2)
  }
  el.addEventListener('click', e => {
    const tierBtn = e.target.closest('[data-ram-tier]')
    if (tierBtn && trigger?.dataset?.popup === 'models') {
      haptic('detent')
      const nextTier = tierBtn.dataset.ramTier
      onRamTier?.(nextTier)
      // Re-render model picker popover in-place without closing so RAM budget exploration feels instant!
      const anchor = trigger
      trigger = null
      open(anchor)
      return
    }
    const btn = e.target.closest('[data-val]')
    if (!btn || !trigger) return
    const val = btn.dataset.val
    const type = trigger.dataset.popup
    haptic(type === 'models' || type === 'lora' ? 'keep' : 'detent')
    if (type === 'speeds') {
      if (state.activeModel !== 'qwen4') {
        state.traceSpeed = +val
        document
          .querySelectorAll('[data-trace-spd]')
          .forEach(b => b.classList.toggle('active', +b.dataset.traceSpd === state.traceSpeed))
      } else {
        state.speed = +val
      }
      trigger.querySelector('span').textContent = val + '×'
    } else if (type === 'steps') {
      state.step = val
      if (val === 'word') join()
      document.querySelector('#unit-name').textContent = units[val]
      for (const [key, label] of [
        ['back', 'Previous'],
        ['next', 'Next'],
      ]) {
        const step = document.querySelector('[data-action="' + key + '"]')
        step.setAttribute('aria-label', label + ' ' + val)
        step.title = label + ' ' + val + (key === 'back' ? ' (←)' : ' (→)')
      }
    } else if (type === 'examples') {
      if (val.startsWith('chap:')) {
        onTraceChapter?.(+val.slice(5), -1)
      } else if (val.startsWith('sample:')) {
        const idx = +val.slice(7)
        const s = fleetData?.meta?.samples?.[idx]
        onTraceChapter?.(s ? s.t : 0, idx)
      } else if (val === 'local-record') {
        close(true)
        record()
        return
      } else {
        choose(val)
      }
    } else if (type === 'models') {
      onModel?.(val)
    } else if (type === 'lora') {
      onLora?.(Number(val))
    } else if (type === 'layers') {
      if (state.activeModel === 'voltron') onVoltronStage?.(Number(val))
      else if (state.activeModel === 'qwen4') {
        const stageVal = Number(val)
        if (stageVal > 0 && stageVal < FINAL) onSelectLayer?.(Math.ceil(stageVal / 2))
        else seek(read().frame.index * STAGES + stageVal)
      } else onSelectLayer?.(Number(val))
    } else if (type === 'share') {
      onShare?.(val)
    }
    close(true, type === 'speeds' || type === 'steps')
  })
  document.addEventListener('pointerdown', e => {
    if (trigger && !el.contains(e.target) && !trigger.contains(e.target)) close(false, true)
  })
  el.addEventListener('keydown', e => {
    const items = Array.from(el.querySelectorAll('button'))
    const idx = items.indexOf(document.activeElement)
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (dx || dy) {
      const stride = document.activeElement.closest('.layer-grid') ? 8 : 1
      items[(idx + dx + dy * stride + items.length) % items.length].focus()
    } else if (e.key === 'Escape') close(true, true)
    else if (e.key === 'Tab') {
      close(true, true)
      return
    } else return
    e.stopPropagation()
    e.preventDefault()
  })
  window.addEventListener('resize', place)
  window.addEventListener('scroll', place, { passive: true })
  return { open, close }
}
