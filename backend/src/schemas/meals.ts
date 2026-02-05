import { z } from 'zod'

export const createMealSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  calories: z.number().int().positive(),
  nutriScore: z.number().int().min(0).max(100),
  imageUrl: z.string().url().optional().nullable(),
  tags: z.array(z.string()),
  price: z.number().positive(),
})

export const updateMealSchema = createMealSchema.partial()

export type CreateMealInput = z.infer<typeof createMealSchema>
export type UpdateMealInput = z.infer<typeof updateMealSchema>
