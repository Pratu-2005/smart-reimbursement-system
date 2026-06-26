import Rule from '../models/Rule.js'
import { ApiError } from '../utils/ApiError.js'

export async function createOrUpdateRule(req, res) {
  const { type, threshold, specialApprover, sequentialMode } = req.body
  if (!type || !['percentage', 'specific', 'hybrid'].includes(type)) {
    throw new ApiError(400, 'type must be percentage, specific, or hybrid')
  }

  const payload = {
    companyId: req.user.companyId,
    type,
    threshold: threshold != null ? Number(threshold) : 100,
    specialApprover: specialApprover || null,
    sequentialMode: sequentialMode !== false,
  }

  const rule = await Rule.findOneAndUpdate(
    { companyId: req.user.companyId },
    payload,
    { upsert: true, new: true, setDefaultsOnInsert: true }
  )

  res.status(201).json(rule)
}

export async function listRules(req, res) {
  const rules = await Rule.find({ companyId: req.user.companyId })
  res.json(rules)
}
