import { useEffect } from 'react'
import { toast } from 'sonner'
import { GATE_EVENT, SESSION_ENDED_EVENT, takeLogoutReason } from '../authEvents'
import { listenToOtherTabs } from '../crossTab'
import { boot, endSession, getSessionState, reload, setGate } from '../sessionStore'
import type { Gate } from '../types'
import { useSession } from '../useSession'

/**
 * Renders nothing. Connects the session store to the outside world, once, at the root of the app:
 *
 * - starts the first load (it runs once however many times React mounts this, StrictMode included);
 * - turns the HTTP layer's window events into store changes (a gate, a dead session);
 * - follows sign in and sign out in the other tabs;
 * - tells the shopper, once, when a session ended without them asking (expired, or idle).
 */
export function AuthRuntime() {
    const { status, context } = useSession()

    // The first load.
    useEffect(() => {
        void boot()
    }, [])

    // The HTTP layer reports a gate or a dead session as a window event.
    useEffect(() => {
        const onGate = (event: Event) => {
            setGate((event as CustomEvent<Gate>).detail)
        }

        const onSessionEnded = () => {
            if (getSessionState().context) {
                endSession()
            } else {
                // Already signed out: drop the reason the HTTP layer just stored, it is not news.
                takeLogoutReason()
            }
        }

        window.addEventListener(GATE_EVENT, onGate)
        window.addEventListener(SESSION_ENDED_EVENT, onSessionEnded)
        return () => {
            window.removeEventListener(GATE_EVENT, onGate)
            window.removeEventListener(SESSION_ENDED_EVENT, onSessionEnded)
        }
    }, [])

    // Another tab signed in or out. Each tab asks the server for the truth itself.
    useEffect(() => {
        return listenToOtherTabs((message) => {
            if (message === 'logout') {
                endSession()
            } else {
                void reload()
            }
        })
    }, [])

    // A session that ended on its own: say so once. A sign out the person asked for stores no reason.
    useEffect(() => {
        if (status !== 'ready' || context) {
            return
        }

        const reason = takeLogoutReason()
        if (reason === 'idle') {
            toast.info('You were signed out because you were inactive.')
        } else if (reason === 'expired') {
            toast.info('Your session ended. Please sign in again.')
        }
    }, [status, context])

    return null
}
