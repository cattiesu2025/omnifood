import { Response } from 'express'
import { prisma } from '../lib/prisma'
import { AuthRequest } from '../middleware/auth'
import { UpdateOrderInput } from '../schemas/orders'

// 48 hour cutoff for customizing orders
const CUTOFF_HOURS = 48

// Get all orders for user
export const getOrders = async (req: AuthRequest, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include: {
        items: {
          include: {
            meal: {
              select: {
                id: true,
                name: true,
                category: true,
                calories: true,
                imageUrl: true,
              },
            },
          },
        },
      },
      orderBy: { deliveryDate: 'desc' },
    })

    res.json({ orders })
  } catch (error) {
    console.error('Get orders error:', error)
    res.status(500).json({ error: 'Failed to get orders' })
  }
}

// Get upcoming orders (next 7 days)
export const getUpcomingOrders = async (req: AuthRequest, res: Response) => {
  try {
    const now = new Date()
    const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

    const orders = await prisma.order.findMany({
      where: {
        userId: req.user!.id,
        deliveryDate: {
          gte: now,
          lte: sevenDaysLater,
        },
        status: { not: 'cancelled' },
      },
      include: {
        items: {
          include: {
            meal: {
              select: {
                id: true,
                name: true,
                category: true,
                calories: true,
                imageUrl: true,
              },
            },
          },
        },
      },
      orderBy: { deliveryDate: 'asc' },
    })

    // Add canCustomize flag based on cutoff
    const ordersWithCustomizable = orders.map((order) => {
      const cutoffTime = new Date(order.deliveryDate.getTime() - CUTOFF_HOURS * 60 * 60 * 1000)
      const canCustomize = now < cutoffTime && order.status === 'pending'

      return {
        ...order,
        canCustomize,
        cutoffTime,
      }
    })

    res.json({ orders: ordersWithCustomizable })
  } catch (error) {
    console.error('Get upcoming orders error:', error)
    res.status(500).json({ error: 'Failed to get upcoming orders' })
  }
}

// Get single order details
export const getOrder = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: req.user!.id,
      },
      include: {
        items: {
          include: {
            meal: {
              select: {
                id: true,
                name: true,
                description: true,
                category: true,
                calories: true,
                imageUrl: true,
                tags: true,
              },
            },
          },
        },
      },
    })

    if (!order) {
      res.status(404).json({ error: 'Order not found' })
      return
    }

    // Check if order can be customized
    const now = new Date()
    const cutoffTime = new Date(order.deliveryDate.getTime() - CUTOFF_HOURS * 60 * 60 * 1000)
    const canCustomize = now < cutoffTime && order.status === 'pending'

    res.json({
      order: {
        ...order,
        canCustomize,
        cutoffTime,
      },
    })
  } catch (error) {
    console.error('Get order error:', error)
    res.status(500).json({ error: 'Failed to get order' })
  }
}

// Customize order meals (before cutoff)
export const updateOrder = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const { items } = req.body as UpdateOrderInput

    const order = await prisma.order.findFirst({
      where: {
        id,
        userId: req.user!.id,
      },
    })

    if (!order) {
      res.status(404).json({ error: 'Order not found' })
      return
    }

    // Check if within cutoff time
    const now = new Date()
    const cutoffTime = new Date(order.deliveryDate.getTime() - CUTOFF_HOURS * 60 * 60 * 1000)

    if (now >= cutoffTime) {
      res.status(400).json({ error: 'Order can no longer be customized (past 48hr cutoff)' })
      return
    }

    if (order.status !== 'pending') {
      res.status(400).json({ error: 'Order cannot be customized (not pending)' })
      return
    }

    // Validate all meals exist
    const mealIds = items.map((item) => item.mealId)
    const meals = await prisma.meal.findMany({
      where: {
        id: { in: mealIds },
        isAvailable: true,
      },
    })

    if (meals.length !== mealIds.length) {
      res.status(400).json({ error: 'One or more selected meals are not available' })
      return
    }

    // Delete existing items and create new ones
    await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { orderId: id } }),
      prisma.orderItem.createMany({
        data: items.map((item) => ({
          orderId: id,
          mealId: item.mealId,
          quantity: item.quantity,
        })),
      }),
    ])

    // Fetch updated order
    const updatedOrder = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            meal: {
              select: {
                id: true,
                name: true,
                category: true,
                calories: true,
                imageUrl: true,
              },
            },
          },
        },
      },
    })

    res.json({ order: updatedOrder })
  } catch (error) {
    console.error('Update order error:', error)
    res.status(500).json({ error: 'Failed to update order' })
  }
}

// Helper function to create orders for a subscription (used by webhooks)
export async function createOrdersForSubscription(
  userId: string,
  mealsPerWeek: number,
  startDate: Date = new Date()
) {
  // Create orders for the next 7 days
  const orders = []

  // Get available meals
  const availableMeals = await prisma.meal.findMany({
    where: { isAvailable: true },
  })

  if (availableMeals.length === 0) {
    throw new Error('No available meals')
  }

  const mealsPerDay = Math.ceil(mealsPerWeek / 7)

  for (let day = 0; day < 7; day++) {
    const deliveryDate = new Date(startDate)
    deliveryDate.setDate(deliveryDate.getDate() + day + 1) // Start tomorrow
    deliveryDate.setHours(12, 0, 0, 0) // Noon delivery

    // Random meals for this day
    const dayMeals = []
    for (let m = 0; m < mealsPerDay; m++) {
      const randomMeal = availableMeals[Math.floor(Math.random() * availableMeals.length)]
      dayMeals.push(randomMeal)
    }

    const order = await prisma.order.create({
      data: {
        userId,
        deliveryDate,
        totalAmount: 0, // Subscription-based
        status: 'pending',
        items: {
          create: dayMeals.map((meal) => ({
            mealId: meal.id,
            quantity: 1,
          })),
        },
      },
      include: {
        items: {
          include: { meal: true },
        },
      },
    })

    orders.push(order)
  }

  return orders
}
