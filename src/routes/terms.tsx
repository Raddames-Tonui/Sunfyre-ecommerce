import { createFileRoute } from '@tanstack/react-router'
import { TermsPage } from '@/pages/static/TermsPage'

export const Route = createFileRoute('/terms')({ component: TermsPage })
