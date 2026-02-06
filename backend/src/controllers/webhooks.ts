import { Request, Response } from 'express'
import Stripe from 'stripe'
import { prisma } from '../lib/prisma'
import { createOrdersForSubscription } from './orders'
import { PLANS } from '../schemas/subscriptions'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '')

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || ''

export const handleStripeWebhook = async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'] as string

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    res.status(400).json({ error: 'Webhook signature verification failed' })
    return
  }

  console.log(`Received Stripe webhook: ${event.type}`)

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session)
        break

      case 'invoice.paid':
        await handleInvoicePaid(event.data.object as Stripe.Invoice)
        break

      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription)
        break

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription)
        break

      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    res.json({ received: true })
  } catch (error) {
    console.error(`Error handling webhook ${event.type}:`, error)
    res.status(500).json({ error: 'Webhook handler failed' })
  }
}

// Handle successful checkout - create subscription and first week's orders
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId
  const plan = session.metadata?.plan as keyof typeof PLANS

  if (!userId || !plan) {
    console.error('Missing userId or plan in checkout session metadata')
    return
  }

  const planConfig = PLANS[plan]
  if (!planConfig) {
    console.error(`Invalid plan: ${plan}`)
    return
  }

  // Get the subscription from Stripe
  const stripeSubId = session.subscription as string
  const stripeSub = await stripe.subscriptions.retrieve(stripeSubId)

  // Create local subscription record
  const subscription = await prisma.subscription.create({
    data: {
      userId,
      plan,
      mealsPerWeek: planConfig.mealsPerWeek,
      status: 'active',
      stripeSubId,
      stripeCustomerId: session.customer as string,
      currentPeriodEnd: new Date((stripeSub as unknown as { current_period_end: number }).current_period_end * 1000),
    },
  })

  console.log(`Created subscription ${subscription.id} for user ${userId}`)

  // Create first week's orders
  try {
    const orders = await createOrdersForSubscription(userId, planConfig.mealsPerWeek)
    console.log(`Created ${orders.length} orders for subscription ${subscription.id}`)
  } catch (error) {
    console.error('Error creating initial orders:', error)
  }
}

// Handle successful invoice payment - generate next week's orders
async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const stripeSubId = (invoice as unknown as { subscription: string | null }).subscription

  if (!stripeSubId) {
    return // Not a subscription invoice
  }

  // Skip first invoice (already handled by checkout.session.completed)
  if (invoice.billing_reason === 'subscription_create') {
    return
  }

  const subscription = await prisma.subscription.findFirst({
    where: { stripeSubId },
  })

  if (!subscription) {
    console.error(`No subscription found for Stripe subscription ${stripeSubId}`)
    return
  }

  // Update period end
  const stripeSub = await stripe.subscriptions.retrieve(stripeSubId)
  await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      currentPeriodEnd: new Date((stripeSub as unknown as { current_period_end: number }).current_period_end * 1000),
      status: 'active',
    },
  })

  // Create next week's orders
  try {
    const orders = await createOrdersForSubscription(
      subscription.userId,
      subscription.mealsPerWeek
    )
    console.log(`Created ${orders.length} renewal orders for subscription ${subscription.id}`)
  } catch (error) {
    console.error('Error creating renewal orders:', error)
  }
}

// Handle subscription updates (plan changes, pauses, etc.)
async function handleSubscriptionUpdated(stripeSub: Stripe.Subscription) {
  const subscription = await prisma.subscription.findFirst({
    where: { stripeSubId: stripeSub.id },
  })

  if (!subscription) {
    console.error(`No subscription found for Stripe subscription ${stripeSub.id}`)
    return
  }

  // Map Stripe status to our status
  let status = subscription.status
  if (stripeSub.status === 'active' && !stripeSub.pause_collection) {
    status = 'active'
  } else if (stripeSub.pause_collection) {
    status = 'paused'
  } else if (stripeSub.status === 'canceled' || stripeSub.cancel_at_period_end) {
    status = 'cancelled'
  }

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: {
      status,
      currentPeriodEnd: new Date((stripeSub as unknown as { current_period_end: number }).current_period_end * 1000),
    },
  })

  console.log(`Updated subscription ${subscription.id} status to ${status}`)
}

// Handle subscription deletion
async function handleSubscriptionDeleted(stripeSub: Stripe.Subscription) {
  const subscription = await prisma.subscription.findFirst({
    where: { stripeSubId: stripeSub.id },
  })

  if (!subscription) {
    console.error(`No subscription found for Stripe subscription ${stripeSub.id}`)
    return
  }

  await prisma.subscription.update({
    where: { id: subscription.id },
    data: { status: 'cancelled' },
  })

  console.log(`Cancelled subscription ${subscription.id}`)
}
