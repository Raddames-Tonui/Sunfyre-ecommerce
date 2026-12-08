import { useCallback, useEffect, useRef, useState } from 'react'
import { sessionApi } from '@/api/session'
import { signOut } from '../authActions'
import {
    ACTIVITY_EVENTS,
    ACTIVITY_KEY,
    IDLE_TICK_MS,
    IDLE_WARNING_SECONDS,
    KEEPALIVE_CHECK_EVERY_MS,
    KEEPALIVE_WHEN_ACTIVE_WITHIN_MS,
    KEEPALIVE_WHEN_API_QUIET_MS,
    MIN_IDLE_LIMIT_MS,
} from '../constants'
import { getLastApiActivity, rememberLogoutReason } from '../authEvents'
import { endSession } from '../sessionStore'
import { useAuth } from '../useAuth'
import { IdleWarningModal } from './IdleWarningModal'

/* ---------- activity, shared by every tab of this browser ---------- */

function readActivity(): number {
    try {
        return Number(localStorage.getItem(ACTIVITY_KEY)) || Date.now()
    } catch {
        return Date.now()
    }
}

function writeActivity(time: number): void {
    try {
        localStorage.setItem(ACTIVITY_KEY, String(time))
    } catch {
        // storage blocked: this tab then only sees its own activity
    }
}

/**
 * Signs the shopper out after `idle_logout_minutes` without activity (app.idle_logout_minutes from
 * GET /platform/me/context, the same value the server enforces).
 *
 *  - Activity in ANY tab counts: the last activity time is shared through localStorage.
 *  - The last IDLE_WARNING_SECONDS show a warning with a countdown.
 *  - While the warning is up, moving the mouse does not dismiss it. Only "Stay signed in" does.
 *  - A shopper who is busy reading (so the page makes no API calls) must not lose the server session. While
 *    they are active and the API has been quiet, POST /auth/keepalive renews it. AuthMiddleware rotates the
 *    tokens before the handler runs, and the handler does no database work.
 */
export function IdleGuard() {
    const { isAuthenticated, app, logout } = useAuth()

    const idleLimitMs = Math.max(app.idle_logout_minutes * 60_000, MIN_IDLE_LIMIT_MS)
    const warningMs = IDLE_WARNING_SECONDS * 1_000

    const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
    const warningOpen = useRef(false)
    const lastWrite = useRef(0)
    const signingOut = useRef(false)

    const closeWarning = useCallback(() => {
        warningOpen.current = false
        setSecondsLeft(null)
    }, [])

    const signOutForIdle = useCallback(async () => {
        if (signingOut.current) {
            return
        }
        signingOut.current = true
        closeWarning()

        // AuthRuntime shows "you were signed out because you were inactive" once the session is gone.
        rememberLogoutReason('idle')
        try {
            await signOut()
        } catch {
            // The server cannot be reached. It enforces the same idle limit by itself, so signing out here
            // is safe.
            endSession('idle')
        }

        signingOut.current = false
    }, [closeWarning])

    const stay = useCallback(() => {
        writeActivity(Date.now())
        closeWarning()
    }, [closeWarning])

    const signOutNow = useCallback(() => {
        closeWarning()
        void logout()
    }, [closeWarning, logout])

    // Record activity, at most once a second.
    useEffect(() => {
        if (!isAuthenticated) {
            return
        }

        writeActivity(Date.now())

        const onActivity = () => {
            if (warningOpen.current) {
                return
            }
            const now = Date.now()
            if (now - lastWrite.current < 1_000) {
                return
            }
            lastWrite.current = now
            writeActivity(now)
        }

        const onVisible = () => {
            if (document.visibilityState === 'visible') {
                onActivity()
            }
        }

        ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }))
        document.addEventListener('visibilitychange', onVisible)
        return () => {
            ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity))
            document.removeEventListener('visibilitychange', onVisible)
        }
    }, [isAuthenticated])

    // Decide every second: fine, warn, or sign out.
    useEffect(() => {
        if (!isAuthenticated) {
            return
        }

        const timer = window.setInterval(() => {
            const idleFor = Date.now() - readActivity()

            if (idleFor >= idleLimitMs) {
                void signOutForIdle()
            } else if (idleFor >= idleLimitMs - warningMs) {
                warningOpen.current = true
                setSecondsLeft(Math.max(1, Math.ceil((idleLimitMs - idleFor) / 1_000)))
            } else if (warningOpen.current) {
                // Another tab showed activity while this one was warning.
                closeWarning()
            }
        }, IDLE_TICK_MS)

        return () => window.clearInterval(timer)
    }, [isAuthenticated, idleLimitMs, warningMs, signOutForIdle, closeWarning])

    // Keepalive for an active shopper whose page is not calling the API.
    useEffect(() => {
        if (!isAuthenticated) {
            return
        }

        const timer = window.setInterval(() => {
            const activeRecently = Date.now() - readActivity() < KEEPALIVE_WHEN_ACTIVE_WITHIN_MS
            const apiQuiet = Date.now() - getLastApiActivity() > KEEPALIVE_WHEN_API_QUIET_MS

            if (activeRecently && apiQuiet && !warningOpen.current) {
                void sessionApi.keepalive().catch(() => undefined)
            }
        }, KEEPALIVE_CHECK_EVERY_MS)

        return () => window.clearInterval(timer)
    }, [isAuthenticated])

    if (!isAuthenticated) {
        return null
    }

    return (
        <IdleWarningModal
            isOpen={secondsLeft !== null}
            secondsRemaining={secondsLeft ?? 0}
            onStay={stay}
            onSignOut={signOutNow}
        />
    )
}
