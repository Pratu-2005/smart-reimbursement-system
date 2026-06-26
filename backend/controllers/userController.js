import bcrypt from 'bcryptjs'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

export async function createUser(req, res) {
  const { name, email, password, role, managerId } = req.body
  if (!name || !email || !password || !role) {
    throw new ApiError(400, 'name, email, password, role are required')
  }
  if (!['manager', 'employee', 'admin'].includes(role)) {
    throw new ApiError(400, 'Invalid role')
  }

  const exists = await User.findOne({ email: email.toLowerCase() })
  if (exists) {
    throw new ApiError(409, 'Email already in use')
  }

  if (managerId) {
    const mgr = await User.findOne({ _id: managerId, companyId: req.user.companyId })
    if (!mgr) {
      throw new ApiError(400, 'Invalid managerId')
    }
  }

  const hash = await bcrypt.hash(password, 12)
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password: hash,
    role,
    companyId: req.user.companyId,
    managerId: managerId || null,
  })

  res.status(201).json({
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    managerId: user.managerId,
    companyId: user.companyId,
  })
}

export async function listUsers(req, res) {
  const { companyId, role: r, _id } = req.user

  let query = { companyId }

  if (r === 'employee') {
    query._id = _id
  } else if (r === 'manager') {
    const teamIds = await User.find({ companyId, managerId: _id }).distinct('_id')
    query.$or = [{ _id }, { _id: { $in: teamIds } }]
  }

  const users = await User.find(query).select('name email role managerId companyId createdAt').sort({ name: 1 })

  res.json(users)
}
