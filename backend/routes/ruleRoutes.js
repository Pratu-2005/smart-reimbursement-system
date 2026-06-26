import { Router } from 'express'
import * as rules from '../controllers/ruleController.js'
import { authenticate, loadUser, requireRoles } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const r = Router()
r.use(authenticate, loadUser)
r.get('/', asyncHandler(rules.listRules))
r.post('/', requireRoles('admin'), asyncHandler(rules.createOrUpdateRule))

export default r
