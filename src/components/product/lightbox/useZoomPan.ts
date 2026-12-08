import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'

const MIN_SCALE = 1
const MAX_SCALE = 5
const CLICK_SCALE = 2.5
const TAP_SLOP = 6 // px of travel that still counts as a tap
const SWIPE_DISTANCE = 56 // px of horizontal travel that counts as a swipe

interface View {
  s: number
  x: number
  y: number
}
interface Point {
  x: number
  y: number
}

const IDENTITY: View = { s: 1, x: 0, y: 0 }

/** Size of the picture itself inside an object-fit: contain box. */
function contentSize(el: HTMLElement) {
  if (el instanceof HTMLImageElement && el.naturalWidth > 0 && el.naturalHeight > 0) {
    const ratio = el.naturalWidth / el.naturalHeight
    const boxW = el.offsetWidth
    const boxH = el.offsetHeight
    return ratio > boxW / boxH ? { w: boxW, h: boxW / ratio } : { w: boxH * ratio, h: boxH }
  }
  return { w: el.offsetWidth, h: el.offsetHeight }
}

interface Options {
  stageRef: RefObject<HTMLElement | null>
  mediaRef: RefObject<HTMLElement | null>
  /** false for video slides and failed images */
  enabled: boolean
  /** changing this (a new slide) resets the zoom */
  resetKey: unknown
  onSwipe: (direction: 1 | -1) => void
  /** a tap on the empty area around the picture */
  onBackdropTap: () => void
}

export function useZoomPan({ stageRef, mediaRef, enabled, resetKey, onSwipe, onBackdropTap }: Options) {
  const view = useRef<View>(IDENTITY)
  const pointers = useRef(new Map<number, Point>())
  const gesture = useRef({
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    travel: 0,
    pinched: false,
    pinchStartDist: 0,
    pinchStartScale: 1,
  })
  const callbacks = useRef({ onSwipe, onBackdropTap })
  const reducedMotion = useRef(false)
  const [zoomed, setZoomed] = useState(false)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    callbacks.current = { onSwipe, onBackdropTap }
  })
  useEffect(() => {
    reducedMotion.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  }, [])

  const apply = useCallback(
    (animate: boolean) => {
      const el = mediaRef.current
      if (!el) return
      const { s, x, y } = view.current
      el.style.transition =
        animate && !reducedMotion.current ? 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1)' : 'none'
      el.style.transform = s === 1 ? '' : `translate3d(${x}px, ${y}px, 0) scale(${s})`
      setZoomed(s > 1.001)
    },
    [mediaRef],
  )

  /** Keeps the zoomed picture from being dragged out of the stage. */
  const clamp = useCallback(
    (s: number, x: number, y: number): View => {
      const stage = stageRef.current
      const el = mediaRef.current
      if (!stage || !el || s <= 1) return { s: Math.max(1, s), x: 0, y: 0 }
      const { w, h } = contentSize(el)
      const maxX = Math.max(0, (w * s - stage.clientWidth) / 2)
      const maxY = Math.max(0, (h * s - stage.clientHeight) / 2)
      return {
        s,
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      }
    },
    [stageRef, mediaRef],
  )

  /** Zoom to `next`, keeping the point under (clientX, clientY) where it is. */
  const zoomTo = useCallback(
    (next: number, clientX?: number, clientY?: number, animate = true) => {
      const stage = stageRef.current
      if (!stage) return
      const s0 = view.current.s
      const s1 = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next))
      const rect = stage.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const dx = (clientX ?? centerX) - centerX
      const dy = (clientY ?? centerY) - centerY
      const x = dx - (s1 / s0) * (dx - view.current.x)
      const y = dy - (s1 / s0) * (dy - view.current.y)
      view.current = s1 <= 1 ? IDENTITY : clamp(s1, x, y)
      apply(animate)
    },
    [stageRef, clamp, apply],
  )

  const hitsContent = useCallback(
    (clientX: number, clientY: number) => {
      const stage = stageRef.current
      const el = mediaRef.current
      if (!stage || !el) return false
      const rect = stage.getBoundingClientRect()
      const { w, h } = contentSize(el)
      const { s, x, y } = view.current
      const cx = rect.left + rect.width / 2 + x
      const cy = rect.top + rect.height / 2 + y
      return Math.abs(clientX - cx) <= (w * s) / 2 && Math.abs(clientY - cy) <= (h * s) / 2
    },
    [stageRef, mediaRef],
  )

  // New slide (or a slide that cannot zoom): back to the start
  useEffect(() => {
    view.current = IDENTITY
    pointers.current.clear()
    setZoomed(false)
    setDragging(false)
  }, [resetKey, enabled])

  // Wheel needs a non-passive listener so the page cannot scroll underneath
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !enabled) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      // ctrl + wheel is how browsers report a trackpad pinch
      const factor = Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.0015))
      zoomTo(view.current.s * factor, e.clientX, e.clientY, false)
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [stageRef, enabled, zoomTo])

  // Window or thumbnail-strip resize while zoomed: pull the picture back inside
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      const v = view.current
      if (v.s > 1) {
        view.current = clamp(v.s, v.x, v.y)
        apply(false)
      }
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [stageRef, clamp, apply])

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!enabled) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    if (pointers.current.size === 1) {
      g.startX = g.lastX = e.clientX
      g.startY = g.lastY = e.clientY
      g.travel = 0
      g.pinched = false
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      g.pinched = true
      g.pinchStartDist = Math.hypot(a.x - b.x, a.y - b.y)
      g.pinchStartScale = view.current.s
    }
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      if (g.pinchStartDist > 0) {
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        zoomTo(g.pinchStartScale * (dist / g.pinchStartDist), (a.x + b.x) / 2, (a.y + b.y) / 2, false)
      }
      return
    }

    const dx = e.clientX - g.lastX
    const dy = e.clientY - g.lastY
    g.lastX = e.clientX
    g.lastY = e.clientY
    g.travel += Math.abs(dx) + Math.abs(dy)
    if (view.current.s > 1) {
      view.current = clamp(view.current.s, view.current.x + dx, view.current.y + dy)
      apply(false)
      if (g.travel > TAP_SLOP) setDragging(true)
    }
  }

  const onPointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(e.pointerId)) return
    const g = gesture.current
    setDragging(false)

    if (g.pinched) {
      if (pointers.current.size === 0) {
        g.pinched = false
        if (view.current.s < 1.05) zoomTo(1)
      } else {
        const [rest] = [...pointers.current.values()]
        g.lastX = rest.x
        g.lastY = rest.y
      }
      return
    }
    if (e.type !== 'pointerup') return

    if (g.travel <= TAP_SLOP) {
      if (view.current.s > 1) zoomTo(1)
      else if (hitsContent(e.clientX, e.clientY)) zoomTo(CLICK_SCALE, e.clientX, e.clientY)
      else callbacks.current.onBackdropTap()
      return
    }
    const dx = e.clientX - g.startX
    const dy = e.clientY - g.startY
    if (view.current.s === 1 && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) {
      callbacks.current.onSwipe(dx < 0 ? 1 : -1)
    }
  }

  return {
    zoomed,
    dragging,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    toggleZoom: () => zoomTo(view.current.s > 1 ? 1 : CLICK_SCALE),
    zoomBy: (factor: number) => zoomTo(view.current.s * factor),
    reset: () => zoomTo(1),
    panBy: (dx: number, dy: number) => {
      view.current = clamp(view.current.s, view.current.x + dx, view.current.y + dy)
      apply(true)
    },
  }
}
