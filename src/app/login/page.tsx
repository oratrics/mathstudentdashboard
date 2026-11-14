'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Mic, Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

/**
 * Yahan pehle ek "session key match nahi kar rahi" wala banner tha, jo
 * `?error=server-config` par dikhta tha. Ab frontend signature verify karta
 * hi nahi (lib/auth.ts dekho), isliye wo haalat ban hi nahi sakti — banner
 * ke saath `useSearchParams` bhi gaya, aur uske saath wo Suspense boundary
 * bhi jo prerender todti thi.
 */
export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Login failed')
        return
      }
      const role = data.user.role
      toast.success(`Welcome, ${data.user.name}!`)
      if (role === 'head_admin') router.push('/head-admin')
      else if (role === 'super_admin') router.push('/admin')
      else if (role === 'teacher') router.push('/teacher')
      else if (role === 'creator') router.push('/creator')
      else if (role === 'student') router.push('/student/math-arena')
      else router.push('/dashboard')
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex w-1/2 gradient-primary flex-col justify-between p-12 text-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <Mic className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="text-xl font-extrabold">Oratrics</div>
            <div className="text-[11px] text-indigo-100 font-bold tracking-widest uppercase">Work Sheet</div>
          </div>
        </div>
        <div>
          <h2 className="text-4xl font-extrabold leading-tight mb-4">
            Where East Meets West<br />for Personality Excellence
          </h2>
          <p className="text-indigo-100 text-lg leading-relaxed mb-8">
            Create. Review. Publish. The complete worksheet workflow for Oratrics — from creator to student.
          </p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { emoji: '✏️', label: 'Creators Build' },
              { emoji: '🛡️', label: 'Teachers Review' },
              { emoji: '⚡', label: 'Auto-Graded' },
              { emoji: '🔗', label: '1-Click Share' },
            ].map((f) => (
              <div key={f.label} className="bg-white/10 rounded-xl p-4 flex items-center gap-3">
                <span className="text-2xl">{f.emoji}</span>
                <span className="font-semibold">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-indigo-200 text-sm">© {new Date().getFullYear()} Oratrics Work Sheet</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
            <div className="w-9 h-9 rounded-xl gradient-primary flex items-center justify-center">
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div className="leading-tight">
              <div className="text-xl font-extrabold text-gray-900">Oratrics</div>
              <div className="text-[10px] text-indigo-600 font-bold tracking-widest uppercase">Work Sheet</div>
            </div>
          </div>

          <div className="card p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Welcome back 👋</h1>
            <p className="text-gray-500 mb-8">Sign in to your Oratrics account to continue</p>

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
                <input
                  type="email"
                  className="input-field"
                  placeholder="you@oratrics.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input-field pr-11"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2 py-3"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-6">
              Math Arena student, first time here?{' '}
              <Link href="/register" className="text-indigo-600 font-semibold hover:text-indigo-700">
                Create your account
              </Link>
            </p>
            <p className="text-center text-sm text-gray-500 mt-2">
              First time setup?{' '}
              <Link href="/setup" className="text-indigo-600 font-semibold hover:text-indigo-700">
                Create Super Admin Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
