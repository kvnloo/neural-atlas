// Music Glide / Sound Atlas unified spring bottom sheet physics & gesture controller.
// Pure physics functions exported for Node unit tests; zero layout reads inside rAF!
import { haptic } from './haptics.js'

export const SPRING_K = 520
export const SPRING_ZETA = 0.92
export const SPRING_C = 2 * Math.sqrt(SPRING_K) * SPRING_ZETA
const MAX_STEP = 1 / 60
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)

export function stepSpring(sh, goal, dt, reduce = false) {
  if (reduce) {
    sh.y = goal
    sh.v = 0
    return false
  }
  let rem = Math.min(0.05, Math.max(0, dt))
  while (rem > 1e-6) {
    const h = Math.min(rem, MAX_STEP)
    const a = -SPRING_K * (sh.y - goal) - SPRING_C * sh.v
    sh.v += a * h
    sh.y += sh.v * h
    rem -= h
  }
  if (Math.abs(sh.y - goal) <= 0.35 && Math.abs(sh.v) <= 3.5) {
    sh.y = goal
    sh.v = 0
    return false
  }
  return true
}

export function rubberBand(over, dim = 220) {
  const abs = Math.abs(over)
  return Math.sign(over) * ((0.28 * abs * dim) / (dim + 0.28 * abs))
}

export function pickSnap(y, v, snaps) {
  const proj = y + clamp(v, -2800, 2800) * 0.18
  return Object.entries(snaps).sort((a, b) => Math.abs(a[1] - proj) - Math.abs(b[1] - proj))[0][0]
}

export function computeSnaps({ H, W, peekH = 112, sat = 0, sab = 0, topLimit = 72 }) {
  const wide = W >= 851
  const safePeek = Math.min(Math.max(84, peekH), Math.round(H * 0.36))
  const peek = Math.max(topLimit + 80, H - safePeek - (wide ? 0 : sab))
  if (wide) {
    const halfH = Math.round(clamp(H * 0.45, 340, 430))
    const fullH = Math.round(clamp(H * 0.74, 480, H - Math.max(116, topLimit + 44)))
    return {
      peek,
      half: Math.min(peek - 60, Math.max(topLimit + 64, H - halfH)),
      full: Math.max(topLimit + 48, H - fullH),
    }
  }
  return {
    peek,
    half: Math.min(peek - 60, Math.round(H * 0.46)),
    full: Math.max(66 + sat, topLimit),
  }
}

export function snapOnSelect(currentSnap) {
  if (currentSnap === 'peek') return 'half'
  return currentSnap
}

// Fly a glowing layer-tinted dot from a projected 3D plate right into the bottom deck header dot!
export function flyDotToHeader(screenPt, color, targetEl, reduce = false) {
  if (reduce || !screenPt || !targetEl || typeof document === 'undefined') return
  const r = targetEl.getBoundingClientRect()
  if (!r.width && !r.height) return
  const dot = document.createElement('div')
  dot.className = 'sheet-fly-dot'
  dot.setAttribute('aria-hidden', 'true')
  dot.style.setProperty('--c', color || '#46f5de')
  const sx = screenPt.x,
    sy = screenPt.y
  const ex = r.left + r.width / 2,
    ey = r.top + r.height / 2
  document.body.append(dot)
  const anim = dot.animate(
    [
      { transform: `translate3d(${sx}px, ${sy}px, 0) scale(1.4)`, opacity: 0.95 },
      { transform: `translate3d(${ex}px, ${ey}px, 0) scale(0.85)`, opacity: 1 },
    ],
    { duration: 360, easing: 'cubic-bezier(0.22, 1.18, 0.36, 1)', fill: 'forwards' },
  )
  anim.onfinish = () => dot.remove()
  anim.oncancel = () => dot.remove()
}

export function createGlideSheet({
  sheetEl,
  chromeEl,
  grabEl,
  headerEl,
  bodyEl,
  viewportEl,
  onOcclusion,
  onSnapChange,
  onSwipe,
  isReduced = () => false,
}) {
  const geo = {
    H: window.innerHeight,
    W: window.innerWidth,
    peekH: 112,
    sat: 0,
    sab: 0,
    vpBottom: window.innerHeight,
    topLimit: 72,
  }
  const sh = {
    y: window.innerHeight,
    v: 0,
    target: 'peek',
    active: false,
    drag: null,
    wall: 0,
    near: 'peek',
    committed: 'peek',
  }

  const insetProbe = document.createElement('div')
  insetProbe.style.cssText =
    'position:fixed;visibility:hidden;pointer-events:none;top:0;height:env(safe-area-inset-top,0px);width:env(safe-area-inset-bottom,0px)'
  document.body.append(insetProbe)

  function snaps() {
    return computeSnaps(geo)
  }

  function syncBodyHeight(targetY) {
    if (!bodyEl) return
    const avail = Math.max(0, Math.round(geo.H - targetY - geo.peekH))
    bodyEl.style.maxHeight = avail + 'px'
  }

  function applyTransform(y, settle = false) {
    sheetEl.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`
    const occ = Math.max(0, geo.vpBottom - y)
    onOcclusion?.(occ, settle)
  }

  function measure(snapImmediate = false) {
    geo.H = window.innerHeight
    geo.W = window.innerWidth
    geo.sat = insetProbe.offsetHeight || 0
    geo.sab = insetProbe.offsetWidth || 0
    const navH = document.querySelector('.navbar')?.offsetHeight || 60
    geo.topLimit = navH + 8
    const vpRect = viewportEl?.getBoundingClientRect()
    geo.vpBottom = vpRect && vpRect.height > 0 ? vpRect.bottom : geo.H
    const chromeH = chromeEl?.offsetHeight || bodyEl?.offsetTop || 112
    if (chromeH >= 72 && chromeH <= geo.H * 0.42) geo.peekH = chromeH
    const S = snaps()
    syncBodyHeight(S[sh.target])
    if (snapImmediate || !sh.drag) {
      sh.y = S[sh.target]
      sh.v = 0
      sh.active = false
      applyTransform(sh.y, true)
    }
  }

  function to(name, velocity = 0, { silent = false } = {}) {
    if (!['peek', 'half', 'full'].includes(name)) return
    const changed = sh.committed !== name
    sh.target = name
    sh.v = velocity
    sh.near = name
    sh.committed = name
    sheetEl.dataset.snap = name
    document.querySelector('#app')?.setAttribute('data-sheet', name)
    const S = snaps()
    syncBodyHeight(S[name])
    if (changed) {
      if (!silent) haptic('touch')
      onSnapChange?.(name)
    }
    if (isReduced()) {
      sh.y = S[name]
      sh.v = 0
      sh.active = false
      sheetEl.classList.remove('animating')
      applyTransform(sh.y, true)
    } else {
      sh.active = true
      sheetEl.classList.add('animating')
    }
  }

  function tick(dt) {
    if (sh.drag || !sh.active) return
    const goal = snaps()[sh.target]
    const stillMoving = stepSpring(sh, goal, dt, isReduced())
    applyTransform(sh.y, !stillMoving)
    if (!stillMoving) {
      sh.active = false
      sheetEl.classList.remove('animating')
    }
  }

  function eatNextClick() {
    const fn = e => {
      e.stopPropagation()
      e.preventDefault()
    }
    window.addEventListener('click', fn, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', fn, { capture: true }), 420)
  }

  function bindDrag(el, { allowHorizontalSwipe = false } = {}) {
    if (!el) return
    el.addEventListener('pointerdown', e => {
      if (e.button > 0 || sh.drag) return
      if (e.target.closest('input[type="range"], .timeline, select, textarea, [data-no-sheet-drag]')) return
      const isDirectGrab = el === grabEl
      const onInteractive = !!e.target.closest('button, a, [data-hscroll]')
      if (!isDirectGrab && onInteractive && !e.target.closest('[data-hscroll]')) return
      const now = performance.now()
      sh.drag = {
        id: e.pointerId,
        el,
        x0: e.clientX,
        y0: e.clientY,
        y: e.clientY,
        s0: sh.y,
        t: now,
        v: 0,
        moved: false,
        pending: !isDirectGrab,
        hscroll: !!e.target.closest('[data-hscroll]'),
        allowSwipe: allowHorizontalSwipe && !e.target.closest('[data-hscroll]'),
        wall: 0,
      }
      if (isDirectGrab) {
        sh.active = false
        sheetEl.classList.add('dragging')
        el.setPointerCapture?.(e.pointerId)
      }
    })

    el.addEventListener('pointermove', e => {
      const d = sh.drag
      if (!d || d.id !== e.pointerId) return
      const now = performance.now()
      const ax = Math.abs(e.clientX - d.x0)
      const ay = Math.abs(e.clientY - d.y0)
      if (d.pending) {
        if (d.hscroll && ax >= 8 && ax >= ay * 0.9) {
          sh.drag = null
          return
        }
        if (d.allowSwipe && ax > 24 && ax > ay * 1.45) {
          return // wait for pointerup to fire horizontal swipe
        }
        if (ay < 8) return
        d.pending = false
        d.y0 = d.y = e.clientY
        d.s0 = sh.y
        d.t = now
        sh.active = false
        sheetEl.classList.add('dragging')
        el.setPointerCapture?.(e.pointerId)
        eatNextClick()
      }
      const dy = e.clientY - d.y0
      if (Math.abs(dy) > 4) d.moved = true
      const instV = clamp(((e.clientY - d.y) / Math.max(4, now - d.t)) * 1000, -3200, 3200)
      d.v = d.v * 0.45 + instV * 0.55
      d.y = e.clientY
      d.t = now

      const S = snaps()
      let y = d.s0 + dy
      let wall = 0
      if (y < S.full) {
        wall = -1
        y = S.full - rubberBand(S.full - y)
      } else if (y > S.peek) {
        wall = 1
        y = S.peek + rubberBand(y - S.peek)
      }
      if (wall !== 0 && wall !== d.wall) {
        haptic('boundary', { velocity: Math.min(1, Math.abs(d.v) / 1400) })
      }
      d.wall = wall
      sh.y = y
      applyTransform(y, false)

      const near = y > (S.peek + S.half) / 2 ? 'peek' : y > (S.half + S.full) / 2 ? 'half' : 'full'
      if (near !== sh.near) {
        sh.near = near
        sheetEl.dataset.snap = near
        document.querySelector('#app')?.setAttribute('data-sheet', near)
        haptic('detent', { velocity: Math.min(1, Math.abs(d.v) / 1200) })
      }
    })

    const finishDrag = e => {
      const d = sh.drag
      if (!d || d.id !== e.pointerId) return
      sh.drag = null
      sheetEl.classList.remove('dragging')
      const dx = e.clientX - d.x0
      const dy = e.clientY - d.y0
      if (d.pending) {
        if (d.allowSwipe && Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.45) {
          haptic('detent')
          onSwipe?.(dx < 0 ? 1 : -1)
        }
        return
      }
      if (!d.moved) {
        // Grab handle relies solely on its single-fire click handler so taps never double-advance!
        if (d.el === grabEl) return
        const next = sh.target === 'peek' ? 'half' : sh.target === 'half' ? 'full' : 'half'
        to(next)
        return
      }
      if (d.el === grabEl) eatNextClick()
      const releaseV = performance.now() - d.t > 85 ? 0 : d.v
      const chosen = pickSnap(sh.y, releaseV, snaps())
      to(chosen, releaseV, { silent: chosen === sh.near })
    }
    const cancelDrag = e => {
      const d = sh.drag
      if (!d || d.id !== e.pointerId) return
      sh.drag = null
      sheetEl.classList.remove('dragging')
      to(sh.target, 0, { silent: true })
    }
    el.addEventListener('pointerup', finishDrag)
    el.addEventListener('pointercancel', cancelDrag)
  }

  bindDrag(grabEl, { allowHorizontalSwipe: false })
  bindDrag(headerEl, { allowHorizontalSwipe: true })

  // Tap or Enter/Space on the grab handle cycles cleanly peek -> half -> full -> peek
  const cycleGrab = () => {
    const next = sh.target === 'peek' ? 'half' : sh.target === 'half' ? 'full' : 'peek'
    to(next)
  }
  grabEl?.addEventListener('click', cycleGrab)
  grabEl?.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      cycleGrab()
    }
  })

  // Pull down inside scrolled-to-top body smoothly lowers the sheet one detent (single-touch only!)
  if (bodyEl) {
    let ty = null
    bodyEl.addEventListener(
      'touchstart',
      e => {
        ty = e.touches.length === 1 && bodyEl.scrollTop <= 1 ? e.touches[0].clientY : null
      },
      { passive: true },
    )
    bodyEl.addEventListener(
      'touchmove',
      e => {
        if (e.touches.length !== 1) {
          ty = null
          return
        }
        if (ty !== null && e.touches[0].clientY - ty > 64 && sh.target !== 'peek') {
          ty = null
          to(sh.target === 'full' ? 'half' : 'peek')
        }
      },
      { passive: true },
    )
    bodyEl.addEventListener(
      'touchcancel',
      () => {
        ty = null
      },
      { passive: true },
    )
  }

  const ro = new ResizeObserver(() => measure(true))
  if (viewportEl) ro.observe(viewportEl)
  window.addEventListener('resize', () => measure(true))

  return {
    measure,
    to,
    tick,
    get snap() {
      return sh.target
    },
    get y() {
      return sh.y
    },
    get wide() {
      return geo.W >= 851
    },
    snaps,
  }
}
