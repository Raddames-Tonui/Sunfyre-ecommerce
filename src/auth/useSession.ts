import { useSyncExternalStore } from 'react'
import { getSessionState, subscribeSession, type SessionState } from './sessionStore'

/** Re-renders when the session state changes. The state object is replaced on every change, never mutated. */
export function useSession(): SessionState {
    return useSyncExternalStore(subscribeSession, getSessionState)
}
