import { call } from '@/lib/http'
import type { LoginContext, SessionContext } from '@/auth/types'

/**
 * The two "first load" questions.
 *
 * Signed in:   GET /platform/me/context       who is this, what is the gate, the app settings, the products.
 * Signed out:  GET /platform/login-context    the app settings and, when the server wants one, a captcha.
 *
 * A storefront has no sidebar, so it never asks for the navigation menu (?include=navigation).
 * There is no refresh call: AuthMiddleware renews the tokens before the handler runs.
 */
export const sessionApi = {
    async context(): Promise<SessionContext> {
        const response = await call<SessionContext>({ method: 'GET', url: '/platform/me/context' })
        return response.data
    },

    async loginContext(): Promise<LoginContext> {
        const response = await call<LoginContext>({ method: 'GET', url: '/platform/login-context' })
        return response.data
    },

    /**
     * Renews the session without doing any work. Used by IdleGuard while the shopper is active but the
     * page is not calling the API.
     */
    async keepalive(): Promise<void> {
        await call({ method: 'POST', url: '/auth/keepalive' })
    },
}
