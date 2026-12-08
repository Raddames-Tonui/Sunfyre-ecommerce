/**
 * A tiny bridge between the HTTP layer (no React) and the rest of the app.
 *
 * The HTTP layer reports what it sees, as window events, and never imports the session store, so there
 * is no import cycle. AuthRuntime listens and tells the store what to do.
 *
 * The backend confines a gated session to a few endpoints and answers everything else with
 * 403 PASSWORD_CHANGE_REQUIRED or 403 MFA_ENROLLMENT_REQUIRED.
 */
import type { Gate } from './types'

export const GATE_EVENT = 'sf:gate'
export const SESSION_ENDED_EVENT = 'sf:session-ended'
export const LICENSE_WARNING_EVENT = 'sf:license-warning'

/** Why the person landed on the login page: "expired" (the server ended the session) or "idle". */
export const LOGOUT_REASON_KEY = 'sf_logout_reason'

export type LogoutReason = 'expired' | 'idle'

export function emitGate(gate: Gate): void {
    window.dispatchEvent(new CustomEvent<Gate>(GATE_EVENT, { detail: gate }))
}

export function emitSessionEnded(): void {
    window.dispatchEvent(new Event(SESSION_ENDED_EVENT))
}

export function emitLicenseWarning(): void {
    window.dispatchEvent(new Event(LICENSE_WARNING_EVENT))
}

/** Maps the error code of a 403 to the gate it means, or null for any other 403. */
export function gateFromErrorCode(code?: string): Gate | null {
    if (code === 'PASSWORD_CHANGE_REQUIRED') {
        return 'PASSWORD_CHANGE'
    }
    if (code === 'MFA_ENROLLMENT_REQUIRED') {
        return 'MFA_ENROLL'
    }
    return null
}

/** The one screen a gated session may use. */
export function gatePath(gate: Gate): '/auth/change-password' | '/auth/mfa-enroll' {
    return gate === 'PASSWORD_CHANGE' ? '/auth/change-password' : '/auth/mfa-enroll'
}

/* ---------- the last successful API call ---------- */

/**
 * IdleGuard uses this to decide when a keepalive is needed: a shopper who is reading a page, with no API
 * calls going out, must not lose the server session.
 */
let lastApiActivity = Date.now()

export function markApiActivity(): void {
    lastApiActivity = Date.now()
}

export function getLastApiActivity(): number {
    return lastApiActivity
}

/* ---------- the reason for the last sign out ---------- */

export function rememberLogoutReason(reason: LogoutReason): void {
    try {
        sessionStorage.setItem(LOGOUT_REASON_KEY, reason)
    } catch {
        // private mode: the login page simply shows no reason
    }
}

/** Reads the reason once and clears it, so it is shown a single time. */
export function takeLogoutReason(): LogoutReason | null {
    try {
        const reason = sessionStorage.getItem(LOGOUT_REASON_KEY)
        sessionStorage.removeItem(LOGOUT_REASON_KEY)
        return reason === 'expired' || reason === 'idle' ? reason : null
    } catch {
        return null
    }
}
