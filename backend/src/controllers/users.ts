import { Response } from 'express'
import bcrypt from 'bcrypt'
import { prisma } from '../lib/prisma'
import { AuthRequest } from '../middleware/auth'
import {
  UpdateProfileInput,
  ChangePasswordInput,
  CreateAddressInput,
  UpdateAddressInput,
} from '../schemas/users'

// Profile

export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    })

    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    res.json({ user })
  } catch (error) {
    console.error('Get profile error:', error)
    res.status(500).json({ error: 'Failed to get profile' })
  }
}

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    const data = req.body as UpdateProfileInput

    // If email is being changed, check it's not already taken
    if (data.email) {
      const existingUser = await prisma.user.findFirst({
        where: {
          email: data.email,
          NOT: { id: req.user!.id },
        },
      })
      if (existingUser) {
        res.status(400).json({ error: 'Email already in use' })
        return
      }
    }

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
      },
    })

    res.json({ user })
  } catch (error) {
    console.error('Update profile error:', error)
    res.status(500).json({ error: 'Failed to update profile' })
  }
}

export const changePassword = async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body as ChangePasswordInput

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
    })

    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const validPassword = await bcrypt.compare(currentPassword, user.passwordHash)
    if (!validPassword) {
      res.status(400).json({ error: 'Current password is incorrect' })
      return
    }

    const passwordHash = await bcrypt.hash(newPassword, 12)

    await prisma.user.update({
      where: { id: req.user!.id },
      data: { passwordHash },
    })

    res.json({ message: 'Password changed successfully' })
  } catch (error) {
    console.error('Change password error:', error)
    res.status(500).json({ error: 'Failed to change password' })
  }
}

// Addresses

export const getAddresses = async (req: AuthRequest, res: Response) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    })

    res.json({ addresses })
  } catch (error) {
    console.error('Get addresses error:', error)
    res.status(500).json({ error: 'Failed to get addresses' })
  }
}

export const createAddress = async (req: AuthRequest, res: Response) => {
  try {
    const data = req.body as CreateAddressInput

    // If this is the first address or marked as default, unset other defaults
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.id },
        data: { isDefault: false },
      })
    }

    // If this is the first address, make it default
    const existingCount = await prisma.address.count({
      where: { userId: req.user!.id },
    })

    const address = await prisma.address.create({
      data: {
        ...data,
        userId: req.user!.id,
        isDefault: data.isDefault ?? existingCount === 0,
      },
    })

    res.status(201).json({ address })
  } catch (error) {
    console.error('Create address error:', error)
    res.status(500).json({ error: 'Failed to create address' })
  }
}

export const updateAddress = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params
    const data = req.body as UpdateAddressInput

    // Verify address belongs to user
    const existing = await prisma.address.findFirst({
      where: { id, userId: req.user!.id },
    })

    if (!existing) {
      res.status(404).json({ error: 'Address not found' })
      return
    }

    // If setting as default, unset other defaults
    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user!.id, NOT: { id } },
        data: { isDefault: false },
      })
    }

    const address = await prisma.address.update({
      where: { id },
      data,
    })

    res.json({ address })
  } catch (error) {
    console.error('Update address error:', error)
    res.status(500).json({ error: 'Failed to update address' })
  }
}

export const deleteAddress = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    // Verify address belongs to user
    const existing = await prisma.address.findFirst({
      where: { id, userId: req.user!.id },
    })

    if (!existing) {
      res.status(404).json({ error: 'Address not found' })
      return
    }

    await prisma.address.delete({ where: { id } })

    // If deleted address was default, make another one default
    if (existing.isDefault) {
      const firstAddress = await prisma.address.findFirst({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'asc' },
      })
      if (firstAddress) {
        await prisma.address.update({
          where: { id: firstAddress.id },
          data: { isDefault: true },
        })
      }
    }

    res.json({ message: 'Address deleted' })
  } catch (error) {
    console.error('Delete address error:', error)
    res.status(500).json({ error: 'Failed to delete address' })
  }
}
