import { Router } from 'express'
import { login, logout, me, register } from '../controllers/auth.js'
import { requireAuth } from '../lib/session.js'

export const auth = Router()

auth.post('/register', register)
auth.post('/login', login)
auth.post('/logout', logout)
auth.get('/me', requireAuth, me)
