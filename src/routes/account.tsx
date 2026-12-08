import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/auth/guards'
import { AccountLayout } from '@/pages/account/AccountLayout'

export const Route = createFileRoute('/account')({
    beforeLoad: requireAuth,
    component: AccountLayout,
})
