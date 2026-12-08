import { createFileRoute } from '@tanstack/react-router'
import { EmailSignupPage } from '@/pages/static/EmailSignupPage'

export const Route = createFileRoute('/email-signup')({ component: EmailSignupPage })
