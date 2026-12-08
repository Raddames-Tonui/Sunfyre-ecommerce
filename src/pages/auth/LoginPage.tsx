// Page for route `/auth/login`  ->  wired up in src/routes/auth/login.tsx
import { useEffect } from 'react'
import { Link, getRouteApi, useNavigate, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { safeRedirect } from '@/auth/redirect'
import { useAuth } from '@/auth/useAuth'
import { useLoginForm } from '@/auth/useLoginForm'
import { Button } from '@components/ui/Button.tsx'
import '@css/routes/auth.css'

const routeApi = getRouteApi('/auth/login')

export function LoginPage() {
  const navigate = useNavigate()
  const router = useRouter()
  const { redirect } = routeApi.useSearch()
  const { isAuthenticated, gate } = useAuth()

  const { form, errors, formError, loading, captcha, update, newCaptcha, submit } = useLoginForm({
    onSignedIn: (firstName) => {
      toast.success(`Welcome back, ${firstName}!`)
    },
    onMfaRequired: () => {
      navigate({ to: '/auth/mfa-verify', search: { redirect } })
    },
  })

  // Leave this page as soon as there is a session. That covers signing in here, and also signing in
  // from another tab while this one was waiting. A gated session is moved by GateGuard instead.
  useEffect(() => {
    if (!isAuthenticated || gate) {
      return
    }

    const destination = safeRedirect(redirect)
    if (destination === '/') {
      navigate({ to: '/' })
    } else {
      router.history.push(destination)
    }
  }, [isAuthenticated, gate, redirect, navigate, router])

  return (
    <div className="auth-page">
      <div className="auth-page__bg" />
      <div className="auth-page__card">
        <div className="auth-page__logo">
          <span className="auth-page__logo-main">Heathrow</span>
        </div>
        <h1 className="auth-page__title">Sign in</h1>
        <p className="auth-page__sub">Sign in with your email address</p>

        <form onSubmit={submit} className="auth-page__form" noValidate>
          <div className="auth-field">
            <input
              type="email"
              placeholder="Email Address"
              autoComplete="username"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              className={`auth-input ${errors.email ? 'auth-input--err' : ''}`}
            />
            {errors.email && <p className="auth-field__error">{errors.email}</p>}
          </div>

          <div className="auth-field">
            <input
              type="password"
              placeholder="Password"
              autoComplete="current-password"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              className={`auth-input ${errors.password ? 'auth-input--err' : ''}`}
            />
            {errors.password && <p className="auth-field__error">{errors.password}</p>}
          </div>

          {captcha && (
            <>
              <p className="auth-page__sub">{captcha.display}</p>
              <div className="auth-field">
                <input
                  type="text"
                  placeholder="Your answer"
                  autoComplete="off"
                  value={form.captchaAnswer}
                  onChange={(event) => update('captchaAnswer', event.target.value)}
                  className={`auth-input ${errors.captchaAnswer ? 'auth-input--err' : ''}`}
                />
                {errors.captchaAnswer && <p className="auth-field__error">{errors.captchaAnswer}</p>}
              </div>
              <button type="button" className="auth-page__forgot" onClick={newCaptcha}>
                New question
              </button>
            </>
          )}

          {formError && <p className="auth-field__error" role="alert">{formError}</p>}

          <Link to="/auth/forgot-password" className="auth-page__forgot">
            Reset password &rarr;
          </Link>

          <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
            Sign In &rarr;
          </Button>
        </form>

        <p className="auth-page__switch">
          Don&apos;t have an account?{' '}
          <Link to="/auth/register" className="auth-page__switch-link">
            Register now &rarr;
          </Link>
        </p>
        <div className="auth-page__bears">🐻 🧸</div>
      </div>
    </div>
  )
}
