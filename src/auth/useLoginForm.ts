import { useState, type FormEvent } from 'react'
import { authApi } from '@/api/auth'
import { ApiError } from '@/lib/http'
import { fTime } from '@/time/format'
import { signIn } from './authActions'
import { setCaptcha } from './sessionStore'
import { useSession } from './useSession'

interface FormValues {
    email: string
    password: string
    captchaAnswer: string
}

interface Options {
    /** The shopper is signed in. Navigation is the caller's business. */
    onSignedIn: (firstName: string) => void
    /** A second step is needed. The challenge is already stored for the MFA page. */
    onMfaRequired: () => void
}

const EMPTY_FORM: FormValues = { email: '', password: '', captchaAnswer: '' }

/**
 * The sign in form's state and behaviour, shared by the sign in PAGE and the sign in MODAL so the two
 * cannot drift apart. It knows nothing about how the form looks.
 *
 * The captcha comes from the session store. GET /platform/login-context already carries one when the
 * server wants it, so the form opens complete, and a wrong answer brings a fresh one.
 */
export function useLoginForm({ onSignedIn, onMfaRequired }: Options) {
    const { login } = useSession()
    const captcha = login?.captcha ?? null

    const [form, setForm] = useState<FormValues>(EMPTY_FORM)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [formError, setFormError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    function update(field: keyof FormValues, value: string): void {
        setForm((current) => ({ ...current, [field]: value }))
        setErrors((current) => ({ ...current, [field]: '' }))
        setFormError(null)
    }

    /** A captcha works once, so a new question replaces the old one. */
    async function newCaptcha(): Promise<void> {
        try {
            setCaptcha(await authApi.captcha())
            update('captchaAnswer', '')
        } catch {
            // keep the old question
        }
    }

    function validate(): Record<string, string> {
        const found: Record<string, string> = {}
        if (!form.email.trim()) {
            found.email = 'Required'
        }
        if (!form.password) {
            found.password = 'Required'
        }
        if (captcha && !form.captchaAnswer.trim()) {
            found.captchaAnswer = 'Required'
        }
        return found
    }

    async function attemptSignIn(): Promise<void> {
        const outcome = await signIn({
            email: form.email.trim(),
            password: form.password,
            captcha: captcha ? { id: captcha.captcha_id, answer: form.captchaAnswer.trim() } : undefined,
        })

        switch (outcome.kind) {
            case 'success':
                onSignedIn(outcome.data.user.first_name)
                break

            case 'mfa':
                onMfaRequired()
                break

            case 'captcha':
                // The server wants proof first. Use the one it sent, or ask for one.
                if (outcome.captcha) {
                    setCaptcha(outcome.captcha)
                } else {
                    await newCaptcha()
                }
                setForm((current) => ({ ...current, captchaAnswer: '' }))
                setFormError('Please answer the question below to continue.')
                break

            case 'locked':
                setFormError(
                    outcome.lockedUntil
                        ? `Too many attempts. Try again after ${fTime(outcome.lockedUntil)}.`
                        : outcome.message,
                )
                break

            case 'error':
                setFormError(outcome.message)
                setErrors(outcome.fieldErrors)
                break
        }
    }

    async function submit(event: FormEvent): Promise<void> {
        event.preventDefault()
        if (loading) {
            return
        }

        const found = validate()
        if (Object.keys(found).length > 0) {
            setErrors(found)
            return
        }

        setLoading(true)
        setFormError(null)
        try {
            await attemptSignIn()
        } catch (err) {
            setFormError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    return { form, errors, formError, loading, captcha, update, newCaptcha, submit }
}
