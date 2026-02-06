import { Router } from 'express'
import { authenticate, requireAdmin } from '../middleware/auth'
import { validate } from '../middleware/validate'
import {
  adminListMeals,
  createMeal,
  updateMeal,
  deleteMeal,
} from '../controllers/meals'
import {
  getStats,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  getAllUsers,
  getUserById,
  getRecentActivity,
} from '../controllers/admin'
import { createMealSchema, updateMealSchema } from '../schemas/meals'

const router = Router()

// All admin routes require authentication and admin role
router.use(authenticate, requireAdmin)

// Dashboard
router.get('/stats', getStats)
router.get('/activity', getRecentActivity)

// Meals management
router.get('/meals', adminListMeals)
router.post('/meals', validate(createMealSchema), createMeal)
router.patch('/meals/:id', validate(updateMealSchema), updateMeal)
router.delete('/meals/:id', deleteMeal)

// Orders management
router.get('/orders', getAllOrders)
router.get('/orders/:id', getOrderById)
router.patch('/orders/:id', updateOrderStatus)

// Users management
router.get('/users', getAllUsers)
router.get('/users/:id', getUserById)

export default router
