'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Search, Loader2, BookOpen, ArrowRight } from 'lucide-react'
import { GRADES } from '@/lib/utils'

interface Worksheet {
  _id: string
  title: string
  grade: string
  subject: string
  difficulty: string
  worksheetType: string
  totalPoints: number
  shareCode: string
  updatedAt: string
}

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: 'bg-green-100 text-green-700',
  medium: 'bg-amber-100 text-amber-700',
  hard: 'bg-red-100 text-red-700',
}

const GRADE_LABEL: Record<string, string> = Object.fromEntries(GRADES.map(g => [g.value, g.label]))
const GRADE_ORDER: Record<string, number> = Object.fromEntries(GRADES.map((g, i) => [g.value, i]))

export default function StudentWorksheetsPage() {
  const [worksheets, setWorksheets] = useState<Worksheet[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [grade, setGrade] = useState('')

  const fetchWorksheets = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (grade) params.set('grade', grade)
    if (search) params.set('search', search)
    params.set('limit', '2000')
    const res = await fetch(`/api/worksheets?${params}`)
    const data = await res.json()
    setWorksheets(data.worksheets || [])
    setLoading(false)
  }, [grade, search])

  useEffect(() => { fetchWorksheets() }, [fetchWorksheets])

  const groups = worksheets.reduce<Record<string, Worksheet[]>>((acc, w) => {
    (acc[w.grade] ||= []).push(w)
    return acc
  }, {})
  const gradeKeys = Object.keys(groups).sort(
    (a, b) => (GRADE_ORDER[a] ?? 999) - (GRADE_ORDER[b] ?? 999)
  )

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/worksheets.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Worksheets</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">{worksheets.length} worksheets available, grade-wise</p>
        </div>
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
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-indigo-600" /></div>
      ) : worksheets.length === 0 ? (
        <div className="card p-16 text-center">
          <BookOpen className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No worksheets yet</h3>
          <p className="text-gray-400 text-sm">Published worksheets will show up here, grouped by grade.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {gradeKeys.map(g => (
            <div key={g}>
              <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">
                {GRADE_LABEL[g] || `Grade ${g}`}
              </h2>
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                {groups[g].map(w => (
                  <Link
                    key={w._id}
                    href={`/ws/${w.shareCode}`}
                    className="card p-5 hover:shadow-md transition-shadow block"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-gray-900 truncate text-base">{w.title}</h3>
                        <p className="text-xs text-gray-400 mt-0.5">{w.subject}</p>
                      </div>
                      <span className={`badge ml-2 flex-shrink-0 capitalize ${DIFFICULTY_BADGE[w.difficulty] || 'bg-gray-100 text-gray-600'}`}>
                        {w.difficulty}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                      <span className="text-xs text-gray-400">{w.totalPoints} pts</span>
                      <span className="flex items-center gap-1 text-xs font-semibold text-indigo-600">
                        Start <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
