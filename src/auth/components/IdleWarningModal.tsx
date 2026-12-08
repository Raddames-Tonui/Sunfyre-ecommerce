import { Button } from '@components/ui/Button.tsx'
import './IdleWarningModal.css'

interface Props {
    isOpen: boolean
    secondsRemaining: number
    onStay: () => void
    onSignOut: () => void
}

/** "1:05", "0:09". */
function formatCountdown(totalSeconds: number): string {
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = String(totalSeconds % 60).padStart(2, '0')
    return `${minutes}:${seconds}`
}

/** Warns that the shopper is about to be signed out for inactivity, with a live countdown. */
export function IdleWarningModal({ isOpen, secondsRemaining, onStay, onSignOut }: Props) {
    if (!isOpen) {
        return null
    }

    return (
        <div className="idle-modal__overlay">
            <div
                className="idle-modal"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="idle-modal-title"
                aria-describedby="idle-modal-text"
            >
                <h2 className="idle-modal__title" id="idle-modal-title">Are you still there?</h2>
                <p className="idle-modal__text" id="idle-modal-text">
                    For your security you will be signed out soon because there has been no activity.
                </p>
                <p className="idle-modal__countdown" aria-live="polite">
                    {formatCountdown(secondsRemaining)}
                </p>
                <div className="idle-modal__actions">
                    {/* The safe choice takes the focus, so pressing Enter keeps the shopper signed in. */}
                    <Button type="button" variant="primary" autoFocus onClick={onStay}>
                        Stay signed in
                    </Button>
                    <Button type="button" variant="outline" onClick={onSignOut}>
                        Sign out
                    </Button>
                </div>
            </div>
        </div>
    )
}
