import { createFileRoute } from '@tanstack/react-router'
import { RewardsPage } from '@/pages/account/RewardsPage'

export const Route = createFileRoute('/account/rewards')({ component: RewardsPage })
