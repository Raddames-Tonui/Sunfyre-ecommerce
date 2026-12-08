import { useAuth } from '../useAuth'
import './Banners.css'

/**
 * Shown at the top of every page while the first load could not reach the server.
 *
 * The shopper has NOT been signed out: the server was simply not reachable, so the storefront cannot tell
 * who they are yet. Browsing still works. "Try again" asks the server once more.
 */
export function ConnectionBanner() {
    const { status, retryBoot } = useAuth()

    if (status !== 'unreachable') {
        return null
    }

    return (
        <div className="session-banner session-banner--warning" role="alert">
            <span>
                We cannot reach the server right now. You have not been signed out, and some features may not work until
                the connection is back.
            </span>
            <button type="button" className="session-banner__action" onClick={() => void retryBoot()}>
                Try again
            </button>
        </div>
    )
}
