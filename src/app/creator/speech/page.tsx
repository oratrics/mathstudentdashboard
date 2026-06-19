'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Plus, Search, Mic, Edit, Trash2, Loader2, Send } from 'lucide-react'
import toast from 'react-hot-toast'

interface Assignment {
  _id: string
  title: string
  topic: string
  grade: string
  subject: string
  difficulty: string
  status: string
  minDurationSec: number
  maxDurationSec: number
  updatedAt: string
}

export default function CreatorSpeechListPage() {
  const [items, setItems] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    if (search) params.set('search', search)
    params.set('limit', '50')
    const res = await fetch(`/api/speech-assignments?${params}`)
    const data = await res.json()
    setItems(data.assignments || [])
    setLoading(false)
  }, [status, search])

  useEffect(() => { fetchAll() }, [fetchAll])

  async function archive(id: string) {
    if (!confirm('Archive this speech assignment?')) return
    await fetch(`/api/speech-assignments/${id}`, { method: 'DELETE' })
    toast.success('Archived')
    fetchAll()
  }

  async function submitForReview(id: string) {
    const res = await fetch(`/api/speech-assignments/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'pending_review' }),
    })
    if (!res.ok) { toast.error('Failed'); return }
    toast.success('Submitted for review!')
    fetchAll()
  }

  const statusBadge = (s: string) =>
    s === 'published' ? 'badge-green' :
    s === 'pending_review' ? 'badge-yellow' :
    s === 'draft' ? 'badge-blue' : 'badge-red'

  return (
    <div className="fade-in">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Mic className="w-6 h-6 text-fuchsia-500" /> Speech Practice
          </h1>
          <p className="text-gray-500 mt-0.5">{items.length} assignments</p>
        </div>
        <Link href="/creator/speech/new" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> New Speech Topic
        </Link>
      </div>

      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search…"
            className="input-field pl-9 py-2.5" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field py-2.5 w-full sm:w-44" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All status</option>
          <option value="draft">Draft</option>
          <option value="pending_review">Pending Review</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-fuchsia-500" /></div>
      ) : items.length === 0 ? (
        <div className="card p-16 text-center">
          <Mic className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No speech topics yet</h3>
          <Link href="/creator/speech/new" className="btn-primary text-sm inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create First Topic
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map(a => (
            <div key={a._id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 truncate">{a.title}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Grade {a.grade} • {a.subject}</p>
                </div>
                <span className={`badge ml-2 flex-shrink-0 ${statusBadge(a.status)}`}>{a.status.replace('_', ' ')}</span>
              </div>
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{a.topic}</p>
              <div className="text-xs text-gray-500 mb-4">
                ⏱️ {a.minDurationSec}–{a.maxDurationSec}s
              </div>
              <div className="flex items-center gap-1.5 border-t border-gray-100 pt-3">
                <Link href={`/creator/speech/${a._id}/edit`}
                  className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg">
                  <Edit className="w-3.5 h-3.5" /> Edit
                </Link>
                {a.status === 'draft' && (
                  <button onClick={() => submitForReview(a._id)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-amber-600 hover:bg-amber-50 rounded-lg">
                    <Send className="w-3.5 h-3.5" /> Submit
                  </button>
                )}
                <button onClick={() => archive(a._id)}
                  className="p-2 text-red-400 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
