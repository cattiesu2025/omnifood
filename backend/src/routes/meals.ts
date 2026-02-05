import { Router } from 'express'
import { listMeals, getMeal, getTags } from '../controllers/meals'

const router = Router()

router.get('/', listMeals)
router.get('/tags', getTags)
router.get('/:id', getMeal)

export default router
