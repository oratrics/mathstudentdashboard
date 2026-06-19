'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Search, Loader2, Mic, AlertCircle } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Submission {
  _id: string
  studentName: string
  studentEmail?: string
  assignmentId: { _id: string; title: string; topic: string; grade?: string; subject?: string } | null
  metrics: { scores: { overall: number; voice: number; pacing: number; confidence: number } }
  submittedAt: string
}

export default function TeacherSpeechSubmissionsPage() {
  const [items, setItems] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')

  const fetchAll = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/speech-submissions?limit=200')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      setItems(data.submissions || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { fetchAll() }, [fetchAll])

  const filtered = items.filter(s => {
    const q = search.toLowerCase()
    return (s.studentName || '').toLowerCase().includes(q) ||
           (s.assignmentId?.title || '').toLowerCase().includes(q)
  })

  const scoreColor = (p: number) =>
    p >= 80 ? 'text-green-600' : p >= 60 ? 'text-blue-600' : p >= 40 ? 'text-yellow-600' : 'text-red-500'

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Mic className="w-6 h-6 text-fuchsia-500" /> Speech Submissions
        </h1>
        <p className="text-gray-500 mt-0.5">{filtered.length} of {items.length} reports</p>
      </div>

      <div className="card p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search by student or topic…"
            className="input-field pl-9 py-2.5" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {error ? (
        <div className="card p-12 text-center">
          <AlertCircle className="w-12 h-12 text-red-300 mx-auto mb-3" />
          <h3 className="font-bold text-red-700">{error}</h3>
          <button onClick={fetchAll} className="btn-primary text-sm mt-3">Retry</button>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-fuchsia-500" /></div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <Mic className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No submissions yet</h3>
          <p className="text-gray-400 text-sm">Speech reports appear once students complete a topic.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Student</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Topic</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Overall</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Voice / Pace / Confidence</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(s => (
                  <tr key={s._id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5 font-semibold text-gray-900">{s.studentName || '—'}</td>
                    <td className="px-5 py-3.5">
                      {s.assignmentId ? (
                        <Link href={`/teacher/speech-submissions/${s.assignmentId._id}`}
                          className="text-indigo-600 hover:text-indigo-700 font-semibold">
                          {s.assignmentId.title}
                        </Link>
                      ) : <span className="text-gray-400 italic">deleted</span>}
                    </td>
                    <td className={`px-5 py-3.5 font-bold ${scoreColor(s.metrics?.scores?.overall || 0)}`}>
                      {s.metrics?.scores?.overall || 0}%
                    </td>
                    <td className="px-5 py-3.5 text-gray-600 text-xs">
                      <span className="text-fuchsia-600 font-semibold">{s.metrics?.scores?.voice || 0}</span> /{' '}
                      <span className="text-blue-600 font-semibold">{s.metrics?.scores?.pacing || 0}</span> /{' '}
                      <span className="text-green-600 font-semibold">{s.metrics?.scores?.confidence || 0}</span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-xs">{formatDate(s.submittedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
