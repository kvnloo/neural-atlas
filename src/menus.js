import { liveKey } from './recordings.js'
import { icon } from './icons.js'
import { examples, esc, NAMES, two, N, A, sparse, FINAL, STAGES } from './model.js'

import { MODEL_CATALOG, LM_FAMILIES, catalogById } from './fleet/panels.js'
import { RAM_TIERS, crownModelIdsForTier, minResidentGbForModel, stampSummary } from './fleet/community.js'
import { MODEL_SORT_MODES, MODEL_TECH_TAGS, organizeModels } from './fleet/timeline.js'
import { buildSharePayload } from './fleet/share.js'
import { haptic } from './fleet/haptics.js'

function formatPickerMetric(m, sort) {
  if (m.id === 'network') return `${LM_FAMILIES.filter(f => f.id !== 'fleet').length} Fam`
  if (m.id === 'synergy') {
    if (sort === 'time') return m.yearLabel || 'Dec 2026'
    if (sort === 'ram') return '1.50 GB+'
    if (sort === 'params') return 'Cascade'
    if (sort === 'complexity') return '6 Tiers'
    return ''
  }
  if (sort === 'time') return m.yearLabel || String(Math.floor(m.year || 2026))
  if (sort === 'ram') {
    if (m.closedWeight) return 'Est.'
    const gb = minResidentGbForModel(m)
    if (gb == null) return '—'
    return gb < 1 ? `${Math.round(gb * 1000)} MB` : `${gb < 10 ? gb.toFixed(2) : gb.toFixed(1)} GB`
  }
  if (sort === 'params') {
    if (m.closedWeight || m.paramsB == null) return '—'
    if (m.paramsB < 0.01) return `${Math.round(m.paramsB * 1e6)}K`
    if (m.paramsB < 1) return `${Math.round(m.paramsB * 1e3)}M`
    return `${m.paramsB}B`
  }
  if (sort === 'complexity') {
    if (m.closedWeight) return '—'
    const d = m.complexity ?? m.archSpec?.layers ?? 0
    return m.id === 'inkling' ? `${d} visits` : d ? `${d}L` : '—'
  }
  return ''
}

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
  onPickerSort,
  onPickerTag,
  onOpenTimeline,
  fleetData,
}) {
  const el = document.querySelector('#popover')
  const backdrop = document.querySelector('#popover-backdrop')
  const appShell = document.querySelector('#app')
  let trigger = null
  let wasPlaying = false
  let dragState = null
  function setFocusModal(active) {
    if (backdrop) {
      backdrop.hidden = !active
      backdrop.style.opacity = ''
      backdrop.style.transition = ''
    }
    document.body.classList.toggle('has-model-focus', active)
    if (appShell) {
      appShell.inert = active
      if (active) appShell.setAttribute('aria-hidden', 'true')
      else appShell.removeAttribute('aria-hidden')
    }
    if (active) {
      el.setAttribute('role', 'dialog')
      el.setAttribute('aria-modal', 'true')
      el.setAttribute('aria-label', 'Choose a neural model')
    } else {
      el.removeAttribute('role')
      el.removeAttribute('aria-modal')
      el.removeAttribute('aria-label')
      el.style.transform = ''
      el.style.transition = ''
      el.style.left = ''
      el.style.top = ''
    }
  }
  function close(focus = false, resume = false) {
    if (!trigger) return
    const prevTrigger = trigger
    prevTrigger.setAttribute('aria-expanded', 'false')
    trigger = null
    dragState = null
    el.hidden = true
    el.classList.remove('is-models', 'is-dragging')
    setFocusModal(false)
    if (focus) prevTrigger.focus({ preventScroll: true })
    if (resume && wasPlaying) playing(true)
  }
  function place() {
    if (!trigger) return
    if (el.classList.contains('is-models')) {
      el.style.left = ''
      el.style.top = ''
      return
    }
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
  function open(btn, { keepTop = false, restoreFocusSelector = null, preserveFocus = false } = {}) {
    if (trigger === btn && !preserveFocus) return close(true, true)
    const isModels = btn.dataset.popup === 'models'
    if (!preserveFocus) {
      close(false, true)
      const isTraceModel = state.view === 'trace' || state.activeModel === 'voltron'
      wasPlaying =
        state.activeModel === 'qwen4' ? state.playing : isTraceModel ? state.tracePlaying : state.tourPlaying
      playing(false)
    }
    trigger = btn
    btn.setAttribute('aria-expanded', 'true')
    el.classList.toggle('is-models', isModels)
    setFocusModal(isModels)
    const { frame } = read()
    const option = (val, label, active, note = '') =>
      `<button data-val="${val}" class="${active ? 'active' : ''}" aria-pressed="${active}"><span>${label}${note ? '<small>' + note + '</small>' : ''}</span>${active ? icon('Check', 15) : ''}</button>`
    let title = '',
      customHeader = '',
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
        const activeSort = state.pickerSort || 'family'
        const activeTag = state.pickerTag || 'all'
        const crowns = crownModelIdsForTier(activeTier.gb)
        const stSum = stampSummary(state.stamps, MODEL_CATALOG.filter(m => m.id !== 'network').length)
        const organized = organizeModels(MODEL_CATALOG, {
          sort: activeSort,
          tag: activeTag,
          minResidentGb: minResidentGbForModel,
        })
        const hasFilter = activeTag !== 'all' || activeTierId !== 'all'
        const metaNote = hasFilter ? ` · ${organized.length} shown` : ''
        customHeader = `<div class="pop-head-wrap" data-pop-drag>
          <div class="pop-grab" aria-hidden="true"><i></i></div>
          <div class="pop-head-row">
            <span class="eyebrow">Models · ${stSum.exploredModels}/${stSum.totalModels} explored${metaNote}</span>
            <button type="button" class="pop-close-btn pop-close-top" data-close-popover aria-label="Close model picker" title="Close (Esc)">${icon('X', 16)}</button>
          </div>
        </div>`
        const sortBar =
          `<div class="pop-sort-bar" role="group" aria-label="Organize models by">` +
          MODEL_SORT_MODES.map(
            s =>
              `<button type="button" class="pop-mini-pill ${s.id === activeSort ? 'active' : ''}" data-picker-sort="${s.id}" aria-pressed="${s.id === activeSort}">${s.label}</button>`,
          ).join('') +
          `</div>`
        const tierBar =
          `<div class="pop-tier-bar" role="group" aria-label="Filter by RAM budget">` +
          RAM_TIERS.map(
            t =>
              `<button type="button" class="pop-tier-btn ${t.id === activeTierId ? 'active' : ''}" data-ram-tier="${t.id}" aria-pressed="${t.id === activeTierId}">${t.label}</button>`,
          ).join('') +
          `</div>`
        const tagBar =
          `<div class="pop-tag-bar" role="group" aria-label="Filter by architecture tag">` +
          MODEL_TECH_TAGS.map(
            tg =>
              `<button type="button" class="pop-tag-btn ${tg.id === activeTag ? 'active' : ''}" data-picker-tag="${tg.id}" aria-pressed="${tg.id === activeTag}">${tg.label}</button>`,
          ).join('') +
          `</div>`

        const renderModelRow = (m, showMetric) => {
          const minGb = minResidentGbForModel(m)
          const exceeds = activeTier.gb != null && minGb != null && minGb > activeTier.gb
          const hasCrown = crowns.has(m.id)
          const stamped = stSum.stampedModels.has(m.id)
          const active = state.activeModel === m.id
          const note = hasCrown
            ? `${activeTier.gb ? activeTier.label + ' crown' : 'Pareto crown'} · ${m.badge}`
            : m.badge
          const metric = showMetric
            ? `<span class="pop-metric">${esc(formatPickerMetric(m, activeSort))}</span>`
            : ''
          const leadDot = showMetric
            ? `<i class="pop-fam-pip${stamped ? ' is-stamped' : ''}" style="background:${m.familyColor}" title="${esc(m.familyLabel)}${stamped ? ' · Field-stamped' : ''}" aria-hidden="true"></i>`
            : stamped
              ? '<i class="stamp-dot" title="Field-stamped"></i>'
              : ''
          return `<button data-val="${m.id}" class="${active ? 'active' : ''}${exceeds ? ' is-dim' : ''}${hasCrown ? ' has-crown' : ''}" aria-pressed="${active}"><span>${leadDot}${esc(m.name)}${hasCrown ? '<b class="crown-mark" title="Best verified score in this RAM tier">◆</b>' : ''}<small>${esc(note)}</small></span><span class="pop-row-r">${metric}${active ? icon('Check', 15) : ''}</span></button>`
        }

        let rowsHtml = ''
        if (!organized.length) {
          rowsHtml = `<div class="pop-empty">No models match this tag filter.</div>`
        } else if (activeSort === 'family') {
          rowsHtml = LM_FAMILIES.map(fam => {
            const items = organized.filter(m => m.family === fam.id)
            if (!items.length) return ''
            return (
              `<div class="pop-fam-head"><i style="background:${fam.color}"></i><span>${esc(fam.name)}</span></div>` +
              items.map(m => renderModelRow(m, false)).join('')
            )
          }).join('')
        } else {
          rowsHtml = organized.map(m => renderModelRow(m, true)).join('')
        }

        body =
          `<div class="pop-list" id="pop-model-list">${rowsHtml}</div>` +
          `<div class="pop-dock">` +
          `<div class="pop-controls">${sortBar}${tierBar}${tagBar}</div>` +
          `<div class="pop-dock-actions">` +
          `<button type="button" class="pop-max-btn pop-timeline-cta" data-open-timeline title="Maximize research &amp; model timeline (T)" aria-label="Maximize research and model timeline">${icon('Maximize2', 14)}<span>Research Timeline · 1900 → 2026</span></button>` +
          `<button type="button" class="pop-close-btn pop-close-dock" data-close-popover aria-label="Close model picker" title="Close (Esc)">${icon('X', 17)}</button>` +
          `</div></div>`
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
    el.innerHTML = `${customHeader || `<span class="eyebrow">${title}</span>`}${body}`
    el.hidden = false
    place()
    const scrollHost = isModels ? el.querySelector('.pop-list') || el : el
    if (restoreFocusSelector) {
      el.querySelector(restoreFocusSelector)?.focus({ preventScroll: true })
      if (keepTop) scrollHost.scrollTop = 0
    } else if (keepTop) {
      scrollHost.scrollTop = 0
    } else {
      const selected =
        scrollHost.querySelector('button[data-val].active') ||
        scrollHost.querySelector('button.active') ||
        scrollHost.querySelector('button')
      selected?.focus({ preventScroll: true })
      if (selected) {
        scrollHost.scrollTop = Math.max(
          0,
          selected.offsetTop - scrollHost.clientHeight / 2 + selected.offsetHeight / 2,
        )
      } else {
        scrollHost.scrollTop = 0
      }
    }
  }
  backdrop?.addEventListener('click', () => {
    if (!trigger) return
    haptic('touch')
    close(true, true)
  })
  el.addEventListener('pointerdown', e => {
    if (!trigger || !el.classList.contains('is-models') || window.innerWidth >= 900) return
    if (e.target.closest('button')) return
    const grab = e.target.closest('[data-pop-drag]')
    if (!grab) return
    dragState = {
      id: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastT: performance.now(),
      vy: 0,
      dy: 0,
    }
    el.classList.add('is-dragging')
    el.style.transition = 'none'
    if (backdrop) backdrop.style.transition = 'none'
    grab.setPointerCapture?.(e.pointerId)
  })
  el.addEventListener('pointermove', e => {
    if (!dragState || e.pointerId !== dragState.id) return
    const dy = Math.max(0, e.clientY - dragState.startY)
    const now = performance.now()
    const dt = Math.max(1, now - dragState.lastT)
    dragState.vy = (e.clientY - dragState.lastY) / dt
    dragState.lastY = e.clientY
    dragState.lastT = now
    dragState.dy = dy
    el.style.transform = `translate3d(0, ${dy}px, 0)`
    if (backdrop) backdrop.style.opacity = String(Math.max(0.18, 1 - dy / 340))
  })
  const finishDrag = e => {
    if (!dragState || e.pointerId !== dragState.id) return
    const { dy, vy } = dragState
    dragState = null
    el.classList.remove('is-dragging')
    if (dy > 56 || vy > 0.45) {
      haptic('detent')
      close(true, true)
      return
    }
    el.style.transition = 'transform 0.24s var(--ease-atlas)'
    el.style.transform = ''
    if (backdrop) {
      backdrop.style.transition = 'opacity 0.2s var(--ease-atlas)'
      backdrop.style.opacity = ''
    }
  }
  el.addEventListener('pointerup', finishDrag)
  el.addEventListener('pointercancel', finishDrag)
  el.addEventListener('click', e => {
    const closeBtn = e.target.closest('[data-close-popover]')
    if (closeBtn && trigger) {
      haptic('touch')
      close(true, true)
      return
    }
    const openTlBtn = e.target.closest('[data-open-timeline]')
    if (openTlBtn && trigger?.dataset?.popup === 'models') {
      haptic('drillIn')
      close(false, false)
      onOpenTimeline?.()
      return
    }
    const sortBtn = e.target.closest('[data-picker-sort]')
    if (sortBtn && trigger?.dataset?.popup === 'models') {
      haptic('detent')
      const nextSort = sortBtn.dataset.pickerSort
      onPickerSort?.(nextSort)
      open(trigger, {
        keepTop: true,
        preserveFocus: true,
        restoreFocusSelector: `[data-picker-sort="${nextSort}"]`,
      })
      return
    }
    const tagBtn = e.target.closest('[data-picker-tag]')
    if (tagBtn && trigger?.dataset?.popup === 'models') {
      haptic('detent')
      const nextTag = tagBtn.dataset.pickerTag
      onPickerTag?.(nextTag)
      open(trigger, {
        keepTop: true,
        preserveFocus: true,
        restoreFocusSelector: `[data-picker-tag="${nextTag}"]`,
      })
      return
    }
    const tierBtn = e.target.closest('[data-ram-tier]')
    if (tierBtn && trigger?.dataset?.popup === 'models') {
      haptic('detent')
      const nextTier = tierBtn.dataset.ramTier
      onRamTier?.(nextTier)
      // Re-render model picker popover in-place without closing so RAM budget exploration feels instant!
      open(trigger, {
        keepTop: true,
        preserveFocus: true,
        restoreFocusSelector: `[data-ram-tier="${nextTier}"]`,
      })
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
    if (trigger && !el.contains(e.target) && !trigger.contains(e.target) && e.target !== backdrop) {
      close(false, true)
    }
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && trigger) {
      e.preventDefault()
      e.stopPropagation()
      close(true, true)
    }
  })
  el.addEventListener('keydown', e => {
    const items = Array.from(el.querySelectorAll('button')).filter(b => b.offsetParent !== null)
    if (!items.length) return
    const idx = items.indexOf(document.activeElement)
    const dx = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const dy = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    if (dx || dy) {
      const stride = document.activeElement?.closest?.('.layer-grid') ? 8 : 1
      items[(Math.max(0, idx) + dx + dy * stride + items.length) % items.length].focus()
    } else if (e.key === 'Escape') close(true, true)
    else if (e.key === 'Tab') {
      if (el.classList.contains('is-models')) {
        const nextIdx = idx < 0 ? 0 : (idx + (e.shiftKey ? -1 : 1) + items.length) % items.length
        items[nextIdx].focus()
      } else {
        close(true, true)
        return
      }
    } else return
    e.stopPropagation()
    e.preventDefault()
  })
  window.addEventListener('resize', place)
  window.addEventListener('scroll', place, { passive: true })
  return { open, close }
}
