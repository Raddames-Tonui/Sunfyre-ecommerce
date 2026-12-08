import {
    Children,
    useCallback,
    useEffect,
    useRef,
    useState,
    type KeyboardEvent,
    type ReactNode,
} from 'react'
import './ProductCarousel.css'

interface ProductCarouselProps {
    /** Accessible name of the carousel, for example "You may also like" */
    label: string
    /** One child per slide, usually a ProductCard */
    children: ReactNode
}

/** Pixels of slack, so sub-pixel rounding never leaves an arrow in the wrong state */
const EDGE_TOLERANCE = 2

const ChevronLeft = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="m15 18-6-6 6-6" />
    </svg>
)

const ChevronRight = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <path d="m9 18 6-6-6-6" />
    </svg>
)

export function ProductCarousel({ label, children }: ProductCarouselProps) {
    const trackRef = useRef<HTMLDivElement>(null)
    const [canPrev, setCanPrev] = useState(false)
    const [canNext, setCanNext] = useState(false)
    const [overflowing, setOverflowing] = useState(false)
    const count = Children.count(children)

    /* Work out which arrows should be active, and whether any are needed at all */
    const update = useCallback(() => {
        const track = trackRef.current
        if (!track) return
        const maxScroll = track.scrollWidth - track.clientWidth
        setOverflowing(maxScroll > EDGE_TOLERANCE)
        setCanPrev(track.scrollLeft > EDGE_TOLERANCE)
        setCanNext(track.scrollLeft < maxScroll - EDGE_TOLERANCE)
    }, [])

    useEffect(() => {
        const track = trackRef.current
        if (!track) return
        update()
        track.addEventListener('scroll', update, { passive: true })
        const observer = new ResizeObserver(update)
        observer.observe(track)
        return () => {
            track.removeEventListener('scroll', update)
            observer.disconnect()
        }
    }, [update, count])

    /* Move by one "page": as many whole cards as are currently visible */
    const scrollByPage = (direction: 1 | -1) => {
        const track = trackRef.current
        const firstItem = track?.firstElementChild as HTMLElement | null
        if (!track || !firstItem) return
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0
        const step = firstItem.offsetWidth + gap
        const visible = Math.max(1, Math.floor((track.clientWidth + gap) / step))
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        track.scrollBy({
            left: direction * visible * step,
            behavior: reduceMotion ? 'auto' : 'smooth',
        })
    }

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault()
            scrollByPage(1)
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault()
            scrollByPage(-1)
        }
    }

    return (
        <div className="product-carousel" role="region" aria-roledescription="carousel" aria-label={label}>
            {overflowing && (
                <button
                    type="button"
                    className="product-carousel__arrow product-carousel__arrow--prev"
                    onClick={() => scrollByPage(-1)}
                    disabled={!canPrev}
                    aria-label="Previous products"
                >
                    <ChevronLeft />
                </button>
            )}

            <div ref={trackRef} className="product-carousel__track" onKeyDown={onKeyDown}>
                {Children.map(children, (child) => (
                    <div className="product-carousel__item">{child}</div>
                ))}
            </div>

            {overflowing && (
                <button
                    type="button"
                    className="product-carousel__arrow product-carousel__arrow--next"
                    onClick={() => scrollByPage(1)}
                    disabled={!canNext}
                    aria-label="Next products"
                >
                    <ChevronRight />
                </button>
            )}
        </div>
    )
}