/**
 * Shapes the backend sends for authentication and the session.
 * Field names stay in the API's snake_case so a response can be read against the backend code.
 */

/**
 * A restriction on a session that is signed in but not finished:
 *   PASSWORD_CHANGE  the password must be changed (first sign in, or it expired)
 *   MFA_ENROLL       the account must set up two-step verification
 * A gated session can only reach the screen that clears the gate, and sign out.
 */
export type Gate = 'PASSWORD_CHANGE' | 'MFA_ENROLL'

export type TimeZoneSource = 'AUTO' | 'USER'

/** The signed-in person, as GET /platform/me/context sends it. */
export interface ApiUser {
    user_id: number
    user_uuid: string
    first_name: string
    last_name: string
    display_name?: string | null
    initials?: string | null
    email: string
    phone_primary?: string | null
    avatar_url?: string | null
    /** A shopper is EXTERNAL or GUEST. Staff accounts are not used on a storefront. */
    user_type: string
    status?: string
    must_change_password?: boolean
    password_expires_at?: string | null
    mfa_enabled?: boolean
    mfa_method?: 'TOTP' | 'EMAIL' | 'SMS' | 'NONE' | null
    /** The shopper's own IANA zone, or null while none is saved. */
    timezone?: string | null
    /** AUTO: detected from the shopper's device. USER: chosen on purpose, never overwritten by detection. */
    timezone_source?: TimeZoneSource | null
    time_format?: '12H' | '24H' | null
    company_time_zone?: string | null
    /** The server's own answer: user zone, else company zone, else UTC. The storefront prefers the device zone. */
    effective_time_zone?: string
    locale?: string
    language?: string
    theme?: 'LIGHT' | 'DARK' | 'SYSTEM'
    permissions?: string[]
    product_codes?: string[]
    preferences?: Record<string, unknown>
}

export interface Captcha {
    captcha_id: string
    display: string
}

/** Settings of this app, the same block login-context and context both carry. */
export interface AppSettings {
    allow_remember_me: boolean
    idle_logout_minutes: number
    mfa_required: boolean
    product_code: string | null
    /** A storefront runs on the CUSTOMER surface. Only that surface may send an automatic time zone. */
    surface_type: 'STAFF' | 'CUSTOMER'
    company_time_zone: string | null
}

/** GET /platform/login-context: the app settings plus a captcha when the server wants one. */
export interface LoginContext extends AppSettings {
    captcha: Captcha | null
}

export type LicenseStatus = 'VALID' | 'GRACE' | 'EXPIRED' | 'INACTIVE' | 'MISSING' | 'INVALID'

export interface ProductSummary {
    product_id: number
    product_code: string
    product_name: string
    license_status?: LicenseStatus
}

export interface ActiveProduct {
    product_id: number
    product_code: string
    active_permission_set_id: number | null
}

/** Why no product could be activated: PRODUCT_NOT_AVAILABLE, LICENSE_EXPIRED or LICENSE_SEATS_EXCEEDED. */
export interface ActiveError {
    code: string
    message: string
}

/** GET /platform/me/context. Also the body of a successful sign in. */
export interface SessionContext {
    user: ApiUser
    gate: Gate | null
    app: AppSettings
    /** UTC instant on the server when this answer was built. */
    server_time: string
    /** Absent while the session is gated: a gated session may only clear its gate. */
    products?: ProductSummary[]
    active?: ActiveProduct | null
    active_error?: ActiveError | null
}

/**
 * What a sign in or MFA verify answers with. It is the whole SessionContext. If the server could not
 * build the rest it sends only { user, gate }, and the session store fills the gap with one call.
 */
export type LoginData = Partial<SessionContext> & { user: ApiUser }

/** A sign in that needs a second step. Held in memory only, never stored. */
export interface PendingMfa {
    challengeId: string
    /** TOTP, EMAIL or SMS. */
    method: string
    channel: string
    retryAfterSeconds: number
}
