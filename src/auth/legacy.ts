/**
 * The prototype kept every account, with its PLAINTEXT password, and the signed-in user in localStorage.
 * Real accounts now live on the server, so anything an earlier build left behind is removed.
 */
const LEGACY_KEYS = ['heathrow_users', 'heathrow-auth']

export function removeLegacyAuthData(): void {
    for (const key of LEGACY_KEYS) {
        try {
            localStorage.removeItem(key)
        } catch {
            // storage blocked: nothing was stored either
        }
    }
}
