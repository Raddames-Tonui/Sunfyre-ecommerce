import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { requireGuest } from '@/auth/guards'
import { LoginPage } from '@/pages/auth/LoginPage'

export const Route = createFileRoute('/auth/login')({
    validateSearch: z.object({ redirect: z.string().optional() }),
    beforeLoad: requireGuest,
    component: LoginPage,
})
