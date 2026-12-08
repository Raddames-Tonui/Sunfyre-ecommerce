import { createFileRoute } from '@tanstack/react-router'
import { requireGuest } from '@/auth/guards'
import { RegisterPage } from '@/pages/auth/RegisterPage'

export const Route = createFileRoute('/auth/register')({
  beforeLoad: requireGuest,
  component: RegisterPage,
})
