import Company from '../models/Company.js'
import Expense from '../models/Expense.js'
import Approval from '../models/Approval.js'
import User from '../models/User.js'
import { convertAmount } from '../services/currencyService.js'
import { extractReceiptData } from '../services/ocrService.js'
import { resolveApproversForExpense } from '../services/workflowService.js'
import { evaluateApproval } from '../services/ruleEngine.js'
import { ApiError } from '../utils/ApiError.js'

function parseBodyFields(body) {
  return {
    amount: body.amount != null ? Number(body.amount) : NaN,
    currency: body.currency ? String(body.currency).toUpperCase() : '',
    category: body.category ? String(body.category) : '',
    description: body.description != null ? String(body.description) : '',
    date: body.date ? new Date(body.date) : null,
  }
}

function buildTimeline(expense, approvalRows) {
  const sorted = [...approvalRows].sort((a, b) => a.stepOrder - b.stepOrder)
  const steps = [{ key: 'submitted', label: 'Submitted', state: 'completed' }]
  for (const a of sorted) {
    let state = 'pending'
    if (expense.status === 'approved') {
      state = 'completed'
    } else if (a.status === 'approved') {
      state = 'completed'
    } else if (
      expense.status === 'pending' &&
      expense.currentStepOrder === a.stepOrder &&
      a.status === 'pending'
    ) {
      state = 'current'
    }
    steps.push({
      key: `step-${a.stepOrder}`,
      label: a.approverName || `Step ${a.stepOrder}`,
      state,
    })
  }
  return steps
}

function formatExpense(e, ctx = {}) {
  const o = e.toObject ? e.toObject() : e
  const viewer = ctx.viewer
  const approvalRows = ctx.approvals || []

  const employeeName = o.userId && typeof o.userId === 'object' ? o.userId.name : null
  const timeline = buildTimeline(o, approvalRows)

  let awaitingMyAction = false
  if (viewer && ['admin', 'manager'].includes(viewer.role) && o.status === 'pending') {
    awaitingMyAction = approvalRows.some(
      (a) =>
        a.stepOrder === o.currentStepOrder &&
        a.status === 'pending' &&
        a.approverId &&
        viewer._id.equals(a.approverId)
    )
  }

  const dateVal = o.date instanceof Date ? o.date.toISOString() : o.date

  return {
    id: o._id,
    userId: o.userId?._id ?? o.userId,
    employeeName,
    companyId: o.companyId,
    amount: o.amount,
    currency: o.currency,
    convertedAmount: o.convertedAmount,
    category: o.category,
    description: o.description,
    date: dateVal,
    receiptUrl: o.receiptUrl,
    status: o.status,
    currentStepOrder: o.currentStepOrder,
    rejectComment: o.rejectComment ?? null,
    ocrMeta: o.ocrMeta,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    timeline,
    awaitingMyAction,
  }
}

async function loadApprovalsGrouped(expenseIds) {
  const raw = await Approval.find({ expenseId: { $in: expenseIds } })
    .sort({ stepOrder: 1 })
    .populate('approverId', 'name')
    .lean()

  const byExp = {}
  for (const a of raw) {
    const eid = a.expenseId.toString()
    if (!byExp[eid]) byExp[eid] = []
    byExp[eid].push({
      stepOrder: a.stepOrder,
      status: a.status,
      approverName: a.approverId?.name || 'Approver',
      approverId: a.approverId?._id,
    })
  }
  return byExp
}

export async function createExpense(req, res) {
  if (!['employee', 'manager'].includes(req.user.role)) {
    throw new ApiError(403, 'Only employees and managers can submit expenses')
  }

  const company = await Company.findById(req.user.companyId)
  if (!company) {
    throw new ApiError(404, 'Company not found')
  }

  const fields = parseBodyFields(req.body)
  let { amount, currency, category, description, date } = fields

  if (Number.isNaN(amount) || amount < 0) {
    throw new ApiError(400, 'Valid amount is required')
  }
  if (!currency) {
    throw new ApiError(400, 'currency is required')
  }
  if (!category) {
    throw new ApiError(400, 'category is required')
  }
  if (!date || Number.isNaN(date.getTime())) {
    throw new ApiError(400, 'Valid date is required')
  }

  let receiptUrl = null
  let ocrMeta = {}
  if (req.file) {
    receiptUrl = `uploads/${req.file.filename}`
    const ocr = await extractReceiptData(req.file.path)
    if (!description && ocr.merchant) {
      description = `Receipt: ${ocr.merchant}`
    }
    if (!req.body.amount && ocr.amount) {
      const parsed = parseFloat(String(ocr.amount).replace(',', '.'))
      if (!Number.isNaN(parsed)) amount = parsed
    }
    if (!req.body.date && ocr.date) {
      const d = new Date(ocr.date)
      if (!Number.isNaN(d.getTime())) date = d
    }
    ocrMeta = { amount: ocr.amount, date: ocr.date, merchant: ocr.merchant }
  }

  const convertedAmount = await convertAmount(amount, currency, company.defaultCurrency)

  const expense = await Expense.create({
    userId: req.user._id,
    companyId: company._id,
    amount,
    currency,
    convertedAmount,
    category,
    description,
    date,
    receiptUrl,
    status: 'pending',
    currentStepOrder: 1,
    ocrMeta,
  })

  const submitter = await User.findById(req.user._id)
  const steps = await resolveApproversForExpense(company, submitter)

  await Approval.insertMany(
    steps.map((s) => ({
      expenseId: expense._id,
      approverId: s.userId,
      stepOrder: s.order,
      status: 'pending',
    }))
  )

  await evaluateApproval(expense._id)

  const updated = await Expense.findById(expense._id).populate('userId', 'name email')
  const byExp = await loadApprovalsGrouped([updated._id])
  const approvals = byExp[updated._id.toString()] || []

  res.status(201).json(formatExpense(updated, { viewer: req.user, approvals }))
}

export async function listExpenses(req, res) {
  const query = await expenseScopeQuery(req.user)
  const list = await Expense.find(query).sort({ createdAt: -1 }).limit(200).populate('userId', 'name email').lean()

  const ids = list.map((e) => e._id)
  const byExp = await loadApprovalsGrouped(ids)

  res.json(
    list.map((e) =>
      formatExpense(e, {
        viewer: req.user,
        approvals: byExp[e._id.toString()] || [],
      })
    )
  )
}

export async function getExpenseById(req, res) {
  const expense = await Expense.findById(req.params.id).populate('userId', 'name email')
  if (!expense) {
    throw new ApiError(404, 'Expense not found')
  }
  if (!(await canAccessExpense(req.user, expense))) {
    throw new ApiError(403, 'Forbidden')
  }
  const byExp = await loadApprovalsGrouped([expense._id])
  const approvals = byExp[expense._id.toString()] || []
  res.json(formatExpense(expense, { viewer: req.user, approvals }))
}

async function expenseScopeQuery(user) {
  const base = { companyId: user.companyId }
  if (user.role === 'admin') {
    return base
  }
  if (user.role === 'employee') {
    return { ...base, userId: user._id }
  }
  const teamIds = await User.find({ companyId: user.companyId, managerId: user._id }).distinct('_id')
  return {
    ...base,
    $or: [{ userId: user._id }, { userId: { $in: teamIds } }],
  }
}

async function canAccessExpense(user, expense) {
  if (!user.companyId.equals(expense.companyId)) return false
  if (user.role === 'admin') return true
  if (user.role === 'employee') {
    return user._id.equals(expense.userId)
  }
  if (user._id.equals(expense.userId)) return true
  const sub = await User.findOne({
    _id: expense.userId,
    managerId: user._id,
    companyId: user.companyId,
  })
  return Boolean(sub)
}
