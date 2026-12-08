import { Button } from '@components/ui/Button.tsx'
import { useAuth } from '../useAuth'

/**
 * A full-page panel for a screen that needs a signed-in shopper while the server could not be reached.
 * The shopper has not been signed out. We simply do not know yet, so we ask them to try again.
 */
export function ServerUnreachable() {
    const { retryBoot } = useAuth()

    return (
        <section className="container" style={{ padding: 'var(--space-16) 0', textAlign: 'center' }} role="alert">
            <h1 style={{ marginBottom: 'var(--space-2)' }}>We cannot reach the server</h1>
            <p style={{ marginBottom: 'var(--space-6)', color: 'var(--color-grey-500)' }}>
                Check your connection. You have not been signed out.
            </p>
            <Button variant="primary" onClick={() => void retryBoot()}>Try again</Button>
        </section>
    )
}
