import { Router } from 'express'
import {
  getOrders,
  getUpcomingOrders,
  getOrder,
  updateOrder,
  createOrder,
} from '../controllers/orders'
import { validate } from '../middleware/validate'
import { authenticate } from '../middleware/auth'
import { updateOrderSchema } from '../schemas/orders'

const router = Router()

// All routes require authentication
router.use(authenticate)

router.get('/', getOrders)
router.get('/upcoming', getUpcomingOrders)
router.post('/', createOrder)
router.get('/:id', getOrder)
router.patch('/:id', validate(updateOrderSchema), updateOrder)

export default router
