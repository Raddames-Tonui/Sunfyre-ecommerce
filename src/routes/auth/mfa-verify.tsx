import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { getPendingMfa } from '@/auth/challengeStore'
import { MfaVerifyPage } from '@/pages/auth/MfaVerifyPage'

export const Route = createFileRoute('/auth/mfa-verify')({
    validateSearch: z.object({ redirect: z.string().optional() }),
    // This screen only makes sense in the middle of a sign in. Without a waiting challenge, start again.
    beforeLoad: () => {
        if (!getPendingMfa()) {
            throw redirect({ to: '/auth/login', search: {} })
        }
    },
    component: MfaVerifyPage,
})
