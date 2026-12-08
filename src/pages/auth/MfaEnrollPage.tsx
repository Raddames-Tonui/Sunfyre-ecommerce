// Page for route `/auth/mfa-enroll`  ->  wired up in src/routes/auth/mfa-enroll.tsx
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'sonner'
import { authApi } from '@/api/auth'
import { gatePath } from '@/auth/authEvents'
import type { Gate } from '@/auth/types'
import { useAuth } from '@/auth/useAuth'
import { ApiError } from '@/lib/http'
import { Button } from '@/components/ui/Button'
import { AuthCard, Field, FormError } from '@/components/auth/AuthCard'

type Step = 'start' | 'scan' | 'codes'

/**
 * Three steps, the same as sunfyre-web:
 *   start  a normal session gives its password again. A gated session (MFA_ENROLL) already proved it.
 *   scan   scan the QR code (or type the key) and enter the 6 digit code it shows.
 *   codes  the backup codes, shown once.
 */
export function MfaEnrollPage() {
    const { status, isAuthenticated, gate, reload, setGate, logout } = useAuth()
    const navigate = useNavigate()

    const [step, setStep] = useState<Step>('start')
    const [password, setPassword] = useState('')
    const [secret, setSecret] = useState('')
    const [otpauthUri, setOtpauthUri] = useState('')
    const [code, setCode] = useState('')
    const [backupCodes, setBackupCodes] = useState<string[]>([])
    const [error, setError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)

    // The gate the server answered with after the code was accepted: where to go once the codes are saved.
    const gateAfterEnrol = useRef<Gate | null>(null)

    const gatedForEnrol = gate === 'MFA_ENROLL'

    // The session ended while the person was here.
    useEffect(() => {
        if (status === 'ready' && !isAuthenticated) {
            navigate({ to: '/auth/login', search: { redirect: undefined } })
        }
    }, [status, isAuthenticated, navigate])

    const messageOf = (err: unknown, fallback: string): string => {
        return err instanceof ApiError ? err.message : fallback
    }

    const begin = async () => {
        setError(null)
        setBusy(true)
        try {
            const started = await authApi.mfaEnrollBegin(gatedForEnrol ? undefined : password)
            setSecret(started.secret)
            setOtpauthUri(started.otpauth_uri)
            setCode('')
            setStep('scan')
        } catch (err) {
            setError(messageOf(err, 'Could not start the setup.'))
        } finally {
            setBusy(false)
        }
    }

    const handleStart = (event: FormEvent) => {
        event.preventDefault()
        if (!gatedForEnrol && !password) {
            setError('Enter your current password.')
            return
        }
        void begin()
    }

    const handleConfirm = async (event: FormEvent) => {
        event.preventDefault()
        if (!code.trim()) {
            setError('Enter the code.')
            return
        }

        setError(null)
        setBusy(true)
        try {
            const result = await authApi.mfaEnrollConfirm(code.trim())
            setBackupCodes(result.backup_codes)
            gateAfterEnrol.current = result.gate
            setGate(result.gate)
            await reload()
            setStep('codes')
        } catch (err) {
            setError(messageOf(err, 'That code did not match. Check your app and try again.'))
        } finally {
            setBusy(false)
        }
    }

    const copyCodes = async () => {
        try {
            await navigator.clipboard.writeText(backupCodes.join('\n'))
            toast.success('Backup codes copied.')
        } catch {
            toast.error('Could not copy. Use Download instead.')
        }
    }

    const downloadCodes = () => {
        const blob = new Blob([backupCodes.join('\n') + '\n'], { type: 'text/plain' })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = 'heathrow-backup-codes.txt'
        link.click()
        URL.revokeObjectURL(link.href)
    }

    const finish = () => {
        toast.success('Two-step verification is on.')
        const next = gateAfterEnrol.current
        navigate({ to: next ? gatePath(next) : '/account/profile', replace: true })
    }

    /* ---------- step 3: the backup codes ---------- */

    if (step === 'codes') {
        return (
            <AuthCard
                title="Save your backup codes"
                subtitle="Each code works once if you lose your authenticator app. They will not be shown again."
            >
                <ul style={{ columns: 2, listStyle: 'none', padding: 0, margin: '0 0 var(--space-4)', fontFamily: 'monospace' }}>
                    {backupCodes.map((backupCode) => (
                        <li key={backupCode}>{backupCode}</li>
                    ))}
                </ul>
                <div className="auth-page__form">
                    <Button type="button" variant="outline" fullWidth onClick={() => void copyCodes()}>Copy</Button>
                    <Button type="button" variant="outline" fullWidth onClick={downloadCodes}>Download</Button>
                    <Button type="button" variant="primary" size="lg" fullWidth onClick={finish}>
                        I saved them, continue
                    </Button>
                </div>
            </AuthCard>
        )
    }

    const subtitle = gatedForEnrol
        ? 'Your account needs an authenticator app before you continue.'
        : 'Protect your account with an authenticator app.'

    /* ---------- step 1: start ---------- */

    if (step === 'start') {
        return (
            <AuthCard title="Set up two-step verification" subtitle={subtitle}>
                <form onSubmit={handleStart} className="auth-page__form" noValidate>
                    {!gatedForEnrol && (
                        <Field
                            type="password"
                            placeholder="Current password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(event) => {
                                setPassword(event.target.value)
                                setError(null)
                            }}
                        />
                    )}
                    <FormError message={error} />
                    <Button type="submit" variant="primary" size="lg" fullWidth loading={busy}>Continue</Button>
                    {gatedForEnrol && (
                        <Button type="button" variant="outline" fullWidth onClick={() => void logout()}>
                            Sign out
                        </Button>
                    )}
                </form>
            </AuthCard>
        )
    }

    /* ---------- step 2: scan ---------- */

    return (
        <AuthCard
            title="Set up two-step verification"
            subtitle="Scan the code with your authenticator app, then enter the 6 digit code it shows."
        >
            <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-2)', background: '#fff', borderRadius: 8 }}>
                <QRCodeSVG value={otpauthUri} size={160} />
            </div>
            <p className="auth-page__sub" style={{ marginTop: 'var(--space-3)' }}>
                Cannot scan? Enter this key by hand: <code style={{ wordBreak: 'break-all' }}>{secret}</code>
            </p>

            <form onSubmit={handleConfirm} className="auth-page__form" noValidate>
                <Field
                    inputMode="numeric"
                    placeholder="6 digit code"
                    autoComplete="one-time-code"
                    autoFocus
                    value={code}
                    onChange={(event) => {
                        setCode(event.target.value)
                        setError(null)
                    }}
                />
                <FormError message={error} />
                <Button type="submit" variant="primary" size="lg" fullWidth loading={busy}>Turn on</Button>
                <Button type="button" variant="outline" fullWidth disabled={busy} onClick={() => void begin()}>
                    Start over
                </Button>
            </form>
        </AuthCard>
    )
}
