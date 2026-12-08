import { useEffect } from 'react'
import { profileApi } from '@/api/profile'
import { useDeviceZone } from '@/time/useDeviceZone'
import { getSessionState, patchUser, reload } from './sessionStore'
import { useSession } from './useSession'
import { zoneToSendAutomatically } from './userZone'

/**
 * Zones that have already been sent (or are being sent) for this page load. A failed send stays here, so a
 * flaky network cannot turn into a request on every render. It is emptied as soon as nothing is left to
 * send, which is also what lets "follow my device" send again after the person resets their zone.
 */
const attempted = new Set<string>()

/**
 * Tells the server which zone this device is in, as an AUTOMATIC zone, so that emails and receipts agree
 * with the times the shopper sees on screen.
 *
 * The server never lets automatic detection overwrite a zone the person chose on purpose, and refuses
 * it from a staff surface. zoneToSendAutomatically() already checks both, so a request is only sent when
 * the server will take it. If the server still says no (the answer has changed: false), the live context
 * is loaded and the screen then shows what the server holds.
 */
export function useAutoZoneSync(): void {
    const { context } = useSession()
    const device = useDeviceZone()

    const user = context?.user ?? null
    const userId = user?.user_id ?? null

    const zone = zoneToSendAutomatically({
        user,
        surfaceType: context?.app.surface_type ?? 'CUSTOMER',
        deviceZone: device,
        gated: context?.gate != null,
    })

    useEffect(() => {
        if (zone === null || userId === null) {
            attempted.clear()
            return
        }

        const key = `${userId}|${zone}`
        if (attempted.has(key)) {
            return
        }
        attempted.add(key)

        void sendAutomaticZone(userId, zone)
    }, [zone, userId])
}

/**
 * Sends one automatic zone and reconciles the screen with the answer.
 *
 * It never throws. A failure is not worth interrupting a shopper for, and the next page load tries again.
 * It is exported so the behaviour can be tested without rendering a component.
 */
export async function sendAutomaticZone(userId: number, zone: string): Promise<void> {
    try {
        const answer = await profileApi.setTimeZone(zone, 'AUTO')

        // Somebody else may have signed in while the request was on its way.
        if (getSessionState().context?.user.user_id !== userId) {
            return
        }

        if (answer.changed === false) {
            // The server holds a zone the person chose, which this tab did not know about yet.
            await reload()
            return
        }

        patchUser({ timezone: zone, timezone_source: 'AUTO', effective_time_zone: zone })
    } catch {
        // Not fatal and not worth a message: the next page load tries again.
    }
}
