import { Link } from '@tanstack/react-router'
import { useAuth } from '@/auth/useAuth'

const METHOD_LABEL: Record<string, string> = {
    TOTP: 'authenticator app',
    EMAIL: 'email code',
    SMS: 'text message',
}

/** The "Two-step verification" row of the profile page: its state, and the way to turn it on. */
export function TwoStepRow() {
    const { apiUser } = useAuth()
    if (!apiUser) {
        return null
    }

    const enabled = apiUser.mfa_enabled === true
    const method = apiUser.mfa_method ? METHOD_LABEL[apiUser.mfa_method] : null

    return (
        <div className="profile-row">
            <span className="profile-row__label">Two-step verification</span>
            <span className="profile-row__value">
                {enabled ? `On${method ? ` (${method})` : ''}` : 'Off'}
            </span>
            {!enabled && (
                <Link to="/auth/mfa-enroll" className="profile-row__edit">Turn on</Link>
            )}
        </div>
    )
}
