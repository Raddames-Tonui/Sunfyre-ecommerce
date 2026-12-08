import type { InputHTMLAttributes, ReactNode } from 'react'
import '../../css/routes/auth.css'

export function AuthCard({ title, subtitle, children, footer }: {
    title: string
    subtitle?: ReactNode
    children: ReactNode
    footer?: ReactNode
}) {
    return (
        <div className="auth-page">
            <div className="auth-page__bg" />
            <div className="auth-page__card">
                <div className="auth-page__logo">
                    <span className="auth-page__logo-main">Heathrow</span>
                </div>
                <h1 className="auth-page__title">{title}</h1>
                {subtitle && <p className="auth-page__sub">{subtitle}</p>}
                {children}
                {footer && <p className="auth-page__switch">{footer}</p>}
            </div>
        </div>
    )
}

export function Field({ error, ...input }: InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
    return (
        <div className="auth-field">
            <input {...input} className={`auth-input ${error ? 'auth-input--err' : ''}`} />
            {error && <p className="auth-field__error">{error}</p>}
        </div>
    )
}

export function FormError({ message }: { message?: string | null }) {
    if (!message) return null
    return <p className="auth-field__error" role="alert">{message}</p>
}