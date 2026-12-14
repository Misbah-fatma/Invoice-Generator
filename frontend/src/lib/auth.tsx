import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiUrl } from './api.ts'

export type Account = { id: string; name: string; email: string }

type AuthValue = {
  user: Account | null
  ready: boolean
  login: (email: string, password: string) => Promise<string | null>
  register: (name: string, email: string, password: string) => Promise<string | null>
  logout: () => Promise<void>
}

const Ctx = createContext<AuthValue | null>(null)

async function readError(response: Response) {
  try {
    const data = (await response.json()) as { error?: string }
    return data.error || 'Something went wrong.'
  } catch {
    return 'Something went wrong.'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancel = false
    ;(async () => {
      try {
        const response = await fetch(apiUrl('/api/auth/me'), { credentials: 'include' })
        if (response.ok && !cancel) setUser((await response.json()) as Account)
      } catch {
        /* The sign-in screen is shown when the session cannot be read. */
      }
      if (!cancel) setReady(true)
    })()
    return () => {
      cancel = true
    }
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      user,
      ready,
      login: async (email, password) => {
        try {
          const response = await fetch(apiUrl('/api/auth/login'), {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          })
          if (!response.ok) return readError(response)
          setUser((await response.json()) as Account)
          return null
        } catch {
          return 'The server is not reachable.'
        }
      },
      register: async (name, email, password) => {
        try {
          const response = await fetch(apiUrl('/api/auth/register'), {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password }),
          })
          if (!response.ok) return readError(response)
          setUser((await response.json()) as Account)
          return null
        } catch {
          return 'The server is not reachable.'
        }
      },
      logout: async () => {
        try {
          await fetch(apiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' })
        } catch {
          /* Clearing the local session still returns to the sign-in screen. */
        }
        setUser(null)
      },
    }),
    [ready, user],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
