import { Router } from 'express'
import * as users from '../controllers/userController.js'
import { authenticate, loadUser, requireRoles } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const r = Router()
r.use(authenticate, loadUser)
r.post('/', requireRoles('admin'), asyncHandler(users.createUser))
r.get('/', asyncHandler(users.listUsers))

export default r
