import { createFileRoute } from '@tanstack/react-router'
import { HelpPage } from '@/pages/static/HelpPage'

export const Route = createFileRoute('/help')({ component: HelpPage })
