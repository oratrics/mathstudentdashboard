'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  BookOpen, ChevronDown, ChevronRight, GraduationCap,
  Layers, FileText, Trash2, AlertTriangle, X,
  Clock, CheckCircle, Archive,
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
  status: string
  shareCode?: string
  creatorId?: { name?: string }
  createdAt: string
}

interface TopicGroup  { name: string; worksheets: Worksheet[] }
interface ModuleGroup { name: string; topics: TopicGroup[] }
interface GradeGroup  { grade: string; label: string; modules: ModuleGroup[] }

// ── Constants ──────────────────────────────────────────────────────────────
const GRADE_COLORS = [
  { bg:'bg-rose-50',    border:'border-rose-300',   active:'bg-rose-500',    text:'text-rose-700'    },
  { bg:'bg-orange-50',  border:'border-orange-300', active:'bg-orange-500',  text:'text-orange-700'  },
  { bg:'bg-amber-50',   border:'border-amber-300',  active:'bg-amber-500',   text:'text-amber-700'   },
  { bg:'bg-yellow-50',  border:'border-yellow-300', active:'bg-yellow-500',  text:'text-yellow-700'  },
  { bg:'bg-lime-50',    border:'border-lime-300',   active:'bg-lime-600',    text:'text-lime-700'    },
  { bg:'bg-emerald-50', border:'border-emerald-300',active:'bg-emerald-500', text:'text-emerald-700' },
  { bg:'bg-teal-50',    border:'border-teal-300',   active:'bg-teal-500',    text:'text-teal-700'    },
  { bg:'bg-cyan-50',    border:'border-cyan-300',   active:'bg-cyan-600',    text:'text-cyan-700'    },
  { bg:'bg-blue-50',    border:'border-blue-300',   active:'bg-blue-500',    text:'text-blue-700'    },
  { bg:'bg-violet-50',  border:'border-violet-300', active:'bg-violet-500',  text:'text-violet-700'  },
]

const GRADES_10 = [
  {value:'1', label:'Grade 1'}, {value:'2', label:'Grade 2'},
  {value:'3', label:'Grade 3'}, {value:'4', label:'Grade 4'},
  {value:'5', label:'Grade 5'}, {value:'6', label:'Grade 6'},
  {value:'7', label:'Grade 7'}, {value:'8', label:'Grade 8'},
  {value:'9', label:'Grade 9'}, {value:'10',label:'Grade 10'},
]

const DIFFICULTY_BADGE: Record<string, string> = {
  easy:   'bg-green-100 text-green-700 border border-green-200',
  medium: 'bg-amber-100 text-amber-700 border border-amber-200',
  hard:   'bg-red-100   text-red-700   border border-red-200',
}

const STATUS_BADGE: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  published:      { label:'Published',     cls:'bg-green-100 text-green-700 border border-green-200', icon:<CheckCircle className="w-3 h-3" /> },
  pending_review: { label:'Pending Review',cls:'bg-yellow-100 text-yellow-700 border border-yellow-200', icon:<Clock className="w-3 h-3" /> },
  draft:          { label:'Draft',         cls:'bg-blue-100 text-blue-700 border border-blue-200',   icon:<FileText className="w-3 h-3" /> },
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
            const o: Record<string, number> = { easy:0, medium:1, hard:2 }
            return (o[a.difficulty] ?? 9) - (o[b.difficulty] ?? 9)
          }),
        })).sort((a, b) => a.name.localeCompare(b.name)),
      })).sort((a, b) => a.name.localeCompare(b.name)),
    }))
}

// ── Delete Confirmation Dialog ─────────────────────────────────────────────
function DeleteDialog({
  worksheet, onCancel, onConfirm, deleting,
}: {
  worksheet: Worksheet
  onCancel: () => void
  onConfirm: () => void
  deleting: boolean
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Dialog */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 fade-in">
        {/* Close */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon */}
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-red-100 mx-auto mb-4">
          <Trash2 className="w-7 h-7 text-red-600" />
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold text-gray-900 text-center mb-1">
          Permanently Delete Worksheet?
        </h2>
        <p className="text-sm text-gray-500 text-center mb-5">
          This action <strong className="text-gray-700">cannot be undone</strong>. The worksheet will be removed from the platform forever.
        </p>

        {/* Worksheet info box */}
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-800 text-sm leading-snug">{worksheet.title}</p>
              <p className="text-xs text-red-600 mt-0.5">
                {worksheet.grade} · {worksheet.subject}
                {worksheet.creatorId?.name ? ` · By ${worksheet.creatorId.name}` : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors text-sm"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {deleting ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Deleting…</>
            ) : (
              <><Trash2 className="w-4 h-4" /> Yes, Delete Forever</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Topic Row (inside accordion) ───────────────────────────────────────────
function TopicRow({
  topic, onDeleteRequest,
}: {
  topic: TopicGroup
  onDeleteRequest?: (ws: Worksheet) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden mb-2">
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

      {open && (
        <div className="divide-y divide-gray-100 bg-white">
          {topic.worksheets.map(ws => {
            const sb = STATUS_BADGE[ws.status]
            return (
              <div key={ws._id} className="flex items-center gap-3 px-5 py-3 hover:bg-indigo-50/40 transition-colors">
                {/* Difficulty */}
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full flex-shrink-0 ${DIFFICULTY_BADGE[ws.difficulty] ?? DIFFICULTY_BADGE.easy}`}>
                  {ws.difficulty === 'hard' ? 'Advanced' : ws.difficulty}
                </span>

                {/* Title */}
                <span className="flex-1 text-sm font-medium text-gray-800 min-w-0 truncate">
                  {ws.title}
                </span>

                {/* Status badge */}
                {sb && (
                  <span className={`hidden sm:flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full flex-shrink-0 ${sb.cls}`}>
                    {sb.icon} {sb.label}
                  </span>
                )}

                {/* Creator */}
                {ws.creatorId?.name && (
                  <span className="hidden md:block text-xs text-gray-400 flex-shrink-0">
                    {ws.creatorId.name}
                  </span>
                )}

                {/* View button */}
                <Link
                  href={`/teacher/review/${ws._id}`}
                  className="px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors flex-shrink-0"
                >
                  View
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Module Section ─────────────────────────────────────────────────────────
function ModuleSection({
  module, color, onDeleteRequest,
}: {
  module: ModuleGroup
  color: typeof GRADE_COLORS[number]
  onDeleteRequest?: (ws: Worksheet) => void
}) {
  const [open, setOpen] = useState(true)
  const total = module.topics.reduce((s, t) => s + t.worksheets.length, 0)

  return (
    <div className="mb-4">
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

      {open && (
        <div className="mt-2 ml-4 pl-4 border-l-2 border-gray-200">
          {module.topics.map(topic => (
            <TopicRow
              key={topic.name}
              topic={topic}
              onDeleteRequest={onDeleteRequest}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Archived Section ───────────────────────────────────────────────────────
function ArchivedSection({
  worksheets, onDeleteRequest,
}: {
  worksheets: Worksheet[]
  onDeleteRequest: (ws: Worksheet) => void
}) {
  const [open, setOpen] = useState(false)
  if (worksheets.length === 0) return null

  return (
    <div className="mt-10">
      {/* Section header */}
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-5 py-4 rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 hover:bg-gray-100 transition-all text-left mb-3"
      >
        <div className="w-9 h-9 rounded-xl bg-gray-200 flex items-center justify-center flex-shrink-0">
          <Archive className="w-5 h-5 text-gray-500" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-gray-700 text-sm">Archived Worksheets</p>
          <p className="text-xs text-gray-400">{worksheets.length} worksheet{worksheets.length !== 1 ? 's' : ''} · Permanently delete from here</p>
        </div>
        {open
          ? <ChevronDown className="w-4 h-4 text-gray-400" />
          : <ChevronRight className="w-4 h-4 text-gray-400" />}
      </button>

      {open && (
        <div className="card overflow-hidden fade-in">
          <div className="divide-y divide-gray-100">
            {worksheets.map(ws => (
              <div key={ws._id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors">
                {/* Archive icon */}
                <Archive className="w-4 h-4 text-gray-300 flex-shrink-0" />

                {/* Title + meta */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-600 truncate">{ws.title}</p>
                  <p className="text-xs text-gray-400">
                    {ws.grade} · {ws.subject}
                    {ws.creatorId?.name ? ` · ${ws.creatorId.name}` : ''}
                  </p>
                </div>

                {/* View */}
                <Link
                  href={`/teacher/review/${ws._id}`}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                >
                  View
                </Link>

                {/* Permanent Delete */}
                <button
                  onClick={() => onDeleteRequest(ws)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Forever
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function AdminWorksheetsPage() {
  const [worksheets, setWorksheets]     = useState<Worksheet[]>([])
  const [loading, setLoading]           = useState(true)
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null)
  const [toDelete, setToDelete]         = useState<Worksheet | null>(null)
  const [deleting, setDeleting]         = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    fetch('/api/worksheets?limit=2000')
      .then(r => r.json())
      .then(d => { setWorksheets(d.worksheets || []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  // Split worksheets
  const active   = worksheets.filter(w => w.status !== 'archived')
  const archived = worksheets.filter(w => w.status === 'archived')
  const grouped  = groupWorksheets(active)

  const countByGrade: Record<string, number> = {}
  for (const ws of active) {
    const g = normaliseGrade(ws.grade)
    countByGrade[g] = (countByGrade[g] || 0) + 1
  }

  const selectedGroup = grouped.find(g => g.grade === selectedGrade)

  async function handlePermanentDelete() {
    if (!toDelete) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/worksheets/${toDelete._id}/permanent`, { method: 'DELETE' })
      const data = await res.json()
      if (res.ok) {
        toast.success('Worksheet permanently deleted')
        setWorksheets(prev => prev.filter(w => w._id !== toDelete._id))
        setToDelete(null)
      } else {
        toast.error(data.error || 'Delete failed')
      }
    } catch {
      toast.error('Something went wrong')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="fade-in max-w-6xl mx-auto">

      {/* Delete confirmation dialog */}
      {toDelete && (
        <DeleteDialog
          worksheet={toDelete}
          onCancel={() => !deleting && setToDelete(null)}
          onConfirm={handlePermanentDelete}
          deleting={deleting}
        />
      )}

      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-500" />
          All Worksheets
        </h1>
        <p className="text-gray-500 mt-0.5 text-sm">
          {active.length} active across {grouped.length} grade{grouped.length !== 1 ? 's' : ''}
          {archived.length > 0 && <> · <span className="text-gray-400">{archived.length} archived</span></>}
        </p>
      </div>

      {/* Grade cards */}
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
                py-5 px-2 rounded-2xl border-2 transition-all duration-200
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
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${isActive ? 'bg-white/30 text-white' : `bg-white ${c.text} border ${c.border}`}`}>
                  {count} sheet{count !== 1 ? 's' : ''}
                </span>
              ) : (
                <span className={`text-[11px] ${isActive ? 'text-white/70' : 'text-gray-400'}`}>No sheets</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Content area */}
      {!selectedGrade ? (
        <div className="card p-14 text-center">
          <GraduationCap className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-600 text-lg">Select a grade above</h3>
          <p className="text-gray-400 text-sm mt-1">Click any grade card to see its modules, topics and worksheets.</p>
        </div>
      ) : !selectedGroup ? (
        <div className="card p-14 text-center">
          <BookOpen className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-600 text-lg">No worksheets for {GRADES_10.find(g => g.value === selectedGrade)?.label}</h3>
          <p className="text-gray-400 text-sm mt-1">No active worksheets in this grade yet.</p>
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
                {countByGrade[selectedGrade]} worksheets
              </p>
            </div>
          </div>

          {/* Status legend */}
          <div className="flex items-center gap-3 mb-5 flex-wrap">
            <span className="text-xs text-gray-400 font-medium">Status:</span>
            {Object.entries(STATUS_BADGE).map(([k, v]) => (
              <span key={k} className={`flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full ${v.cls}`}>
                {v.icon} {v.label}
              </span>
            ))}
          </div>

          {/* Modules */}
          {selectedGroup.modules.map((mod, mi) => (
            <ModuleSection
              key={mod.name}
              module={mod}
              color={GRADE_COLORS[mi % GRADE_COLORS.length]}
              onDeleteRequest={setToDelete}
            />
          ))}
        </div>
      )}

      {/* Archived section (always visible at bottom) */}
      <ArchivedSection worksheets={archived} onDeleteRequest={setToDelete} />
    </div>
  )
}
