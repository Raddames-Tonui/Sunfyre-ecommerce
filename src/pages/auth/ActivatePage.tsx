// Page for route `/auth/activate`  ->  wired up in src/routes/auth/activate.tsx
import React, { useState } from 'react'
import { Link, useNavigate, getRouteApi } from '@tanstack/react-router'
import { toast } from 'sonner'
import { authApi } from '@/api/auth.ts'
import { ApiError } from '@/lib/http.ts'
import { useOneTimeToken } from '@/hooks/useOneTimeToken.ts'
import { Button } from '@components/ui/Button.tsx'
import { AuthCard, Field, FormError } from '@components/auth/AuthCard.tsx'

const routeApi = getRouteApi('/auth/activate')

export function ActivatePage() {
    const search = routeApi.useSearch()
    const token = useOneTimeToken(search.token, '/auth/activate')
    const navigate = useNavigate()
    const [form, setForm] = useState({ password: '', confirm: '' })
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [formError, setFormError] = useState<string | null>(null)
    const [expired, setExpired] = useState(false)
    const [loading, setLoading] = useState(false)

    if (!token || expired) {
        return (
            <AuthCard
                title="Link not valid"
                subtitle="This activation link is missing, expired or already used."
                footer={<Link to="/auth/register" className="auth-page__switch-link">Get a new activation link</Link>}
            >
                <span />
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
            await authApi.activate(token, form.password)
            toast.success('Account activated. Please sign in.')
            navigate({ to: '/auth/login', search: {} })
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.fieldErrors.new_password) setErrors({ password: err.fieldErrors.new_password })
                else if (err.status === 400) setExpired(true)
                else setFormError(err.message)
            } else {
                setFormError('Something went wrong. Please try again.')
            }
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthCard title="Activate your account" subtitle="Choose a password to finish setting up your account">
            <form onSubmit={handleSubmit} className="auth-page__form" noValidate>
                <Field type="password" placeholder="Password" autoComplete="new-password" value={form.password}
                       onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors({}) }} error={errors.password} />
                <Field type="password" placeholder="Confirm password" autoComplete="new-password" value={form.confirm}
                       onChange={(e) => { setForm({ ...form, confirm: e.target.value }); setErrors({}) }} error={errors.confirm} />
                <FormError message={formError} />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>Activate account</Button>
            </form>
        </AuthCard>
    )
}
