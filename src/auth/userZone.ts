/**
 * Which time zone a shopper sees, and when the storefront tells the server about it.
 *
 * THE RULE FOR CLIENT SYSTEMS: a customer is shown THEIR time, not the company's.
 *
 *   1. the zone the person chose on purpose          (source USER)
 *   2. else the zone of the device they are using    (detected, source AUTO)
 *   3. else a zone the server saved earlier          (a device that cannot tell its zone)
 *   4. else the company zone
 *   5. else UTC
 *
 * Staff systems (sunfyre-web) do the opposite: they default to the company zone and use the staff
 * member's own zone only when it is set. The backend serves both, so on the storefront the device zone is
 * also sent to the server (source AUTO) so emails and receipts agree with what the shopper saw.
 *
 * These are pure functions of their inputs, so they are easy to read and to test.
 */
import { isSendableZone, isValidZone } from '@/time/zones'
import type { ApiUser } from './types'

export interface ZoneInputs {
    /** The signed-in person, or null for a visitor. */
    user: ApiUser | null
    /** The company's zone from the app settings, or null. */
    companyZone: string | null
    /** This device's zone, or null when the browser does not say. */
    deviceZone: string | null
}

export type ZoneSource = 'own' | 'device' | 'saved' | 'company' | 'utc'

/**
 * True when the person picked their zone on purpose. A zone with no recorded source counts as chosen,
 * so an older server answer can never be overwritten by detection.
 */
export function hasChosenZone(user: ApiUser | null): boolean {
    if (!user || !isValidZone(user.timezone)) {
        return false
    }
    return user.timezone_source !== 'AUTO'
}

/** Which of the five rules decides the zone. The profile page uses it to explain what is in effect. */
export function zoneSource(inputs: ZoneInputs): ZoneSource {
    if (hasChosenZone(inputs.user)) {
        return 'own'
    }
    if (isValidZone(inputs.deviceZone)) {
        return 'device'
    }
    if (isValidZone(inputs.user?.timezone)) {
        return 'saved'
    }
    if (isValidZone(inputs.companyZone)) {
        return 'company'
    }
    return 'utc'
}

/** The zone every timestamp is shown in. */
export function resolveDisplayZone(inputs: ZoneInputs): string {
    switch (zoneSource(inputs)) {
        case 'own':
            return inputs.user!.timezone as string
        case 'device':
            return inputs.deviceZone as string
        case 'saved':
            return inputs.user!.timezone as string
        case 'company':
            return inputs.companyZone as string
        default:
            return 'UTC'
    }
}

/** 12 hour, 24 hour, or null to follow the locale. */
export function resolveHour12(user: ApiUser | null): boolean | null {
    if (user?.time_format === '12H') {
        return true
    }
    if (user?.time_format === '24H') {
        return false
    }
    return null
}

/** The locale tag for number and date layout: the saved one, else the device's. */
export function resolveLocale(user: ApiUser | null, fallback: string): string {
    return user?.locale || fallback
}

export interface AutoZoneInputs {
    user: ApiUser | null
    /** app.surface_type from the context. */
    surfaceType: 'STAFF' | 'CUSTOMER'
    deviceZone: string | null
    /** True while the session is gated: a gated session may not call anything but its gate. */
    gated: boolean
}

/**
 * The zone to send to the server as an automatic zone, or null when nothing should be sent.
 *
 * Nothing is sent when: nobody is signed in, the session is gated, this is not a customer surface (the
 * server refuses AUTO from staff), the device zone is unknown or not a region id, the person chose a zone
 * on purpose, or the server already has this zone.
 */
export function zoneToSendAutomatically(inputs: AutoZoneInputs): string | null {
    if (!inputs.user || inputs.gated) {
        return null
    }
    if (inputs.surfaceType !== 'CUSTOMER') {
        return null
    }
    if (!isSendableZone(inputs.deviceZone)) {
        return null
    }
    if (hasChosenZone(inputs.user)) {
        return null
    }
    if (inputs.user.timezone === inputs.deviceZone) {
        return null
    }
    return inputs.deviceZone
}
