import { useState } from 'react'
import { toast } from 'sonner'
import { profileApi } from '@/api/profile'
import { useAuth } from '@/auth/useAuth'
import { zoneSource, type ZoneSource } from '@/auth/userZone'
import { ApiError } from '@/lib/http'
import { fDateLong, fTimeSec } from '@/time/format'
import { useTimeConfig } from '@/time/timeStore'
import { useDeviceZone } from '@/time/useDeviceZone'
import { useNow } from '@/time/useNow'
import { isDst, offsetLabel, zoneLongName } from '@/time/zones'
import { Button } from '@/components/ui/Button'
import { ZonePicker } from './ZonePicker'
import './TimeZoneSettings.css'

/** Which rule picked the zone, in words the shopper understands. */
const SOURCE_TEXT: Record<ZoneSource, string> = {
    own: 'You chose this time zone.',
    device: 'Taken from this device. It follows your device if you travel.',
    saved: 'The time zone saved on your account.',
    company: 'The store default, because this device does not report a time zone.',
    utc: 'No time zone is known, so UTC is used.',
}

type ClockChoice = '' | '12H' | '24H'

/**
 * Time zone and clock format, on the profile page.
 *
 * A shopper sees times in THEIR zone: the one they pick here, otherwise the one this device reports. The
 * store's own zone is only a last resort. Picking a zone saves it as a deliberate choice (source USER), so
 * detection never overwrites it. "Follow my device" removes the choice, and detection takes over again.
 */
export function TimeZoneSettings() {
    const { apiUser, app, patchUser, reload } = useAuth()
    const { zone } = useTimeConfig()
    const device = useDeviceZone()
    const now = useNow()
    const [saving, setSaving] = useState(false)

    if (!apiUser) {
        return null
    }

    const companyZone = app.company_time_zone ?? apiUser.company_time_zone ?? null
    const source = zoneSource({ user: apiUser, companyZone, deviceZone: device })
    const clockChoice: ClockChoice = apiUser.time_format ?? ''

    const explainFailure = (err: unknown, fallback: string) => {
        toast.error(err instanceof ApiError ? err.message : fallback)
    }

    const chooseZone = async (next: string) => {
        if (next === zone && source === 'own') {
            return
        }

        setSaving(true)
        try {
            await profileApi.setTimeZone(next, 'USER')
            patchUser({ timezone: next, timezone_source: 'USER', effective_time_zone: next })
            toast.success(`Times now show in ${next.replace(/_/g, ' ')}.`)
        } catch (err) {
            explainFailure(err, 'Could not save your time zone.')
        } finally {
            setSaving(false)
        }
    }

    const followDevice = async () => {
        setSaving(true)
        try {
            await profileApi.resetTimeZone()
            const result = await reload()
            if (result === 'ok') {
                toast.success('Times now follow this device.')
            }
        } catch (err) {
            explainFailure(err, 'Could not change your time zone.')
        } finally {
            setSaving(false)
        }
    }

    const chooseClock = async (value: ClockChoice) => {
        const next = value === '' ? null : value
        try {
            await profileApi.setPreferences({ time_format: next })
            patchUser({ time_format: next })
        } catch (err) {
            explainFailure(err, 'Could not save your clock setting.')
        }
    }

    return (
        <div className="profile-section" style={{ marginTop: 'var(--space-6)' }}>
            <div className="profile-section__head">
                <h2 className="profile-section__title" style={{ color: 'var(--color-brand-purple)' }}>
                    Time zone
                </h2>
            </div>

            <div className="tz-now" aria-live="off">
                <span className="tz-now__time">{fTimeSec(now)}</span>
                <span className="tz-now__date">{fDateLong(now)}</span>
                <span className="tz-now__zone">
                    {zone.replace(/_/g, ' ')} &middot; {zoneLongName(zone, now)} &middot; {offsetLabel(zone, now)}
                    {isDst(zone, now) ? ' (daylight saving)' : ''}
                </span>
            </div>
            <p className="profile-note">{SOURCE_TEXT[source]}</p>

            <div className="profile-edit__row" style={{ marginTop: 'var(--space-4)' }}>
                <div className="profile-field">
                    <label className="profile-field__label" htmlFor="tz-zone">Time zone</label>
                    <ZonePicker id="tz-zone" value={zone} disabled={saving} onChange={(next) => void chooseZone(next)} />
                </div>
                <div className="profile-field">
                    <label className="profile-field__label" htmlFor="tz-clock">Clock</label>
                    <select
                        id="tz-clock"
                        className="profile-input"
                        value={clockChoice}
                        onChange={(event) => void chooseClock(event.target.value as ClockChoice)}
                    >
                        <option value="">Follow my language</option>
                        <option value="24H">24 hour</option>
                        <option value="12H">12 hour (am and pm)</option>
                    </select>
                </div>
            </div>

            {source === 'own' && (
                <div className="profile-edit__actions" style={{ marginTop: 'var(--space-4)' }}>
                    <Button size="sm" variant="outline" loading={saving} onClick={followDevice}>
                        Follow my device automatically
                    </Button>
                </div>
            )}
        </div>
    )
}
