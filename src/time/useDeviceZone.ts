import { useEffect, useState } from 'react'
import { deviceZone } from './zones'

/**
 * This device's time zone, kept current.
 *
 * A zone can change while the page is open: a laptop that wakes up in another country, or a phone that
 * crosses a border. The browser tells us nothing, so the zone is read again whenever the tab becomes
 * visible or the window gets focus.
 */
export function useDeviceZone(): string | null {
    const [zone, setZone] = useState<string | null>(() => deviceZone())

    useEffect(() => {
        const refresh = () => {
            setZone(deviceZone())
        }

        const onVisibility = () => {
            if (document.visibilityState === 'visible') {
                refresh()
            }
        }

        window.addEventListener('focus', refresh)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
            window.removeEventListener('focus', refresh)
            document.removeEventListener('visibilitychange', onVisibility)
        }
    }, [])

    return zone
}
