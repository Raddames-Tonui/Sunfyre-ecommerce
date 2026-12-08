import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'

export const Route = createFileRoute('/auth/auth')({
  validateSearch: z.object({ mode: z.enum(['login', 'register']).default('login') }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: search.mode === 'register' ? '/auth/register' : '/auth/login', search: {} })
  },
})