'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { Mic, Eye, EyeOff, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

/**
 * Banner ALAG component hai, aur Suspense sirf ISKE aas-paas hai.
 *
 * `useSearchParams` prerender ke waqt apne sabse kareebi Suspense boundary
 * TAK ka poora tree client-side render par dhakel deta hai. Isliye hook
 * utne hi chhote hisse me hona chahiye jitna zaroori ho — pura login form
 * boundary ke andar aa gaya to wo HTML me aana hi band ho jaata.
 *
 * Pehli koshish me poora `LoginForm` wrap kiya tha, aur fallback bhi wahi
 * `<LoginForm />` tha. Wo build hi tod deta hai: fallback khud bhi to yahi
 * hook chalaata hai, yani bailout se bachne ka koi rasta hi nahi bachta —
 * "useSearchParams() should be wrapped in a suspense boundary at /login",
 * aur prerender wahin ruk jaata hai. Boundary ka matlab tabhi hai jab
 * fallback iss hook ko chhuye hi na.
 *
 * Dev me ye kabhi nahi dikhta (wahan har route on-demand render hota hai) —
 * sirf `next build` par phatta hai.
 */
export default function LoginPage() {
  return <LoginForm />
}

function ServerConfigBanner() {
  /* Proxy `?error=server-config` lagata hai jab token verify na ho paye —
     dekho src/proxy.ts. */
  const configError = useSearchParams()?.get('error') === 'server-config'
  if (!configError) return null

  /* Server config toota ho to user ko saaf batao.
     Iske bina ye haalat ekdum jhooti dikhti hai: password sahi hai,
     "Welcome" toast bhi aata hai, aur phir chup-chaap wahi login page —
     jaise kuch hua hi na ho. Log server par hi rehte hain, isliye screen
     par ek line honi chahiye. */
  return (
    <div className="mb-6 rounded-xl border-2 border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-800">Can&apos;t complete sign-in</p>
      <p className="text-xs text-amber-700 mt-1">
        Your password is correct, but this site&apos;s session key doesn&apos;t match the
        server&apos;s — which is why you land back here right after signing in. This is a
        deployment problem, not a problem with your account: the frontend&apos;s{' '}
        <code>JWT_SECRET</code>{' '}
        must match the backend&apos;s exactly.
      </p>
    </div>
  )
}

function LoginForm() {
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

            {/* Server config toota ho to user ko saaf batao.
                Iske bina ye haalat ekdum jhooti dikhti hai: password sahi
                hai, "Welcome" toast bhi aata hai, aur phir chup-chaap wahi
                login page — jaise kuch hua hi na ho. Log server par hi
                rehte hain, isliye screen par ek line honi chahiye.
                Proxy ye ?error=server-config lagata hai (src/proxy.ts). */}
            {/* `fallback={null}` — banner ke aane me ek frame lag jaye to
                koi farq nahi padta, lekin uske upar ka poora form iss
                boundary ke bahar hai, isliye wo HTML me prerender hota
                rehta hai. */}
            <Suspense fallback={null}>
              <ServerConfigBanner />
            </Suspense>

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
