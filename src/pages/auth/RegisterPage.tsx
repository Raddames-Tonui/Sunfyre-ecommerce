// Page for route `/auth/register`  ->  wired up in src/routes/auth/register.tsx
import React, { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { authApi } from '@/api/auth.ts'
import { ApiError } from '@/lib/http.ts'
import { env } from '@/lib/env.ts'
import { Button } from '@components/ui/Button.tsx'
import '@css/routes/auth.css'

export function RegisterPage() {
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  const upd = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrors((e) => ({ ...e, [k]: '' }))
    setFormError(null)
  }

  if (!env.selfRegistration) {
    return (
        <div className="auth-page">
          <div className="auth-page__bg" />
          <div className="auth-page__card">
            <div className="auth-page__logo">
              <span className="auth-page__logo-main">Heathrow</span>
            </div>
            <h1 className="auth-page__title">Create account</h1>
            <p className="auth-page__sub">
              Accounts are created by invitation. Please use the link in your invitation email.
            </p>
            <p className="auth-page__switch">
              <Link to="/auth/login" className="auth-page__switch-link">
                Back to sign in →
              </Link>
            </p>
            <div className="auth-page__bears">🐻 🧸</div>
          </div>
        </div>
    )
  }

  if (sentTo) {
    return (
        <div className="auth-page">
          <div className="auth-page__bg" />
          <div className="auth-page__card">
            <div className="auth-page__logo">
              <span className="auth-page__logo-main">Heathrow</span>
            </div>
            <h1 className="auth-page__title">Check your email</h1>
            <p className="auth-page__sub">
              If <strong>{sentTo}</strong> can be registered, we have sent a link to activate your
              account and choose a password.
            </p>
            <p className="auth-page__sub">
              Nothing arrived? Check your spam folder, or submit this form again to get a fresh link.
            </p>
            <p className="auth-page__switch">
              <Link to="/auth/login" className="auth-page__switch-link">
                Back to sign in →
              </Link>
            </p>
            <div className="auth-page__bears">🐻 🧸</div>
          </div>
        </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!form.first_name.trim()) errs.first_name = 'Required'
    if (!form.last_name.trim()) errs.last_name = 'Required'
    if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Valid email required'
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }

    setLoading(true)
    try {
      await authApi.register({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
      })
      setSentTo(form.email.trim())
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors)
        setFormError(Object.keys(err.fieldErrors).length ? null : err.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
      <div className="auth-page">
        <div className="auth-page__bg" />
        <div className="auth-page__card">
          <div className="auth-page__logo">
            <span className="auth-page__logo-main">Heathrow</span>
          </div>
          <h1 className="auth-page__title">Create account</h1>
          <p className="auth-page__sub">Join Heathrow Reserve &amp; Collect</p>

          <form onSubmit={handleSubmit} className="auth-page__form" noValidate>
            <div className="auth-page__form-row">
              <div className="auth-field">
                <input
                    type="text"
                    placeholder="First Name"
                    autoComplete="given-name"
                    value={form.first_name}
                    onChange={(e) => upd('first_name', e.target.value)}
                    className={`auth-input ${errors.first_name ? 'auth-input--err' : ''}`}
                />
                {errors.first_name && <p className="auth-field__error">{errors.first_name}</p>}
              </div>

              <div className="auth-field">
                <input
                    type="text"
                    placeholder="Last Name"
                    autoComplete="family-name"
                    value={form.last_name}
                    onChange={(e) => upd('last_name', e.target.value)}
                    className={`auth-input ${errors.last_name ? 'auth-input--err' : ''}`}
                />
                {errors.last_name && <p className="auth-field__error">{errors.last_name}</p>}
              </div>
            </div>

            <div className="auth-field">
              <input
                  type="email"
                  placeholder="Email Address"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => upd('email', e.target.value)}
                  className={`auth-input ${errors.email ? 'auth-input--err' : ''}`}
              />
              {errors.email && <p className="auth-field__error">{errors.email}</p>}
            </div>

            <div className="auth-field">
              <input
                  type="tel"
                  placeholder="Phone (optional)"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => upd('phone', e.target.value)}
                  className={`auth-input ${errors.phone ? 'auth-input--err' : ''}`}
              />
              {errors.phone && <p className="auth-field__error">{errors.phone}</p>}
            </div>

            {formError && <p className="auth-field__error">{formError}</p>}

            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
              Create Account →
            </Button>
          </form>

          <p className="auth-page__switch">
            Already registered?{' '}
            <Link to="/auth/login" className="auth-page__switch-link">
              Sign in →
            </Link>
          </p>
          <div className="auth-page__bears">🐻 🧸</div>
        </div>
      </div>
  )
}
