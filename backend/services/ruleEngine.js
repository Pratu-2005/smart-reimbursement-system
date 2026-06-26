import Expense from '../models/Expense.js'
import Approval from '../models/Approval.js'
import Rule from '../models/Rule.js'

function approvalStats(approvals) {
  const total = approvals.length
  const approvedCount = approvals.filter((a) => a.status === 'approved').length
  const pendingCount = approvals.filter((a) => a.status === 'pending').length
  const pct = total === 0 ? 0 : (approvedCount / total) * 100
  return { total, approvedCount, pendingCount, pct }
}

function hasSpecialApproval(approvals, specialApproverId) {
  if (!specialApproverId) return false
  const sid = specialApproverId.toString()
  return approvals.some((a) => a.approverId.toString() === sid && a.status === 'approved')
}

/**
 * Database-driven approval outcome. Call after each approval/rejection update.
 */
export async function evaluateApproval(expenseId) {
  const expense = await Expense.findById(expenseId)
  if (!expense || expense.status !== 'pending') {
    return expense
  }

  const approvals = await Approval.find({ expenseId }).sort({ stepOrder: 1 }).lean()
  const rule = await Rule.findOne({ companyId: expense.companyId }).lean()
  const stats = approvalStats(approvals)

  if (approvals.some((a) => a.status === 'rejected')) {
    expense.status = 'rejected'
    expense.currentStepOrder = null
    await expense.save()
    return expense
  }

  if (!rule) {
    return await applyDefaultCompletion(expense, approvals, stats)
  }

  const early = await tryRuleBasedApproval(expense, rule, approvals, stats)
  if (early) return early

  return await syncSequentialState(expense, approvals, stats, rule)
}

async function tryRuleBasedApproval(expense, rule, approvals, stats) {
  const { type, threshold, specialApprover, sequentialMode } = rule
  const sequential = sequentialMode !== false

  if (type === 'specific') {
    if (specialApprover && hasSpecialApproval(approvals, specialApprover)) {
      return await markApproved(expense)
    }
    return null
  }

  /** Percentage / hybrid thresholds apply to parallel reviews; sequential chains complete step-by-step unless a rule says otherwise. */
  if (type === 'percentage') {
    if (!sequential && stats.pct >= threshold) {
      return await markApproved(expense)
    }
    return null
  }

  if (type === 'hybrid') {
    if (!specialApprover) return null
    if (hasSpecialApproval(approvals, specialApprover) && stats.pct >= threshold) {
      return await markApproved(expense)
    }
    return null
  }

  return null
}

async function applyDefaultCompletion(expense, approvals, stats) {
  if (stats.total > 0 && stats.approvedCount === stats.total && stats.pendingCount === 0) {
    return await markApproved(expense)
  }
  return await syncSequentialState(expense, approvals, stats, { sequentialMode: true })
}

/**
 * When no early rule completes the expense, track sequential step or full completion.
 */
async function syncSequentialState(expense, approvals, stats, rule) {
  const sequential = rule.sequentialMode !== false

  if (!sequential) {
    if (stats.pendingCount === 0 && stats.approvedCount === stats.total) {
      return await markApproved(expense)
    }
    await expense.save()
    return expense
  }

  const ordered = [...approvals].sort((a, b) => a.stepOrder - b.stepOrder)
  const nextPending = ordered.find((a) => a.status === 'pending')

  if (!nextPending) {
    if (stats.approvedCount === stats.total && stats.total > 0) {
      return await markApproved(expense)
    }
    await expense.save()
    return expense
  }

  expense.currentStepOrder = nextPending.stepOrder
  await expense.save()
  return expense
}

async function markApproved(expense) {
  expense.status = 'approved'
  expense.currentStepOrder = null
  await expense.save()
  return expense
}
