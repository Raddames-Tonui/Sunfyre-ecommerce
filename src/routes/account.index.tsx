import { createFileRoute } from '@tanstack/react-router'
import { AccountDashboardPage } from '@/pages/account/AccountDashboardPage'

export const Route = createFileRoute('/account/')({ component: AccountDashboardPage })
