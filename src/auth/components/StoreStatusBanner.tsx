import { useMemo, useState } from 'react'
import { storeAvailability } from '../storeAvailability'
import { useSession } from '../useSession'
import './Banners.css'

/**
 * Tells a signed-in shopper when online ordering is not available for them (the store's product licence
 * is expired, the seats ran out, and so on). The wording comes from auth/storeAvailability.ts.
 *
 * It only informs. The server stays the authority and refuses what is not allowed. Dismissing hides it
 * until the page is loaded again.
 */
export function StoreStatusBanner() {
    const { context } = useSession()
    const [dismissedCode, setDismissedCode] = useState<string | null>(null)

    const availability = useMemo(() => storeAvailability(context), [context])

    if (availability.available || dismissedCode === availability.code) {
        return null
    }

    return (
        <div className="session-banner session-banner--error" role="status">
            <span>{availability.message}</span>
            <button
                type="button"
                className="session-banner__action"
                onClick={() => setDismissedCode(availability.code)}
            >
                Dismiss
            </button>
        </div>
    )
}
