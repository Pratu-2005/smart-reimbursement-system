import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import Company from '../models/Company.js'
import User from '../models/User.js'
import Rule from '../models/Rule.js'
import { ApiError } from '../utils/ApiError.js'

function signToken(user) {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me'
  return jwt.sign(
    { sub: user._id.toString(), role: user.role, companyId: user.companyId.toString() },
    secret,
    { expiresIn: '7d' }
  )
}

export async function signup(req, res) {
  const {
    companyName,
    defaultCurrency = 'USD',
    adminName,
    adminEmail,
    adminPassword,
    workflowSteps,
  } = req.body

  if (!companyName || !adminName || !adminEmail || !adminPassword) {
    throw new ApiError(400, 'companyName, adminName, adminEmail, adminPassword are required')
  }

  const exists = await User.findOne({ email: adminEmail.toLowerCase() })
  if (exists) {
    throw new ApiError(409, 'Email already registered')
  }

  const company = await Company.create({
    name: companyName,
    defaultCurrency: String(defaultCurrency).toUpperCase(),
    ...(Array.isArray(workflowSteps) && workflowSteps.length ? { workflowSteps } : {}),
  })

  const hash = await bcrypt.hash(adminPassword, 12)
  const admin = await User.create({
    name: adminName,
    email: adminEmail.toLowerCase(),
    password: hash,
    role: 'admin',
    companyId: company._id,
  })

  await Rule.create({
    companyId: company._id,
    type: 'percentage',
    threshold: 100,
    sequentialMode: true,
  })

  const token = signToken(admin)

  res.status(201).json({
    token,
    user: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      companyId: admin.companyId,
    },
    company: { id: company._id, name: company.name, defaultCurrency: company.defaultCurrency },
  })
}

export async function login(req, res) {
  const { email, password } = req.body
  if (!email || !password) {
    throw new ApiError(400, 'email and password are required')
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password')
  if (!user) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const ok = await bcrypt.compare(password, user.password)
  if (!ok) {
    throw new ApiError(401, 'Invalid email or password')
  }

  const token = signToken(user)

  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
    },
  })
}
