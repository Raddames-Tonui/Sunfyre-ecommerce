import { useSyncExternalStore } from 'react'
import { deviceLocale, deviceZone, isValidLocale, isValidZone } from './zones'

/**
 * The one place the storefront's display time zone, clock format and locale live.
 *
 * It is a small external store and not React context on purpose: the formatters in format.ts are plain
 * functions that are also called outside components (toasts, exports, validation messages). They read
 * the current setting from here, and useTimeConfig() re-renders a component when it changes.
 *
 * Which zone is shown is decided in auth/userZone.ts and pushed here by SessionEffects:
 *
 *   the person's own zone (they chose one)
 *   else this device's zone (customers are shown their own time, not the company's)
 *   else the company zone
 *   else UTC
 *
 * Before anyone signs in the store already holds the device zone, so even a visitor sees local times.
 */
export interface TimeConfig {
    /** IANA zone every timestamp is shown in. */
    zone: string
    /** true = 12 hour clock, false = 24 hour clock, null = whatever the locale uses. */
    hour12: boolean | null
    /** BCP 47 tag used for number and date layout, for example "en-GB". */
    locale: string
}

let config: TimeConfig = {
    zone: deviceZone() ?? 'UTC',
    hour12: null,
    locale: deviceLocale(),
}

const listeners = new Set<() => void>()

export function getTimeConfig(): TimeConfig {
    return config
}

/** Changes any of the three settings. Invalid values are ignored, and no listener runs when nothing changed. */
export function setTimeConfig(next: Partial<TimeConfig>): void {
    const merged: TimeConfig = { ...config, ...next }

    if (!isValidZone(merged.zone)) {
        merged.zone = config.zone
    }
    if (!isValidLocale(merged.locale)) {
        merged.locale = config.locale
    }

    const unchanged =
        merged.zone === config.zone &&
        merged.hour12 === config.hour12 &&
        merged.locale === config.locale
    if (unchanged) {
        return
    }

    config = merged
    listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

/** Re-renders the component whenever the zone, clock format or locale changes. */
export function useTimeConfig(): TimeConfig {
    return useSyncExternalStore(subscribe, getTimeConfig)
}

/* ---------- the server's clock ---------- */

/**
 * Server clock minus device clock, in milliseconds. A device with a wrong clock would otherwise show
 * "5 minutes ago" for something that just happened. The session store measures it from `server_time`
 * every time the context loads.
 */
let clockSkewMs = 0

export function setClockSkew(ms: number): void {
    clockSkewMs = Number.isFinite(ms) ? ms : 0
}

/** The current instant as the server sees it, in epoch milliseconds. */
export function nowMs(): number {
    return Date.now() + clockSkewMs
}
