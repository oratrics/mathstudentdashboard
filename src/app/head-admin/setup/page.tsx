'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ShieldCheck, Eye, EyeOff, Loader2, CheckCircle2 } from 'lucide-react'
import toast from 'react-hot-toast'

/**
 * Head admin ka pehli baar ka setup.
 *
 * Ye page `(panel)` group ke BAHAR hai, isliye uss guarded layout se nahi
 * guzarta — aur guzarna bhi nahi chahiye: abhi kisi ke paas login hai hi
 * nahi. Backend ka `POST /admin/head/bootstrap` tabhi chalta hai jab ek bhi
 * head admin na ho, aur uske baad hamesha 409 deta hai. Isliye is page ka
 * khula hona koi khatra nahi — ek baar setup ho gaya to yahan se kuch nahi
 * ho sakta.
 */
export default function HeadAdminSetupPage() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })

  /* Fetch effect ke ANDAR hai, ek alag `check()` function me nahi — React 19
     ka `set-state-in-effect` rule effect body se setState-wali function call
     karne par (theek hi) shikayat karta hai. */
  useEffect(() => {
    let alive = true

    ;(async () => {
      try {
        const res = await fetch('/api/admin/head/bootstrap')
        const data = await res.json()
        if (alive) setNeedsSetup(Boolean(data.needsSetup))
      } catch {
        if (alive) toast.error('Could not reach the server')
      } finally {
        if (alive) setChecking(false)
      }
    })()

    return () => { alive = false }
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!form.name.trim()) { toast.error('Name is required'); return }
    if (form.password.length < 8) { toast.error('Password must be at least 8 characters'); return }
    /* Confirm field sirf yahan hai, baaki forms par nahi — aur ye farq
       jaanboojh kar hai. Baaki har jagah galat password reset ho jaye to
       head admin use dobara set kar sakta hai. Yahan galti ka matlab hai
       ek aisa account jiska password kisi ko pata nahi, aur jise theek
       karne ka koi UI bacha hi nahi (bootstrap dobara nahi chalta). */
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return }

    setSaving(true)
    try {
      const res = await fetch('/api/admin/head/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Setup failed'); return }

      toast.success('Head admin created — ab login kijiye')
      router.push('/login')
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
      </div>
    )
  }

  /* Setup ho chuka hai — form dikhana hi nahi chahiye. Wo ek jhooti
     ummeed hai: bharne ke baad server 409 dega aur user ko samajh nahi
     aayega ki kya galat hua. */
  if (!needsSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="card p-8 max-w-md text-center">
          <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">Setup already done</h1>
          <p className="text-gray-500 mt-2 text-sm">
            Iss platform ka head admin pehle hi bana diya gaya hai. Apna password bhool gaye hain to
            server se <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">npm run reset-password</code>{' '}
            chalana padega.
          </p>
          <Link href="/login" className="btn-primary inline-block mt-5 text-sm">Go to login</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gray-50">
      <div className="card p-8 w-full max-w-md">
        <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center mb-5">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>

        <h1 className="text-2xl font-bold text-gray-900">Head Admin setup</h1>
        <p className="text-gray-500 mt-1.5 text-sm">
          Ye ek hi baar hota hai. Head admin super admin ka login badal sakta hai aur teacher,
          creator aur super admin — teeno ke account bana sakta hai.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Full name *</label>
            <input
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Saurabh Sahu"
              autoComplete="name"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Login email *</label>
            <input
              className="input-field"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="head@oratrics.in"
              autoComplete="username"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Password *</label>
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

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Confirm password *</label>
            <input
              className="input-field"
              type={showPwd ? 'text' : 'password'}
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              placeholder="dobara likhiye"
              autoComplete="new-password"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full flex items-center justify-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            {saving ? 'Creating…' : 'Create head admin'}
          </button>
        </form>
      </div>
    </div>
  )
}
