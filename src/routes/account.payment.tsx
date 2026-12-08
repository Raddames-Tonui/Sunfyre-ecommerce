import { createFileRoute } from '@tanstack/react-router'
import { PaymentPage } from '@/pages/account/PaymentPage'

export const Route = createFileRoute('/account/payment')({ component: PaymentPage })
