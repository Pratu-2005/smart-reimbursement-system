import { Router } from 'express'
import * as auth from '../controllers/authController.js'
import { asyncHandler } from '../middleware/asyncHandler.js'

const r = Router()
r.post('/signup', asyncHandler(auth.signup))
r.post('/login', asyncHandler(auth.login))

export default r
