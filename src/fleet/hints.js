// Tactile, zero-clutter first-time user hints ("Discovery Coach") for Neural Atlas.
// Pure ES module (Node-testable) with localStorage persistence and gesture auto-completion.

export const HINTS_STORAGE_KEY = 'atlas-hints-v1'

export const HINT_STEPS = Object.freeze([
  {
    id: 'orbit',
    desktopText: 'Drag to orbit the 3D stack, or scroll a sheet to unfold',
    touchText: 'Drag to orbit · hold & glide sheets to peek',
    actionLabel: 'Unfold L03',
    actionKind: 'unfold',
    anchor: null,
  },
  {
    id: 'unfold',
    desktopText: 'Click any sheet or scrub the depth reel to open a layer',
    touchText: 'Tap a sheet or drag the depth reel to unfold',
    actionLabel: 'Open layer',
    actionKind: 'unfold',
    anchor: '#depth-reel',
  },
  {
    id: 'component',
    desktopText: 'Click any plate to X-ray its live wiring & weight matrix',
    touchText: 'Tap any plate to X-ray wiring & weights',
    actionLabel: 'X-ray plate',
    actionKind: 'component',
    anchor: null,
  },
  {
    id: 'sheet',
    desktopText: 'Swipe or drag the bottom deck for Records & Benchmarks',
    touchText: 'Swipe up anywhere on the bottom deck',
    actionLabel: 'Expand deck',
    actionKind: 'sheet',
    anchor: '#sheet-grab',
  },
  {
    id: 'models',
    desktopText: 'Switch across 11 SLMs, breakthroughs & ≤1 GB crowns',
    touchText: 'Tap title for 11 SLMs & ≤1 GB crowns',
    actionLabel: '17 models',
    actionKind: 'models',
    anchor: '#model-picker',
  },
])

export function defaultHintsState() {
  return { dismissed: false, done: {} }
}

export function loadHintsState(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    const raw = storage?.getItem?.(HINTS_STORAGE_KEY)
    if (!raw) return defaultHintsState()
    const parsed = JSON.parse(raw)
    return {
      dismissed: !!parsed?.dismissed,
      done: parsed?.done && typeof parsed.done === 'object' ? { ...parsed.done } : {},
    }
  } catch {
    return defaultHintsState()
  }
}

export function saveHintsState(state, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  try {
    storage?.setItem?.(
      HINTS_STORAGE_KEY,
      JSON.stringify({ dismissed: !!state.dismissed, done: state.done || {} }),
    )
  } catch {}
  return state
}

export function markHintDone(
  state,
  stepId,
  storage = typeof localStorage !== 'undefined' ? localStorage : null,
) {
  if (!state || !stepId || !HINT_STEPS.some(s => s.id === stepId)) return { state, changed: false }
  if (state.done?.[stepId]) return { state, changed: false }
  const next = {
    dismissed: !!state.dismissed,
    done: { ...(state.done || {}), [stepId]: 1 },
  }
  saveHintsState(next, storage)
  return { state: next, changed: true }
}

export function dismissHints(state, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const next = { dismissed: true, done: { ...(state?.done || {}) } }
  saveHintsState(next, storage)
  return next
}

export function resetHints(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const next = defaultHintsState()
  saveHintsState(next, storage)
  return next
}

export function hintsProgress(state) {
  const done = state?.done || {}
  const completed = HINT_STEPS.filter(s => !!done[s.id]).length
  return {
    completed,
    total: HINT_STEPS.length,
    allDone: completed >= HINT_STEPS.length,
    active: !state?.dismissed && completed < HINT_STEPS.length,
  }
}

// Context-sensitive selection: never nags about a gesture already done, and prioritizes
// X-ray component inspection the moment the user first enters Layer View.
export function selectActiveHint(
  state,
  { view = 'model', activeModel = 'voltron', sheetSnap = 'peek', hasPart = false, isTouch = false } = {},
) {
  if (!state || state.dismissed) return null
  if (view === 'scale' || view === 'trace') return null
  if (sheetSnap === 'full') return null

  const done = state.done || {}
  const prog = hintsProgress(state)
  if (prog.allDone) return null

  // In Layer View without a selected component yet, always guide straight to X-ray plate picking!
  if (view === 'layer' && !hasPart && activeModel !== 'qwen4' && activeModel !== 'network') {
    const compStep = HINT_STEPS.find(s => s.id === 'component')
    if (compStep && !done.component) {
      return {
        ...compStep,
        text: isTouch ? compStep.touchText : compStep.desktopText,
        progress: prog,
      }
    }
    return null
  }

  // While a deep-dive component or half-open breakthrough card is up, stay quiet so we never crowd the canvas
  if (hasPart || sheetSnap !== 'peek') return null

  const order = ['orbit', 'unfold', 'sheet', 'models', 'component']
  for (const id of order) {
    if (done[id]) continue
    if (id === 'component' && view !== 'layer') continue
    if (id === 'unfold' && activeModel === 'network') continue
    const step = HINT_STEPS.find(s => s.id === id)
    if (step) {
      return {
        ...step,
        text: isTouch ? step.touchText : step.desktopText,
        progress: prog,
      }
    }
  }
  return null
}
