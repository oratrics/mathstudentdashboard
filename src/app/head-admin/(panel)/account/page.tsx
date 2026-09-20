'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, Eye, EyeOff, Loader2, TriangleAlert } from 'lucide-react'
import toast from 'react-hot-toast'

interface Me {
  id: string
  name: string
  email: string
  role: string
}

/**
 * Head admin apna khud ka login badalta hai.
 *
 * Alag page hai, "Team & Access" ka ek aur row nahi: wahan wali list
 * jaanboojh kar sirf neeche wale roles dikhati hai (head admin doosre head
 * admin ko edit nahi kar sakta), isliye apna account wahan aata hi nahi.
 */
export default function HeadAdminAccountPage() {
  const router = useRouter()
  const [me, setMe] = useState<Me | null>(null)
  const [saving, setSaving] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', currentPassword: '', password: '', confirm: '' })

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const res = await fetch('/api/admin/head/me')
        const data = await res.json()
        if (!alive || !res.ok) return
        setMe(data.user)
        setForm((f) => ({ ...f, name: data.user.name, email: data.user.email }))
      } catch {
        if (alive) toast.error('Could not load your account')
      }
    })()
    return () => { alive = false }
  }, [])

  const changingCredentials = Boolean(me && (form.email !== me.email || form.password))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!me) return

    if (!form.name.trim()) { toast.error('Name is required'); return }
    if (form.password && form.password.length < 8) {
      toast.error('Password must be at least 8 characters'); return
    }
    if (form.password && form.password !== form.confirm) {
      toast.error('Passwords do not match'); return
    }
    if (changingCredentials && !form.currentPassword) {
      toast.error('Apna maujooda password daaliye'); return
    }

    setSaving(true)
    try {
      const body: Record<string, string> = { name: form.name }
      if (form.email !== me.email) body.email = form.email
      if (form.password) body.password = form.password
      if (changingCredentials) body.currentPassword = form.currentPassword

      const res = await fetch('/api/admin/head/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed to update'); return }

      /**
       * Password badalne par backend saari sessions revoke kar deta hai —
       * ISS session samet. Yahan rehne dena matlab agli har request chup-chaap
       * 401 degi aur user ko lagega app tut gayi. Isliye seedha login par.
       */
      if (data.sessionEnded) {
        toast.success('Password badal gaya — naye password se dobara login kijiye')
        await fetch('/api/auth/logout', { method: 'POST' })
        router.push('/login')
        return
      }

      toast.success('Account updated')
      setMe(data.user)
      setForm((f) => ({ ...f, currentPassword: '', password: '', confirm: '' }))
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  if (!me) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="fade-in max-w-lg">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <KeyRound className="w-6 h-6 text-indigo-600" />
          My Login
        </h1>
        <p className="text-gray-500 mt-0.5">Apna head admin id aur password yahan se badlein.</p>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Full name</label>
          <input
            className="input-field"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Login email (your id)</label>
          <input
            className="input-field"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            autoComplete="username"
          />
        </div>

        <div className="border-t border-gray-100 pt-4">
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            New password <span className="font-normal text-gray-400">(khaali chhodein to purana rahega)</span>
          </label>
          <div className="relative">
            <input
              className="input-field pr-11"
              type={showPwd ? 'text' : 'password'}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="min 8 characters"
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPwd(!showPwd)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              aria-label={showPwd ? 'Hide password' : 'Show password'}
            >
              {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {form.password && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Confirm new password</label>
            <input
              className="input-field"
              type={showPwd ? 'text' : 'password'}
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              autoComplete="new-password"
            />
          </div>
        )}

        {/* Current password sirf tab maangte hain jab email ya password
            badal raha ho — sirf naam badalne ke liye use maangna ek bekaar
            rukawat hai. */}
        {changingCredentials && (
          <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-4">
            <p className="flex items-start gap-2 text-xs text-amber-700 mb-3">
              <TriangleAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
              Aap apni login id badal rahe hain. Confirm karne ke liye apna maujooda password
              daaliye — ek khuli hui laptop se koi aur ye na kar paye.
            </p>
            <input
              className="input-field"
              type="password"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              placeholder="Current password"
              autoComplete="current-password"
            />
          </div>
        )}

        <button type="submit" disabled={saving} className="btn-primary flex items-center gap-2 text-sm">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  )
}
