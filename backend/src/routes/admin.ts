import { Router } from 'express'
import { authenticate, requireAdmin } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  adminListMeals,
  createMeal,
  updateMeal,
  deleteMeal,
} from '../controllers/meals'
import { createMealSchema, updateMealSchema } from '../schemas/meals'

const router = Router()

// All admin routes require authentication and admin role
router.use(authenticate, requireAdmin)

// Meals management
router.get('/meals', adminListMeals)
router.post('/meals', validate(createMealSchema), createMeal)
router.patch('/meals/:id', validate(updateMealSchema), updateMeal)
router.delete('/meals/:id', deleteMeal)

export default router
