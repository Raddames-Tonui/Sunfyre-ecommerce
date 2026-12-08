// Page for route `/account`  ->  wired up in src/routes/account.tsx
import { useEffect } from 'react'
import { Outlet, useLocation, useNavigate } from '@tanstack/react-router'
import { ServerUnreachable } from '@/auth/components/ServerUnreachable'
import { useAuth } from '@/auth/useAuth'

/**
 * Wraps every /account page. The route guard (requireAuth) already sent visitors to the login page, so
 * this covers what happens afterwards:
 *
 *  - the session ends while the shopper is on an account page (expired, idle, signed out in another tab):
 *    they are sent to the login page and brought back here after signing in;
 *  - the server cannot be reached: the shopper is NOT signed out, so a "try again" panel is shown instead
 *    of a misleading login page.
 */
export function AccountLayout() {
    const { status, isAuthenticated } = useAuth()
    const navigate = useNavigate()
    const href = useLocation({ select: (location) => location.href })

    useEffect(() => {
        if (status === 'ready' && !isAuthenticated) {
            navigate({ to: '/auth/login', search: { redirect: href } })
        }
    }, [status, isAuthenticated, href, navigate])

    if (status === 'unreachable' && !isAuthenticated) {
        return <ServerUnreachable />
    }

    if (!isAuthenticated) {
        // Either the first answer is still on its way, or the redirect above is about to happen.
        return null
    }

    return <Outlet />
}
