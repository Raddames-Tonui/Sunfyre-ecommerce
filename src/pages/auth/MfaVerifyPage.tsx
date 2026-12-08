// Page for route `/auth/mfa-verify`  ->  wired up in src/routes/auth/mfa-verify.tsx
import { useEffect, useState, type FormEvent } from 'react'
import { Link, getRouteApi, useNavigate, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { verifyMfa } from '@/auth/authActions'
import { usePendingMfa } from '@/auth/challengeStore'
import { safeRedirect } from '@/auth/redirect'
import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/Button'
import { AuthCard, Field, FormError } from '@/components/auth/AuthCard'

const routeApi = getRouteApi('/auth/mfa-verify')

const HELP_BY_METHOD: Record<string, string> = {
    TOTP: 'Enter the code from your authenticator app.',
    EMAIL: 'Enter the code we emailed to you.',
    SMS: 'Enter the code we texted to you.',
}

export function MfaVerifyPage() {
    const pending = usePendingMfa()
    const { isAuthenticated, gate } = useAuth()
    const navigate = useNavigate()
    const router = useRouter()
    const { redirect: next } = routeApi.useSearch()

    const [code, setCode] = useState('')
    const [trustDevice, setTrustDevice] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    // Leave as soon as there is a session (also when another tab finished the sign in).
    useEffect(() => {
        if (!isAuthenticated || gate) {
            return
        }

        const destination = safeRedirect(next)
        if (destination === '/') {
            navigate({ to: '/' })
        } else {
            router.history.push(destination)
        }
    }, [isAuthenticated, gate, next, navigate, router])

    // The challenge went away (it expired, or a sign in finished elsewhere): start again.
    useEffect(() => {
        if (!pending && !isAuthenticated) {
            navigate({ to: '/auth/login', search: {} })
        }
    }, [pending, isAuthenticated, navigate])

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()
        if (!code.trim()) {
            setError('Enter your code')
            return
        }

        setLoading(true)
        setError(null)
        try {
            const outcome = await verifyMfa(code.trim(), trustDevice)
            if (outcome.kind === 'success') {
                toast.success(`Welcome back, ${outcome.data.user.first_name}!`)
            } else {
                setError(outcome.message)
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthCard
            title="Verify it is you"
            subtitle={HELP_BY_METHOD[pending?.method ?? 'TOTP'] ?? HELP_BY_METHOD.TOTP}
            footer={<Link to="/auth/login" className="auth-page__switch-link">Back to sign in</Link>}
        >
            <form onSubmit={handleSubmit} className="auth-page__form" noValidate>
                <Field
                    inputMode="numeric"
                    placeholder="Code"
                    autoComplete="one-time-code"
                    maxLength={12}
                    autoFocus
                    value={code}
                    onChange={(event) => {
                        setCode(event.target.value)
                        setError(null)
                    }}
                />
                <label>
                    <input
                        type="checkbox"
                        checked={trustDevice}
                        onChange={(event) => setTrustDevice(event.target.checked)}
                    />{' '}
                    Do not ask again on this device
                </label>
                <FormError message={error} />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                    Verify
                </Button>
            </form>
        </AuthCard>
    )
}
