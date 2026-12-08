/**
 * Date and time formatting, in the shopper's own time zone.
 *
 * Everything is Intl based and reads the zone, clock format and locale from time/timeStore, never
 * straight from the browser, so one setting changes every screen at once.
 *
 *   Instants   "2026-10-25T17:54:00Z"  (a moment in time)  -> shifted into the shopper's zone
 *   Dates      "2026-10-25"            (a calendar day)    -> never shifted, same text everywhere
 *
 * Examples (zone Africa/Nairobi, locale en-GB, 24 hour):
 *   fDate("2026-10-25T21:30:00Z")        "26/10/2026"          already tomorrow in Nairobi
 *   fDate("2026-10-25")                  "25/10/2026"          a calendar day: untouched
 *   fDateTime("2026-10-25T17:54:00Z")    "25/10/2026, 20:54"
 *   fTime("2026-10-25T17:54:00Z")        "20:54"
 *   formatDate("2026-10-25T17:54:00Z")   "25 October 2026"
 */
import { getTimeConfig, nowMs, useTimeConfig } from './timeStore'
import { offsetMinutes, wallParts } from './zones'

export type DateInput = string | number | Date | null | undefined

/** Shown when a value is missing or not a date. */
const EMPTY = '-'

const CALENDAR_DAY = /^\d{4}-\d{2}-\d{2}$/

interface ParsedDate {
    date: Date
    /** True for "2026-10-25": a day with no time of day. */
    calendarDay: boolean
}

function parse(value: DateInput): ParsedDate | null {
    if (value === null || value === undefined || value === '') {
        return null
    }

    if (typeof value === 'string' && CALENDAR_DAY.test(value)) {
        // Midnight UTC, formatted in UTC below, so no zone can move it to another day.
        const date = new Date(`${value}T00:00:00Z`)
        return Number.isNaN(date.getTime()) ? null : { date, calendarDay: true }
    }

    const date = value instanceof Date ? value : new Date(value)
    return Number.isNaN(date.getTime()) ? null : { date, calendarDay: false }
}

/* ---------- cached Intl formatters ---------- */

const formatterCache = new Map<string, Intl.DateTimeFormat>()

function formatterFor(zone: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const { locale, hour12 } = getTimeConfig()
    const key = JSON.stringify([locale, zone, hour12, options])

    let formatter = formatterCache.get(key)
    if (!formatter) {
        const withZone: Intl.DateTimeFormatOptions = { ...options, timeZone: zone }
        const showsTime = withZone.hour !== undefined
        if (showsTime && hour12 !== null) {
            withZone.hour12 = hour12
        }
        formatter = new Intl.DateTimeFormat(locale, withZone)
        formatterCache.set(key, formatter)
    }
    return formatter
}

const TIME_OPTION_KEYS: (keyof Intl.DateTimeFormatOptions)[] = ['hour', 'minute', 'second', 'timeZoneName']

function format(value: DateInput, options: Intl.DateTimeFormatOptions, zone?: string): string {
    const parsed = parse(value)
    if (!parsed) {
        return EMPTY
    }

    if (parsed.calendarDay) {
        // A day has no time of day, so drop any time parts and never apply a zone.
        const dateOnly = { ...options }
        TIME_OPTION_KEYS.forEach((key) => {
            delete dateOnly[key]
        })
        return formatterFor('UTC', dateOnly).format(parsed.date)
    }

    return formatterFor(zone ?? getTimeConfig().zone, options).format(parsed.date)
}

/* ---------- display formatters ---------- */

const NUMERIC_DATE = { day: '2-digit', month: '2-digit', year: 'numeric' } as const

/** "25/10/2026" (the order follows the locale). */
export function fDate(value: DateInput, zone?: string): string {
    return format(value, NUMERIC_DATE, zone)
}

/** "25/10/2026, 20:54". */
export function fDateTime(value: DateInput, zone?: string): string {
    return format(value, { ...NUMERIC_DATE, hour: '2-digit', minute: '2-digit' }, zone)
}

/** "20:54". A calendar day has no time of day, so it answers "-". */
export function fTime(value: DateInput, zone?: string): string {
    const parsed = parse(value)
    if (!parsed || parsed.calendarDay) {
        return EMPTY
    }
    return format(value, { hour: '2-digit', minute: '2-digit' }, zone)
}

/** "20:54:09". */
export function fTimeSec(value: DateInput, zone?: string): string {
    const parsed = parse(value)
    if (!parsed || parsed.calendarDay) {
        return EMPTY
    }
    return format(value, { hour: '2-digit', minute: '2-digit', second: '2-digit' }, zone)
}

/** "Oct 25, 2026". */
export function fDateShort(value: DateInput, zone?: string): string {
    return format(value, { month: 'short', day: 'numeric', year: 'numeric' }, zone)
}

/** "Sunday, 25 October 2026". */
export function fDateLong(value: DateInput, zone?: string): string {
    return format(value, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, zone)
}

/** "25 October 2026". This is what order and reward dates use. */
export function formatDate(value: DateInput, zone?: string): string {
    return format(value, { day: 'numeric', month: 'long', year: 'numeric' }, zone)
}

/** "October 2026". */
export function fMonthYear(value: DateInput, zone?: string): string {
    return format(value, { month: 'long', year: 'numeric' }, zone)
}

/** "Sunday". */
export function fWeekday(value: DateInput, zone?: string): string {
    return format(value, { weekday: 'long' }, zone)
}

/** YYYY-MM-DD in the shopper's zone, for <input type="date"> values and date filters. */
export function fDateISO(value: DateInput, zone?: string): string {
    const parsed = parse(value)
    if (!parsed) {
        return ''
    }
    if (parsed.calendarDay) {
        return String(value)
    }

    const activeZone = zone ?? getTimeConfig().zone
    const key = `iso|${activeZone}`
    let formatter = formatterCache.get(key)
    if (!formatter) {
        // The en-CA layout is year-month-day, which is exactly the ISO order.
        formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: activeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        })
        formatterCache.set(key, formatter)
    }
    return formatter.format(parsed.date)
}

/** "just now", "5 minutes ago", "yesterday", "2 days ago", then a date after 30 days. */
export function fRelative(value: DateInput): string {
    const parsed = parse(value)
    if (!parsed) {
        return EMPTY
    }
    if (parsed.calendarDay) {
        return fDate(value)
    }

    // The server's clock, so a device with a wrong clock does not show "5 minutes ago" for a moment ago.
    const seconds = Math.floor((nowMs() - parsed.date.getTime()) / 1000)
    if (seconds < 0) {
        return fDateTime(value)
    }

    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (seconds < 60) {
        return 'just now'
    }
    if (minutes < 60) {
        return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
    }
    if (hours < 24) {
        return `${hours} hour${hours === 1 ? '' : 's'} ago`
    }
    if (days < 2) {
        return 'yesterday'
    }
    if (days < 30) {
        return `${days} days ago`
    }
    return fDate(value)
}

/** Hook form: a component that calls it re-renders when the shopper changes zone or clock format. */
export function useFormatters() {
    useTimeConfig()
    return {
        fDate,
        fDateTime,
        fTime,
        fTimeSec,
        fDateShort,
        fDateLong,
        formatDate,
        fMonthYear,
        fWeekday,
        fDateISO,
        fRelative,
    }
}

/* ---------- <input type="datetime-local"> in a chosen zone ---------- */

function pad(value: number): string {
    return String(value).padStart(2, '0')
}

/**
 * "2026-10-25T20:54" for an instant, as the wall clock of `zone` (default: the shopper's zone).
 * For example a collection slot stored as an instant, shown in an editable field.
 */
export function toDatetimeLocalValue(value: DateInput, zone: string = getTimeConfig().zone): string {
    const parsed = parse(value)
    if (!parsed || parsed.calendarDay) {
        return ''
    }

    const wall = wallParts(parsed.date, zone)
    return `${wall.year}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}`
}

/**
 * The reverse: a wall clock typed in `zone` becomes the exact instant, as an ISO string ending in Z.
 *
 * The zone's offset is tried on both sides of the typed time so the answer is right across daylight
 * saving: a time that happens twice (clocks go back) resolves to the first one, and a time that does not
 * exist (clocks go forward) resolves forward, for example 02:30 on the day New York skips 02:00 to
 * 03:00 becomes 03:30.
 */
export function fromDatetimeLocalValue(local: string, zone: string = getTimeConfig().zone): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(local)
    if (!match) {
        return ''
    }

    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const hour = Number(match[4])
    const minute = Number(match[5])
    const second = Number(match[6] ?? '0')

    const wallAsUtc = Date.UTC(year, month - 1, day, hour, minute, second)
    const HALF_DAY_MS = 12 * 3_600_000

    const offsetBefore = offsetMinutes(new Date(wallAsUtc - HALF_DAY_MS), zone)
    const offsetAfter = offsetMinutes(new Date(wallAsUtc + HALF_DAY_MS), zone)

    const candidateBefore = wallAsUtc - offsetBefore * 60_000
    const candidateAfter = wallAsUtc - offsetAfter * 60_000

    const beforeFits = offsetMinutes(new Date(candidateBefore), zone) === offsetBefore
    const afterFits = offsetMinutes(new Date(candidateAfter), zone) === offsetAfter

    let chosen = candidateBefore
    if (beforeFits && afterFits) {
        chosen = Math.min(candidateBefore, candidateAfter)
    } else if (afterFits) {
        chosen = candidateAfter
    }

    const instant = new Date(chosen)
    return Number.isNaN(instant.getTime()) ? '' : instant.toISOString()
}
