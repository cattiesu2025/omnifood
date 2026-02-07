import { Request, Response } from 'express'
import { prisma } from '../lib/prisma'
import { CreateMealInput, UpdateMealInput } from '../schemas/meals'

export const listMeals = async (req: Request, res: Response) => {
  try {
    const { tag, search } = req.query

    const meals = await prisma.meal.findMany({
      where: {
        isAvailable: true,
        ...(tag && { tags: { has: tag as string } }),
        ...(search && {
          OR: [
            { name: { contains: search as string, mode: 'insensitive' } },
            { description: { contains: search as string, mode: 'insensitive' } },
          ],
        }),
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json({ meals })
  } catch (error) {
    console.error('List meals error:', error)
    res.status(500).json({ error: 'Failed to list meals' })
  }
}

export const getMeal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    const meal = await prisma.meal.findUnique({
      where: { id, isAvailable: true },
    })

    if (!meal) {
      res.status(404).json({ error: 'Meal not found' })
      return
    }

    res.json({ meal })
  } catch (error) {
    console.error('Get meal error:', error)
    res.status(500).json({ error: 'Failed to get meal' })
  }
}

export const getTags = async (_req: Request, res: Response) => {
  try {
    const meals = await prisma.meal.findMany({
      where: { isAvailable: true },
      select: { tags: true },
    })

    const tags = [...new Set(meals.flatMap((m) => m.tags))]
    res.json({ tags })
  } catch (error) {
    console.error('Get tags error:', error)
    res.status(500).json({ error: 'Failed to get tags' })
  }
}

// Admin endpoints
export const adminListMeals = async (_req: Request, res: Response) => {
  try {
    const meals = await prisma.meal.findMany({
      orderBy: { createdAt: 'desc' },
    })
    res.json({ meals })
  } catch (error) {
    console.error('Admin list meals error:', error)
    res.status(500).json({ error: 'Failed to list meals' })
  }
}

export const createMeal = async (req: Request, res: Response) => {
  try {
    const data = req.body as CreateMealInput

    const meal = await prisma.meal.create({ data })
    res.status(201).json({ meal })
  } catch (error) {
    console.error('Create meal error:', error)
    res.status(500).json({ error: 'Failed to create meal' })
  }
}

export const updateMeal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const data = req.body as UpdateMealInput

    const meal = await prisma.meal.update({
      where: { id },
      data,
    })

    res.json({ meal })
  } catch (error) {
    console.error('Update meal error:', error)
    res.status(500).json({ error: 'Failed to update meal' })
  }
}

export const deleteMeal = async (req: Request, res: Response) => {
  try {
    const { id } = req.params

    // Check if meal has been ordered
    const orderCount = await prisma.orderItem.count({
      where: { mealId: id },
    })

    if (orderCount > 0) {
      // Soft delete if meal has orders (preserve history)
      await prisma.meal.update({
        where: { id },
        data: { isAvailable: false },
      })
      res.json({ message: 'Meal marked unavailable (has order history)' })
    } else {
      // Hard delete if no orders
      await prisma.meal.delete({
        where: { id },
      })
      res.json({ message: 'Meal deleted' })
    }
  } catch (error) {
    console.error('Delete meal error:', error)
    res.status(500).json({ error: 'Failed to delete meal' })
  }
}
