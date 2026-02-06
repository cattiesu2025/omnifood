import { z } from 'zod'

export const createCheckoutSchema = z.object({
  plan: z.enum(['starter', 'complete']),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
})

export const changePlanSchema = z.object({
  plan: z.enum(['starter', 'complete']),
})

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>
export type ChangePlanInput = z.infer<typeof changePlanSchema>

// Plan configuration
export const PLANS = {
  starter: {
    name: 'Starter',
    price: 39900, // $399 in cents
    mealsPerWeek: 7, // 1 meal per day
    stripePriceId: process.env.STRIPE_STARTER_PRICE_ID || '',
  },
  complete: {
    name: 'Complete',
    price: 64900, // $649 in cents
    mealsPerWeek: 14, // 2 meals per day
    stripePriceId: process.env.STRIPE_COMPLETE_PRICE_ID || '',
  },
} as const
