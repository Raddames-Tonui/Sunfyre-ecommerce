import { redirect } from '@tanstack/react-router'
import { gatePath } from './authEvents'
import { boot, getSessionState } from './sessionStore'

/**
 * Route guards. Each one waits for the one first-load answer (boot runs once, however many guards ask)
 * and then decides from the session store. None of them makes a request of its own.
 */

/**
 * Root beforeLoad. Settles "who is signed in" before any page renders, so the isAuthenticated checks in
 * the pages are always right, and a signed-out visitor costs one call (login-context).
 *
 * It also keeps a gated session on the one screen that can clear the gate. A session that gets gated
 * later (a 403 mid-session) is moved by GateGuard instead.
 */
export async function bootSession({ location }: { location: { pathname: string } }): Promise<void> {
    await boot()

    const gate = getSessionState().context?.gate
    if (!gate) {
        return
    }

    const target = gatePath(gate)
    if (location.pathname !== target) {
        throw redirect({ to: target })
    }
}

/**
 * A page that needs a signed-in shopper.
 *
 * When the server could not be reached, the guard lets the page through: it does not know whether the
 * shopper is signed in, and sending them to the login page would be wrong. The page shows the
 * "cannot reach the server" panel instead (see AccountLayout).
 */
export async function requireAuth({ location }: { location: { href: string } }): Promise<void> {
    await boot()

    const { status, context } = getSessionState()
    if (status === 'unreachable') {
        return
    }
    if (!context) {
        throw redirect({ to: '/auth/login', search: { redirect: location.href } })
    }
}

/** A page for visitors only (login, register, forgot password). A signed-in shopper goes home. */
export async function requireGuest(): Promise<void> {
    await boot()

    if (getSessionState().context) {
        throw redirect({ to: '/' })
    }
}
