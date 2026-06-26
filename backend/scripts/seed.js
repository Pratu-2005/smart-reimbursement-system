import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { connectDb } from '../config/db.js'
import Company from '../models/Company.js'
import User from '../models/User.js'
import Expense from '../models/Expense.js'
import Approval from '../models/Approval.js'
import Rule from '../models/Rule.js'
import { convertAmount } from '../services/currencyService.js'
import { evaluateApproval } from '../services/ruleEngine.js'
import { resolveApproversForExpense } from '../services/workflowService.js'

async function run() {
  await connectDb()
  await Promise.all([
    Approval.deleteMany({}),
    Expense.deleteMany({}),
    Rule.deleteMany({}),
    User.deleteMany({}),
    Company.deleteMany({}),
  ])

  const company = await Company.create({
    name: 'Demo Corp',
    defaultCurrency: 'USD',
    workflowSteps: [
      { order: 1, role: 'manager' },
      { order: 2, role: 'admin' },
      { order: 3, role: 'finance' },
    ],
  })

  const hash = await bcrypt.hash('password', 12)

  const admin = await User.create({
    name: 'Alex Admin',
    email: 'admin@demo.com',
    password: hash,
    role: 'admin',
    companyId: company._id,
  })

  const mgr1 = await User.create({
    name: 'Jordan Manager',
    email: 'manager1@demo.com',
    password: hash,
    role: 'manager',
    companyId: company._id,
    managerId: null,
  })

  const mgr2 = await User.create({
    name: 'Taylor Manager',
    email: 'manager2@demo.com',
    password: hash,
    role: 'manager',
    companyId: company._id,
    managerId: null,
  })

  const e1 = await User.create({
    name: 'Sam Employee',
    email: 'emp1@demo.com',
    password: hash,
    role: 'employee',
    companyId: company._id,
    managerId: mgr1._id,
  })

  const e2 = await User.create({
    name: 'Riley Employee',
    email: 'emp2@demo.com',
    password: hash,
    role: 'employee',
    companyId: company._id,
    managerId: mgr1._id,
  })

  const e3 = await User.create({
    name: 'Casey Employee',
    email: 'emp3@demo.com',
    password: hash,
    role: 'employee',
    companyId: company._id,
    managerId: mgr2._id,
  })

  await Rule.create({
    companyId: company._id,
    type: 'percentage',
    threshold: 100,
    sequentialMode: true,
  })

  async function addExpense(submitter, amount, currency, category, description) {
    const convertedAmount = await convertAmount(amount, currency, company.defaultCurrency)
    const exp = await Expense.create({
      userId: submitter._id,
      companyId: company._id,
      amount,
      currency,
      convertedAmount,
      category,
      description,
      date: new Date('2026-03-20'),
      status: 'pending',
      currentStepOrder: 1,
      ocrMeta: {},
    })
    const companyFresh = await Company.findById(company._id)
    const submitterFresh = await User.findById(submitter._id)
    const steps = await resolveApproversForExpense(companyFresh, submitterFresh)
    await Approval.insertMany(
      steps.map((s) => ({
        expenseId: exp._id,
        approverId: s.userId,
        stepOrder: s.order,
        status: 'pending',
      }))
    )
    await evaluateApproval(exp._id)
  }

  await addExpense(e1, 120, 'USD', 'Travel', 'Client visit')
  await addExpense(e2, 85.5, 'EUR', 'Meals', 'Team lunch')
  await addExpense(e3, 2000, 'INR', 'Supplies', 'Office supplies')

  console.log('Seed complete.')
  console.log('Company:', company.name, company._id.toString())
  console.log('Login (all passwords: password):')
  console.log('  Admin:', admin.email)
  console.log('  Managers:', mgr1.email, mgr2.email)
  console.log('  Employees:', e1.email, e2.email, e3.email)
  await mongoose.disconnect()
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
