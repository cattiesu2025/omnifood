import { Response } from 'express'
import { prisma } from '../lib/prisma'
import { AuthRequest } from '../middleware/auth'
import { UpdateOrderInput } from '../schemas/orders'

// 48 hour cutoff for customizing orders
const CUTOFF_HOURS = 48

// Get all orders for user (with optional date range filter)
export const getOrders = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query

    const where: any = { userId: req.user!.id }

    // Add date range filter if provided
    if (startDate || endDate) {
      where.deliveryDate = {}
      if (startDate) {
        where.deliveryDate.gte = new Date(startDate as string)
      }
      if (endDate) {
        const end = new Date(endDate as string)
        end.setHours(23, 59, 59, 999)
        where.deliveryDate.lte = end
      }
    }

    const orders = await prisma.order.findMany({
      where,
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
        address: {
          select: {
            id: true,
            street: true,
            city: true,
            state: true,
            zipCode: true,
          },
        },
      },
      orderBy: { deliveryDate: 'asc' },
    })

    // Add canCustomize flag (can edit orders for tomorrow onwards, not today)
    const now = new Date()
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const ordersWithFlags = orders.map((order) => {
      const deliveryDay = new Date(order.deliveryDate)
      deliveryDay.setHours(0, 0, 0, 0)
      const canCustomize = deliveryDay > today && order.status === 'pending'
      return { ...order, canCustomize }
    })

    res.json({ orders: ordersWithFlags })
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
        address: {
          select: {
            id: true,
            street: true,
            city: true,
            state: true,
            zipCode: true,
          },
        },
      },
      orderBy: { deliveryDate: 'asc' },
    })

    // Add canCustomize flag (can edit orders for tomorrow onwards, not today)
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const ordersWithCustomizable = orders.map((order) => {
      const deliveryDay = new Date(order.deliveryDate)
      deliveryDay.setHours(0, 0, 0, 0)
      const canCustomize = deliveryDay > today && order.status === 'pending'

      return {
        ...order,
        canCustomize,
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
        address: {
          select: {
            id: true,
            street: true,
            city: true,
            state: true,
            zipCode: true,
          },
        },
      },
    })

    if (!order) {
      res.status(404).json({ error: 'Order not found' })
      return
    }

    // Check if order can be customized (can edit orders for tomorrow onwards, not today)
    const now = new Date()
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const deliveryDay = new Date(order.deliveryDate)
    deliveryDay.setHours(0, 0, 0, 0)
    const canCustomize = deliveryDay > today && order.status === 'pending'

    res.json({
      order: {
        ...order,
        canCustomize,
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
    const { items, addressId } = req.body as UpdateOrderInput & { addressId?: string }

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

    // Check if order is for today or past (can only edit orders for tomorrow onwards)
    const now = new Date()
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const deliveryDay = new Date(order.deliveryDate)
    deliveryDay.setHours(0, 0, 0, 0)

    if (deliveryDay <= today) {
      res.status(400).json({ error: 'Cannot edit orders for today or past dates' })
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

    // If addressId provided, validate it belongs to user
    if (addressId) {
      const address = await prisma.address.findFirst({
        where: { id: addressId, userId: req.user!.id },
      })
      if (!address) {
        res.status(400).json({ error: 'Invalid address' })
        return
      }
    }

    // Delete existing items, create new ones, and update addressId if provided
    await prisma.$transaction([
      prisma.orderItem.deleteMany({ where: { orderId: id } }),
      prisma.orderItem.createMany({
        data: items.map((item) => ({
          orderId: id,
          mealId: item.mealId,
          quantity: item.quantity,
        })),
      }),
      ...(addressId ? [prisma.order.update({ where: { id }, data: { addressId } })] : []),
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
        address: {
          select: {
            id: true,
            street: true,
            city: true,
            state: true,
            zipCode: true,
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

// Create a new order for a specific date
export const createOrder = async (req: AuthRequest, res: Response) => {
  try {
    const { deliveryDate, items, addressId } = req.body

    if (!deliveryDate || !items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'deliveryDate and items are required' })
      return
    }

    if (!addressId) {
      res.status(400).json({ error: 'addressId is required' })
      return
    }

    // Validate address belongs to user
    const address = await prisma.address.findFirst({
      where: { id: addressId, userId: req.user!.id },
    })
    if (!address) {
      res.status(400).json({ error: 'Invalid address' })
      return
    }

    // Parse and validate delivery date
    const delivery = new Date(deliveryDate)
    delivery.setHours(12, 0, 0, 0) // Noon delivery

    // Check if date is today or in the past (can only create orders for tomorrow onwards)
    const now = new Date()
    const today = new Date(now)
    today.setHours(0, 0, 0, 0)
    const deliveryDay = new Date(delivery)
    deliveryDay.setHours(0, 0, 0, 0)

    if (deliveryDay <= today) {
      res.status(400).json({ error: 'Can only create orders for tomorrow or later' })
      return
    }

    // Check if user has active subscription
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: req.user!.id,
        status: 'active',
      },
    })

    if (!subscription) {
      res.status(400).json({ error: 'Active subscription required to create orders' })
      return
    }

    // Check if order already exists for this date
    const existingOrder = await prisma.order.findFirst({
      where: {
        userId: req.user!.id,
        deliveryDate: delivery,
      },
    })

    if (existingOrder) {
      res.status(400).json({ error: 'Order already exists for this date. Use edit instead.' })
      return
    }

    // Validate all meals exist and are available
    const mealIds = items.map((item: { mealId: string }) => item.mealId)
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

    // Create the order
    const order = await prisma.order.create({
      data: {
        userId: req.user!.id,
        addressId,
        deliveryDate: delivery,
        totalAmount: 0, // Subscription-based
        status: 'pending',
        items: {
          create: items.map((item: { mealId: string; quantity?: number }) => ({
            mealId: item.mealId,
            quantity: item.quantity || 1,
          })),
        },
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
        address: {
          select: {
            id: true,
            street: true,
            city: true,
            state: true,
            zipCode: true,
          },
        },
      },
    })

    res.status(201).json({ order })
  } catch (error) {
    console.error('Create order error:', error)
    res.status(500).json({ error: 'Failed to create order' })
  }
}
