// Page for route `/auth/reset-password`  ->  wired up in src/routes/auth/reset-password.tsx
import React, { useState } from 'react'
import { Link, useNavigate, getRouteApi } from '@tanstack/react-router'
import { toast } from 'sonner'
import { authApi } from '@/api/auth'
import { ApiError } from '@/lib/http'
import { useOneTimeToken } from '@/hooks/useOneTimeToken'
import { Button } from '@/components/ui/Button'
import { AuthCard, Field, FormError } from '@/components/auth/AuthCard'

const routeApi = getRouteApi('/auth/reset-password')

export function ResetPasswordPage() {
    const search = routeApi.useSearch()
    const token = useOneTimeToken(search.token, '/auth/reset-password')
    const navigate = useNavigate()
    const [form, setForm] = useState({ password: '', confirm: '' })
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [formError, setFormError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    if (!token) {
        return (
            <AuthCard title="Link not valid" footer={<Link to="/auth/forgot-password" className="auth-page__switch-link">Request a new link</Link>}>
                <p className="auth-page__sub">This reset link is missing or has already been used.</p>
            </AuthCard>
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const errs: Record<string, string> = {}
        if (form.password.length < 8) errs.password = 'At least 8 characters'
        if (form.confirm !== form.password) errs.confirm = 'Passwords do not match'
        if (Object.keys(errs).length) { setErrors(errs); return }

        setLoading(true)
        setFormError(null)
        try {
            await authApi.completeReset(token, form.password)
            toast.success('Password updated. Please sign in.')
            navigate({ to: '/auth/login', search: {} })
        } catch (err) {
            if (err instanceof ApiError) {
                // the server owns the password policy, show its wording
                setErrors({ password: err.fieldErrors.new_password ?? '' })
                setFormError(err.fieldErrors.new_password ? null : err.message)
            } else {
                setFormError('Something went wrong. Please try again.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthCard title="Choose a new password">
            <form onSubmit={handleSubmit} className="auth-page__form" noValidate>
                <Field type="password" placeholder="New password" autoComplete="new-password" value={form.password}
                       onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors({}) }} error={errors.password} />
                <Field type="password" placeholder="Confirm new password" autoComplete="new-password" value={form.confirm}
                       onChange={(e) => { setForm({ ...form, confirm: e.target.value }); setErrors({}) }} error={errors.confirm} />
                <FormError message={formError} />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>Update password</Button>
            </form>
        </AuthCard>
    )
}
