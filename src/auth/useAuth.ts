import { useCallback, useMemo } from 'react'
import { toast } from 'sonner'
import type { User } from '@/lib/types'
import { signIn, signOut, verifyMfa } from './authActions'
import {
    LOGIN_DEFAULTS,
    patchUser,
    reload,
    retryBoot,
    setGate,
    type BootStatus,
} from './sessionStore'
import { toStorefrontUser } from './storefrontUser'
import type { ApiUser, AppSettings, Gate } from './types'
import { useSession } from './useSession'

export interface AuthValue {
    /** "loading": the first answer is not in yet. "unreachable": the server could not be reached. */
    status: BootStatus
    isLoading: boolean
    /** True while a session exists, including a gated one. */
    isAuthenticated: boolean
    /** The person in the storefront's own shape. Null when signed out. */
    user: User | null
    /** The person exactly as the backend sent them (time zone, MFA, locale and so on). */
    apiUser: ApiUser | null
    /** Non-null while the session is restricted. The app sends the person to the matching screen. */
    gate: Gate | null
    /** Settings of this app. Defaults while signed out and before login-context has answered. */
    app: AppSettings

    signIn: typeof signIn
    verifyMfa: typeof verifyMfa
    /** Signs out. Throws when the server cannot be reached (the person is then still signed in). */
    signOut: typeof signOut
    /** Same as signOut but never throws: it tells the person with a toast instead. */
    logout: () => Promise<void>
    /** Asks the server for the live context. Never signs anyone out because of a network error. */
    reload: typeof reload
    retryBoot: typeof retryBoot
    /** Call after a gate-clearing endpoint answers with its new gate. */
    setGate: typeof setGate
    /** Mirrors a change the server already accepted into the in-memory user. */
    patchUser: typeof patchUser
}

/** The one hook the storefront's components use to learn about, and act on, the session. */
export function useAuth(): AuthValue {
    const { status, context, login } = useSession()

    const apiUser = context?.user ?? null
    const user = useMemo(() => (apiUser ? toStorefrontUser(apiUser) : null), [apiUser])

    const logout = useCallback(async () => {
        try {
            await signOut()
        } catch {
            toast.error('Could not sign out. Check your connection and try again.')
        }
    }, [])

    const app: AppSettings = context?.app ?? login ?? LOGIN_DEFAULTS

    return {
        status,
        isLoading: status === 'loading',
        isAuthenticated: context !== null,
        user,
        apiUser,
        gate: context?.gate ?? null,
        app,
        signIn,
        verifyMfa,
        signOut,
        logout,
        reload,
        retryBoot,
        setGate,
        patchUser,
    }
}
