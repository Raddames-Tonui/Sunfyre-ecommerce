// Page for route `/auth/forgot-password`  ->  wired up in src/routes/auth/forgot-password.tsx
import React, { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { authApi } from '@/api/auth'
import { Button } from '@/components/ui/Button'
import { AuthCard, Field, FormError } from '@/components/auth/AuthCard'

export function ForgotPasswordPage() {
    const [email, setEmail] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [sent, setSent] = useState(false)

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!/\S+@\S+\.\S+/.test(email)) { setError('Valid email required'); return }
        setLoading(true)
        setError(null)
        try {
            await authApi.requestReset(email.trim())
            setSent(true)
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    if (sent) {
        return (
            <AuthCard
                title="Check your email"
                subtitle="If that email is registered, a reset link is on its way."
                footer={<Link to="/auth/login" className="auth-page__switch-link">Back to sign in</Link>}
            >
                <span />
            </AuthCard>
        )
    }

    return (
        <AuthCard
            title="Reset password"
            subtitle="Enter your email and we will send you a reset link"
            footer={<Link to="/auth/login" className="auth-page__switch-link">Back to sign in</Link>}
        >
            <form onSubmit={handleSubmit} className="auth-page__form" noValidate>
                <Field type="email" placeholder="Email Address" autoComplete="email" value={email}
                       onChange={(e) => { setEmail(e.target.value); setError(null) }} />
                <FormError message={error} />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>Send reset link</Button>
            </form>
        </AuthCard>
    )
}
