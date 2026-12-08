/**
 * Keeps the browser's tabs in step: sign in or out in one tab and the others follow.
 * Only the word "login" or "logout" travels. Each tab then asks the server for the truth itself.
 */
export type CrossTabMessage = 'login' | 'logout'

const CHANNEL_NAME = 'sf-auth'

function openChannel(): BroadcastChannel | null {
    return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME)
}

/** Tells the other tabs. A channel never delivers to the tab that posted, so this tab is unaffected. */
export function announce(message: CrossTabMessage): void {
    const channel = openChannel()
    if (!channel) {
        return
    }
    channel.postMessage(message)
    channel.close()
}

/** Listens for the other tabs. Returns the function that stops listening. */
export function listenToOtherTabs(handler: (message: CrossTabMessage) => void): () => void {
    const channel = openChannel()
    if (!channel) {
        return () => undefined
    }

    channel.onmessage = (event: MessageEvent) => {
        if (event.data === 'login' || event.data === 'logout') {
            handler(event.data)
        }
    }

    return () => channel.close()
}
