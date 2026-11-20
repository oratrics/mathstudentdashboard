'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Loader2, CheckCircle2, XCircle, Timer, RotateCcw, Sparkles, ArrowRight, ArrowLeft,
  ListChecks, Clock, X, Plus, History, ChevronDown, Flag,
  Hash, PieChart, Sigma, Shapes, Ruler, BarChart3, Dices, BookOpen, type LucideIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import RoughPad from '@/components/math-arena/RoughPad'
import { GRADE_SYLLABUS, type GradeTopic } from '@/lib/mathArenaSyllabus'

interface Question {
  id: string
  instruction: string
  type: 'mcq' | 'short_answer'
  options?: string[]
  points?: number
  flagged?: boolean
}

interface Result {
  id: string
  instruction: string
  correctAnswer: string
  explanation: string
  studentAnswer: string
  isCorrect: boolean
  points: number
}

/** GET /mock-test/history — submitted tests only, newest first (backend caps at 50). */
interface HistoryEntry {
  _id: string
  topics: string[]
  score: number
  maxScore: number
  durationMinutes: number
  submittedAt: string
}

interface Category {
  key: string
  label: string
  match: RegExp
  accent: string
  icon: LucideIcon
  artwork: string
}

/** Same 7 subject families as Practice / Mistake Notebook — same icon files, no new art needed. */
const CATEGORIES: Category[] = [
  { key: 'numbers', label: 'Numbers', match: /number|operation|addition|subtraction|multiplic|division/i, accent: '#238747', icon: Hash, artwork: '/math-arena/icons/practice-numbers.png' },
  { key: 'fractions', label: 'Fractions', match: /fraction|decimal|rational/i, accent: '#7C3AED', icon: PieChart, artwork: '/math-arena/icons/practice-fractions.png' },
  { key: 'algebra', label: 'Algebra', match: /algebra|pattern|ratio|proportion|expression|equation|polynomial|factor|exponent|function/i, accent: '#EA580C', icon: Sigma, artwork: '/math-arena/icons/practice-algebra.png' },
  { key: 'geometry', label: 'Geometry', match: /geometry|triangle|polygon|angle|ordinate|circle/i, accent: '#0F766E', icon: Shapes, artwork: '/math-arena/icons/practice-geometry.png' },
  { key: 'measurement', label: 'Measurement', match: /measurement/i, accent: '#2563EB', icon: Ruler, artwork: '/math-arena/icons/practice-measurement.png' },
  { key: 'data', label: 'Data & Statistics', match: /data|statistic|graph/i, accent: '#D97706', icon: BarChart3, artwork: '/math-arena/icons/practice-data.png' },
  { key: 'probability', label: 'Probability', match: /probability|chance/i, accent: '#DC2626', icon: Dices, artwork: '/math-arena/icons/practice-probability.png' },
]
const DEFAULT_CATEGORY: Category = { key: 'general', label: 'General', match: /.*/, accent: '#4F46E5', icon: BookOpen, artwork: '/math-arena/icons/mock-test.png' }

function categoryFor(topic: string): Category {
  return CATEGORIES.find((c) => c.match.test(topic)) ?? DEFAULT_CATEGORY
}

type Stage = 'setup' | 'answering' | 'result'

/**
 * One thing the student picked for the test.
 *
 * `label` is the short name shown on the chip; `apiLabel` is what the backend
 * (and from there the AI) actually receives — grade-qualified, in the same
 * shape the Question Bank sends, so a "Place Value" in Grade 2 and the one in
 * Grade 5 don't generate the same questions.
 */
interface TopicPick {
  id: string
  label: string
  apiLabel: string
}

const COUNT_PRESETS = [5, 10, 15, 20, 30]
const DURATION_PRESETS = [10, 20, 30, 45, 60]
type Difficulty = 'easy' | 'medium' | 'hard'
const DIFFICULTY_OPTIONS: { key: Difficulty | null; label: string }[] = [
  { key: null, label: 'Mixed' },
  { key: 'easy', label: 'Easy' },
  { key: 'medium', label: 'Medium' },
  { key: 'hard', label: 'Hard' },
]
/** Backend keeps only the first 5 topics it is sent — don't let the UI promise more. */
const MAX_TOPICS = 5

function topicPick(grade: string, gradeLabel: string, topic: string): TopicPick {
  return { id: `${grade}|${topic}`, label: topic, apiLabel: `${topic} — ${gradeLabel}` }
}

function modulePick(grade: string, gradeLabel: string, topic: string, mod: string): TopicPick {
  return { id: `${grade}|${topic}|${mod}`, label: mod, apiLabel: `${mod} — ${topic} — ${gradeLabel}` }
}

function formatTime(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

function pct(score: number, maxScore: number) {
  return maxScore > 0 ? Math.round((score / maxScore) * 100) : 0
}

/** Same thresholds as the result card, so a score reads the same colour everywhere. */
function scoreBadgeClass(percent: number) {
  if (percent >= 70) return 'bg-emerald-50 text-emerald-600'
  if (percent >= 40) return 'bg-amber-50 text-amber-600'
  return 'bg-rose-50 text-rose-600'
}

/** Kept free of setState so it can be called straight from an effect as well as after a submit. */
async function fetchHistory(): Promise<HistoryEntry[]> {
  const res = await fetch('/api/mock-test/history')
  const json = await res.json()
  return json.success ? (json.data.tests ?? []) : []
}

export default function MockTestPage() {
  const [stage, setStage] = useState<Stage>('setup')
  const [mode, setMode] = useState<'weak-areas' | 'topics'>('weak-areas')
  const [picks, setPicks] = useState<TopicPick[]>([])
  const [topicDraft, setTopicDraft] = useState('')
  const [selectedGrade, setSelectedGrade] = useState(GRADE_SYLLABUS[0].grade)
  const [openTopic, setOpenTopic] = useState<string | null>(null)

  // Student's real grade (roster-synced on login — see /worksheet/api/auth/me).
  // Once known, the grade picker locks to it instead of letting the student
  // browse other grades' topics.
  const [myGrade, setMyGrade] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const grade = json?.user?.grade
        if (grade && GRADE_SYLLABUS.some((g) => g.grade === grade)) {
          setMyGrade(grade)
          setSelectedGrade(grade)
        }
      })
      .catch(() => {})
  }, [])
  const [count, setCount] = useState(10)
  const [durationMinutes, setDurationMinutes] = useState(20)
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null)
  const [starting, setStarting] = useState(false)

  const [testId, setTestId] = useState<string | null>(null)
  const [topics, setTopics] = useState<string[]>([])
  /** apiLabel → the short name the student actually clicked, for the chips during the test. */
  const [topicLabels, setTopicLabels] = useState<Record<string, string>>({})
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [expiresAt, setExpiresAt] = useState<number | null>(null)
  const [totalMs, setTotalMs] = useState(0)
  const [remainingMs, setRemainingMs] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const [score, setScore] = useState(0)
  const [maxScore, setMaxScore] = useState(0)
  const [results, setResults] = useState<Result[]>([])

  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [showAllHistory, setShowAllHistory] = useState(false)

  const answersRef = useRef(answers)
  useEffect(() => { answersRef.current = answers }, [answers])
  const submittingRef = useRef(false)

  // Past tests show only on the setup screen, but they load on mount so the
  // list is already there when a student lands. A failure here is swallowed on
  // purpose — history is a nice-to-have and must never block starting a test.
  useEffect(() => {
    let cancelled = false
    fetchHistory()
      .then((tests) => { if (!cancelled) setHistory(tests) })
      .catch(() => {})
      .finally(() => { if (!cancelled) setHistoryLoading(false) })
    return () => { cancelled = true }
  }, [])

  const submitTest = useCallback(async (id: string) => {
    if (submittingRef.current) return
    submittingRef.current = true
    setSubmitting(true)
    try {
      const res = await fetch(`/api/mock-test/${id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: Object.entries(answersRef.current).map(([questionId, answer]) => ({ questionId, answer })),
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not submit')

      setScore(json.data.score)
      setMaxScore(json.data.maxScore)
      setResults(json.data.results)
      setStage('result')
      // The test just finished belongs at the top of the list behind us.
      fetchHistory().then(setHistory).catch(() => {})
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
      submittingRef.current = false
    } finally {
      setSubmitting(false)
    }
  }, [])

  // Countdown — auto-submits the moment time runs out, even if the student never clicks Submit.
  useEffect(() => {
    if (stage !== 'answering' || !expiresAt || !testId) return

    const tick = () => {
      const left = expiresAt - Date.now()
      setRemainingMs(left)
      if (left <= 0) {
        submitTest(testId)
      }
    }
    tick()
    const interval = setInterval(tick, 1000)
    return () => clearInterval(interval)
  }, [stage, expiresAt, testId, submitTest])

  function togglePick(pick: TopicPick) {
    setPicks((prev) => {
      if (prev.some((p) => p.id === pick.id)) return prev.filter((p) => p.id !== pick.id)
      if (prev.length >= MAX_TOPICS) {
        toast.error(`Up to ${MAX_TOPICS} topics in one test`)
        return prev
      }
      return [...prev, pick]
    })
  }

  function addCustomTopic(raw: string) {
    const topic = raw.trim()
    if (!topic) return
    const pick: TopicPick = { id: `custom|${topic.toLowerCase()}`, label: topic, apiLabel: topic }
    if (picks.some((p) => p.id === pick.id)) return
    togglePick(pick)
  }

  /**
   * Loads a past test's setup back into the form — deliberately does NOT start
   * it, so the student can still change the count or duration before the timer
   * begins. Question count isn't stored on the history row, so that one keeps
   * whatever is currently selected.
   */
  function reuseSetup(entry: HistoryEntry) {
    setMode('topics')
    // History stores the grade-qualified strings that were sent, so they go
    // back as custom picks — the chip shows the label the student saw before.
    setPicks(entry.topics.slice(0, MAX_TOPICS).map((t) => ({
      id: `custom|${t.toLowerCase()}`,
      label: t,
      apiLabel: t,
    })))
    setDurationMinutes(entry.durationMinutes)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function startTest() {
    setStarting(true)
    try {
      const body: Record<string, unknown> = { mode, count, durationMinutes }
      if (difficulty) body.difficulty = difficulty
      if (mode === 'topics') {
        if (picks.length === 0) {
          toast.error('Pick at least one topic')
          setStarting(false)
          return
        }
        body.topics = picks.map((p) => p.apiLabel)
      }

      const res = await fetch('/api/mock-test/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not start')

      const expiry = new Date(json.data.expiresAt).getTime()
      setTestId(json.data.testId)
      setTopics(json.data.topics)
      setTopicLabels(Object.fromEntries(picks.map((p) => [p.apiLabel, p.label])))
      setQuestions(json.data.questions)
      setAnswers({})
      setExpiresAt(expiry)
      setTotalMs((json.data.durationMinutes ?? durationMinutes) * 60_000)
      setRemainingMs(expiry - Date.now())
      submittingRef.current = false
      setStage('answering')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setStarting(false)
    }
  }

  // Dashboard's "Continue where you left off" deep-links here with
  // ?resume=<testId> for a test that's still in_progress — load it straight
  // into the answering stage instead of the setup screen.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('resume')
    if (!id) return
    fetch(`/api/mock-test/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success || json.data.status !== 'in_progress') return
        const expiry = new Date(json.data.expiresAt).getTime()
        setTestId(json.data.testId)
        setTopics(json.data.topics)
        setTopicLabels(Object.fromEntries(json.data.topics.map((t: string) => [t, t])))
        setQuestions(json.data.questions)
        setExpiresAt(expiry)
        setTotalMs(Math.max(0, expiry - Date.now()))
        setRemainingMs(expiry - Date.now())
        submittingRef.current = false
        setStage('answering')
      })
      .catch(() => {})
  }, [])

  async function toggleFlag(q: Question) {
    const next = !q.flagged
    setQuestions((prev) => prev.map((x) => (x.id === q.id ? { ...x, flagged: next } : x)))
    if (!testId) return
    try {
      const res = await fetch(`/api/mock-test/${testId}/flag`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: q.id, flagged: next }),
      })
      if (!res.ok) throw new Error()
    } catch {
      setQuestions((prev) => prev.map((x) => (x.id === q.id ? { ...x, flagged: !next } : x)))
    }
  }

  function reset() {
    setStage('setup')
    setTestId(null)
    setQuestions([])
    setAnswers({})
    setResults([])
    setExpiresAt(null)
    submittingRef.current = false
  }

  const answeredCount = Object.keys(answers).filter((id) => (answers[id] ?? '').trim() !== '').length
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0
  const timePct = totalMs > 0 ? Math.max(0, Math.min(100, Math.round((remainingMs / totalMs) * 100))) : 0
  const scorePct = pct(score, maxScore)
  const correctCount = results.filter((r) => r.isCorrect).length
  const wrongCount = results.length - correctCount

  const testsTaken = history.length
  const avgPct = testsTaken > 0
    ? Math.round(history.reduce((sum, t) => sum + pct(t.score, t.maxScore), 0) / testsTaken)
    : 0
  const bestPct = testsTaken > 0 ? Math.max(...history.map((t) => pct(t.score, t.maxScore))) : 0
  const visibleHistory = showAllHistory ? history : history.slice(0, 5)

  const lowTime = remainingMs < 60_000
  const midTime = !lowTime && remainingMs < 5 * 60_000
  const timeColor = lowTime ? '#E11D48' : midTime ? '#D97706' : '#4F46E5'

  const previewCategory = mode === 'topics' && picks.length > 0 ? categoryFor(picks[0].label) : DEFAULT_CATEGORY
  const currentGrade = GRADE_SYLLABUS.find((g) => g.grade === selectedGrade) ?? GRADE_SYLLABUS[0]
  const pickedIds = new Set(picks.map((p) => p.id))

  /** How many of this topic's own rows (the topic itself + its modules) are in the test. */
  function pickedCountFor(topic: GradeTopic) {
    const prefix = `${currentGrade.grade}|${topic.name}`
    return picks.filter((p) => p.id === prefix || p.id.startsWith(`${prefix}|`)).length
  }

  /**
   * Timer / progress / topics. Lives in the right-hand column beside the Rough
   * work pad on desktop; on phones that column is gone, so the same card is
   * rendered above the questions instead.
   */
  const statusCard = (
    <div className="card p-5">
      <div className="flex items-center gap-4">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors"
          style={{ backgroundColor: `${timeColor}1A`, color: timeColor }}
        >
          <Timer className={`w-6 h-6 ${lowTime ? 'animate-pulse' : ''}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p
            className="text-2xl sm:text-3xl font-extrabold leading-none tabular-nums transition-colors"
            style={{ color: timeColor }}
          >
            {formatTime(remainingMs)}
          </p>
          <p className="text-sm text-gray-400 mt-1">
            {lowTime ? 'Last minute — wrap it up!' : 'Time left'}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-lg font-bold text-gray-900 leading-none">
            {answeredCount}<span className="text-gray-300"> / {questions.length}</span>
          </p>
          <p className="text-sm text-gray-400 mt-1">answered</p>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${timePct}%`, backgroundColor: timeColor }}
          />
        </div>
        <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
          <div className="h-full gradient-primary rounded-full transition-all" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {topics.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-4">
          {topics.map((t) => {
            const cat = categoryFor(t)
            const Icon = cat.icon
            return (
              <span
                key={t}
                title={t}
                className="inline-flex items-center gap-1 max-w-full text-xs font-bold uppercase px-2 py-0.5 rounded-full"
                style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
              >
                <Icon className="w-3 h-3 flex-shrink-0" />
                <span className="truncate">{topicLabels[t] ?? t}</span>
              </span>
            )
          })}
        </div>
      )}
    </div>
  )

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/mock-test.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Mock Test</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">A timed, AI-generated test — fresh questions every time.</p>
        </div>
      </div>

      {stage === 'setup' && (
        <>
          <div className="flex flex-wrap gap-2 mb-5">
            <button
              onClick={() => setMode('weak-areas')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                mode === 'weak-areas'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Sparkles className="w-4 h-4" /> From my weak areas
            </button>
            <button
              onClick={() => setMode('topics')}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                mode === 'topics'
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <ListChecks className="w-4 h-4" /> Choose topics
            </button>
          </div>

          {mode === 'topics' && (
            <div className="flex flex-wrap gap-2 mb-5">
              {(myGrade ? GRADE_SYLLABUS.filter((g) => g.grade === myGrade) : GRADE_SYLLABUS).map((g) => (
                <button
                  key={g.grade}
                  onClick={() => { setSelectedGrade(g.grade); setOpenTopic(null) }}
                  className={`px-4 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                    selectedGrade === g.grade
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                      : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-5 items-start">
            {mode === 'topics' ? (
              <div className="card p-0 overflow-hidden">
                {currentGrade.topics.map((t) => {
                  const cat = categoryFor(t.name)
                  const Icon = cat.icon
                  const isOpen = openTopic === t.name
                  const picked = pickedCountFor(t)
                  const wholeTopic = topicPick(currentGrade.grade, currentGrade.label, t.name)
                  return (
                    <div key={t.name} className="border-b border-gray-50 last:border-b-0">
                      <button
                        onClick={() => setOpenTopic(isOpen ? null : t.name)}
                        className={`w-full flex items-center gap-3 px-4 py-4 text-left transition-colors ${isOpen ? '' : 'hover:bg-gray-50'}`}
                        style={{
                          borderLeft: `3px solid ${isOpen || picked > 0 ? cat.accent : 'transparent'}`,
                          backgroundColor: isOpen ? `${cat.accent}0D` : undefined,
                        }}
                      >
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-lg font-bold text-gray-900">{t.name}</div>
                          <div className="text-sm text-gray-400">
                            {t.modules.length > 0
                              ? `${t.modules.length} module${t.modules.length === 1 ? '' : 's'}`
                              : `${currentGrade.label} topic`}
                          </div>
                        </div>
                        {picked > 0 && (
                          <span
                            className="text-xs font-bold px-2 py-1 rounded-full flex-shrink-0"
                            style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
                          >
                            {picked} added
                          </span>
                        )}
                        <ChevronDown
                          className={`w-5 h-5 text-gray-300 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-4 pl-[4.25rem] flex flex-wrap gap-2">
                          {/* The whole topic is a pick in its own right — a broader test than any single module. */}
                          <button
                            onClick={() => togglePick(wholeTopic)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold border transition-colors"
                            style={{
                              borderColor: pickedIds.has(wholeTopic.id) ? cat.accent : '#e5e7eb',
                              backgroundColor: pickedIds.has(wholeTopic.id) ? `${cat.accent}1A` : undefined,
                              color: pickedIds.has(wholeTopic.id) ? cat.accent : '#4b5563',
                            }}
                          >
                            {pickedIds.has(wholeTopic.id) ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                            Whole topic
                          </button>
                          {t.modules.map((m) => {
                            const pick = modulePick(currentGrade.grade, currentGrade.label, t.name, m)
                            const active = pickedIds.has(pick.id)
                            return (
                              <button
                                key={m}
                                onClick={() => togglePick(pick)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold border text-left transition-colors"
                                style={{
                                  borderColor: active ? cat.accent : '#e5e7eb',
                                  backgroundColor: active ? `${cat.accent}1A` : undefined,
                                  color: active ? cat.accent : '#4b5563',
                                }}
                              >
                                {active && <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
                                {m}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="card p-5 flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                <img src="/math-arena/icons/mock-test-weak-areas.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Built from your weak areas</h3>
                  <p className="text-sm text-gray-400 mt-0.5">
                    We look at what you have been getting wrong in Practice and the Question Bank, and build the test
                    around those topics. New here? You will get a balanced starter set instead.
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-indigo-50/40 p-6 lg:sticky lg:top-6">
              <div className="flex items-center gap-4 mb-4">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${previewCategory.accent}1A`, color: previewCategory.accent }}
                >
                  <Timer className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-2xl font-extrabold text-gray-900">
                    {mode === 'weak-areas' ? 'Weak-areas test' : 'Your test'}
                  </h3>
                  <p className="text-base text-gray-500">
                    {count} questions · {durationMinutes} min · auto-submits
                  </p>
                </div>
              </div>

              {mode === 'topics' && (
                <div className="mb-5">
                  {picks.length === 0 ? (
                    <p className="text-base text-gray-400">
                      Pick topics or modules from the syllabus on the left — up to {MAX_TOPICS}.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {picks.map((p) => {
                        const cat = categoryFor(p.label)
                        return (
                          <span
                            key={p.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold bg-white"
                            style={{ color: cat.accent }}
                          >
                            {p.label}
                            <button onClick={() => togglePick(p)} aria-label={`Remove ${p.label}`}>
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </span>
                        )
                      })}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => { e.preventDefault(); addCustomTopic(topicDraft); setTopicDraft('') }}
                    className="flex items-center gap-2 mt-3"
                  >
                    <input
                      value={topicDraft}
                      onChange={(e) => setTopicDraft(e.target.value)}
                      placeholder="Not in the syllabus? Type it"
                      className="flex-1 min-w-0 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-base focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                    <button
                      type="submit"
                      disabled={!topicDraft.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-200 bg-white text-base font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 flex-shrink-0"
                    >
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </form>
                </div>
              )}

              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-gray-400" /> Questions
                  </h4>
                  <span className="text-base font-extrabold text-indigo-600">{count}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {COUNT_PRESETS.map((n) => (
                    <button
                      key={n}
                      onClick={() => setCount(n)}
                      className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                        count === n
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-base font-bold text-gray-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-400" /> Duration
                  </h4>
                  <span className="text-base font-extrabold text-indigo-600">{durationMinutes} min</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {DURATION_PRESETS.map((d) => (
                    <button
                      key={d}
                      onClick={() => setDurationMinutes(d)}
                      className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                        durationMinutes === d
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {d} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <h4 className="text-base font-bold text-gray-900 mb-2">Difficulty</h4>
                <div className="flex flex-wrap gap-2">
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <button
                      key={d.label}
                      onClick={() => setDifficulty(d.key)}
                      className={`px-4 py-2 rounded-full text-sm font-semibold border transition-colors ${
                        difficulty === d.key
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={startTest}
                disabled={starting || (mode === 'topics' && picks.length === 0)}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-lg font-semibold disabled:opacity-50 transition-colors"
              >
                {starting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                {starting ? 'Building your test...' : 'Start test'}
                {!starting && <ArrowRight className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {historyLoading ? (
            <div className="flex items-center gap-2 text-gray-400 text-sm mt-6">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading your past tests...
            </div>
          ) : testsTaken > 0 ? (
            <div className="mt-7">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <History className="w-5 h-5 text-gray-400" /> Your past tests
                </h2>
                {history.length > 5 && (
                  <button
                    onClick={() => setShowAllHistory((v) => !v)}
                    className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 flex-shrink-0"
                  >
                    {showAllHistory ? 'Show less' : `Show all ${history.length}`}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="card p-4 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                  <img src="/math-arena/icons/mock-test-stat-tests.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
                  <div className="min-w-0">
                    <p className="text-xl font-extrabold text-gray-900 leading-tight">{testsTaken}</p>
                    <p className="text-xs text-gray-400">Tests taken</p>
                  </div>
                </div>
                <div className="card p-4 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                  <img src="/math-arena/icons/mock-test-stat-average.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
                  <div className="min-w-0">
                    <p className="text-xl font-extrabold text-gray-900 leading-tight">{avgPct}%</p>
                    <p className="text-xs text-gray-400">Average score</p>
                  </div>
                </div>
                <div className="card p-4 flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                  <img src="/math-arena/icons/mock-test-stat-best.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
                  <div className="min-w-0">
                    <p className="text-xl font-extrabold text-gray-900 leading-tight">{bestPct}%</p>
                    <p className="text-xs text-gray-400">Best score</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {visibleHistory.map((t) => {
                  const cat = categoryFor(t.topics[0] ?? '')
                  const Icon = cat.icon
                  const percent = pct(t.score, t.maxScore)
                  return (
                    <div key={t._id} className="card p-4 flex flex-wrap items-center gap-3">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-[140px]">
                        <p className="text-base font-bold text-gray-900 truncate">{t.topics.join(' · ')}</p>
                        <p className="text-sm text-gray-400">
                          {new Date(t.submittedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                          {' · '}{t.durationMinutes} min
                        </p>
                      </div>
                      <span className={`text-sm font-bold px-3 py-1.5 rounded-full flex-shrink-0 ${scoreBadgeClass(percent)}`}>
                        {t.score} / {t.maxScore} · {percent}%
                      </span>
                      <button
                        onClick={() => reuseSetup(t)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 flex-shrink-0"
                      >
                        <RotateCcw className="w-4 h-4" /> Retake
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}
        </>
      )}

      {stage === 'answering' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_520px] gap-6 items-start">
          <div className="max-w-2xl">
            {/* No side column on phones — the status card rides above the questions there instead. */}
            <div className="lg:hidden sticky top-4 z-20 mb-5">{statusCard}</div>

            <div className="space-y-5">
              {questions.map((q, i) => {
                const answered = (answers[q.id] ?? '').trim() !== ''
                return (
                  <div key={q.id} className={`card p-6 ${q.flagged ? 'ring-2 ring-amber-300' : ''}`}>
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <p className="text-lg sm:text-xl font-bold text-gray-900 flex items-start gap-3">
                        <span
                          className={`flex-shrink-0 w-8 h-8 rounded-full text-sm font-bold flex items-center justify-center mt-0.5 transition-colors ${
                            answered ? 'bg-indigo-600 text-white' : 'bg-indigo-50 text-indigo-600'
                          }`}
                        >
                          {i + 1}
                        </span>
                        {q.instruction}
                      </p>
                      <button
                        onClick={() => toggleFlag(q)}
                        title={q.flagged ? 'Unmark for review' : 'Mark for review'}
                        className={`flex-shrink-0 p-1.5 rounded-full ${q.flagged ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400'}`}
                      >
                        <Flag className={`w-4 h-4 ${q.flagged ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                    {q.type === 'mcq' && q.options ? (
                      <div className="grid grid-cols-2 gap-3">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`px-4 py-3.5 rounded-xl border text-base text-left transition-colors ${
                              answers[q.id] === opt
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold'
                                : 'border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <input
                        value={answers[q.id] ?? ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Type your answer"
                        className="w-full px-5 py-3.5 rounded-xl border border-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                    )}
                  </div>
                )
              })}
            </div>

            <button
              onClick={() => testId && submitTest(testId)}
              disabled={submitting}
              className="mt-5 w-full py-4 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-lg font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
            >
              {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
              Submit test
            </button>
            {answeredCount < questions.length && (
              <p className="mt-2 text-center text-sm text-gray-400">
                {questions.length - answeredCount} question{questions.length - answeredCount === 1 ? '' : 's'} still blank
              </p>
            )}
          </div>

          {/* Status card and scratch pad travel together down the page as one sticky stack. */}
          <div className="hidden lg:flex lg:flex-col gap-4 lg:sticky lg:top-6 max-h-[calc(100vh-3rem)] overflow-y-auto">
            {statusCard}
            <RoughPad height={400} sticky={false} />
          </div>
        </div>
      )}

      {stage === 'result' && (
        <div className="max-w-2xl">
          <button
            onClick={reset}
            className="mb-3 inline-flex items-center gap-1.5 text-base font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="w-5 h-5" /> Back to setup
          </button>

          <div className="card p-6 mb-4 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
            <img
              src="/math-arena/icons/mock-test.png"
              alt=""
              className="w-16 h-16 flex-shrink-0 drop-shadow-lg"
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-base text-gray-500">
                Your score · {topics.map((t) => topicLabels[t] ?? t).join(', ')}
              </p>
              <p className="text-3xl font-extrabold text-gray-900 mt-0.5 flex items-center gap-2">
                {score} / {maxScore}
                <span
                  className={`text-base font-bold px-2.5 py-1 rounded-full ${
                    scorePct >= 70 ? 'bg-emerald-50 text-emerald-600' : scorePct >= 40 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                  }`}
                >
                  {scorePct}%
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="card p-4 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src="/math-arena/icons/mistake-stat-mastered.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
              <div className="min-w-0">
                <p className="text-xl font-extrabold text-gray-900 leading-tight">{correctCount}</p>
                <p className="text-xs text-gray-400">Correct</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src="/math-arena/icons/mistake-stat-review.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
              <div className="min-w-0">
                <p className="text-xl font-extrabold text-gray-900 leading-tight">{wrongCount}</p>
                <p className="text-xs text-gray-400">To review</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src="/math-arena/icons/mistake-stat-total.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
              <div className="min-w-0">
                <p className="text-xl font-extrabold text-gray-900 leading-tight">{results.length}</p>
                <p className="text-xs text-gray-400">Questions</p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {results.map((r, i) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-start gap-3">
                  {r.isCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-lg font-semibold text-gray-900">
                      {i + 1}. {r.instruction}
                    </p>
                    {!r.isCorrect && (
                      <p className="text-base text-gray-500 mt-1.5">
                        Your answer: <span className="font-medium">{r.studentAnswer || '—'}</span> · Correct:{' '}
                        <span className="font-medium text-emerald-700">{r.correctAnswer}</span>
                      </p>
                    )}
                    {r.explanation && <p className="text-base text-gray-400 mt-1.5">{r.explanation}</p>}
                  </div>
                  <span
                    className={`text-xs font-bold px-2 py-1 rounded-full flex-shrink-0 ${
                      r.isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {r.isCorrect ? `+${r.points}` : '0'} pts
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={startTest}
              disabled={starting}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
              Same setup again
            </button>
            <button
              onClick={reset}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Change setup
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
