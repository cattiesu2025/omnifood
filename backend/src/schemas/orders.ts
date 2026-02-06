import { z } from 'zod'

export const updateOrderSchema = z.object({
  items: z.array(
    z.object({
      mealId: z.string().min(1),
      quantity: z.number().int().positive().default(1),
    })
  ),
})

export type UpdateOrderInput = z.infer<typeof updateOrderSchema>
