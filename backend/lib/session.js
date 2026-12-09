import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { Session } from '../models/Session.js'
import { User } from '../models/User.js'

const COOKIE = 'ig_session'
const MAX_AGE = 60 * 60 * 24 * 14

function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

export function readCookie(req, name) {
  const header = req.headers.cookie || ''
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return ''
}

export function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email }
}

export async function startSession(res, userId) {
  const token = randomBytes(32).toString('hex')
  await Session.create({
    _id: randomUUID(),
    tokenHash: sha256(token),
    userId,
    expiresAt: new Date(Date.now() + MAX_AGE * 1000),
  })
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${MAX_AGE}`)
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)
}

export async function requireAuth(req, res, next) {
  try {
    const token = readCookie(req, COOKIE)
    if (!token) {
      res.status(401).json({ error: 'Sign in required.' })
      return
    }
    const session = await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } })
    if (!session) {
      res.status(401).json({ error: 'Sign in required.' })
      return
    }
    const user = await User.findById(session.userId)
    if (!user) {
      res.status(401).json({ error: 'Sign in required.' })
      return
    }
    req.user = publicUser(user)
    next()
  } catch (error) {
    next(error)
  }
}

export async function endSession(req) {
  const token = readCookie(req, COOKIE)
  if (token) await Session.deleteOne({ tokenHash: sha256(token) })
}
