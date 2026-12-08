import { createFileRoute } from '@tanstack/react-router'
import { StoreLocatorPage } from '@/pages/static/StoreLocatorPage'

export const Route = createFileRoute('/stores')({ component: StoreLocatorPage })
