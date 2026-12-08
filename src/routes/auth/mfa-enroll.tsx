import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/auth/guards'
import { MfaEnrollPage } from '@/pages/auth/MfaEnrollPage'

export const Route = createFileRoute('/auth/mfa-enroll')({
    beforeLoad: requireAuth,
    component: MfaEnrollPage,
})
