import axios, { type AxiosRequestConfig } from 'axios'
import { env } from './env'
import {
    emitGate,
    emitLicenseWarning,
    emitSessionEnded,
    gateFromErrorCode,
    markApiActivity,
    rememberLogoutReason,
} from '@/auth/authEvents'

/** Wire envelope: { status, message, data, code?, errors?, request_id } */
export interface Envelope<T> {
    status: string
    message?: string | null
    data: T
    code?: string
    errors?: { field: string; message: string }[]
    request_id?: string
}

/** List envelope used by every paged endpoint. */
export interface Page<T> {
    status: string
    domain?: string
    current_page: number
    last_page: number
    page_size: number
    total_count: number
    data: T[]
}

export class ApiError extends Error {
    /** HTTP status. 0 means no response at all (offline, timeout, CORS). */
    readonly status: number
    readonly code?: string
    /** "error", "mfa_required", "captcha_required" and so on. */
    readonly envelopeStatus?: string
    /** Keyed by the API's snake_case field names. */
    readonly fieldErrors: Record<string, string>
    readonly requestId?: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    readonly data?: any

    constructor(init: {
        status: number
        message: string
        code?: string
        envelopeStatus?: string
        fieldErrors?: Record<string, string>
        requestId?: string
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        data?: any
    }) {
        super(init.message)
        this.name = 'ApiError'
        this.status = init.status
        this.code = init.code
        this.envelopeStatus = init.envelopeStatus
        this.fieldErrors = init.fieldErrors ?? {}
        this.requestId = init.requestId
        this.data = init.data
    }

    get isNetwork(): boolean {
        return this.status === 0
    }
}

export const http = axios.create({
    baseURL: env.apiBaseUrl,
    // The session lives in HttpOnly cookies (accessToken, refreshToken, trustedDevice). JavaScript never sees a token.
    withCredentials: true,
    timeout: 15_000,
})

// The session is bound to the app that created it, so EVERY request names its app.
// In production nginx asserts X-Sunfyre-App and this header is ignored.
http.interceptors.request.use((config) => {
    config.headers.set('X-App-Id', env.appId)
    return config
})

/**
 * Endpoints where a 401 is an ANSWER ("wrong password", "no session yet"), not "your session ended".
 *
 * /platform/me/context is the first load probe: a 401 there means "nobody is signed in", and the session
 * store (not this interceptor) decides what that means for the page.
 *
 * The password and MFA enrolment endpoints ask for the current password, so a 401 from them can simply
 * mean "that password is wrong". A genuinely dead session is noticed by the next call instead.
 */
const AUTH_ANSWER_PATHS = [
    '/auth/login',
    '/auth/mfa/verify',
    '/auth/mfa/enroll/',
    '/auth/captcha',
    '/auth/activate',
    '/auth/register',
    '/auth/password/',
    '/auth/logout',
    '/platform/login-context',
    '/platform/me/context',
]

function isAuthAnswer(url: string): boolean {
    return AUTH_ANSWER_PATHS.some((path) => url.startsWith(path))
}

function toApiError(err: unknown): ApiError {
    if (err instanceof ApiError) {
        return err
    }
    if (!axios.isAxiosError(err)) {
        return new ApiError({ status: 0, message: 'Something went wrong. Please try again.' })
    }

    const response = err.response
    if (!response) {
        const timedOut = err.code === 'ECONNABORTED'
        return new ApiError({
            status: 0,
            code: 'NETWORK',
            message: timedOut
                ? 'The request timed out. Please try again.'
                : 'Cannot reach the server. Check your connection and try again.',
        })
    }

    const body = (response.data ?? {}) as Partial<Envelope<unknown>>

    const fieldErrors: Record<string, string> = {}
    for (const entry of body.errors ?? []) {
        if (entry?.field && !fieldErrors[entry.field]) {
            fieldErrors[entry.field] = entry.message
        }
    }

    let fallback = 'Request failed.'
    if (response.status === 429) {
        fallback = 'Too many requests. Please wait a moment and try again.'
    } else if (response.status >= 500) {
        fallback = 'The server had a problem. Please try again shortly.'
    }

    return new ApiError({
        status: response.status,
        code: body.code,
        envelopeStatus: body.status,
        message: body.message || fallback,
        fieldErrors,
        requestId: body.request_id,
        data: body.data,
    })
}

/**
 * There is no refresh logic here on purpose. AuthMiddleware on the server renews an expired access token
 * by itself (rotating the cookies) before the handler runs. So a 401 that reaches this point means the
 * refresh token is gone too: the session is over.
 */
http.interceptors.response.use(
    (response) => {
        markApiActivity()
        if (response.headers?.['x-license-warning']) {
            emitLicenseWarning()
        }
        return response
    },
    (err) => {
        const apiError = toApiError(err)
        const url = String(err?.config?.url ?? '')

        if (apiError.status === 401 && !isAuthAnswer(url)) {
            rememberLogoutReason('expired')
            emitSessionEnded()
        }

        if (apiError.status === 403) {
            const gate = gateFromErrorCode(apiError.code)
            if (gate) {
                emitGate(gate)
            }
        }

        return Promise.reject(apiError)
    },
)

/** Returns the whole envelope. Failures are thrown as ApiError. */
export async function call<T = unknown>(config: AxiosRequestConfig): Promise<Envelope<T>> {
    const response = await http.request<Envelope<T>>(config)
    return response.data
}
