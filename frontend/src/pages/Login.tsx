import { useState, type FormEvent } from 'react'
import { FileText } from 'lucide-react'
import { Button, Field, inputClass } from '../components/ui.tsx'
import { useAuth } from '../lib/auth.tsx'

export function Login() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const message = mode === 'in' ? await login(email, password) : await register(name, email, password)
    if (message) setError(message)
    setBusy(false)
  }

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-[#143d2e] text-white shadow-lg shadow-emerald-950/20">
            <FileText size={20} />
          </div>
          <div>
            <div className="font-display text-2xl text-[#10281f]">Invoice Generator</div>
            <div className="text-sm text-gray-500">Sign in to the billing workspace</div>
          </div>
        </div>
        <form
          onSubmit={submit}
          className="rounded-3xl border border-emerald-950/10 bg-white p-6 shadow-[0_24px_60px_rgba(16,40,31,0.08)]"
        >
          <div className="mb-5 grid grid-cols-2 rounded-full bg-[#f3f7f4] p-1 text-sm font-medium">
            <button
              type="button"
              className={mode === 'in' ? 'rounded-full bg-[#143d2e] py-2 text-white' : 'rounded-full py-2 text-gray-500'}
              onClick={() => setMode('in')}
            >
              Sign in
            </button>
            <button
              type="button"
              className={mode === 'up' ? 'rounded-full bg-[#143d2e] py-2 text-white' : 'rounded-full py-2 text-gray-500'}
              onClick={() => setMode('up')}
            >
              Create account
            </button>
          </div>
          <div className="space-y-4">
            {mode === 'up' && (
              <Field label="Name" required>
                <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" />
              </Field>
            )}
            <Field label="Email" required>
              <input
                className={inputClass}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
            </Field>
            <Field label="Password" required hint={mode === 'up' ? 'At least 6 characters.' : undefined}>
              <input
                className={inputClass}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
              />
            </Field>
          </div>
          {error && <p className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <Button type="submit" className="mt-5 w-full" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}
          </Button>
        </form>
      </div>
    </div>
  )
}
