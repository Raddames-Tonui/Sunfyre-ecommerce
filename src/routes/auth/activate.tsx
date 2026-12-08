import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ActivatePage } from '@/pages/auth/ActivatePage'

export const Route = createFileRoute('/auth/activate')({
    validateSearch: z.object({ token: z.string().optional() }),
    component: ActivatePage,
})
