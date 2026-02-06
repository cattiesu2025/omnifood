import { Router } from 'express'
import { handleStripeWebhook } from '../controllers/webhooks'

const router = Router()

// Stripe webhook - note: body parsing is handled differently for webhooks
router.post('/stripe', handleStripeWebhook)

export default router
