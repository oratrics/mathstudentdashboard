'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  ChevronDown, ChevronRight, BookOpen, Link2, Copy, Check,
  GraduationCap, Layers, FileText,
} from 'lucide-react'
import toast from 'react-hot-toast'

// ── Types ──────────────────────────────────────────────────────────────────
interface Worksheet {
  _id: string
  title: string
  grade: string
  subject: string
  topic?: string
  difficulty: string
  shareCode: string
}

interface TopicGroup   { name: string; worksheets: Worksheet[] }
interface ModuleGroup  { name: string; topics: TopicGroup[] }
interface GradeGroup   { grade: string; label: string; modules: ModuleGroup[] }

// ── Grade card colours (Grade 1-10) ───────────────────────────────────────
const GRADE_COLORS = [
  { bg: 'bg-rose-50',    border: 'border-rose-300',   active: 'bg-rose-500',    text: 'text-rose-700'    },
  { bg: 'bg-orange-50',  border: 'border-orange-300', active: 'bg-orange-500',  text: 'text-orange-700'  },
  { bg: 'bg-amber-50',   border: 'border-amber-300',  active: 'bg-amber-500',   text: 'text-amber-700'   },
  { bg: 'bg-yellow-50',  border: 'border-yellow-300', active: 'bg-yellow-500',  text: 'text-yellow-700'  },
  { bg: 'bg-lime-50',    border: 'border-lime-300',   active: 'bg-lime-600',    text: 'text-lime-700'    },
  { bg: 'bg-emerald-50', border: 'border-emerald-300',active: 'bg-emerald-500', text: 'text-emerald-700' },
  { bg: 'bg-teal-50',    border: 'border-teal-300',   active: 'bg-teal-500',    text: 'text-teal-700'    },
  { bg: 'bg-cyan-50',    border: 'border-cyan-300',   active: 'bg-cyan-600',    text: 'text-cyan-700'    },
  { bg: 'bg-blue-50',    border: 'border-blue-300',   active: 'bg-blue-500',    text: 'text-blue-700'    },
  { bg: 'bg-violet-50',  border: 'border-violet-300', active: 'bg-violet-500',  text: 'text-violet-700'  },
]

const DIFFICULTY_BADGE: Record<string, string> = {
  easy:   'bg-green-100 text-green-700 border border-green-200',
  medium: 'bg-amber-100 text-amber-700 border border-amber-200',
  hard:   'bg-red-100 text-red-700 border border-red-200',
}

const GRADES_10 = [
  { value: '1',  label: 'Grade 1'  },
  { value: '2',  label: 'Grade 2'  },
  { value: '3',  label: 'Grade 3'  },
  { value: '4',  label: 'Grade 4'  },
  { value: '5',  label: 'Grade 5'  },
  { value: '6',  label: 'Grade 6'  },
  { value: '7',  label: 'Grade 7'  },
  { value: '8',  label: 'Grade 8'  },
  { value: '9',  label: 'Grade 9'  },
  { value: '10', label: 'Grade 10' },
]

// ── Parse "Module X: Name — Topic Y: Name" format ─────────────────────────
function parseTopic(raw?: string): { module: string; topic: string } {
  if (!raw) return { module: 'General', topic: 'General' }
  const parts = raw.split(' — ')
  if (parts.length >= 2) return { module: parts[0].trim(), topic: parts[1].trim() }
  // fallback: treat entire string as topic under General module
  return { module: 'General', topic: raw.trim() }
}

// ── Normalise grade → canonical value ('1','2',…) ─────────────────────────
// Handles both stored formats: '1' and 'Grade 1'
function normaliseGrade(raw: string): string {
  const trimmed = raw.trim()
  // already a plain number
  if (/^\d+$/.test(trimmed)) return trimmed
  // "Grade N" format
  const m = trimmed.match(/^Grade\s+(\d+)$/i)
  if (m) return m[1]
  // fallback: keep as-is (preschool, kg1, kg2, …)
  return trimmed.toLowerCase().replace(/\s+/g, '')
}

// ── Group worksheets into GradeGroup[] ────────────────────────────────────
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
      grade: g.value,
      label: g.label,
      modules: Object.entries(gradeMap[g.value]).map(([mName, topics]) => ({
        name: mName,
        topics: Object.entries(topics).map(([tName, wsList]) => ({
          name: tName,
          worksheets: wsList.sort((a, b) => {
            const order: Record<string, number> = { easy: 0, medium: 1, hard: 2 }
            return (order[a.difficulty] ?? 9) - (order[b.difficulty] ?? 9)
          }),
        })).sort((a, b) => a.name.localeCompare(b.name)),
      })).sort((a, b) => a.name.localeCompare(b.name)),
    }))
}

// ── Topic accordion row ────────────────────────────────────────────────────
function TopicRow({ topic, shareCode, setShareCode }: {
  topic: TopicGroup
  shareCode: string | null
  setShareCode: (c: string | null) => void
}) {
  const [open, setOpen] = useState(false)

  function copyLink(code: string) {
    navigator.clipboard.writeText(`${window.location.origin}/ws/${code}`)
    setShareCode(code)
    toast.success('Share link copied!')
    setTimeout(() => setShareCode(null), 2000)
  }

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden mb-2">
      {/* Topic header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors text-left"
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

      {/* Worksheets list */}
      {open && (
        <div className="divide-y divide-gray-100 bg-white">
          {topic.worksheets.map(ws => (
            <div key={ws._id} className="flex items-center gap-3 px-5 py-3 hover:bg-indigo-50/40 transition-colors">
              {/* Difficulty badge */}
              <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full flex-shrink-0 ${DIFFICULTY_BADGE[ws.difficulty] || DIFFICULTY_BADGE.easy}`}>
                {ws.difficulty === 'hard' ? 'Advanced' : ws.difficulty}
              </span>

              {/* Title */}
              <span className="flex-1 text-sm font-medium text-gray-800 min-w-0 truncate">
                {ws.title}
              </span>

              {/* Share link preview */}
              {ws.shareCode && (
                <div className="flex items-center gap-1 bg-indigo-50 rounded-lg px-2.5 py-1 text-[11px] text-indigo-500 font-mono hidden sm:flex">
                  <Link2 className="w-3 h-3" />
                  /ws/{ws.shareCode}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                <Link
                  href={`/teacher/review/${ws._id}`}
                  className="px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors"
                >
                  View
                </Link>
                {ws.shareCode && (
                  <button
                    onClick={() => copyLink(ws.shareCode)}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    {shareCode === ws.shareCode
                      ? <><Check className="w-3.5 h-3.5 text-green-500" /> Copied</>
                      : <><Copy className="w-3.5 h-3.5" /> Copy Link</>}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Module accordion ───────────────────────────────────────────────────────
function ModuleSection({ module, color, shareCode, setShareCode }: {
  module: ModuleGroup
  color: typeof GRADE_COLORS[number]
  shareCode: string | null
  setShareCode: (c: string | null) => void
}) {
  const [open, setOpen] = useState(true)
  const total = module.topics.reduce((s, t) => s + t.worksheets.length, 0)

  return (
    <div className="mb-4">
      {/* Module header */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-xl border-2 ${color.bg} ${color.border} hover:shadow-sm transition-all text-left`}
      >
        <Layers className={`w-5 h-5 ${color.text} flex-shrink-0`} />
        <span className={`flex-1 font-bold text-sm ${color.text}`}>{module.name}</span>
        <span className={`text-xs ${color.text} opacity-70 bg-white/60 rounded-full px-2.5 py-0.5 mr-1`}>
          {module.topics.length} topic{module.topics.length !== 1 ? 's' : ''} · {total} worksheets
        </span>
        {open
          ? <ChevronDown className={`w-4 h-4 ${color.text}`} />
          : <ChevronRight className={`w-4 h-4 ${color.text}`} />}
      </button>

      {/* Topics list */}
      {open && (
        <div className="mt-2 ml-4 pl-4 border-l-2 border-gray-200">
          {module.topics.map(topic => (
            <TopicRow
              key={topic.name}
              topic={topic}
              shareCode={shareCode}
              setShareCode={setShareCode}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function PublishedPage() {
  const [worksheets, setWorksheets]   = useState<Worksheet[]>([])
  const [loading, setLoading]         = useState(true)
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null)
  const [copiedCode, setCopiedCode]   = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/worksheets?status=published&limit=2000')
      .then(r => r.json())
      .then(d => { setWorksheets(d.worksheets || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const grouped = groupWorksheets(worksheets)

  // counts per grade (for card badge)
  const countByGrade: Record<string, number> = {}
  for (const ws of worksheets) {
    const g = normaliseGrade(ws.grade)
    countByGrade[g] = (countByGrade[g] || 0) + 1
  }

  const selectedGroup = grouped.find(g => g.grade === selectedGrade)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="fade-in max-w-6xl mx-auto">

      {/* ── Page header ──────────────────────────────────────────────── */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-500" />
          Published Worksheets
        </h1>
        <p className="text-gray-500 mt-0.5 text-sm">
          {worksheets.length} worksheets published across {grouped.length} grade{grouped.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* ── Grade cards (2 rows × 5) ──────────────────────────────────── */}
      <div className="grid grid-cols-5 gap-3 mb-8">
        {GRADES_10.map((g, i) => {
          const c = GRADE_COLORS[i]
          const count = countByGrade[g.value] || 0
          const isActive = selectedGrade === g.value

          return (
            <button
              key={g.value}
              onClick={() => setSelectedGrade(prev => prev === g.value ? null : g.value)}
              className={`
                relative flex flex-col items-center justify-center gap-1.5
                py-5 px-2 rounded-2xl border-2 transition-all duration-200 group
                ${isActive
                  ? `${c.active} border-transparent text-white shadow-lg scale-[1.03]`
                  : `${c.bg} ${c.border} hover:shadow-md hover:scale-[1.02]`}
              `}
            >
              <GraduationCap className={`w-7 h-7 ${isActive ? 'text-white' : c.text}`} />
              <span className={`font-extrabold text-sm ${isActive ? 'text-white' : c.text}`}>
                {g.label}
              </span>
              {count > 0 ? (
                <span className={`
                  text-[11px] font-semibold px-2 py-0.5 rounded-full
                  ${isActive ? 'bg-white/30 text-white' : `bg-white ${c.text} border ${c.border}`}
                `}>
                  {count} sheet{count !== 1 ? 's' : ''}
                </span>
              ) : (
                <span className={`text-[11px] ${isActive ? 'text-white/70' : 'text-gray-400'}`}>
                  No sheets yet
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* ── Content area ──────────────────────────────────────────────── */}
      {!selectedGrade ? (
        <div className="card p-14 text-center">
          <GraduationCap className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-600 text-lg">Select a grade above</h3>
          <p className="text-gray-400 text-sm mt-1">Click any grade card to see its modules, topics and worksheets.</p>
        </div>
      ) : !selectedGroup ? (
        <div className="card p-14 text-center">
          <BookOpen className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-600 text-lg">No published worksheets for {GRADES_10.find(g => g.value === selectedGrade)?.label}</h3>
          <p className="text-gray-400 text-sm mt-1">Publish worksheets from the Review Queue to see them here.</p>
        </div>
      ) : (
        <div className="fade-in">
          {/* Grade section title */}
          <div className="flex items-center gap-3 mb-5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${GRADE_COLORS[GRADES_10.findIndex(g => g.value === selectedGrade)].active}`}>
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-gray-900">{selectedGroup.label}</h2>
              <p className="text-xs text-gray-400">
                {selectedGroup.modules.length} module{selectedGroup.modules.length !== 1 ? 's' : ''} ·{' '}
                {selectedGroup.modules.reduce((s, m) => s + m.topics.length, 0)} topics ·{' '}
                {countByGrade[selectedGrade]} worksheets
              </p>
            </div>
          </div>

          {/* Modules */}
          {selectedGroup.modules.map((mod, mi) => (
            <ModuleSection
              key={mod.name}
              module={mod}
              color={GRADE_COLORS[mi % GRADE_COLORS.length]}
              shareCode={copiedCode}
              setShareCode={setCopiedCode}
            />
          ))}
        </div>
      )}
    </div>
  )
}
