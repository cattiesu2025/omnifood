import { Router } from 'express'
import {
  getPlans,
  createCheckout,
  getCurrentSubscription,
  changePlan,
  pauseSubscription,
  resumeSubscription,
  cancelSubscription,
} from '../controllers/subscriptions'
import { validate } from '../middleware/validate'
import { authenticate } from '../middleware/auth'
import { createCheckoutSchema, changePlanSchema } from '../schemas/subscriptions'

const router = Router()

// Public route
router.get('/plans', getPlans)

// Protected routes
router.post('/checkout', authenticate, validate(createCheckoutSchema), createCheckout)
router.get('/current', authenticate, getCurrentSubscription)
router.patch('/current', authenticate, validate(changePlanSchema), changePlan)
router.post('/pause', authenticate, pauseSubscription)
router.post('/resume', authenticate, resumeSubscription)
router.delete('/current', authenticate, cancelSubscription)

export default router
