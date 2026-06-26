import Expense from '../models/Expense.js'
import Approval from '../models/Approval.js'
import Rule from '../models/Rule.js'
import { evaluateApproval } from '../services/ruleEngine.js'
import { ApiError } from '../utils/ApiError.js'
export async function actOnExpense(req, res) {
  const { expenseId } = req.params
  const { action, comments = '' } = req.body

  if (!['approve', 'reject'].includes(action)) {
    throw new ApiError(400, 'action must be approve or reject')
  }

  const expense = await Expense.findById(expenseId)
  if (!expense) {
    throw new ApiError(404, 'Expense not found')
  }
  if (expense.status !== 'pending') {
    throw new ApiError(400, 'Expense is not pending')
  }

  if (!['admin', 'manager'].includes(req.user.role)) {
    throw new ApiError(403, 'Only approvers may act on expenses')
  }

  if (!req.user.companyId.equals(expense.companyId)) {
    throw new ApiError(403, 'Forbidden')
  }

  const rule = await Rule.findOne({ companyId: expense.companyId })
  const sequential = !rule || rule.sequentialMode !== false

  let approval
  if (sequential) {
    approval = await Approval.findOne({
      expenseId: expense._id,
      approverId: req.user._id,
      stepOrder: expense.currentStepOrder,
      status: 'pending',
    })
  } else {
    approval = await Approval.findOne({
      expenseId: expense._id,
      approverId: req.user._id,
      status: 'pending',
    })
  }

  if (!approval) {
    throw new ApiError(403, 'No pending approval for you at this step')
  }

  if (action === 'reject') {
    expense.rejectComment = comments || ''
    await expense.save()
  }

  approval.status = action === 'approve' ? 'approved' : 'rejected'
  approval.comments = comments
  await approval.save()

  await evaluateApproval(expense._id)

  const fresh = await Expense.findById(expense._id)
  const approvals = await Approval.find({ expenseId: expense._id }).sort({ stepOrder: 1 }).populate('approverId', 'name email')

  res.json({
    expense: {
      id: fresh._id,
      status: fresh.status,
      currentStepOrder: fresh.currentStepOrder,
    },
    approvals: approvals.map((a) => ({
      id: a._id,
      stepOrder: a.stepOrder,
      status: a.status,
      comments: a.comments,
      approver: a.approverId,
    })),
  })
}
