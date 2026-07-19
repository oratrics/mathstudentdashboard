'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  Plus, Search, Edit, Trash2, Loader2, BookOpen, Send,
  GraduationCap, Layers, FileText, ChevronDown, ChevronRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDate } from '@/lib/utils'

// ── Types ──────────────────────────────────────────────────────────────────
interface Worksheet {
  _id: string
  title: string
  grade: string
  subject: string
  topic?: string
  difficulty: string
  status: string
  updatedAt: string
}

interface TopicGroup  { name: string; worksheets: Worksheet[] }
interface ModuleGroup { name: string; topics: TopicGroup[] }
interface GradeGroup  { grade: string; label: string; modules: ModuleGroup[] }

// ── Constants ──────────────────────────────────────────────────────────────
const GRADE_COLORS = [
  { bg: 'bg-amber-50',   border: 'border-amber-300',  active: 'bg-amber-500',   text: 'text-amber-700'   },
  { bg: 'bg-orange-50',  border: 'border-orange-300', active: 'bg-orange-500',  text: 'text-orange-700'  },
  { bg: 'bg-yellow-50',  border: 'border-yellow-300', active: 'bg-yellow-500',  text: 'text-yellow-700'  },
  { bg: 'bg-lime-50',    border: 'border-lime-300',   active: 'bg-lime-600',    text: 'text-lime-700'    },
  { bg: 'bg-emerald-50', border: 'border-emerald-300',active: 'bg-emerald-500', text: 'text-emerald-700' },
  { bg: 'bg-teal-50',    border: 'border-teal-300',   active: 'bg-teal-500',    text: 'text-teal-700'    },
  { bg: 'bg-cyan-50',    border: 'border-cyan-300',   active: 'bg-cyan-600',    text: 'text-cyan-700'    },
  { bg: 'bg-sky-50',     border: 'border-sky-300',    active: 'bg-sky-500',     text: 'text-sky-700'     },
  { bg: 'bg-blue-50',    border: 'border-blue-300',   active: 'bg-blue-500',    text: 'text-blue-700'    },
  { bg: 'bg-violet-50',  border: 'border-violet-300', active: 'bg-violet-500',  text: 'text-violet-700'  },
]

const GRADES_10 = [
  { value: '1',  label: 'Grade 1'  }, { value: '2',  label: 'Grade 2'  },
  { value: '3',  label: 'Grade 3'  }, { value: '4',  label: 'Grade 4'  },
  { value: '5',  label: 'Grade 5'  }, { value: '6',  label: 'Grade 6'  },
  { value: '7',  label: 'Grade 7'  }, { value: '8',  label: 'Grade 8'  },
  { value: '9',  label: 'Grade 9'  }, { value: '10', label: 'Grade 10' },
]

const DIFFICULTY_BADGE: Record<string, string> = {
  easy:   'bg-green-100 text-green-700 border border-green-200',
  medium: 'bg-amber-100 text-amber-700 border border-amber-200',
  hard:   'bg-red-100   text-red-700   border border-red-200',
}

const STATUS_BADGE: Record<string, string> = {
  draft:           'badge-blue',
  pending_review:  'badge-yellow',
  published:       'badge-green',
  archived:        'badge-red',
}

// ── Helpers ────────────────────────────────────────────────────────────────
function normaliseGrade(raw: string): string {
  const t = raw.trim()
  if (/^\d+$/.test(t)) return t
  const m = t.match(/^Grade\s+(\d+)$/i)
  if (m) return m[1]
  return t.toLowerCase().replace(/\s+/g, '')
}

function parseTopic(raw?: string): { module: string; topic: string } {
  if (!raw) return { module: 'General', topic: 'General' }
  const parts = raw.split(' — ')
  return parts.length >= 2
    ? { module: parts[0].trim(), topic: parts[1].trim() }
    : { module: 'General', topic: raw.trim() }
}

function groupWorksheets(worksheets: Worksheet[]): GradeGroup[] {
  const gradeMap: Record<string, Record<string, Record<string, Worksheet[]>>> = {}
  for (const ws of worksheets) {
    const grade = normaliseGrade(ws.grade)
    const { module, topic } = parseTopic(ws.topic)
    if (!gradeMap[grade]) gradeMap[grade] = {}
    if (!gradeMap[grade][module]) gradeMap[grade][module] = {}
    if (!gradeMap[grade][module][topic]) gradeMap[grade][module][topic] = []
    gradeMap[grade][module][topic].push(ws)
  }
  return GRADES_10
    .filter(g => gradeMap[g.value])
    .map(g => ({
      grade: g.value, label: g.label,
      modules: Object.entries(gradeMap[g.value]).map(([mName, topics]) => ({
        name: mName,
        topics: Object.entries(topics).map(([tName, wsList]) => ({
          name: tName,
          worksheets: wsList.sort((a, b) => {
            const o: Record<string, number> = { easy: 0, medium: 1, hard: 2 }
            return (o[a.difficulty] ?? 9) - (o[b.difficulty] ?? 9)
          }),
        })).sort((a, b) => a.name.localeCompare(b.name)),
      })).sort((a, b) => a.name.localeCompare(b.name)),
    }))
}

// ── sessionStorage helpers ─────────────────────────────────────────────────
const SS_GRADE   = 'cw_grade'
const SS_MODULES = 'cw_modules'
const SS_TOPICS  = 'cw_topics'

function ssGet(key: string): Record<string, boolean> {
  try { return JSON.parse(sessionStorage.getItem(key) || '{}') } catch { return {} }
}
function ssSet(key: string, map: Record<string, boolean>) {
  try { sessionStorage.setItem(key, JSON.stringify(map)) } catch { /* ignore */ }
}

// ── Topic Row ──────────────────────────────────────────────────────────────
function TopicRow({
  topic, onDelete, onSubmit,
}: {
  topic: TopicGroup
  onDelete: (id: string) => void
  onSubmit: (id: string) => void
}) {
  const [open, setOpen] = useState(() => ssGet(SS_TOPICS)[topic.name] ?? false)

  const toggle = () => {
    setOpen(o => {
      const next = !o
      const map = ssGet(SS_TOPICS)
      map[topic.name] = next
      ssSet(SS_TOPICS, map)
      return next
    })
  }

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden mb-2">
      <button
        onClick={toggle}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 hover:bg-indigo-50 transition-colors text-left"
      >
        <FileText className="w-4 h-4 text-indigo-400 flex-shrink-0" />
        <span className="flex-1 font-semibold text-gray-800 text-sm">{topic.name}</span>
        <span className="text-xs text-gray-400 bg-white border border-gray-200 rounded-full px-2 py-0.5 mr-2">
          {topic.worksheets.length} worksheet{topic.worksheets.length !== 1 ? 's' : ''}
        </span>
        {open
          ? <ChevronDown className="w-4 h-4 text-gray-400" />
          : <ChevronRight className="w-4 h-4 text-gray-400" />}
      </button>

      {open && (
        <div className="divide-y divide-gray-100 bg-white">
          {topic.worksheets.map(ws => (
            <div key={ws._id} className="flex items-center gap-3 px-5 py-3 hover:bg-indigo-50/40 transition-colors flex-wrap sm:flex-nowrap">
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full flex-shrink-0 ${DIFFICULTY_BADGE[ws.difficulty] ?? DIFFICULTY_BADGE.easy}`}>
                {ws.difficulty === 'hard' ? 'Advanced' : ws.difficulty}
              </span>

              <span className="flex-1 text-sm font-medium text-gray-800 min-w-0 truncate order-first w-full sm:order-none sm:w-auto">
                {ws.title}
              </span>

              <span className={`badge flex-shrink-0 ${STATUS_BADGE[ws.status] ?? 'badge-blue'}`}>
                {ws.status.replace('_', ' ')}
              </span>

              <span className="hidden sm:block text-xs text-gray-400 flex-shrink-0">
                {formatDate(ws.updatedAt)}
              </span>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <Link
                  href={`/creator/worksheets/${ws._id}/edit`}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit
                </Link>
                {ws.status === 'draft' && (
                  <button
                    onClick={() => onSubmit(ws._id)}
                    className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" /> Submit
                  </button>
                )}
                <button
                  onClick={() => onDelete(ws._id)}
                  className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors"
                >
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

// ── Module Section ─────────────────────────────────────────────────────────
function ModuleSection({
  module, color, onDelete, onSubmit,
}: {
  module: ModuleGroup
  color: typeof GRADE_COLORS[number]
  onDelete: (id: string) => void
  onSubmit: (id: string) => void
}) {
  const [open, setOpen] = useState(() => ssGet(SS_MODULES)[module.name] ?? true)
  const total = module.topics.reduce((s, t) => s + t.worksheets.length, 0)

  const toggle = () => {
    setOpen(o => {
      const next = !o
      const map = ssGet(SS_MODULES)
      map[module.name] = next
      ssSet(SS_MODULES, map)
      return next
    })
  }

  return (
    <div className="mb-4">
      <button
        onClick={toggle}
        className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl border-2 ${color.bg} ${color.border} hover:shadow-sm transition-all text-left`}
      >
        <Layers className={`w-5 h-5 ${color.text} flex-shrink-0`} />
        <span className={`flex-1 font-bold text-sm ${color.text}`}>{module.name}</span>
        <span className={`text-xs ${color.text} opacity-70 bg-white/60 rounded-full px-2.5 py-0.5 mr-1`}>
          {module.topics.length} topic{module.topics.length !== 1 ? 's' : ''} · {total} worksheet{total !== 1 ? 's' : ''}
        </span>
        {open
          ? <ChevronDown className={`w-4 h-4 ${color.text}`} />
          : <ChevronRight className={`w-4 h-4 ${color.text}`} />}
      </button>

      {open && (
        <div className="mt-2 ml-4 pl-4 border-l-2 border-gray-200">
          {module.topics.map(topic => (
            <TopicRow key={topic.name} topic={topic} onDelete={onDelete} onSubmit={onSubmit} />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function CreatorWorksheetsPage() {
  const [worksheets, setWorksheets] = useState<Worksheet[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [selectedGrade, setSelectedGrade] = useState<string | null>(
    () => { try { return sessionStorage.getItem(SS_GRADE) } catch { return null } }
  )

  const fetchWorksheets = useCallback(async () => {
    setLoading(true)
    // NOTE: production 500s on a single unfiltered limit=2000 request once the
    // account has this many worksheets (in-memory sort over the full result
    // set blows past MongoDB's 32MB limit — fixed server-side by projecting
    // out the heavy overlayPages/questions fields, pending deploy). Every
    // single-grade query stays comfortably within a few hundred docs and
    // works fine, so fetch per grade in parallel and combine — this sidesteps
    // the crash entirely and still shows every worksheet, matching what
    // teacher/admin already display.
    const results = await Promise.all(
      GRADES_10.map(async g => {
        const params = new URLSearchParams()
        params.set('grade', g.value)
        if (status) params.set('status', status)
        if (search) params.set('search', search)
        params.set('limit', '2000')
        try {
          const res = await fetch(`/api/worksheets?${params}`)
          if (!res.ok) return []
          const data = await res.json()
          return (data.worksheets || []) as Worksheet[]
        } catch { return [] }
      })
    )
    setWorksheets(results.flat())
    setLoading(false)
  }, [status, search])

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

  const grouped = groupWorksheets(worksheets)

  const countByGrade: Record<string, number> = {}
  for (const ws of worksheets) {
    const g = normaliseGrade(ws.grade)
    countByGrade[g] = (countByGrade[g] || 0) + 1
  }

  const selectedGroup = grouped.find(g => g.grade === selectedGrade)

  return (
    <div className="fade-in max-w-6xl mx-auto">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Worksheets</h1>
          <p className="text-gray-500 mt-0.5 text-sm">
            {worksheets.length} worksheet{worksheets.length !== 1 ? 's' : ''}
            {grouped.length > 0 && <> across {grouped.length} grade{grouped.length !== 1 ? 's' : ''}</>}
          </p>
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
        <>
          {/* Grade cards */}
          <div className="grid grid-cols-5 gap-3 mb-8">
            {GRADES_10.map((g, i) => {
              const c = GRADE_COLORS[i]
              const count = countByGrade[g.value] || 0
              const isActive = selectedGrade === g.value
              return (
                <button
                  key={g.value}
                  onClick={() => setSelectedGrade(prev => {
                    const next = prev === g.value ? null : g.value
                    try { next ? sessionStorage.setItem(SS_GRADE, next) : sessionStorage.removeItem(SS_GRADE) } catch { /* ignore */ }
                    return next
                  })}
                  className={`
                    relative flex flex-col items-center justify-center gap-1.5
                    py-5 px-2 rounded-2xl border-2 transition-all duration-200
                    ${isActive
                      ? `${c.active} border-transparent text-white shadow-lg scale-[1.03]`
                      : count > 0
                        ? `${c.bg} ${c.border} hover:shadow-md hover:scale-[1.02]`
                        : 'bg-gray-50 border-gray-200 opacity-40 cursor-default'}
                  `}
                  disabled={count === 0}
                >
                  <GraduationCap className={`w-7 h-7 ${isActive ? 'text-white' : count > 0 ? c.text : 'text-gray-300'}`} />
                  <span className={`font-extrabold text-sm ${isActive ? 'text-white' : count > 0 ? c.text : 'text-gray-400'}`}>
                    {g.label}
                  </span>
                  {count > 0 ? (
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${isActive ? 'bg-white/30 text-white' : `bg-white ${c.text} border ${c.border}`}`}>
                      {count} worksheet{count !== 1 ? 's' : ''}
                    </span>
                  ) : (
                    <span className="text-[11px] text-gray-400">None</span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Content */}
          {!selectedGrade ? (
            <div className="card p-14 text-center">
              <GraduationCap className="w-14 h-14 text-indigo-200 mx-auto mb-4" />
              <h3 className="font-bold text-gray-600 text-lg">Select a grade above</h3>
              <p className="text-gray-400 text-sm mt-1">
                Click a grade card to see your worksheets by module and topic.
              </p>
            </div>
          ) : !selectedGroup ? (
            <div className="card p-14 text-center">
              <BookOpen className="w-14 h-14 text-gray-200 mx-auto mb-4" />
              <h3 className="font-bold text-gray-600 text-lg">No worksheets for {GRADES_10.find(g => g.value === selectedGrade)?.label}</h3>
            </div>
          ) : (
            <div className="fade-in">
              {/* Grade title */}
              <div className="flex items-center gap-3 mb-5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${GRADE_COLORS[GRADES_10.findIndex(g => g.value === selectedGrade)].active}`}>
                  <GraduationCap className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900">{selectedGroup.label}</h2>
                  <p className="text-xs text-gray-400">
                    {selectedGroup.modules.length} module{selectedGroup.modules.length !== 1 ? 's' : ''} ·{' '}
                    {selectedGroup.modules.reduce((s, m) => s + m.topics.length, 0)} topics ·{' '}
                    {countByGrade[selectedGrade]} worksheet{countByGrade[selectedGrade] !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>

              {/* Modules */}
              {selectedGroup.modules.map((mod, mi) => (
                <ModuleSection
                  key={mod.name}
                  module={mod}
                  color={GRADE_COLORS[mi % GRADE_COLORS.length]}
                  onDelete={handleDelete}
                  onSubmit={handleSubmitForReview}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
