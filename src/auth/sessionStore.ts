/**
 * The one place the storefront learns who is signed in.
 *
 * One request answers it: GET /platform/me/context. AuthMiddleware renews the tokens before the handler
 * runs, so there is no refresh call. The answer carries the profile and gate, the app settings (idle
 * timeout, company zone), the products and the active product.
 *
 * It is not a React context on purpose. A store outside React is started once per page load, so React
 * StrictMode, two components, or a route guard asking at the same moment can never cause a second request.
 *
 * Signed out, the same store holds GET /platform/login-context instead (the app settings and a captcha
 * for the login page). That is the one call a visitor needs.
 *
 * This file knows nothing about the cart, the wishlist or orders. Those live in store/commerceStore.ts.
 */
import { ApiError } from '@/lib/http'
import { sessionApi } from '@/api/session'
import { rememberLogoutReason, type LogoutReason } from './authEvents'
import type { ApiUser, Captcha, Gate, LoginContext, LoginData, SessionContext } from './types'

/* ---------- defaults ---------- */

export const LOGIN_DEFAULTS: LoginContext = {
    allow_remember_me: false,
    idle_logout_minutes: 15,
    mfa_required: false,
    product_code: null,
    surface_type: 'CUSTOMER',
    company_time_zone: null,
    captcha: null,
}

/* ---------- state ---------- */

/**
 * loading      the first answer is not in yet
 * ready        the answer is in: signed in (context set) or signed out (context null)
 * unreachable  the server could not be reached. Nobody is signed out because of it.
 */
export type BootStatus = 'loading' | 'ready' | 'unreachable'

export type ReloadResult = 'ok' | 'signed_out' | 'unreachable'

export interface SessionState {
    status: BootStatus
    /** Set while signed in. */
    context: SessionContext | null
    /** Set while signed out, once login-context has answered. */
    login: LoginContext | null
    /** Date.now() on the device when `context` arrived. */
    loadedAt: number
    /** Server clock minus device clock, in ms, as measured when `context` arrived. */
    clockSkewMs: number
}

let state: SessionState = {
    status: 'loading',
    context: null,
    login: null,
    loadedAt: 0,
    clockSkewMs: 0,
}

const listeners = new Set<() => void>()

function setState(patch: Partial<SessionState>): void {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
}

export function getSessionState(): SessionState {
    return state
}

export function subscribeSession(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

/* ---------- "was this browser signed in?" ---------- */

/**
 * The cookies are HttpOnly, so the page cannot see whether it has a session. This remembers what the last
 * answer was, so a signed-out visitor goes straight to login-context instead of asking context first and
 * being refused.
 *
 *   "1"   signed in last time                     ask context
 *   "0"   signed out last time                    skip context, make one call (login-context)
 *   none  unknown (first visit, storage cleared)  ask context once, then it is known
 *
 * It is only ever a shortcut. A wrong "1" costs one refused call. A wrong "0" shows the login page.
 */
const HINT_KEY = 'sf_session_hint'

type Hint = '1' | '0' | null

function readHint(): Hint {
    try {
        const value = localStorage.getItem(HINT_KEY)
        return value === '1' || value === '0' ? value : null
    } catch {
        return null
    }
}

function writeHint(value: '1' | '0'): void {
    try {
        localStorage.setItem(HINT_KEY, value)
    } catch {
        // storage blocked: the shortcut is simply not used
    }
}

function statusOf(err: unknown): number | undefined {
    return err instanceof ApiError ? err.status : undefined
}

/* ---------- requests (one in flight at a time) ---------- */

const inflight = new Map<string, Promise<unknown>>()

function once<T>(key: string, start: () => Promise<T>): Promise<T> {
    const running = inflight.get(key) as Promise<T> | undefined
    if (running) {
        return running
    }
    const promise = start().finally(() => inflight.delete(key))
    inflight.set(key, promise)
    return promise
}

/** GET /platform/me/context. Any number of simultaneous callers share one request. */
export function fetchContext(): Promise<SessionContext> {
    return once('context', () => sessionApi.context())
}

/** GET /platform/login-context, for a visitor with no session. */
function fetchLoginContext(): Promise<LoginContext> {
    return once('login-context', async () => {
        const answer = await sessionApi.loginContext()
        return { ...LOGIN_DEFAULTS, ...answer }
    })
}

/* ---------- transitions ---------- */

function applyContext(context: SessionContext): void {
    writeHint('1')

    const serverTime = Date.parse(context.server_time)
    const deviceTime = Date.now()
    const skew = Number.isFinite(serverTime) ? serverTime - deviceTime : 0

    setState({
        status: 'ready',
        context: { ...context, gate: context.gate ?? null },
        // A captcha works once, so never carry one into a signed-in state.
        login: null,
        loadedAt: deviceTime,
        clockSkewMs: skew,
    })
}

/** Signed out. Waits for login-context so the login page opens complete, but never fails because of it. */
async function loadSignedOut(): Promise<void> {
    writeHint('0')

    let login: LoginContext | null = null
    try {
        login = await fetchLoginContext()
    } catch {
        // The login page works with its defaults.
    }

    setState({ status: 'ready', context: null, login })
}

let bootPromise: Promise<void> | null = null

async function runBoot(): Promise<void> {
    const hint = readHint()

    if (hint !== '0') {
        try {
            applyContext(await fetchContext())
            return
        } catch (err) {
            // Anything but "no session" (network, 5xx, wrong app id) must not sign anyone out.
            if (statusOf(err) !== 401) {
                setState({ status: 'unreachable' })
                return
            }
            // They were signed in and the server now says no: tell the login page why.
            if (hint === '1') {
                rememberLogoutReason('expired')
            }
        }
    }

    await loadSignedOut()
}

/** Starts the first load. Safe to call from every mount and every route guard: it runs once. */
export function boot(): Promise<void> {
    if (!bootPromise) {
        bootPromise = runBoot()
    }
    return bootPromise
}

/** After "unreachable": try again. */
export function retryBoot(): Promise<void> {
    bootPromise = null
    setState({ status: 'loading' })
    return boot()
}

/**
 * Asks the server again, for example after a password change, a time zone change or MFA enrolment.
 * Never signs anyone out because of a network error.
 */
export async function reload(): Promise<ReloadResult> {
    try {
        applyContext(await fetchContext())
        return 'ok'
    } catch (err) {
        if (statusOf(err) === 401) {
            endSession(state.context ? 'expired' : undefined)
            return 'signed_out'
        }
        return 'unreachable'
    }
}

/**
 * The session is over: sign out, idle timeout, expiry, or another tab signed out.
 * Local only. It makes no call that could fail.
 */
export function endSession(reason?: LogoutReason): void {
    if (reason) {
        rememberLogoutReason(reason)
    }
    writeHint('0')

    if (state.context) {
        setState({ status: 'ready', context: null })
    }

    // Have the captcha and settings ready for the login page.
    if (!state.login) {
        void fetchLoginContext()
            .then((login) => {
                if (!state.context) {
                    setState({ login })
                }
            })
            .catch(() => undefined)
    }
}

/**
 * Takes the body of a successful sign in or MFA verify. It is the whole context, so nothing more is
 * asked. If the server could not build it (only { user, gate }), the rest is filled in with one call.
 */
export function applyLoginData(data: LoginData): void {
    if (data.app) {
        applyContext(data as SessionContext)
        return
    }

    const gate = data.gate ?? null
    const { captcha: _captcha, ...app } = state.login ?? LOGIN_DEFAULTS

    applyContext({
        user: data.user,
        gate,
        app,
        server_time: new Date().toISOString(),
    })

    // A gated session may not ask for more, so only an ungated one completes the picture.
    if (!gate) {
        void reload()
    }
}

/* ---------- small edits that mirror something the server already accepted ---------- */

export function patchContext(
    patch: Partial<SessionContext> | ((current: SessionContext) => Partial<SessionContext>),
): void {
    const current = state.context
    if (!current) {
        return
    }
    const changes = typeof patch === 'function' ? patch(current) : patch
    setState({ context: { ...current, ...changes } })
}

export function setGate(gate: Gate | null): void {
    patchContext({ gate })
}

export function patchUser(partial: Partial<ApiUser>): void {
    patchContext((current) => ({ user: { ...current.user, ...partial } }))
}

/** A fresh captcha for the login page (a captcha works once). */
export function setCaptcha(captcha: Captcha | null): void {
    setState({ login: { ...(state.login ?? LOGIN_DEFAULTS), captcha } })
}
