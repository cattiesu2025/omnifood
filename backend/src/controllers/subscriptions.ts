import { Request, Response } from 'express'
import Stripe from 'stripe'
import { prisma } from '../lib/prisma'
import { AuthRequest } from '../middleware/auth'
import { CreateCheckoutInput, ChangePlanInput, PLANS } from '../schemas/subscriptions'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '')

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001'

// Check if we're in mock mode (no valid Stripe key)
const isMockMode = !process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY.includes('your_stripe')

// Get available plans (public)
export const getPlans = async (_req: Request, res: Response) => {
  const plans = Object.entries(PLANS).map(([key, plan]) => ({
    id: key,
    name: plan.name,
    price: plan.price,
    mealsPerWeek: plan.mealsPerWeek,
  }))

  res.json({ plans })
}

// Create checkout session
export const createCheckout = async (req: AuthRequest, res: Response) => {
  try {
    const { plan, successUrl, cancelUrl } = req.body as CreateCheckoutInput
    const userId = req.user!.id

    // Check if user already has active subscription
    const existingSub = await prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ['active', 'paused'] },
      },
    })

    if (existingSub) {
      res.status(400).json({ error: 'You already have an active subscription' })
      return
    }

    const planConfig = PLANS[plan]

    // Mock mode: skip Stripe and create subscription directly
    if (isMockMode) {
      const subscription = await prisma.subscription.create({
        data: {
          userId,
          plan,
          mealsPerWeek: planConfig.mealsPerWeek,
          status: 'active',
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        },
      })

      console.log('Mock mode: Created subscription', subscription.id)
      res.json({
        sessionId: `mock_${subscription.id}`,
        url: successUrl || `${FRONTEND_URL}/checkout.html?success=true`,
      })
      return
    }

    // Get or create Stripe customer
    let user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    let customerId: string

    // Check if user has a subscription with Stripe customer ID
    const existingWithCustomer = await prisma.subscription.findFirst({
      where: { userId, stripeCustomerId: { not: null } },
    })

    if (existingWithCustomer?.stripeCustomerId) {
      customerId = existingWithCustomer.stripeCustomerId
    } else {
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: user.email,
        name: `${user.firstName} ${user.lastName}`,
        metadata: { userId },
      })
      customerId = customer.id
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Omnifood ${planConfig.name} Plan`,
              description: `${planConfig.mealsPerWeek} meals per week`,
            },
            unit_amount: planConfig.price,
            recurring: { interval: 'month' },
          },
          quantity: 1,
        },
      ],
      metadata: {
        userId,
        plan,
      },
      success_url: successUrl || `${FRONTEND_URL}/checkout.html?success=true`,
      cancel_url: cancelUrl || `${FRONTEND_URL}/checkout.html?canceled=true`,
    })

    res.json({ sessionId: session.id, url: session.url })
  } catch (error) {
    console.error('Create checkout error:', error)
    res.status(500).json({ error: 'Failed to create checkout session' })
  }
}

// Get current subscription
export const getCurrentSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: req.user!.id,
        status: { in: ['active', 'paused'] },
      },
    })

    if (!subscription) {
      res.json({ subscription: null })
      return
    }

    // Get plan details
    const planConfig = PLANS[subscription.plan as keyof typeof PLANS]

    res.json({
      subscription: {
        id: subscription.id,
        plan: subscription.plan,
        planName: planConfig?.name || subscription.plan,
        price: planConfig?.price || 0,
        mealsPerWeek: subscription.mealsPerWeek,
        status: subscription.status,
        currentPeriodEnd: subscription.currentPeriodEnd,
        createdAt: subscription.createdAt,
      },
    })
  } catch (error) {
    console.error('Get subscription error:', error)
    res.status(500).json({ error: 'Failed to get subscription' })
  }
}

// Change plan (Stripe proration)
export const changePlan = async (req: AuthRequest, res: Response) => {
  try {
    const { plan } = req.body as ChangePlanInput
    const userId = req.user!.id

    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: 'active',
      },
    })

    if (!subscription) {
      res.status(404).json({ error: 'No active subscription found' })
      return
    }

    if (subscription.plan === plan) {
      res.status(400).json({ error: 'You are already on this plan' })
      return
    }

    const planConfig = PLANS[plan]

    if (subscription.stripeSubId) {
      // Get current Stripe subscription
      const stripeSub = await stripe.subscriptions.retrieve(subscription.stripeSubId)

      // Update subscription with proration
      await stripe.subscriptions.update(subscription.stripeSubId, {
        items: [
          {
            id: stripeSub.items.data[0].id,
            price_data: {
              currency: 'usd',
              product: stripeSub.items.data[0].price.product as string,
              unit_amount: planConfig.price,
              recurring: { interval: 'month' },
            },
          },
        ],
        proration_behavior: 'create_prorations',
      })
    }

    // Update local subscription
    const updated = await prisma.subscription.update({
      where: { id: subscription.id },
      data: {
        plan,
        mealsPerWeek: planConfig.mealsPerWeek,
      },
    })

    res.json({
      subscription: {
        id: updated.id,
        plan: updated.plan,
        planName: planConfig.name,
        mealsPerWeek: updated.mealsPerWeek,
        status: updated.status,
      },
    })
  } catch (error) {
    console.error('Change plan error:', error)
    res.status(500).json({ error: 'Failed to change plan' })
  }
}

// Pause subscription
export const pauseSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id

    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: 'active',
      },
    })

    if (!subscription) {
      res.status(404).json({ error: 'No active subscription found' })
      return
    }

    if (subscription.stripeSubId) {
      // Pause Stripe subscription
      await stripe.subscriptions.update(subscription.stripeSubId, {
        pause_collection: { behavior: 'mark_uncollectible' },
      })
    }

    const updated = await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'paused' },
    })

    res.json({ subscription: updated })
  } catch (error) {
    console.error('Pause subscription error:', error)
    res.status(500).json({ error: 'Failed to pause subscription' })
  }
}

// Resume subscription
export const resumeSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id

    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: 'paused',
      },
    })

    if (!subscription) {
      res.status(404).json({ error: 'No paused subscription found' })
      return
    }

    if (subscription.stripeSubId) {
      // Resume Stripe subscription
      await stripe.subscriptions.update(subscription.stripeSubId, {
        pause_collection: '',
      })
    }

    const updated = await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'active' },
    })

    res.json({ subscription: updated })
  } catch (error) {
    console.error('Resume subscription error:', error)
    res.status(500).json({ error: 'Failed to resume subscription' })
  }
}

// Cancel subscription
export const cancelSubscription = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id

    const subscription = await prisma.subscription.findFirst({
      where: {
        userId,
        status: { in: ['active', 'paused'] },
      },
    })

    if (!subscription) {
      res.status(404).json({ error: 'No subscription found' })
      return
    }

    if (subscription.stripeSubId) {
      // Cancel at period end (user keeps access until then)
      await stripe.subscriptions.update(subscription.stripeSubId, {
        cancel_at_period_end: true,
      })
    }

    const updated = await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: 'cancelled' },
    })

    res.json({ subscription: updated })
  } catch (error) {
    console.error('Cancel subscription error:', error)
    res.status(500).json({ error: 'Failed to cancel subscription' })
  }
}
