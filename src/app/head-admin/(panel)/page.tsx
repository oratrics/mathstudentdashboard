'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Search, Trash2, Edit, Loader2, X, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'

interface User {
  _id: string
  name: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

type ManagedRole = 'super_admin' | 'creator' | 'teacher'

interface FormState {
  name: string
  email: string
  password: string
  role: ManagedRole
}

const ROLES: { value: ManagedRole; label: string; desc: string }[] = [
  { value: 'super_admin', label: 'Super Admin', desc: 'Poora platform — users, worksheets, analytics' },
  { value: 'creator', label: 'Creator', desc: 'Worksheets banata hai, review ke liye bhejta hai' },
  { value: 'teacher', label: 'Teacher', desc: 'Review karta hai aur publish karta hai' },
]

const roleBadge = (r: string) =>
  r === 'super_admin' ? 'badge-purple' : r === 'creator' ? 'badge-blue' : 'badge-green'

export default function HeadAdminPage() {
  const [users, setUsers] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editUser, setEditUser] = useState<User | null>(null)
  const [saving, setSaving] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [form, setForm] = useState<FormState>({ name: '', email: '', password: '', role: 'teacher' })

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (roleFilter) params.set('role', roleFilter)
      if (search) params.set('search', search)
      params.set('limit', '100')
      const res = await fetch(`/api/admin/head/users?${params}`)
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Could not load users'); return }
      setUsers(data.users || [])
      setTotal(data.total || 0)
    } finally {
      setLoading(false)
    }
  }, [roleFilter, search])

  /* Search par 300ms ka wait — har keystroke par request bhejna ek 100-user
     list par bekaar ka load hai. */
  useEffect(() => {
    const id = setTimeout(fetchUsers, search ? 300 : 0)
    return () => clearTimeout(id)
  }, [fetchUsers, search])

  function openCreate() {
    setEditUser(null)
    setForm({ name: '', email: '', password: '', role: 'teacher' })
    setShowPwd(false)
    setShowModal(true)
  }

  function openEdit(u: User) {
    setEditUser(u)
    /* Email yahan bharte hain, aur yahi iss panel ka asli faida hai:
       `/admin/users` me email badalne ka koi rasta hi nahi tha. */
    setForm({ name: u.name, email: u.email, password: '', role: u.role as ManagedRole })
    setShowPwd(false)
    setShowModal(true)
  }

  async function handleSave() {
    if (!form.name.trim()) { toast.error('Name is required'); return }
    if (!form.email.trim()) { toast.error('Email is required'); return }
    if (!editUser && !form.password) { toast.error('Password is required'); return }
    if (form.password && form.password.length < 8) {
      toast.error('Password must be at least 8 characters'); return
    }

    setSaving(true)
    try {
      const url = editUser ? `/api/admin/head/users/${editUser._id}` : '/api/admin/head/users'
      const body: Record<string, string> = { name: form.name, email: form.email, role: form.role }
      // Khaali password ka matlab "purana rehne do", "khaali kar do" nahi
      if (form.password) body.password = form.password

      const res = await fetch(url, {
        method: editUser ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed'); return }

      if (data.linkedExisting) toast.success(data.message || 'Existing account linked')
      else if (editUser) {
        toast.success(
          form.password || form.email !== editUser.email
            ? `${form.name} ke login credentials badal diye gaye — unhe bata dijiye`
            : 'User updated',
        )
      } else toast.success('User created')

      setShowModal(false)
      fetchUsers()
    } catch {
      toast.error('Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeactivate(u: User) {
    if (!confirm(`${u.name} ka Worksheet access band karein? Unka account nahi mitega.`)) return
    const res = await fetch(`/api/admin/head/users/${u._id}`, { method: 'DELETE' })
    const data = await res.json()
    if (!res.ok) { toast.error(data.error || 'Failed'); return }
    toast.success('Access removed')
    fetchUsers()
  }

  return (
    <div className="fade-in">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600" />
            Team &amp; Access
          </h1>
          <p className="text-gray-500 mt-0.5">
            {total} accounts · super admin ka email aur password yahin se badalta hai
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Add account
        </button>
      </div>

      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            className="input-field pl-9 py-2.5"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {/* Width wrapper par, select par nahi.

            `.input-field` globals.css me plain CSS hai (`width: 100%`), kisi
            Tailwind layer me nahi — isliye wo `sm:w-44` ko cascade me haraa
            deta hai aur select poori row kha jaata hai, search box ko 35px
            par nichod kar. Wrapper ko size dene se class order par bharosa
            karna hi nahi padta. */}
        <div className="w-full sm:w-44 sm:flex-shrink-0">
          <select
            className="input-field py-2.5"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">All roles</option>
            {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Name</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Login email</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Role</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Status</th>
                <th className="text-right px-5 py-3.5 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto" />
                </td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">No accounts found</td></tr>
              ) : users.map((u) => (
                <tr key={u._id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-white text-xs font-bold">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-medium text-gray-900">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-gray-500">{u.email}</td>
                  <td className="px-5 py-3.5">
                    <span className={`badge ${roleBadge(u.role)}`}>{u.role.replace('_', ' ')}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(u)}
                        title="Edit name, email, password or role"
                        className="p-1.5 hover:bg-indigo-50 rounded-lg text-indigo-600 transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeactivate(u)}
                        title="Remove Worksheet access"
                        className="p-1.5 hover:bg-red-50 rounded-lg text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="font-bold text-gray-900">
                {editUser ? `Edit ${editUser.name}` : 'Create account'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-1 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Full name *</label>
                <input
                  className="input-field"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Login email *</label>
                <input
                  className="input-field"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="user@oratrics.in"
                />
                {editUser && form.email !== editUser.email && (
                  <p className="text-xs text-amber-600 mt-1.5">
                    Email badalne par unki saari sessions logout ho jayengi aur ab wo iss naye email
                    se login karenge.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  {editUser ? 'New password (khaali chhodein to purana hi rahega)' : 'Password *'}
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
                {editUser && form.password && (
                  <p className="text-xs text-amber-600 mt-1.5">
                    Purana password turant band ho jayega aur unke saare logged-in devices bahar ho
                    jayenge. Naya password unhe khud bhejna padega — ye dobara nahi dikhega.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Role *</label>
                <div className="space-y-2">
                  {ROLES.map((r) => (
                    <label
                      key={r.value}
                      className={`flex items-start gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${
                        form.role === r.value ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name="role"
                        checked={form.role === r.value}
                        onChange={() => setForm({ ...form, role: r.value })}
                        className="mt-0.5"
                      />
                      <div>
                        <div className="font-semibold text-gray-900 text-sm">{r.label}</div>
                        <div className="text-xs text-gray-500">{r.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-gray-100 flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="btn-secondary text-sm">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary text-sm flex items-center gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                {saving ? 'Saving…' : editUser ? 'Save changes' : 'Create account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
