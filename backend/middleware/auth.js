import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { ApiError } from '../utils/ApiError.js'

export function authenticate(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Authentication required'))
  }
  const token = header.slice(7)
  try {
    const secret = process.env.JWT_SECRET || 'dev-secret-change-me'
    const payload = jwt.verify(token, secret)
    req.auth = {
      userId: payload.sub,
      role: payload.role,
      companyId: payload.companyId,
    }
    next()
  } catch {
    next(new ApiError(401, 'Invalid or expired token'))
  }
}

export async function loadUser(req, res, next) {
  try {
    const user = await User.findById(req.auth.userId)
    if (!user) {
      return next(new ApiError(401, 'User not found'))
    }
    req.user = user
    next()
  } catch (e) {
    next(e)
  }
}

export function requireRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Insufficient permissions'))
    }
    next()
  }
}
