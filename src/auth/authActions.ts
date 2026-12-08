/**
 * The things a person can do to their session: sign in, give the second factor, sign out.
 *
 * Plain functions, not hooks, so a route guard, a modal and a page can all use them. Each one talks to the
 * backend through api/auth.ts and then updates the session store. Nothing here touches the cart, the
 * wishlist or orders.
 */
import { ApiError } from '@/lib/http'
import { authApi, type LoginOutcome, type LoginRequest, type VerifyOutcome } from '@/api/auth'
import { clearPendingMfa, getPendingMfa, setPendingMfa } from './challengeStore'
import { announce } from './crossTab'
import { applyLoginData, endSession } from './sessionStore'

/**
 * Signs in with email and password.
 *
 * A successful answer is the whole session context, so the store is filled straight from it and the app
 * asks nothing more. A second step (MFA) is remembered in memory for the verify page.
 */
export async function signIn(request: LoginRequest): Promise<LoginOutcome> {
    const outcome = await authApi.login(request)

    if (outcome.kind === 'success') {
        // The session first, then forget the challenge, so no screen ever sees "no session and no challenge".
        applyLoginData(outcome.data)
        clearPendingMfa()
        announce('login')
    }

    if (outcome.kind === 'mfa') {
        setPendingMfa({
            challengeId: outcome.challengeId,
            method: outcome.method,
            channel: outcome.channel,
            retryAfterSeconds: outcome.retryAfterSeconds,
        })
    }

    return outcome
}

/** Gives the code for the challenge that sign in left waiting. */
export async function verifyMfa(code: string, trustDevice: boolean): Promise<VerifyOutcome> {
    const pending = getPendingMfa()
    if (!pending) {
        return {
            kind: 'error',
            status: 0,
            message: 'Your sign in expired. Please sign in again.',
            fieldErrors: {},
        }
    }

    const outcome = await authApi.verifyMfa(pending.challengeId, code, trustDevice)

    if (outcome.kind === 'success') {
        applyLoginData(outcome.data)
        clearPendingMfa()
        announce('login')
    }

    return outcome
}

/**
 * Signs out here, and optionally on every device.
 *
 * If the server cannot be reached this THROWS and the person stays signed in, because their session is
 * still alive on the server and pretending otherwise would be wrong on a shared computer. Any other
 * answer (including "your session had already ended") signs out locally.
 */
export async function signOut(allDevices = false): Promise<void> {
    try {
        await authApi.logout(allDevices)
    } catch (err) {
        if (err instanceof ApiError && err.isNetwork) {
            throw err
        }
    }

    clearPendingMfa()
    endSession()
    announce('logout')
}
