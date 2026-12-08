import { useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { setClockSkew, setTimeConfig } from '@/time/timeStore'
import { deviceLocale } from '@/time/zones'
import { useDeviceZone } from '@/time/useDeviceZone'
import { resolveDisplayZone, resolveHour12, resolveLocale } from '../userZone'
import { useAutoZoneSync } from '../useAutoZoneSync'
import { useSession } from '../useSession'

/**
 * Renders nothing. Keeps the display side of the storefront in step with whoever is signed in.
 *
 * 1. The server's clock: measured from server_time every time the context loads, so "5 minutes ago" is
 *    right even on a device with a wrong clock.
 *
 * 2. Time zone, clock format and locale: pushed into the time store, so every formatter and clock changes
 *    at once. The zone follows the rule in auth/userZone.ts (own choice, else this device, else company).
 *
 * 3. Automatic zone: the device zone is sent to the server when it should be (see useAutoZoneSync).
 *
 * 4. Nothing fetched for one person may be shown to the next. The query cache lives for the whole page,
 *    so it is emptied when someone signs out or a different person takes over.
 */
export function SessionEffects() {
    const { context, login, clockSkewMs } = useSession()
    const device = useDeviceZone()
    const queryClient = useQueryClient()
    const lastUserId = useRef<number | null | undefined>(undefined)

    const user = context?.user ?? null
    const companyZone = context?.app.company_time_zone ?? user?.company_time_zone ?? login?.company_time_zone ?? null

    // 1. the server's clock
    useEffect(() => {
        setClockSkew(clockSkewMs)
    }, [clockSkewMs])

    // 2. zone, clock format, locale
    const zone = resolveDisplayZone({ user, companyZone, deviceZone: device })
    const hour12 = resolveHour12(user)
    const locale = resolveLocale(user, deviceLocale())

    useEffect(() => {
        setTimeConfig({ zone, hour12, locale })
    }, [zone, hour12, locale])

    // 3. tell the server about this device's zone
    useAutoZoneSync()

    // 4. empty the query cache when the person changes. Signing in to an empty page (undefined or null to a
    // user) leaves it alone.
    const userId = user?.user_id ?? null
    useEffect(() => {
        const before = lastUserId.current
        lastUserId.current = userId

        const someoneWasSignedIn = before !== undefined && before !== null
        if (someoneWasSignedIn && before !== userId) {
            queryClient.clear()
        }
    }, [userId, queryClient])

    return null
}
