'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Plus, Search, Edit, Trash2, Loader2, BookOpen, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { GRADES } from '@/lib/utils'

interface Worksheet {
  _id: string
  title: string
  grade: string
  subject: string
  difficulty: string
  status: string
  worksheetType: string
  questions: unknown[]
  overlayPages?: unknown[]
  totalPoints: number
  updatedAt: string
}

export default function CreatorWorksheetsPage() {
  const [worksheets, setWorksheets] = useState<Worksheet[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [grade, setGrade] = useState('')
  const [status, setStatus] = useState('')

  const fetchWorksheets = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (grade) params.set('grade', grade)
    if (status) params.set('status', status)
    if (search) params.set('search', search)
    params.set('limit', '50')
    const res = await fetch(`/api/worksheets?${params}`)
    const data = await res.json()
    setWorksheets(data.worksheets || [])
    setLoading(false)
  }, [grade, status, search])

  useEffect(() => { fetchWorksheets() }, [fetchWorksheets])

  async function handleDelete(id: string) {
    if (!confirm('Archive this worksheet?')) return
    await fetch(`/api/worksheets/${id}`, { method: 'DELETE' })
    toast.success('Archived')
    fetchWorksheets()
  }

  async function handleSubmitForReview(id: string) {
    const res = await fetch(`/api/worksheets/${id}/submit-for-review`, { method: 'POST' })
    if (!res.ok) { toast.error('Failed'); return }
    toast.success('Submitted for review!')
    fetchWorksheets()
  }

  const statusBadge = (s: string) =>
    s === 'published' ? 'badge-green' :
    s === 'pending_review' ? 'badge-yellow' :
    s === 'draft' ? 'badge-blue' : 'badge-red'

  const diffColor = { easy: 'badge-green', medium: 'badge-yellow', hard: 'badge-red' } as const

  return (
    <div className="fade-in">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Worksheets</h1>
          <p className="text-gray-500 mt-0.5">{worksheets.length} worksheets</p>
        </div>
        <Link href="/creator/worksheets/new" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> Create Worksheet
        </Link>
      </div>

      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search worksheets..."
            className="input-field pl-9 py-2.5" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="input-field py-2.5 w-full sm:w-36" value={grade} onChange={e => setGrade(e.target.value)}>
          <option value="">All Grades</option>
          {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
        <select className="input-field py-2.5 w-full sm:w-44" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="pending_review">Pending Review</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-indigo-600" /></div>
      ) : worksheets.length === 0 ? (
        <div className="card p-16 text-center">
          <BookOpen className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No worksheets yet</h3>
          <p className="text-gray-400 text-sm mb-6">Create your first worksheet</p>
          <Link href="/creator/worksheets/new" className="btn-primary text-sm inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Worksheet
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {worksheets.map(w => {
            const itemCount = w.worksheetType === 'image_overlay'
              ? (w.overlayPages?.length || 0)
              : (w.questions?.length || 0)
            const itemLabel = w.worksheetType === 'image_overlay' ? 'pages' : 'questions'
            return (
              <div key={w._id} className="card p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 truncate text-base">{w.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Grade {w.grade} • {w.subject}</p>
                  </div>
                  <span className={`badge ml-2 flex-shrink-0 ${statusBadge(w.status)}`}>
                    {w.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="flex items-center gap-2 mb-4 flex-wrap">
                  <span className={`badge ${diffColor[w.difficulty as keyof typeof diffColor] || 'badge-blue'}`}>
                    {w.difficulty === 'easy' ? '🌟' : w.difficulty === 'medium' ? '🔥' : '💎'} {w.difficulty}
                  </span>
                  <span className="text-xs text-gray-400">{itemCount} {itemLabel}</span>
                  <span className="text-xs text-gray-400">• {w.totalPoints} pts</span>
                </div>

                {w.status === 'pending_review' && (
                  <div className="bg-amber-50 rounded-xl p-3 mb-3 text-xs text-amber-700">
                    ⏳ Waiting for a teacher to review and publish
                  </div>
                )}
                {w.status === 'published' && (
                  <div className="bg-green-50 rounded-xl p-3 mb-3 text-xs text-green-700">
                    ✅ Published! Teachers can now share this link.
                  </div>
                )}

                <div className="flex items-center gap-1.5 border-t border-gray-100 pt-3">
                  <Link href={`/creator/worksheets/${w._id}/edit`}
                    className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                    <Edit className="w-3.5 h-3.5" /> Edit
                  </Link>
                  {w.status === 'draft' && (
                    <button onClick={() => handleSubmitForReview(w._id)}
                      className="flex-1 flex items-center justify-center gap-1 py-2 text-xs font-semibold text-amber-600 hover:bg-amber-50 rounded-lg transition-colors">
                      <Send className="w-3.5 h-3.5" /> Submit
                    </button>
                  )}
                  <button onClick={() => handleDelete(w._id)}
                    className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
