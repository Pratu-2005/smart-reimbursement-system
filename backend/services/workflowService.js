import User from '../models/User.js'

/**
 * Resolves workflowSteps from company to concrete approver userIds.
 * Falls back to company admin when role has no dedicated user (e.g. missing manager).
 */
export async function resolveApproversForExpense(company, submitter) {
  const steps = [...company.workflowSteps].sort((a, b) => a.order - b.order)
  const approverIds = []
  const companyId = company._id

  for (const step of steps) {
    const uid = await resolveRoleToUserId(step.role, submitter, companyId)
    if (!uid) {
      throw new Error(`Could not resolve approver for role "${step.role}"`)
    }
    approverIds.push({ order: step.order, userId: uid })
  }

  return approverIds
}

async function resolveRoleToUserId(role, submitter, companyId) {
  if (role === 'manager') {
    if (submitter.managerId) return submitter.managerId
    const mgr = await User.findOne({ companyId, role: 'manager' }).select('_id')
    return mgr?._id ?? null
  }

  if (role === 'admin') {
    const admin = await User.findOne({ companyId, role: 'admin' }).sort({ createdAt: 1 }).select('_id')
    return admin?._id ?? null
  }

  if (role === 'finance') {
    const finance = await User.findOne({
      companyId,
      $or: [{ role: 'admin' }, { role: 'manager' }],
    })
      .sort({ role: -1 })
      .select('_id')
    return finance?._id ?? null
  }

  return null
}
