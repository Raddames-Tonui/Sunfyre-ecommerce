// Page for route `/account/profile`  ->  wired up in src/routes/account.profile.tsx
import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useAuth } from '@/auth/useAuth'
import { useCommerceStore } from '@/store/commerceStore'
import { Button } from '@/components/ui/Button'
import { PasswordRow } from '@/components/account/PasswordRow'
import { TimeZoneSettings } from '@/components/account/TimeZoneSettings'
import { TwoStepRow } from '@/components/account/TwoStepRow'
import { maskEmail } from '@/lib/utils'
import '@css/routes/account.css'

const TITLES = ['Mr', 'Mrs', 'Ms', 'Miss', 'Dr', 'Prof']
const NOT_PROVIDED = 'Not provided'

export function ProfilePage() {
  const { user, isAuthenticated } = useAuth()
  const title = useCommerceStore((state) => state.title)
  const setTitle = useCommerceStore((state) => state.setTitle)
  const navigate = useNavigate()

  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(title ?? '')

  if (!isAuthenticated) {
    navigate({ to: '/auth/login' })
    return null
  }

  const saveTitle = () => {
    setTitle(titleDraft || null)
    setEditingTitle(false)
    toast.success('Profile updated successfully')
  }

  const phone = user?.phone || NOT_PROVIDED
  const shownTitle = title || NOT_PROVIDED

  return (
    <div className="account-page">
      <div className="account-page__hero">
        <div className="container">
          <nav className="account-breadcrumb">
            <Link to="/account">My Account</Link>
            <span>/</span>
            <span>My Profile</span>
          </nav>
          <h1 className="account-page__title">My Profile</h1>
        </div>
      </div>

      <div className="container account-page__body">
        {/* Account security */}
        <div className="profile-section">
          <h2 className="profile-section__title" style={{ color: 'var(--color-brand-purple)' }}>
            Account security
          </h2>

          <div className="profile-row">
            <span className="profile-row__label">Name</span>
            <span className="profile-row__value">{user?.firstName} {user?.lastName}</span>
          </div>
          <div className="profile-divider" />

          <div className="profile-row">
            <span className="profile-row__label">Email</span>
            <span className="profile-row__value">{maskEmail(user?.email || '')}</span>
          </div>
          <p className="profile-note">
            To change your name or email address, please <Link to="/help">contact us</Link>.
          </p>
          <div className="profile-divider" />

          <PasswordRow />
          <div className="profile-divider" />

          <TwoStepRow />
        </div>

        {/* Personal information */}
        <div className="profile-section" style={{ marginTop: 'var(--space-6)' }}>
          <div className="profile-section__head">
            <h2 className="profile-section__title" style={{ color: 'var(--color-brand-purple)' }}>
              Personal Information
            </h2>
            {!editingTitle && (
              <button
                type="button"
                className="profile-row__edit"
                onClick={() => {
                  setTitleDraft(title ?? '')
                  setEditingTitle(true)
                }}
              >
                Edit title
              </button>
            )}
          </div>

          {editingTitle ? (
            <div className="profile-edit">
              <div className="profile-field">
                <label className="profile-field__label" htmlFor="profile-title">Title</label>
                <select
                  id="profile-title"
                  className="profile-input"
                  value={titleDraft}
                  onChange={(event) => setTitleDraft(event.target.value)}
                >
                  <option value="">{NOT_PROVIDED}</option>
                  {TITLES.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>
              <div className="profile-edit__actions">
                <Button size="sm" variant="primary" onClick={saveTitle}>Save</Button>
                <Button size="sm" variant="outline" onClick={() => setEditingTitle(false)}>Cancel</Button>
              </div>
            </div>
          ) : (
            <div className="profile-personal-grid">
              {[['Title', shownTitle], ['Phone', phone]].map(([label, value]) => (
                <div key={label} className="profile-row">
                  <span className="profile-row__label">{label}</span>
                  <span
                    className="profile-row__value"
                    style={{ color: value === NOT_PROVIDED ? 'var(--color-grey-300)' : undefined }}
                  >
                    {value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <TimeZoneSettings />
      </div>
    </div>
  )
}
