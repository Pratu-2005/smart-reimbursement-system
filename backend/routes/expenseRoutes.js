import { Router } from 'express'
import * as expenses from '../controllers/expenseController.js'
import { authenticate, loadUser } from '../middleware/auth.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { uploadReceipt } from '../middleware/upload.js'

const r = Router()
r.use(authenticate, loadUser)
r.post('/', uploadReceipt.single('receipt'), asyncHandler(expenses.createExpense))
r.get('/', asyncHandler(expenses.listExpenses))
r.get('/:id', asyncHandler(expenses.getExpenseById))

export default r
