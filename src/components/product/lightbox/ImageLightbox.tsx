import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import type { LightboxItem } from './items'
import { useFullscreen, useModalBehavior } from './useDialog'
import { useZoomPan } from './useZoomPan'
import {
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconExpand,
  IconGrid,
  IconPlay,
  IconShrink,
  IconVolumeOff,
  IconVolumeOn,
  IconZoomIn,
  IconZoomOut,
} from './icons'
import './ImageLightbox.css'

const THUMBS_KEY = 'sf-lightbox-thumbs'
const PAN_STEP = 80
const KEY_ZOOM = 1.4

const readThumbsPreference = (): boolean => {
  try {
    return sessionStorage.getItem(THUMBS_KEY) !== 'hidden'
  } catch {
    return true
  }
}
const writeThumbsPreference = (shown: boolean) => {
  try {
    sessionStorage.setItem(THUMBS_KEY, shown ? 'shown' : 'hidden')
  } catch {
    /* storage unavailable */
  }
}

interface ImageLightboxProps {
  items: LightboxItem[]
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
  title?: string
}

export function ImageLightbox(props: ImageLightboxProps) {
  if (props.items.length === 0) return null
  return <LightboxDialog {...props} />
}

interface ToolButtonProps {
  label: string
  onClick: () => void
  children: ReactNode
  active?: boolean
  disabled?: boolean
}

function ToolButton({ label, onClick, children, active, disabled }: ToolButtonProps) {
  return (
      <button
          type="button"
          className="lb__tool"
          title={label}
          aria-label={label}
          data-active={active}
          disabled={disabled}
          onClick={onClick}
      >
        {children}
      </button>
  )
}

function LightboxDialog({ items, index, onIndexChange, onClose, title }: ImageLightboxProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const mediaRef = useRef<HTMLElement | null>(null)
  const thumbsRef = useRef<HTMLUListElement>(null)
  const setMedia = useCallback((el: HTMLElement | null) => {
    mediaRef.current = el
  }, [])

  const count = items.length
  const current = Math.min(Math.max(index, 0), count - 1)
  const item = items[current]
  const multiple = count > 1
  const isVideo = item.type === 'video'
  const hasVideo = items.some((i) => i.type === 'video')

  const [showThumbs, setShowThumbs] = useState(readThumbsPreference)
  const [muted, setMuted] = useState(true) // autoplay is only allowed while muted
  const [direction, setDirection] = useState<1 | -1>(1)
  const [loadedSrc, setLoadedSrc] = useState<ReadonlySet<string>>(() => new Set())
  const [failedSrc, setFailedSrc] = useState<ReadonlySet<string>>(() => new Set())

  const markLoaded = useCallback(
      (src: string) => setLoadedSrc((s) => (s.has(src) ? s : new Set(s).add(src))),
      [],
  )
  const markFailed = useCallback(
      (src: string) => setFailedSrc((s) => (s.has(src) ? s : new Set(s).add(src))),
      [],
  )
  const failed = failedSrc.has(item.src)
  const loading = !failed && !loadedSrc.has(item.src)

  const go = useCallback(
      (delta: 1 | -1) => {
        if (count < 2) return
        setDirection(delta)
        onIndexChange((current + delta + count) % count)
      },
      [count, current, onIndexChange],
  )
  const goTo = (i: number) => {
    setDirection(i >= current ? 1 : -1)
    onIndexChange(i)
  }

  const { trapTab } = useModalBehavior(rootRef)
  const fullscreen = useFullscreen(rootRef)
  const zoom = useZoomPan({
    stageRef,
    mediaRef,
    enabled: !isVideo && !failed,
    resetKey: current,
    onSwipe: go,
    onBackdropTap: onClose,
  })

  // Keep the video element in step with the mute button
  useEffect(() => {
    const el = mediaRef.current
    if (el instanceof HTMLVideoElement) el.muted = muted
  }, [muted, current])

  // Warm the cache for the neighbouring images so next and previous feel instant
  useEffect(() => {
    if (count < 2) return
    for (const step of [-1, 1]) {
      const neighbour = items[(current + step + count) % count]
      if (neighbour.type === 'image') {
        const img = new Image()
        img.decoding = 'async'
        img.src = neighbour.src
      }
    }
  }, [items, current, count])

  // Keep the active thumbnail visible
  useEffect(() => {
    if (!showThumbs) return
    const active = thumbsRef.current?.querySelector<HTMLElement>('[aria-current="true"]')
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    active?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: smooth ? 'smooth' : 'auto' })
  }, [current, showThumbs])

  const toggleThumbs = () => {
    const next = !showThumbs
    setShowThumbs(next)
    writeThumbsPreference(next)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    trapTab(e)
    if (e.defaultPrevented) return
    const onVideo = e.target instanceof HTMLVideoElement // arrow keys seek inside a video
    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        onClose()
        break
      case 'ArrowLeft':
        if (onVideo) break
        e.preventDefault()
        if (zoom.zoomed) zoom.panBy(PAN_STEP, 0)
        else go(-1)
        break
      case 'ArrowRight':
        if (onVideo) break
        e.preventDefault()
        if (zoom.zoomed) zoom.panBy(-PAN_STEP, 0)
        else go(1)
        break
      case 'ArrowUp':
        if (zoom.zoomed) {
          e.preventDefault()
          zoom.panBy(0, PAN_STEP)
        }
        break
      case 'ArrowDown':
        if (zoom.zoomed) {
          e.preventDefault()
          zoom.panBy(0, -PAN_STEP)
        }
        break
      case 'Home':
        e.preventDefault()
        goTo(0)
        break
      case 'End':
        e.preventDefault()
        goTo(count - 1)
        break
      case '+':
      case '=':
        e.preventDefault()
        zoom.zoomBy(KEY_ZOOM)
        break
      case '-':
      case '_':
        e.preventDefault()
        zoom.zoomBy(1 / KEY_ZOOM)
        break
      case '0':
        e.preventDefault()
        zoom.reset()
        break
    }
  }

  return createPortal(
      <div
          ref={rootRef}
          className="lb"
          role="dialog"
          aria-modal="true"
          aria-label={title ? `${title}, image gallery` : 'Image gallery'}
          tabIndex={-1}
          onKeyDown={onKeyDown}
      >
        <header className="lb__bar">
          {/* Position is announced to screen readers only, nothing is shown at the top */}
          {multiple && (
              <p className="lb__sr" aria-live="polite">
                Image {current + 1} of {count}
              </p>
          )}

          <div className="lb__tools" role="toolbar" aria-label="Gallery tools">
            <ToolButton
                label={zoom.zoomed ? 'Zoom out' : 'Zoom in'}
                onClick={zoom.toggleZoom}
                disabled={isVideo || failed}
            >
              {zoom.zoomed ? <IconZoomOut /> : <IconZoomIn />}
            </ToolButton>

            {fullscreen.supported && (
                <ToolButton
                    label={fullscreen.active ? 'Exit full screen' : 'Full screen'}
                    onClick={fullscreen.toggle}
                    active={fullscreen.active}
                >
                  {fullscreen.active ? <IconShrink /> : <IconExpand />}
                </ToolButton>
            )}

            {multiple && (
                <ToolButton
                    label={showThumbs ? 'Hide thumbnails' : 'Show thumbnails'}
                    onClick={toggleThumbs}
                    active={showThumbs}
                >
                  <IconGrid />
                </ToolButton>
            )}

            {hasVideo && (
                <ToolButton
                    label={muted ? 'Unmute video' : 'Mute video'}
                    onClick={() => setMuted((m) => !m)}
                    disabled={!isVideo}
                >
                  {muted ? <IconVolumeOff /> : <IconVolumeOn />}
                </ToolButton>
            )}

            <ToolButton label="Close gallery" onClick={onClose}>
              <IconClose />
            </ToolButton>
          </div>
        </header>

        <div className="lb__main">
          <div
              ref={stageRef}
              className="lb__stage"
              data-kind={item.type}
              data-zoomed={zoom.zoomed || undefined}
              data-dragging={zoom.dragging || undefined}
              {...zoom.handlers}
          >
            <div
                key={current}
                className="lb__slide"
                style={{ '--lb-from': `${direction * 28}px` } as CSSProperties}
            >
              {failed ? (
                  <p className="lb__error">
                    This image could not be loaded. Check your connection, or choose another image.
                  </p>
              ) : isVideo ? (
                  <video
                      ref={setMedia}
                      className="lb__media"
                      src={item.src}
                      poster={item.poster}
                      aria-label={item.alt}
                      autoPlay
                      loop
                      muted={muted}
                      playsInline
                      controls
                      onLoadedData={() => markLoaded(item.src)}
                      onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
                      onError={() => markFailed(item.src)}
                  />
              ) : (
                  <img
                      ref={setMedia}
                      className="lb__media"
                      src={item.src}
                      alt={item.alt}
                      draggable={false}
                      decoding="async"
                      onLoad={() => markLoaded(item.src)}
                      onError={() => markFailed(item.src)}
                  />
              )}
            </div>
          </div>

          {multiple && (
              <>
                <button
                    type="button"
                    className="lb__nav lb__nav--prev"
                    aria-label="Previous image"
                    onClick={() => go(-1)}
                >
                  <IconChevronLeft />
                </button>
                <button
                    type="button"
                    className="lb__nav lb__nav--next"
                    aria-label="Next image"
                    onClick={() => go(1)}
                >
                  <IconChevronRight />
                </button>
              </>
          )}

          {loading && <span className="lb__spinner" role="status" aria-label="Loading" />}
        </div>

        {multiple && (
            <div className="lb__thumbs" data-open={showThumbs}>
              <div className="lb__thumbs-clip" inert={!showThumbs}>
                <div className="lb__thumbs-scroll">
                  <ul ref={thumbsRef} className="lb__thumbs-list" aria-label="Gallery thumbnails">
                    {items.map((it, i) => {
                      const preview = it.type === 'video' ? it.poster : it.src
                      return (
                          <li key={`${it.src}-${i}`}>
                            <button
                                type="button"
                                className="lb__thumb"
                                aria-label={`Show ${it.type} ${i + 1} of ${count}`}
                                aria-current={i === current}
                                onClick={() => goTo(i)}
                            >
                              {preview && (
                                  <img src={preview} alt="" loading="lazy" decoding="async" draggable={false} />
                              )}
                              {it.type === 'video' && (
                                  <span className="lb__thumb-play">
                            <IconPlay />
                          </span>
                              )}
                            </button>
                          </li>
                      )
                    })}
                  </ul>
                </div>
              </div>
            </div>
        )}
      </div>,
      document.body,
  )
}