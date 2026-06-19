'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mic, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function SetupPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault()
    if (form.password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Setup failed')
        return
      }
      toast.success('Super Admin account created! Please sign in.')
      router.push('/login')
    } catch {
      toast.error('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center">
            <Mic className="w-6 h-6 text-white" />
          </div>
          <div className="leading-tight">
            <div className="text-2xl font-extrabold text-gray-900">Oratrics</div>
            <div className="text-[11px] text-indigo-600 font-bold tracking-widest uppercase">Work Sheet</div>
          </div>
        </div>
        <div className="card p-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-1">Initial Setup</h1>
          <p className="text-gray-500 mb-8 text-sm">Create the Super Admin account to get started. This can only be done once.</p>
          <form onSubmit={handleSetup} className="space-y-4">
            {[
              { label: 'Your Name', key: 'name', type: 'text', placeholder: 'Admin Name' },
              { label: 'Email Address', key: 'email', type: 'email', placeholder: 'admin@oratrics.com' },
              { label: 'Password (min 8 characters)', key: 'password', type: 'password', placeholder: '••••••••' },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">{f.label}</label>
                <input
                  type={f.type}
                  className="input-field"
                  placeholder={f.placeholder}
                  value={form[f.key as keyof typeof form]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  required
                />
              </div>
            ))}
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-2">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {loading ? 'Creating...' : 'Create Super Admin'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
