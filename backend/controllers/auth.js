import { randomUUID } from 'node:crypto'
import { hashPassword, verifyPassword } from '../lib/password.js'
import { clearSessionCookie, endSession, publicUser, startSession } from '../lib/session.js'
import { User } from '../models/User.js'

function emailOf(value) {
  return String(value || '').trim().toLowerCase()
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export async function register(req, res) {
  const name = String(req.body?.name || '').trim()
  const email = emailOf(req.body?.email)
  const password = String(req.body?.password || '')
  if (name.length < 2) {
    res.status(400).json({ error: 'Enter your name.' })
    return
  }
  if (!validEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email.' })
    return
  }
  if (password.length < 6) {
    res.status(400).json({ error: 'Use at least 6 characters for the password.' })
    return
  }
  const existing = await User.findOne({ email })
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' })
    return
  }
  const user = await User.create({
    _id: randomUUID(),
    name,
    email,
    passwordHash: await hashPassword(password),
  })
  await startSession(res, user.id)
  res.status(201).json(publicUser(user))
}

export async function login(req, res) {
  const email = emailOf(req.body?.email)
  const password = String(req.body?.password || '')
  const user = validEmail(email) ? await User.findOne({ email }) : null
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    res.status(401).json({ error: 'Email or password is incorrect.' })
    return
  }
  await startSession(res, user.id)
  res.json(publicUser(user))
}

export async function logout(req, res) {
  await endSession(req)
  clearSessionCookie(res)
  res.json({ ok: true })
}

export function me(req, res) {
  res.json(req.user)
}
