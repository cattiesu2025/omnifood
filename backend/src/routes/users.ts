import { Router } from 'express'
import {
  getProfile,
  updateProfile,
  changePassword,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
} from '../controllers/users'
import { validate } from '../middleware/validate'
import { authenticate } from '../middleware/auth'
import {
  updateProfileSchema,
  changePasswordSchema,
  createAddressSchema,
  updateAddressSchema,
} from '../schemas/users'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Profile routes
router.get('/profile', getProfile)
router.patch('/profile', validate(updateProfileSchema), updateProfile)
router.patch('/password', validate(changePasswordSchema), changePassword)

// Address routes
router.get('/addresses', getAddresses)
router.post('/addresses', validate(createAddressSchema), createAddress)
router.patch('/addresses/:id', validate(updateAddressSchema), updateAddress)
router.delete('/addresses/:id', deleteAddress)

export default router
