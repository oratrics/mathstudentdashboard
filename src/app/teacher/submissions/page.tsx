'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { Search, Loader2, Trophy, Mail, FileX, AlertCircle } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface Submission {
  _id: string
  studentName: string
  studentEmail?: string
  worksheetId: { _id: string; title: string; grade?: string; subject?: string } | null
  totalScore: number
  maxScore: number
  percentage: number
  submittedAt: string
}

export default function TeacherSubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [scoreFilter, setScoreFilter] = useState<'' | 'high' | 'mid' | 'low'>('')

  const fetchSubmissions = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/submissions?limit=200')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load')
      setSubmissions(Array.isArray(data.submissions) ? data.submissions : [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load submissions')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchSubmissions() }, [fetchSubmissions])

  // ── Email column only matters if any row actually has an email ──
  const showEmailCol = useMemo(
    () => submissions.some(s => (s.studentEmail || '').trim().length > 0),
    [submissions],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return submissions.filter(s => {
      const name = (s.studentName || '').toLowerCase()
      const email = (s.studentEmail || '').toLowerCase()
      const title = (s.worksheetId?.title || '').toLowerCase()
      if (q && !name.includes(q) && !email.includes(q) && !title.includes(q)) return false
      if (scoreFilter === 'high' && s.percentage < 85) return false
      if (scoreFilter === 'mid' && (s.percentage < 40 || s.percentage >= 85)) return false
      if (scoreFilter === 'low' && s.percentage >= 40) return false
      return true
    })
  }, [submissions, search, scoreFilter])

  const scoreColor = (p: number) =>
    p >= 85 ? 'text-green-600' : p >= 60 ? 'text-blue-600' : p >= 40 ? 'text-yellow-600' : 'text-red-500'

  const initial = (name: string) => (name || '?').trim().charAt(0).toUpperCase() || '?'

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">All Submissions</h1>
        <p className="text-gray-500 mt-0.5">
          {loading ? 'Loading…' : `${filtered.length} of ${submissions.length} attempts`}
        </p>
      </div>

      <div className="card p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search student, email or worksheet…"
            className="input-field pl-9 py-2.5" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select
          className="input-field py-2.5 w-full sm:w-44"
          value={scoreFilter}
          onChange={e => setScoreFilter(e.target.value as typeof scoreFilter)}
        >
          <option value="">All scores</option>
          <option value="high">High (85%+)</option>
          <option value="mid">Mid (40–84%)</option>
          <option value="low">Low (&lt; 40%)</option>
        </select>
      </div>

      {error ? (
        <div className="card p-12 text-center">
          <AlertCircle className="w-12 h-12 text-red-300 mx-auto mb-3" />
          <h3 className="font-bold text-red-700 mb-2">Couldn&apos;t load submissions</h3>
          <p className="text-gray-500 text-sm mb-4">{error}</p>
          <button onClick={fetchSubmissions}
            className="btn-primary text-sm">Retry</button>
        </div>
      ) : loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-indigo-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <Trophy className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">
            {submissions.length === 0 ? 'No submissions yet' : 'No matches'}
          </h3>
          <p className="text-gray-400 text-sm">
            {submissions.length === 0
              ? 'Submissions will appear here once students complete published worksheets.'
              : 'Try a different search or score filter.'}
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Student</th>
                  {showEmailCol && <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Email</th>}
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Worksheet</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Score</th>
                  <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(s => {
                  const wsLink = s.worksheetId?._id ? `/teacher/submissions/${s.worksheetId._id}` : null
                  return (
                    <tr key={s._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                            {initial(s.studentName)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-gray-900 truncate">{s.studentName || '—'}</div>
                          </div>
                        </div>
                      </td>
                      {showEmailCol && (
                        <td className="px-5 py-3.5 text-gray-500">
                          {s.studentEmail
                            ? <span className="flex items-center gap-1 truncate"><Mail className="w-3 h-3" /> {s.studentEmail}</span>
                            : <span className="text-gray-300 italic">—</span>}
                        </td>
                      )}
                      <td className="px-5 py-3.5">
                        {wsLink
                          ? <Link href={wsLink} className="text-indigo-600 hover:text-indigo-700 font-semibold">
                              {s.worksheetId?.title || 'Untitled'}
                            </Link>
                          : <span className="flex items-center gap-1 text-gray-400 italic">
                              <FileX className="w-3 h-3" /> deleted worksheet
                            </span>}
                      </td>
                      <td className={`px-5 py-3.5 font-bold ${scoreColor(s.percentage)}`}>
                        {s.percentage}%
                        <span className="text-gray-400 font-normal text-xs ml-1">
                          ({s.totalScore}/{s.maxScore})
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-400 text-xs">{formatDate(s.submittedAt)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
