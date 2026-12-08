import { useState } from 'react'
import { toast } from 'sonner'
import { authApi } from '@/api/auth'
import { useAuth } from '@/auth/useAuth'
import { ApiError } from '@/lib/http'
import { Button } from '@/components/ui/Button'

const MIN_PASSWORD_LENGTH = 8
const EMPTY_FORM = { current: '', next: '', confirm: '' }

/** The "Password" row of the profile page. Changes it through POST /auth/password/change. */
export function PasswordRow() {
    const { reload } = useAuth()

    const [editing, setEditing] = useState(false)
    const [form, setForm] = useState(EMPTY_FORM)
    const [saving, setSaving] = useState(false)

    const setField = (field: keyof typeof EMPTY_FORM, value: string) => {
        setForm((current) => ({ ...current, [field]: value }))
    }

    const close = () => {
        setEditing(false)
        setForm(EMPTY_FORM)
    }

    const save = async () => {
        if (!form.current) {
            toast.error('Enter your current password')
            return
        }
        if (form.next.length < MIN_PASSWORD_LENGTH) {
            toast.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
            return
        }
        if (form.next !== form.confirm) {
            toast.error('Passwords do not match')
            return
        }

        setSaving(true)
        try {
            await authApi.changePassword(form.current, form.next)
            toast.success('Password updated successfully')
            close()
            // The server may have changed the session (for example rotated it), so ask what it looks like now.
            await reload()
        } catch (err) {
            toast.error(err instanceof ApiError ? err.message : 'Could not update your password.')
        } finally {
            setSaving(false)
        }
    }

    if (!editing) {
        return (
            <div className="profile-row">
                <span className="profile-row__label">Password</span>
                <span className="profile-row__value">{'*'.repeat(10)}</span>
                <button type="button" className="profile-row__edit" onClick={() => setEditing(true)}>
                    Change password
                </button>
            </div>
        )
    }

    return (
        <div className="profile-row">
            <span className="profile-row__label">Password</span>
            <div className="profile-edit">
                <input
                    className="profile-input"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Current password"
                    value={form.current}
                    onChange={(event) => setField('current', event.target.value)}
                />
                <input
                    className="profile-input"
                    type="password"
                    autoComplete="new-password"
                    placeholder="New password"
                    value={form.next}
                    onChange={(event) => setField('next', event.target.value)}
                />
                <input
                    className="profile-input"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    value={form.confirm}
                    onChange={(event) => setField('confirm', event.target.value)}
                />
                <div className="profile-edit__actions">
                    <Button size="sm" variant="primary" loading={saving} onClick={save}>Save</Button>
                    <Button size="sm" variant="outline" onClick={close}>Cancel</Button>
                </div>
            </div>
        </div>
    )
}
