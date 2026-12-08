import { createFileRoute } from '@tanstack/react-router'
import { requireGuest } from '@/auth/guards'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'

export const Route = createFileRoute('/auth/forgot-password')({
    beforeLoad: requireGuest,
    component: ForgotPasswordPage,
})
