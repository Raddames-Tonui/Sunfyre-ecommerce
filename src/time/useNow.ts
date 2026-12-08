import { useEffect, useState } from 'react'
import { nowMs } from './timeStore'

/** A Date that updates every `intervalMs` (default one second), on the SERVER's clock. Used by live clocks. */
export function useNow(intervalMs = 1_000): Date {
    const [now, setNow] = useState(() => new Date(nowMs()))

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date(nowMs())), intervalMs)
        return () => window.clearInterval(timer)
    }, [intervalMs])

    return now
}
