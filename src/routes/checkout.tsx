import { createFileRoute } from '@tanstack/react-router'
import { CheckoutPage } from '@/pages/checkout/CheckoutPage'

export const Route = createFileRoute('/checkout')({ component: CheckoutPage })
