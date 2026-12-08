import { useCallback, useEffect, useState, type KeyboardEvent, type RefObject } from 'react'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])'

/** Scroll lock without layout shift, inert background, focus into the dialog, focus restored on close. */
export function useModalBehavior(dialogRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null

    const body = document.body
    const { overflow, paddingRight } = body.style
    const scrollbar = window.innerWidth - document.documentElement.clientWidth
    body.style.overflow = 'hidden'
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`

    // Everything behind the dialog becomes unreachable for keyboard and screen readers
    const appRoot = document.getElementById('root')
    appRoot?.setAttribute('inert', '')

    dialogRef.current?.focus({ preventScroll: true })

    return () => {
      body.style.overflow = overflow
      body.style.paddingRight = paddingRight
      appRoot?.removeAttribute('inert')
      previous?.focus({ preventScroll: true })
    }
  }, [dialogRef])

  const trapTab = useCallback(
    (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !dialogRef.current) return
      const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (n) => n.getClientRects().length > 0,
      )
      if (nodes.length === 0) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const active = document.activeElement
      if (e.shiftKey && (active === first || active === dialogRef.current)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    },
    [dialogRef],
  )

  return { trapTab }
}

type FullscreenDocument = Document & {
  webkitFullscreenEnabled?: boolean
  webkitFullscreenElement?: Element | null
  webkitExitFullscreen?: () => Promise<void> | void
}
type FullscreenTarget = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

const fsDoc = () => document as FullscreenDocument
const fsElement = () => fsDoc().fullscreenElement ?? fsDoc().webkitFullscreenElement ?? null

async function exitFullscreen() {
  const d = fsDoc()
  await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.())
}

/** Full screen for one element. `supported` is false on iPhone Safari, where the button should be hidden. */
export function useFullscreen(targetRef: RefObject<HTMLElement | null>) {
  const supported = Boolean(fsDoc().fullscreenEnabled || fsDoc().webkitFullscreenEnabled)
  const [active, setActive] = useState(false)

  useEffect(() => {
    const sync = () => setActive(fsElement() !== null && fsElement() === targetRef.current)
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
      // Closing the gallery must never leave the browser stuck in full screen
      if (fsElement()) void exitFullscreen()
    }
  }, [targetRef])

  const toggle = useCallback(async () => {
    const target = targetRef.current as FullscreenTarget | null
    if (!target) return
    try {
      if (fsElement()) await exitFullscreen()
      else await (target.requestFullscreen?.() ?? target.webkitRequestFullscreen?.())
    } catch {
      /* the browser refused (embedded frame, permissions policy): leave the gallery as it is */
    }
  }, [targetRef])

  return { supported, active, toggle }
}
