import { useEffect } from 'react'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { gatePath } from '../authEvents'
import { useAuth } from '../useAuth'

/**
 * Renders nothing. While the session is gated (PASSWORD_CHANGE or MFA_ENROLL) the backend answers every
 * endpoint except sign out and the gate's own screen with 403, so the only useful place for the shopper is
 * that screen.
 *
 * bootSession already does this on first load and on every navigation. This covers the other case: a
 * session that becomes gated while the page is open (a 403 arrives mid-session).
 */
export function GateGuard() {
    const { gate, isAuthenticated } = useAuth()
    const navigate = useNavigate()
    const pathname = useRouterState({ select: (state) => state.location.pathname })

    useEffect(() => {
        if (!isAuthenticated || !gate) {
            return
        }

        const target = gatePath(gate)
        if (pathname !== target) {
            void navigate({ to: target, replace: true })
        }
    }, [gate, isAuthenticated, pathname, navigate])

    return null
}
