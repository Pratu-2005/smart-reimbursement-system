import { Router } from 'express'
import * as approvals from '../controllers/approvalController.js'
import { authenticate, loadUser, requireRoles } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const r = Router()
r.use(authenticate, loadUser, requireRoles('admin', 'manager'))
r.post('/:expenseId', asyncHandler(approvals.actOnExpense))

export default r
