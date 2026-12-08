import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ShopPage } from '@/pages/shop/ShopPage'

const searchSchema = z.object({
  category: z.string().optional(),
  q: z.string().optional(),
  brand: z.string().optional(),
})

export const Route = createFileRoute('/shop')({
  validateSearch: searchSchema,
  component: ShopPage,
})
