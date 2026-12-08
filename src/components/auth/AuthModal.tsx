import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { authApi } from '@/api/auth.ts'
import { useAuth } from '@/auth/useAuth'
import { useLoginForm } from '@/auth/useLoginForm'
import { ApiError } from '@/lib/http.ts'
import { env } from '@/lib/env.ts'
import { Button } from '@components/ui/Button.tsx'
import './AuthModal.css'

type Mode = 'login' | 'register'

interface Props {
  onClose: () => void
  onSuccess?: () => void
  defaultMode?: Mode
}

const EMPTY_REGISTER_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
}

/**
 * Sign in and register in a dialog, for the places that ask a visitor to sign in without leaving the page
 * (the cart, the wishlist, checkout). The sign in half is the same hook the sign in page uses.
 */
export const AuthModal: React.FC<Props> = ({ onClose, onSuccess, defaultMode = 'login' }) => {
  const navigate = useNavigate()
  const router = useRouter()

  const { isAuthenticated } = useAuth()
  const [mode, setMode] = useState<Mode>(defaultMode)

  // ---- sign in: the shared form logic ----
  const loginForm = useLoginForm({
    onSignedIn: (firstName) => {
      toast.success(`Welcome back, ${firstName}!`)
      onSuccess?.()
      onClose()
    },
    onMfaRequired: () => {
      // The challenge is stored, and the MFA page picks it up. Come back to this page afterwards.
      const href = router.state.location.href
      navigate({ to: '/auth/mfa-verify', search: { redirect: href === '/' ? undefined : href } })
      onClose()
    },
  })

  // ---- register ----
  const [registerForm, setRegisterForm] = useState(EMPTY_REGISTER_FORM)
  const [registerErrors, setRegisterErrors] = useState<Record<string, string>>({})
  const [registerError, setRegisterError] = useState<string | null>(null)
  const [registering, setRegistering] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)

  // Signed in somewhere else (another tab) while this dialog was open: nothing left to ask.
  useEffect(() => {
    if (isAuthenticated) {
      onClose()
    }
  }, [isAuthenticated, onClose])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const updateRegister = (field: keyof typeof registerForm, value: string) => {
    setRegisterForm((current) => ({ ...current, [field]: value }))
    setRegisterErrors((current) => ({ ...current, [field]: '' }))
    setRegisterError(null)
  }

  const switchMode = (next: Mode) => {
    setMode(next)
    setRegisterErrors({})
    setRegisterError(null)
    setSentTo(null)
  }

  const submitRegister = async (event: React.FormEvent) => {
    event.preventDefault()
    if (registering) {
      return
    }

    const found: Record<string, string> = {}
    if (!registerForm.first_name.trim()) {
      found.first_name = 'Required'
    }
    if (!registerForm.last_name.trim()) {
      found.last_name = 'Required'
    }
    if (!/\S+@\S+\.\S+/.test(registerForm.email)) {
      found.email = 'Valid email required'
    }
    if (Object.keys(found).length > 0) {
      setRegisterErrors(found)
      return
    }

    setRegistering(true)
    setRegisterError(null)
    try {
      const email = registerForm.email.trim()
      await authApi.register({
        first_name: registerForm.first_name.trim(),
        last_name: registerForm.last_name.trim(),
        email,
        phone: registerForm.phone.trim() || undefined,
      })
      // No password and no session yet: the shopper activates the account from the emailed link.
      setSentTo(email)
    } catch (err) {
      if (err instanceof ApiError) {
        setRegisterErrors(err.fieldErrors)
        setRegisterError(Object.keys(err.fieldErrors).length > 0 ? null : err.message)
      } else {
        setRegisterError('Something went wrong. Please try again.')
      }
    } finally {
      setRegistering(false)
    }
  }

  const loginClass = (field: string) => {
    return `auth-form__input ${loginForm.errors[field] ? 'auth-form__input--error' : ''}`
  }
  const registerClass = (field: string) => {
    return `auth-form__input ${registerErrors[field] ? 'auth-form__input--error' : ''}`
  }

  /* ---------- what the dialog shows ---------- */

  let body: React.ReactNode

  if (mode === 'register' && !env.selfRegistration) {
    body = (
      <>
        <h2 className="auth-modal__title" id="auth-modal-title">Create account</h2>
        <p className="auth-modal__sub">
          Accounts are created by invitation. Please use the link in your invitation email.
        </p>
        <div className="auth-modal__switch">
          <button type="button" onClick={() => switchMode('login')} className="auth-modal__switch-btn">
            Back to sign in &rarr;
          </button>
        </div>
      </>
    )
  } else if (mode === 'register' && sentTo) {
    body = (
      <>
        <h2 className="auth-modal__title" id="auth-modal-title">Check your email</h2>
        <p className="auth-modal__sub">
          If <strong>{sentTo}</strong> can be registered, we have sent a link to activate your account and
          choose a password.
        </p>
        <p className="auth-modal__sub">
          Nothing arrived? Check your spam folder, or go back and submit the form again to get a fresh link.
        </p>
        <div className="auth-modal__switch">
          <button type="button" onClick={() => setSentTo(null)} className="auth-modal__switch-btn">
            &larr; Submit again
          </button>{' '}
          <button type="button" onClick={() => switchMode('login')} className="auth-modal__switch-btn">
            Back to sign in &rarr;
          </button>
        </div>
      </>
    )
  } else if (mode === 'login') {
    body = (
      <>
        <h2 className="auth-modal__title" id="auth-modal-title">Sign in</h2>
        <p className="auth-modal__sub">Sign in with your email address</p>

        <form onSubmit={loginForm.submit} className="auth-form" noValidate>
          <div className="auth-form__field">
            <input
              type="email"
              placeholder="Email Address"
              autoComplete="username"
              value={loginForm.form.email}
              onChange={(event) => loginForm.update('email', event.target.value)}
              className={loginClass('email')}
            />
            {loginForm.errors.email && <p className="auth-form__error">{loginForm.errors.email}</p>}
          </div>

          <div className="auth-form__field">
            <input
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              value={loginForm.form.password}
              onChange={(event) => loginForm.update('password', event.target.value)}
              className={loginClass('password')}
            />
            {loginForm.errors.password && <p className="auth-form__error">{loginForm.errors.password}</p>}
          </div>

          {loginForm.captcha && (
            <>
              <p className="auth-modal__sub">{loginForm.captcha.display}</p>
              <div className="auth-form__field">
                <input
                  type="text"
                  placeholder="Your answer"
                  autoComplete="off"
                  value={loginForm.form.captchaAnswer}
                  onChange={(event) => loginForm.update('captchaAnswer', event.target.value)}
                  className={loginClass('captchaAnswer')}
                />
                {loginForm.errors.captchaAnswer && (
                  <p className="auth-form__error">{loginForm.errors.captchaAnswer}</p>
                )}
              </div>
              <button type="button" className="auth-modal__switch-btn" onClick={loginForm.newCaptcha}>
                New question
              </button>
            </>
          )}

          {loginForm.formError && <p className="auth-form__error" role="alert">{loginForm.formError}</p>}

          <Link to="/auth/forgot-password" className="auth-modal__switch-btn" onClick={onClose}>
            Reset password &rarr;
          </Link>

          <Button type="submit" variant="primary" size="lg" fullWidth loading={loginForm.loading}>
            Sign In &rarr;
          </Button>
        </form>

        <div className="auth-modal__switch">
          Don&apos;t have an account?{' '}
          <button type="button" onClick={() => switchMode('register')} className="auth-modal__switch-btn">
            Register now &rarr;
          </button>
        </div>
      </>
    )
  } else {
    body = (
      <>
        <h2 className="auth-modal__title" id="auth-modal-title">Create account</h2>
        <p className="auth-modal__sub">Join Heathrow Reserve &amp; Collect</p>

        <form onSubmit={submitRegister} className="auth-form" noValidate>
          <div className="auth-form__row">
            <div className="auth-form__field">
              <input
                type="text"
                placeholder="First Name"
                autoComplete="given-name"
                value={registerForm.first_name}
                onChange={(event) => updateRegister('first_name', event.target.value)}
                className={registerClass('first_name')}
              />
              {registerErrors.first_name && <p className="auth-form__error">{registerErrors.first_name}</p>}
            </div>
            <div className="auth-form__field">
              <input
                type="text"
                placeholder="Last Name"
                autoComplete="family-name"
                value={registerForm.last_name}
                onChange={(event) => updateRegister('last_name', event.target.value)}
                className={registerClass('last_name')}
              />
              {registerErrors.last_name && <p className="auth-form__error">{registerErrors.last_name}</p>}
            </div>
          </div>

          <div className="auth-form__field">
            <input
              type="email"
              placeholder="Email Address"
              autoComplete="email"
              value={registerForm.email}
              onChange={(event) => updateRegister('email', event.target.value)}
              className={registerClass('email')}
            />
            {registerErrors.email && <p className="auth-form__error">{registerErrors.email}</p>}
          </div>

          <div className="auth-form__field">
            <input
              type="tel"
              placeholder="Phone (optional)"
              autoComplete="tel"
              value={registerForm.phone}
              onChange={(event) => updateRegister('phone', event.target.value)}
              className={registerClass('phone')}
            />
            {registerErrors.phone && <p className="auth-form__error">{registerErrors.phone}</p>}
          </div>

          {registerError && <p className="auth-form__error" role="alert">{registerError}</p>}

          <Button type="submit" variant="primary" size="lg" fullWidth loading={registering}>
            Create Account &rarr;
          </Button>
        </form>

        <div className="auth-modal__switch">
          Already registered?{' '}
          <button type="button" onClick={() => switchMode('login')} className="auth-modal__switch-btn">
            Sign in &rarr;
          </button>
        </div>
      </>
    )
  }

  return (
    <div className="auth-modal-overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
        <div className="auth-modal__header">
          <div className="auth-modal__logo">
            <span className="auth-modal__logo-main">Heathrow</span>
          </div>
          <button type="button" className="auth-modal__close" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="auth-modal__body">{body}</div>

        <div className="auth-modal__bears">
          <div className="auth-modal__bear auth-modal__bear--left">🐻</div>
          <div className="auth-modal__bear auth-modal__bear--right">🧸</div>
        </div>
      </div>
    </div>
  )
}
