import { useSyncExternalStore } from 'react'
import type { PendingMfa } from './types'

/**
 * The second step of a sign in that is waiting for a code.
 *
 * Kept in memory only, never stored: a challenge is short lived, and a page reload is a fair reason to
 * start the sign in again. The MFA page reads it, and its route refuses to open without one.
 */
let pending: PendingMfa | null = null

const listeners = new Set<() => void>()

function notify(): void {
    listeners.forEach((listener) => listener())
}

export function getPendingMfa(): PendingMfa | null {
    return pending
}

export function setPendingMfa(challenge: PendingMfa | null): void {
    pending = challenge
    notify()
}

export function clearPendingMfa(): void {
    setPendingMfa(null)
}

function subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function usePendingMfa(): PendingMfa | null {
    return useSyncExternalStore(subscribe, getPendingMfa)
}
