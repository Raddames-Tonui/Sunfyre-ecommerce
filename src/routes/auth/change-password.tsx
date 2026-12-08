import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/auth/guards'
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage'

export const Route = createFileRoute('/auth/change-password')({
    beforeLoad: requireAuth,
    component: ChangePasswordPage,
})
