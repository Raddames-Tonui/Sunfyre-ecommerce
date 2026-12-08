/**
 * Time zone helpers that need no app state.
 *
 * Everything here is plain Intl: no libraries, and the browser's own zone tables are the source
 * of truth. The same shapes are used by sunfyre-web, so the two front ends behave the same way.
 */

/** True when the browser knows this IANA zone id. */
export function isValidZone(zone: string | null | undefined): zone is string {
    if (!zone) {
        return false
    }
    try {
        new Intl.DateTimeFormat('en', { timeZone: zone })
        return true
    } catch {
        return false
    }
}

/** True when the browser knows this locale tag, for example "en-GB". */
export function isValidLocale(locale: string | null | undefined): locale is string {
    if (!locale) {
        return false
    }
    try {
        return Intl.DateTimeFormat.supportedLocalesOf([locale]).length > 0
    } catch {
        return false
    }
}

/**
 * The zone this device is set to, or null when the browser does not say.
 * Null (not "UTC") on purpose: a device that does not know its zone must never be treated as UTC.
 */
export function deviceZone(): string | null {
    try {
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
        return isValidZone(zone) ? zone : null
    } catch {
        return null
    }
}

/** The language and region this device prefers, for example "en-GB". Falls back to "en-GB". */
export function deviceLocale(): string {
    try {
        const tag = typeof navigator !== 'undefined' ? navigator.language : ''
        return isValidLocale(tag) ? tag : 'en-GB'
    } catch {
        return 'en-GB'
    }
}

/**
 * The backend only accepts region ids ("Africa/Nairobi"). It refuses bare offsets, "Etc/..." and
 * "SystemV/..." ids, and a zone with no region such as "UTC". A device in one of those zones still
 * DISPLAYS in it, it just is not sent to the server as an automatic zone.
 */
export function isSendableZone(zone: string | null | undefined): zone is string {
    if (!isValidZone(zone)) {
        return false
    }
    return zone.includes('/') && !zone.startsWith('Etc/') && !zone.startsWith('SystemV/')
}

/** Every zone the person can choose from, as region ids only. */
export function selectableZones(): string[] {
    let all: string[] = []
    try {
        all = (Intl as unknown as { supportedValuesOf: (key: string) => string[] }).supportedValuesOf('timeZone')
    } catch {
        // very old browser: fall through to the short list below
    }
    if (all.length === 0) {
        all = [
            'Africa/Nairobi', 'Africa/Lagos', 'Africa/Johannesburg',
            'Europe/London', 'Europe/Paris', 'Europe/Berlin',
            'America/New_York', 'America/Chicago', 'America/Los_Angeles',
            'Asia/Dubai', 'Asia/Kolkata', 'Asia/Tokyo', 'Australia/Sydney',
        ]
    }
    return all.filter(isSendableZone)
}

/* ---------- wall clock maths ---------- */

export interface WallParts {
    year: number
    month: number
    day: number
    hour: number
    minute: number
    second: number
}

/** The wall clock of an instant in a zone, as numbers. */
export function wallParts(instant: Date, zone: string): WallParts {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone,
        hourCycle: 'h23',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).formatToParts(instant)

    const read = (type: string): number => {
        const part = parts.find((p) => p.type === type)
        return Number(part?.value ?? 0)
    }

    return {
        year: read('year'),
        month: read('month'),
        day: read('day'),
        hour: read('hour') % 24,
        minute: read('minute'),
        second: read('second'),
    }
}

/** Offset of a zone from UTC at an instant, in minutes (Nairobi is 180, New York in winter is -300). */
export function offsetMinutes(instant: Date, zone: string): number {
    const wall = wallParts(instant, zone)
    const wallAsUtc = Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second)
    const wholeSeconds = Math.floor(instant.getTime() / 1000) * 1000
    return Math.round((wallAsUtc - wholeSeconds) / 60_000)
}

/** "UTC+03:00", "UTC-04:00", "UTC+05:30" or just "UTC". */
export function offsetLabel(zone: string, instant: Date = new Date()): string {
    const minutes = offsetMinutes(instant, zone)
    if (minutes === 0) {
        return 'UTC'
    }
    const sign = minutes > 0 ? '+' : '-'
    const absolute = Math.abs(minutes)
    const hours = String(Math.floor(absolute / 60)).padStart(2, '0')
    const rest = String(absolute % 60).padStart(2, '0')
    return `UTC${sign}${hours}:${rest}`
}

/** "East Africa Time", "Greenwich Mean Time", taken from the browser's own tables. */
export function zoneLongName(zone: string, instant: Date = new Date()): string {
    try {
        const parts = new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'long' }).formatToParts(instant)
        return parts.find((p) => p.type === 'timeZoneName')?.value ?? zone
    } catch {
        return zone
    }
}

/** True when the zone is on daylight saving time at that instant. */
export function isDst(zone: string, instant: Date = new Date()): boolean {
    const year = instant.getUTCFullYear()
    const january = offsetMinutes(new Date(Date.UTC(year, 0, 1)), zone)
    const july = offsetMinutes(new Date(Date.UTC(year, 6, 1)), zone)
    if (january === july) {
        return false
    }
    return offsetMinutes(instant, zone) === Math.max(january, july)
}
