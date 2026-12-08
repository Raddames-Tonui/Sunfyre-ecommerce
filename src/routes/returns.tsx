import { createFileRoute } from '@tanstack/react-router'
import { ReturnsPage } from '@/pages/static/ReturnsPage'

export const Route = createFileRoute('/returns')({ component: ReturnsPage })
