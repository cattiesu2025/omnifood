import { Request, Response } from 'express'
import { prisma } from '../lib/prisma'
import { PLANS } from '../schemas/subscriptions'

// Get dashboard statistics
export const getStats = async (_req: Request, res: Response) => {
  try {
    // Subscribers count by status
    const subscriptionCounts = await prisma.subscription.groupBy({
      by: ['status'],
      _count: { id: true },
    })

    const activeSubscribers = subscriptionCounts.find((s) => s.status === 'active')?._count.id || 0
    const pausedSubscribers = subscriptionCounts.find((s) => s.status === 'paused')?._count.id || 0
    const cancelledSubscribers = subscriptionCounts.find((s) => s.status === 'cancelled')?._count.id || 0
    const totalSubscribers = activeSubscribers + pausedSubscribers

    // Revenue calculation (from active subscriptions)
    const activeSubscriptions = await prisma.subscription.findMany({
      where: { status: 'active' },
      select: { plan: true },
    })

    const monthlyRevenue = activeSubscriptions.reduce((total, sub) => {
      const planConfig = PLANS[sub.plan as keyof typeof PLANS]
      return total + (planConfig?.price || 0)
    }, 0)

    // Orders this week
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)

    const ordersThisWeek = await prisma.order.count({
      where: {
        createdAt: { gte: weekAgo },
      },
    })

    const ordersByStatus = await prisma.order.groupBy({
      by: ['status'],
      where: {
        createdAt: { gte: weekAgo },
      },
      _count: { id: true },
    })

    // Active meals
    const activeMeals = await prisma.meal.count({
      where: { isAvailable: true },
    })

    const totalMeals = await prisma.meal.count()

    res.json({
      stats: {
        subscribers: {
          total: totalSubscribers,
          active: activeSubscribers,
          paused: pausedSubscribers,
          cancelled: cancelledSubscribers,
        },
        revenue: {
          monthly: monthlyRevenue,
        },
        orders: {
          thisWeek: ordersThisWeek,
          byStatus: ordersByStatus.reduce(
            (acc, o) => ({ ...acc, [o.status]: o._count.id }),
            {}
          ),
        },
        meals: {
          active: activeMeals,
          total: totalMeals,
        },
      },
    })
  } catch (error) {
    console.error('Get stats error:', error)
    res.status(500).json({ error: 'Failed to get statistics' })
  }
}

// Get all orders (admin)
export const getAllOrders = async (req: Request, res: Response) => {
  try {
    const { status, date } = req.query

    const where: Record<string, unknown> = {}

    if (status) {
      where.status = status
    }

    if (date === 'today') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)
      where.deliveryDate = { gte: today, lt: tomorrow }
    } else if (date === 'week') {
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      where.deliveryDate = { gte: weekAgo }
    } else if (date === 'month') {
      const monthAgo = new Date()
      monthAgo.setMonth(monthAgo.getMonth() - 1)
      where.deliveryDate = { gte: monthAgo }
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        items: {
          include: {
            meal: {
              select: {
                id: true,
                name: true,
                category: true,
              },
            },
          },
        },
      },
      orderBy: { deliveryDate: 'desc' },
    })

    res.json({ orders })
  } catch (error) {
    console.error('Get all orders error:', error)
    res.status(500).json({ error: 'Failed to get orders' })
  }
}

// Get single order (admin)
export const getOrderById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        items: {
          include: {
            meal: true,
          },
        },
        address: {
          select: {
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

    res.json({ order })
  } catch (error) {
    console.error('Get order error:', error)
    res.status(500).json({ error: 'Failed to get order' })
  }
}

// Update order status (admin)
export const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const validStatuses = ['pending', 'confirmed', 'preparing', 'delivered']
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid status' })
      return
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    })

    res.json({ order })
  } catch (error) {
    console.error('Update order status error:', error)
    res.status(500).json({ error: 'Failed to update order status' })
  }
}

// Get all users (admin)
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const { subscription } = req.query

    const users = await prisma.user.findMany({
      where: {
        role: 'customer',
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        createdAt: true,
        subscriptions: {
          where: {
            status: { in: ['active', 'paused', 'cancelled'] },
          },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            plan: true,
            status: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Filter by subscription status if provided
    let filteredUsers = users
    if (subscription === 'active') {
      filteredUsers = users.filter((u) => u.subscriptions[0]?.status === 'active')
    } else if (subscription === 'paused') {
      filteredUsers = users.filter((u) => u.subscriptions[0]?.status === 'paused')
    } else if (subscription === 'cancelled') {
      filteredUsers = users.filter((u) => u.subscriptions[0]?.status === 'cancelled')
    } else if (subscription === 'none') {
      filteredUsers = users.filter((u) => u.subscriptions.length === 0)
    }

    res.json({ users: filteredUsers })
  } catch (error) {
    console.error('Get all users error:', error)
    res.status(500).json({ error: 'Failed to get users' })
  }
}

// Get single user (admin)
export const getUserById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        addresses: true,
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            plan: true,
            status: true,
            mealsPerWeek: true,
            currentPeriodEnd: true,
            createdAt: true,
          },
        },
        orders: {
          orderBy: { deliveryDate: 'desc' },
          take: 10,
          select: {
            id: true,
            status: true,
            deliveryDate: true,
            totalAmount: true,
          },
        },
      },
    })

    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    res.json({ user })
  } catch (error) {
    console.error('Get user error:', error)
    res.status(500).json({ error: 'Failed to get user' })
  }
}

// Get recent activity for dashboard
export const getRecentActivity = async (_req: Request, res: Response) => {
  try {
    // Get recent users
    const recentUsers = await prisma.user.findMany({
      where: { role: 'customer' },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        createdAt: true,
      },
    })

    // Get recent subscriptions
    const recentSubscriptions = await prisma.subscription.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    // Get recent orders
    const recentOrders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    // Combine and sort by date
    const activities = [
      ...recentUsers.map((u) => ({
        type: 'new-user',
        text: `${u.firstName} ${u.lastName} created an account`,
        time: u.createdAt,
      })),
      ...recentSubscriptions.map((s) => ({
        type: 'subscription',
        text: `${s.user.firstName} ${s.user.lastName} ${s.status === 'active' ? 'subscribed to' : s.status} ${s.plan} plan`,
        time: s.createdAt,
      })),
      ...recentOrders.map((o) => ({
        type: 'new-order',
        text: `New order from ${o.user.firstName} ${o.user.lastName}`,
        time: o.createdAt,
      })),
    ]
      .sort((a, b) => b.time.getTime() - a.time.getTime())
      .slice(0, 10)

    res.json({ activities })
  } catch (error) {
    console.error('Get activity error:', error)
    res.status(500).json({ error: 'Failed to get activity' })
  }
}
