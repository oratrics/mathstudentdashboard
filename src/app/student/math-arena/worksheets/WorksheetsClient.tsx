'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Search, Loader2, BookOpen, ArrowRight, GraduationCap, Layers,
  FileText, ChevronDown, ChevronRight,
} from 'lucide-react'
import { GRADES } from '@/lib/utils'
import PublicWorksheetSolver from '@/components/solver/PublicWorksheetSolver'
import ImageOverlaySolver from '@/components/solver/ImageOverlaySolver'

interface Worksheet {
  _id: string
  title: string
  grade: string
  subject: string
  topic?: string
  difficulty: string
  worksheetType: string
  totalPoints: number
  shareCode: string
  updatedAt: string
}

interface TopicGroup { name: string; worksheets: Worksheet[] }
interface ModuleGroup { name: string; topics: TopicGroup[] }
interface GradeGroup { grade: string; label: string; modules: ModuleGroup[] }

// Rainbow-cycled, one per grade card — same pattern as the creator/teacher dashboards.
const GRADE_COLORS = [
  { bg: 'bg-amber-50',   border: 'border-amber-300',   active: 'bg-amber-500',   text: 'text-amber-700'   },
  { bg: 'bg-orange-50',  border: 'border-orange-300',  active: 'bg-orange-500',  text: 'text-orange-700'  },
  { bg: 'bg-yellow-50',  border: 'border-yellow-300',  active: 'bg-yellow-500',  text: 'text-yellow-700'  },
  { bg: 'bg-lime-50',    border: 'border-lime-300',    active: 'bg-lime-600',    text: 'text-lime-700'    },
  { bg: 'bg-emerald-50', border: 'border-emerald-300', active: 'bg-emerald-500', text: 'text-emerald-700' },
  { bg: 'bg-teal-50',    border: 'border-teal-300',    active: 'bg-teal-500',    text: 'text-teal-700'    },
  { bg: 'bg-cyan-50',    border: 'border-cyan-300',    active: 'bg-cyan-600',    text: 'text-cyan-700'    },
  { bg: 'bg-sky-50',     border: 'border-sky-300',     active: 'bg-sky-500',     text: 'text-sky-700'     },
  { bg: 'bg-blue-50',    border: 'border-blue-300',    active: 'bg-blue-500',    text: 'text-blue-700'    },
  { bg: 'bg-indigo-50',  border: 'border-indigo-300',  active: 'bg-indigo-500',  text: 'text-indigo-700'  },
  { bg: 'bg-violet-50',  border: 'border-violet-300',  active: 'bg-violet-500',  text: 'text-violet-700'  },
  { bg: 'bg-fuchsia-50', border: 'border-fuchsia-300', active: 'bg-fuchsia-500', text: 'text-fuchsia-700' },
  { bg: 'bg-pink-50',    border: 'border-pink-300',    active: 'bg-pink-500',    text: 'text-pink-700'    },
  { bg: 'bg-rose-50',    border: 'border-rose-300',    active: 'bg-rose-500',    text: 'text-rose-700'    },
  { bg: 'bg-slate-50',   border: 'border-slate-300',   active: 'bg-slate-500',   text: 'text-slate-700'   },
]

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: 'bg-green-100 text-green-700 border border-green-200',
  medium: 'bg-amber-100 text-amber-700 border border-amber-200',
  hard: 'bg-red-100 text-red-700 border border-red-200',
}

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
  return GRADES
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

// Full worksheet shape returned by the public solve endpoint — passed straight
// into the two solver components, same as PreviewTabs does for the creator preview.
interface FullWorksheet {
  _id: string
  title: string
  description?: string
  grade: string
  subject: string
  topic?: string
  difficulty: string
  worksheetType: string
  totalPoints: number
  estimatedTime?: number
  [key: string]: unknown
}

function TopicRow({ topic, onStart, startingId }: {
  topic: TopicGroup
  onStart: (ws: Worksheet) => void
  startingId: string | null
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden mb-2">
      <button
        onClick={() => setOpen(o => !o)}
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

              <span className="text-xs text-gray-400 flex-shrink-0">{ws.totalPoints} pts</span>

              <button
                onClick={() => onStart(ws)}
                disabled={startingId === ws._id}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60 flex-shrink-0"
              >
                {startingId === ws._id
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : <>Start <ArrowRight className="w-3.5 h-3.5" /></>}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ModuleSection({ module, color, onStart, startingId }: {
  module: ModuleGroup
  color: typeof GRADE_COLORS[number]
  onStart: (ws: Worksheet) => void
  startingId: string | null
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
          {module.topics.length} topic{module.topics.length !== 1 ? 's' : ''} · {total} worksheet{total !== 1 ? 's' : ''}
        </span>
        {open
          ? <ChevronDown className={`w-4 h-4 ${color.text}`} />
          : <ChevronRight className={`w-4 h-4 ${color.text}`} />}
      </button>

      {open && (
        <div className="mt-2 ml-4 pl-4 border-l-2 border-gray-200">
          {module.topics.map(topic => (
            <TopicRow key={topic.name} topic={topic} onStart={onStart} startingId={startingId} />
          ))}
        </div>
      )}
    </div>
  )
}

// Roster grades 9/10/11/12 all collapse into one '9-10' band (see
// normalizeGrade() in universal-backend/src/services/pep/pep.externalStudents.service.js)
// — the external roster never tells us which of those four a student is in,
// just the band. So a '9-10' student can browse within that band; a grade
// 1-8 student is locked to that one exact grade.
function allowedGradesFor(myGrade: string | null): string[] {
  if (myGrade === '9-10') return ['9', '10', '11', '12']
  if (myGrade) return [myGrade]
  return GRADES.map(g => g.value)
}

/**
 * Grade 7 · Module 1 · L01 "Computing Unit Rates for Fractions" (Easy) is
 * stored as an image_overlay worksheet whose 10 overlay fields all have an
 * empty correctAnswer — every student who's ever solved it scored 0%
 * regardless of what they typed, and the creator Edit UI can't fix this
 * (it locks to the worksheet's existing type, see
 * src/app/creator/worksheets/[id]/edit/page.tsx).
 *
 * Rather than touch the database, this one worksheet is replaced client-
 * side with a proper 'visual' version — same 10 questions, real
 * correctAnswer values — and graded entirely in the browser (see
 * PublicWorksheetSolver's `localGrading`). Nothing about this gets saved
 * as a Submission; it's display-only until someone migrates the DB record
 * for real (universal-backend/src/scripts/fix-grade7-unit-rates-worksheet.script.js
 * does exactly that, if that ever becomes the preferred fix).
 */
const OVERRIDE_WORKSHEETS: Record<string, FullWorksheet> = {
  '6abb7bb3826f6f765b6a17f1': {
    _id: '6abb7bb3826f6f765b6a17f1',
    title: 'Module 1 · L01 — Computing Unit Rates for Fractions (Easy)',
    grade: '7',
    subject: 'Math',
    topic: 'Module 1 — L01 Computing Unit Rates for Fractions',
    difficulty: 'easy',
    worksheetType: 'visual',
    totalPoints: 10,
    questions: [
      { id: 'q1', type: 'short_answer', instruction: 'If 1/2 hr to walk 2 km, unit rate = ___ km/hr', correctAnswer: '4', points: 1 },
      { id: 'q2', type: 'short_answer', instruction: 'If 1/4 cup serves 2 people, unit = ___ per person', correctAnswer: '1/8', points: 1 },
      { id: 'q3', type: 'short_answer', instruction: 'If 3/4 km in 1/2 hr, rate = ___ km/hr', correctAnswer: '1.5', points: 1 },
      { id: 'q4', type: 'short_answer', instruction: 'If Rs 5 for 1/2 kg, rate per kg = ___', correctAnswer: '10', points: 1 },
      { id: 'q5', type: 'short_answer', instruction: 'If 1/3 hr for 1 page, pages/hr = ___', correctAnswer: '3', points: 1 },
      { id: 'q6', type: 'short_answer', instruction: 'If Rs 50 for 1/4 m, per m = ___', correctAnswer: '200', points: 1 },
      { id: 'q7', type: 'short_answer', instruction: 'If 1/2 L in 1/4 hr, per hr = ___', correctAnswer: '2', points: 1 },
      { id: 'q8', type: 'short_answer', instruction: 'If 2 km in 1/3 hr, per hr = ___', correctAnswer: '6', points: 1 },
      { id: 'q9', type: 'short_answer', instruction: 'If 3 cups in 1/2 hr, per hr = ___', correctAnswer: '6', points: 1 },
      { id: 'q10', type: 'short_answer', instruction: 'If 5 pages in 1/2 hr, per hr = ___', correctAnswer: '10', points: 1 },
    ],
  },
}

// Grade 1 · Module 1 (all 5 topics) — Easy/Medium/Advanced — redesign trial:
// Submit Worksheet moves above the page instead of sitting below it. Opt-in
// by worksheet ID, same pattern as compactGrid above.
const SUBMIT_ON_TOP_IDS = new Set([
  '6ab20fdcf3ff849c85450beb', // Topic 1.1 Numbers Up to 10 (Easy)
  '6ab20fddf3ff849c85450c0c', // Topic 1.1 Numbers Up to 10 (Medium)
  '6ab20fddf3ff849c85450c2d', // Topic 1.1 Numbers Up to 10 (Advanced)
  '6ab213d7f3ff849c854511fa', // Topic 1.2 Numbers Up to 20 (Easy)
  '6ab213d7f3ff849c8545122b', // Topic 1.2 Numbers Up to 20 (Medium)
  '6ab213d8f3ff849c8545125c', // Topic 1.2 Numbers Up to 20 (Advanced)
  '6ab213d8f3ff849c8545128e', // Topic 1.3 Numbers Up to 50 (Easy)
  '6ab213d8f3ff849c854512bf', // Topic 1.3 Numbers Up to 50 (Medium)
  '6ab213d9f3ff849c854512f0', // Topic 1.3 Numbers Up to 50 (Advanced)
  '6ab213d9f3ff849c85451321', // Topic 1.4 Numbers Up to 100 (Easy)
  '6ab213d9f3ff849c85451352', // Topic 1.4 Numbers Up to 100 (Medium)
  '6ab213daf3ff849c85451383', // Topic 1.4 Numbers Up to 100 (Advanced)
  '6ab213daf3ff849c854513b5', // Topic 1.5 Numbers Up to 120 (Easy)
  '6ab213daf3ff849c854513e6', // Topic 1.5 Numbers Up to 120 (Medium)
  '6ab213dbf3ff849c85451417', // Topic 1.5 Numbers Up to 120 (Advanced)
])

export default function WorksheetsClient({ studentName }: { studentName: string }) {
  const [worksheets, setWorksheets] = useState<Worksheet[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null)

  // Student's real grade (roster-synced on login — see /worksheet/api/auth/me).
  // Once known, the grade cards below are restricted to it instead of
  // letting the student browse every grade's worksheets.
  const [myGrade, setMyGrade] = useState<string | null>(null)
  const [gradeChecked, setGradeChecked] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const grade = json?.user?.grade
        if (typeof grade === 'string' && grade) setMyGrade(grade)
      })
      .catch(() => {})
      .finally(() => setGradeChecked(true))
  }, [])

  useEffect(() => {
    // Single-grade lock (1-8) can be pre-selected; the 9-10 band still needs
    // the student to pick which of grades 9/10/11/12 they're actually in.
    if (gradeChecked && myGrade && myGrade !== '9-10') setSelectedGrade(myGrade)
  }, [gradeChecked, myGrade])

  const [startingId, setStartingId] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const [active, setActive] = useState<{ worksheet: FullWorksheet; compactGrid?: boolean; localGrading?: boolean; submitOnTop?: boolean } | null>(null)

  const fetchWorksheets = useCallback(async () => {
    if (!gradeChecked) return
    setLoading(true)
    // One request per allowed grade, in parallel — an unfiltered fetch across
    // every grade has blown the in-memory sort past MongoDB's 32MB limit
    // before (see creator/worksheets/page.tsx), so stay grade-scoped like it
    // does, restricted to the student's own grade(s) on top of that.
    const results = await Promise.all(
      allowedGradesFor(myGrade).map(async g => {
        const params = new URLSearchParams()
        params.set('grade', g)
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
  }, [search, gradeChecked, myGrade])

  useEffect(() => { fetchWorksheets() }, [fetchWorksheets])

  async function handleStart(ws: Worksheet) {
    setStartError(null)
    setStartingId(ws._id)
    try {
      const override = OVERRIDE_WORKSHEETS[ws._id]
      if (override) {
        setActive({ worksheet: override, compactGrid: true, localGrading: true })
        return
      }

      const res = await fetch(`/api/public/worksheet/${ws.shareCode}`)
      const data = await res.json()
      if (!res.ok || !data.worksheet) throw new Error(data.error || 'Could not load this worksheet')

      /**
       * One-off layout trial: Grade 7's first module's first (easiest)
       * worksheet gets the 5-per-row grid + no inline logo, everything
       * else keeps the normal stacked layout. "First" = same ordering
       * groupWorksheets() already uses (module/topic alphabetical,
       * difficulty easy-first) — no separate flag to maintain.
       */
      const grade7First = groupWorksheets(worksheets).find(g => g.grade === '7')
        ?.modules[0]?.topics[0]?.worksheets[0]
      const compactGrid = Boolean(grade7First && grade7First._id === ws._id)
      const submitOnTop = SUBMIT_ON_TOP_IDS.has(ws._id)

      setActive({ worksheet: data.worksheet, compactGrid, submitOnTop })
    } catch (err) {
      setStartError(err instanceof Error ? err.message : 'Could not load this worksheet')
    } finally {
      setStartingId(null)
    }
  }

  const grouped = groupWorksheets(worksheets)
  const countByGrade: Record<string, number> = {}
  for (const ws of worksheets) {
    const g = normaliseGrade(ws.grade)
    countByGrade[g] = (countByGrade[g] || 0) + 1
  }
  const selectedGroup = grouped.find(g => g.grade === selectedGrade)

  // ── Solving a worksheet — rendered in place of the browser, same page, same sidebar ──
  if (active) {
    const onBack = () => setActive(null)
    const solverWorksheet = active.worksheet as unknown as Parameters<typeof PublicWorksheetSolver>[0]['worksheet']
    return active.worksheet.worksheetType === 'image_overlay' ? (
      <ImageOverlaySolver
        worksheet={active.worksheet as unknown as Parameters<typeof ImageOverlaySolver>[0]['worksheet']}
        studentName={studentName}
        embedded
        onBack={onBack}
        submitOnTop={active.submitOnTop}
      />
    ) : (
      <PublicWorksheetSolver worksheet={solverWorksheet} studentName={studentName} embedded onBack={onBack} compactGrid={active.compactGrid} localGrading={active.localGrading} />
    )
  }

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

      <div className="card p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" placeholder="Search worksheets..."
            className="input-field pl-9 py-2.5" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {startError && (
        <div className="mb-4 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {startError}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-indigo-600" /></div>
      ) : worksheets.length === 0 ? (
        <div className="card p-16 text-center">
          <BookOpen className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No worksheets yet</h3>
          <p className="text-gray-400 text-sm">Published worksheets will show up here, grouped by grade.</p>
        </div>
      ) : (
        <>
          {/* Grade cards — restricted to the student's own grade(s), see allowedGradesFor() */}
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mb-8">
            {GRADES.filter(g => allowedGradesFor(myGrade).includes(g.value)).map((g, i) => {
              const c = GRADE_COLORS[i % GRADE_COLORS.length]
              const count = countByGrade[g.value] || 0
              const isActive = selectedGrade === g.value
              return (
                <button
                  key={g.value}
                  onClick={() => setSelectedGrade(prev => prev === g.value ? null : g.value)}
                  disabled={count === 0}
                  className={`
                    relative flex flex-col items-center justify-center gap-1.5
                    py-5 px-2 rounded-2xl border-2 transition-all duration-200
                    ${isActive
                      ? `${c.active} border-transparent text-white shadow-lg scale-[1.03]`
                      : count > 0
                        ? `${c.bg} ${c.border} hover:shadow-md hover:scale-[1.02]`
                        : 'bg-gray-50 border-gray-200 opacity-40 cursor-default'}
                  `}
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
                Click a grade card to see worksheets by module and topic.
              </p>
            </div>
          ) : !selectedGroup ? (
            <div className="card p-14 text-center">
              <BookOpen className="w-14 h-14 text-gray-200 mx-auto mb-4" />
              <h3 className="font-bold text-gray-600 text-lg">No worksheets for {GRADES.find(g => g.value === selectedGrade)?.label}</h3>
            </div>
          ) : (
            <div className="fade-in">
              <div className="flex items-center gap-3 mb-5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${GRADE_COLORS[GRADES.findIndex(g => g.value === selectedGrade) % GRADE_COLORS.length].active}`}>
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

              {selectedGroup.modules.map((mod, mi) => (
                <ModuleSection
                  key={mod.name}
                  module={mod}
                  color={GRADE_COLORS[mi % GRADE_COLORS.length]}
                  onStart={handleStart}
                  startingId={startingId}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
