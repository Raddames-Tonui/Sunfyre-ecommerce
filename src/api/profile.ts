import { call } from '@/lib/http'
import type { TimeZoneSource } from '@/auth/types'

/** What PUT /platform/me/timezone answers. Every field is optional: the client never relies on one. */
export interface TimeZoneAnswer {
    /** false when an automatic zone was NOT saved because the person already chose a zone on purpose. */
    changed?: boolean
    time_zone?: string | null
    timezone_source?: TimeZoneSource | null
    effective_time_zone?: string
}

export const profileApi = {
    /**
     * Saves a zone.
     *   source "AUTO"  detected from this device. Only a customer surface may send it, and it never
     *                  overwrites a zone the person chose on purpose (the answer then has changed: false).
     *   source "USER"  chosen on purpose. Always saved.
     */
    async setTimeZone(zone: string, source: TimeZoneSource): Promise<TimeZoneAnswer> {
        const response = await call<TimeZoneAnswer>({
            method: 'PUT',
            url: '/platform/me/timezone',
            data: { time_zone: zone, source },
        })
        return response.data ?? {}
    },

    /** Forgets the saved zone, so the device is followed automatically again. */
    async resetTimeZone(): Promise<void> {
        await call({ method: 'PUT', url: '/platform/me/timezone', data: { reset: true } })
    },

    /** Saves display preferences such as { time_format: "24H" }. A value of null clears it. */
    async setPreferences(patch: Record<string, string | null>): Promise<void> {
        await call({ method: 'PATCH', url: '/platform/me/preferences', data: patch })
    },
}
