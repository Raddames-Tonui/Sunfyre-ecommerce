// Page for route `/auth/change-password`  ->  wired up in src/routes/auth/change-password.tsx
import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { authApi } from '@/api/auth'
import { gatePath } from '@/auth/authEvents'
import { getSessionState } from '@/auth/sessionStore'
import { useAuth } from '@/auth/useAuth'
import { ApiError } from '@/lib/http'
import { Button } from '@/components/ui/Button'
import { AuthCard, Field, FormError } from '@/components/auth/AuthCard'

const MIN_PASSWORD_LENGTH = 8

export function ChangePasswordPage() {
    const { gate, reload, setGate } = useAuth()
    const navigate = useNavigate()

    const [form, setForm] = useState({ current: '', next: '', confirm: '' })
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [formError, setFormError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    const setField = (field: 'current' | 'next' | 'confirm', value: string) => {
        setForm((current) => ({ ...current, [field]: value }))
        setErrors({})
    }

    const validate = (): Record<string, string> => {
        const found: Record<string, string> = {}
        if (!form.current) {
            found.current = 'Required'
        }
        if (form.next.length < MIN_PASSWORD_LENGTH) {
            found.next = `At least ${MIN_PASSWORD_LENGTH} characters`
        }
        if (form.confirm !== form.next) {
            found.confirm = 'Passwords do not match'
        }
        return found
    }

    /** After a change the server may still require another step (for example MFA), so ask where to go. */
    const goOn = async () => {
        const result = await reload()

        // The change itself succeeded. If the server cannot be reached to confirm, trust that and let go
        // of the password gate. The next request shows the truth.
        if (result === 'unreachable' && gate === 'PASSWORD_CHANGE') {
            setGate(null)
        }

        const nextGate = getSessionState().context?.gate ?? null
        navigate({ to: nextGate ? gatePath(nextGate) : '/' })
    }

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault()

        const found = validate()
        if (Object.keys(found).length > 0) {
            setErrors(found)
            return
        }

        setLoading(true)
        setFormError(null)
        try {
            await authApi.changePassword(form.current, form.next)
            toast.success('Password updated.')
            await goOn()
        } catch (err) {
            if (err instanceof ApiError) {
                setErrors({
                    current: err.fieldErrors.current_password ?? '',
                    next: err.fieldErrors.new_password ?? '',
                })
                const hasFieldErrors = Object.keys(err.fieldErrors).length > 0
                setFormError(hasFieldErrors ? null : err.message)
            } else {
                setFormError('Something went wrong. Please try again.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthCard
            title="Change your password"
            subtitle={gate === 'PASSWORD_CHANGE' ? 'You need to set a new password before you continue.' : undefined}
        >
            <form onSubmit={handleSubmit} className="auth-page__form" noValidate>
                <Field
                    type="password"
                    placeholder="Current password"
                    autoComplete="current-password"
                    value={form.current}
                    onChange={(event) => setField('current', event.target.value)}
                    error={errors.current}
                />
                <Field
                    type="password"
                    placeholder="New password"
                    autoComplete="new-password"
                    value={form.next}
                    onChange={(event) => setField('next', event.target.value)}
                    error={errors.next}
                />
                <Field
                    type="password"
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    value={form.confirm}
                    onChange={(event) => setField('confirm', event.target.value)}
                    error={errors.confirm}
                />
                <FormError message={formError} />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                    Update password
                </Button>
            </form>
        </AuthCard>
    )
}
