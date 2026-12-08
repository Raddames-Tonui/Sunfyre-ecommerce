import { ApiError, call } from '@/lib/http'
import type { Captcha, Gate, LoginData, PendingMfa } from '@/auth/types'

/**
 * What a sign in can come back as. mfa_required and captcha_required are normal steps of the flow
 * (the server answers 200), so the caller switches on `kind` and does not catch.
 */
export type LoginOutcome =
    | { kind: 'success'; data: LoginData }
    | ({ kind: 'mfa' } & PendingMfa)
    | { kind: 'captcha'; captcha: Captcha | null }
    | { kind: 'locked'; lockedUntil: string | null; message: string }
    | { kind: 'error'; status: number; message: string; fieldErrors: Record<string, string> }

export type VerifyOutcome =
    | { kind: 'success'; data: LoginData }
    | { kind: 'error'; status: number; message: string; fieldErrors: Record<string, string> }

export interface MfaEnrollStart {
    secret: string
    otpauth_uri: string
}

export interface MfaEnrollResult {
    backup_codes: string[]
    gate: Gate | null
}

export interface LoginRequest {
    email: string
    password: string
    captcha?: { id: string; answer: string }
}

export const authApi = {
    async login(request: LoginRequest): Promise<LoginOutcome> {
        const body: Record<string, string> = {
            email: request.email,
            password: request.password,
        }
        if (request.captcha) {
            body.captcha_id = request.captcha.id
            body.captcha_answer = request.captcha.answer
        }

        try {
            const response = await call<unknown>({ method: 'POST', url: '/platform/auth/login', data: body })
            return interpretLogin(response.status, response.data)
        } catch (err) {
            if (!(err instanceof ApiError)) {
                throw err
            }

            // mfa_required and captcha_required may also arrive with a non-2xx status. Handle both.
            if (err.envelopeStatus) {
                const viaBody = interpretLogin(err.envelopeStatus, err.data)
                if (viaBody.kind !== 'success' && viaBody.kind !== 'error') {
                    return viaBody
                }
            }
            if (err.status === 423) {
                return { kind: 'locked', lockedUntil: err.data?.locked_until ?? null, message: err.message }
            }
            return { kind: 'error', status: err.status, message: err.message, fieldErrors: err.fieldErrors }
        }
    },

    async verifyMfa(challengeId: string, code: string, trustDevice: boolean): Promise<VerifyOutcome> {
        try {
            const response = await call<LoginData>({
                method: 'POST',
                url: '/platform/auth/mfa/verify',
                data: { challenge_id: challengeId, code, trust_device: trustDevice },
            })
            return { kind: 'success', data: response.data }
        } catch (err) {
            if (!(err instanceof ApiError)) {
                throw err
            }
            return { kind: 'error', status: err.status, message: err.message, fieldErrors: err.fieldErrors }
        }
    },

    async logout(allDevices = false): Promise<void> {
        await call({ method: 'POST', url: '/platform/auth/logout', data: allDevices ? { all_devices: true } : {} })
    },

    async captcha(): Promise<Captcha> {
        const response = await call<Captcha>({ method: 'GET', url: '/platform/auth/captcha' })
        return response.data
    },

    async register(request: { first_name: string; last_name: string; email: string; phone?: string }): Promise<void> {
        await call({ method: 'POST', url: '/platform/auth/register', data: request })
    },

    async activate(token: string, newPassword: string): Promise<void> {
        await call({ method: 'POST', url: '/platform/auth/activate', data: { token, new_password: newPassword } })
    },

    async requestReset(email: string): Promise<void> {
        await call({ method: 'POST', url: '/platform/auth/password/reset-request', data: { email } })
    },

    async completeReset(token: string, newPassword: string): Promise<void> {
        await call({
            method: 'POST',
            url: '/platform/auth/password/reset-complete',
            data: { token, new_password: newPassword },
        })
    },

    async changePassword(current: string, next: string): Promise<void> {
        await call({
            method: 'POST',
            url: '/platform/auth/password/change',
            data: { current_password: current, new_password: next },
        })
    },

    /**
     * Step 1 of turning on two-step verification. A normal session must give its password again. A session
     * that is gated MFA_ENROLL already proved it at sign in, so no password is sent.
     */
    async mfaEnrollBegin(currentPassword?: string): Promise<MfaEnrollStart> {
        const response = await call<MfaEnrollStart>({
            method: 'POST',
            url: '/platform/auth/mfa/enroll/begin',
            data: currentPassword ? { current_password: currentPassword } : {},
        })
        return response.data
    },

    /** Step 2: the code from the authenticator app. Answers with the backup codes and the new gate. */
    async mfaEnrollConfirm(code: string): Promise<MfaEnrollResult> {
        const response = await call<MfaEnrollResult>({
            method: 'POST',
            url: '/platform/auth/mfa/enroll/confirm',
            data: { code },
        })
        return { backup_codes: response.data.backup_codes ?? [], gate: response.data.gate ?? null }
    },
}

/** Turns an envelope (a 200, or the body of an error) into a LoginOutcome. */
function interpretLogin(status: string, data: unknown): LoginOutcome {
    const body = (data ?? {}) as {
        challenge_id?: string
        method?: string
        channel?: string
        retry_after_seconds?: number
        captcha?: Captcha | null
        user?: unknown
    }

    if (status === 'mfa_required' && body.challenge_id) {
        return {
            kind: 'mfa',
            challengeId: body.challenge_id,
            method: body.method ?? 'TOTP',
            channel: body.channel ?? '',
            retryAfterSeconds: body.retry_after_seconds ?? 0,
        }
    }

    if (status === 'captcha_required') {
        return { kind: 'captcha', captcha: body.captcha ?? null }
    }

    if (body.user) {
        return { kind: 'success', data: data as LoginData }
    }

    return { kind: 'error', status: 0, message: 'Unexpected response from the server.', fieldErrors: {} }
}
