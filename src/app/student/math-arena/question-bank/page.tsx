'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Loader2, CheckCircle2, XCircle, ChevronRight, ArrowLeft, ArrowRight, RotateCcw, Sparkles,
  Hash, PieChart, Sigma, Shapes, Ruler, BarChart3, Dices, BookOpen, Star, BadgeCheck, type LucideIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import RoughPad from '@/components/math-arena/RoughPad'
import { GRADE_SYLLABUS } from '@/lib/mathArenaSyllabus'

interface Category {
  key: string
  match: RegExp
  accent: string
  icon: LucideIcon
  artwork: string
}

/** Same 7 subject families as Practice — same icon files, no new art needed. */
const CATEGORIES: Category[] = [
  { key: 'numbers', match: /number|operation|addition|subtraction|multiplic|division/i, accent: '#238747', icon: Hash, artwork: '/math-arena/icons/practice-numbers.png' },
  { key: 'fractions', match: /fraction|decimal|rational/i, accent: '#7C3AED', icon: PieChart, artwork: '/math-arena/icons/practice-fractions.png' },
  { key: 'algebra', match: /algebra|pattern|ratio|proportion|expression|equation|polynomial|factor|exponent|function/i, accent: '#EA580C', icon: Sigma, artwork: '/math-arena/icons/practice-algebra.png' },
  { key: 'geometry', match: /geometry|triangle|polygon|angle|ordinate|circle/i, accent: '#0F766E', icon: Shapes, artwork: '/math-arena/icons/practice-geometry.png' },
  { key: 'measurement', match: /measurement/i, accent: '#2563EB', icon: Ruler, artwork: '/math-arena/icons/practice-measurement.png' },
  { key: 'data', match: /data|statistic|graph/i, accent: '#D97706', icon: BarChart3, artwork: '/math-arena/icons/practice-data.png' },
  { key: 'probability', match: /probability|chance/i, accent: '#DC2626', icon: Dices, artwork: '/math-arena/icons/practice-probability.png' },
]
const DEFAULT_CATEGORY: Category = { key: 'general', match: /.*/, accent: '#6D4FD6', icon: BookOpen, artwork: '/math-arena/icons/question-bank.png' }

function categoryFor(topic: string): Category {
  return CATEGORIES.find((c) => c.match.test(topic)) ?? DEFAULT_CATEGORY
}

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: 'bg-green-100 text-green-700',
  medium: 'bg-amber-100 text-amber-700',
  hard: 'bg-red-100 text-red-700',
}

interface PyqQuestion {
  id: string
  exam: string
  year: number
  grade: string
  topic: string
  difficulty: 'easy' | 'medium' | 'hard'
  type: 'mcq' | 'short_answer'
  instruction: string
  options: string[]
  points: number
  attempted: boolean
  lastCorrect: boolean | null
  bookmarked: boolean
}

interface AiQuestion {
  id: string
  instruction: string
  type: 'mcq' | 'short_answer'
  options?: string[]
}

interface AiResult {
  id: string
  instruction: string
  correctAnswer: string
  explanation: string
  studentAnswer: string
  isCorrect: boolean
  points: number
}

type View = 'browse' | 'content'
type ContentSource = 'pyq' | 'ai' | null

export default function QuestionBankPage() {
  const [view, setView] = useState<View>('browse')
  const [selectedGrade, setSelectedGrade] = useState(GRADE_SYLLABUS[0].grade)
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null)
  const [selectedModule, setSelectedModule] = useState<string | null>(null)

  // Student's real grade (roster-synced on login — see /worksheet/api/auth/me).
  // Once known, the grade picker locks to it: a grade-1 student should only
  // ever see grade-1 content here, not every grade in the syllabus.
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

  const [loadingContent, setLoadingContent] = useState(false)
  const [source, setSource] = useState<ContentSource>(null)

  // PYQ path
  const [pyqQuestions, setPyqQuestions] = useState<PyqQuestion[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<Record<string, { isCorrect: boolean; correctAnswer: string; explanation: string }>>({})
  const [submittingPyq, setSubmittingPyq] = useState(false)

  // AI-generated fallback path (mirrors Practice's answering/result flow)
  const [aiStage, setAiStage] = useState<'answering' | 'result'>('answering')
  const [aiAttemptId, setAiAttemptId] = useState<string | null>(null)
  const [aiQuestions, setAiQuestions] = useState<AiQuestion[]>([])
  const [aiAnswers, setAiAnswers] = useState<Record<string, string>>({})
  const [aiSubmitting, setAiSubmitting] = useState(false)
  const [aiScore, setAiScore] = useState(0)
  const [aiMaxScore, setAiMaxScore] = useState(0)
  const [aiResults, setAiResults] = useState<AiResult[]>([])

  const currentGrade = GRADE_SYLLABUS.find((g) => g.grade === selectedGrade) ?? GRADE_SYLLABUS[0]
  const currentTopic = currentGrade.topics.find((t) => t.name === selectedTopic) ?? null

  // "Does this topic have real past-exam questions?" for the current grade —
  // shown in the topic list up front instead of only after opening a module.
  const [coverageByTopic, setCoverageByTopic] = useState<Record<string, number>>({})

  useEffect(() => {
    fetch(`/api/pyq/coverage?grade=${encodeURIComponent(currentGrade.label)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return
        const byTopic: { topic: string; count: number }[] = json.data.byTopic
        setCoverageByTopic(Object.fromEntries(byTopic.map((t) => [t.topic, t.count])))
      })
      .catch(() => {})
  }, [currentGrade.label])

  async function toggleBookmark(q: PyqQuestion) {
    const next = !q.bookmarked
    setPyqQuestions((prev) => prev.map((x) => (x.id === q.id ? { ...x, bookmarked: next } : x)))
    try {
      const res = await fetch(`/api/pyq/${q.id}/bookmark`, { method: next ? 'POST' : 'DELETE' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error('Could not update bookmark')
    } catch {
      setPyqQuestions((prev) => prev.map((x) => (x.id === q.id ? { ...x, bookmarked: !next } : x)))
      toast.error('Could not update bookmark')
    }
  }

  function pickGrade(grade: string) {
    setSelectedGrade(grade)
    setSelectedTopic(null)
    setSelectedModule(null)
  }

  function backToBrowse() {
    setView('browse')
    setSelectedModule(null)
    setSource(null)
    setPyqQuestions([])
    setOpenId(null)
    setFeedback({})
    setAiAttemptId(null)
    setAiQuestions([])
    setAiAnswers({})
    setAiResults([])
    setAiStage('answering')
  }

  const openModule = useCallback(async (topic: string, mod: string) => {
    setSelectedModule(mod)
    setView('content')
    setLoadingContent(true)
    setSource(null)
    try {
      const gradeLabel = currentGrade.label
      const params = new URLSearchParams({ grade: gradeLabel, topic })
      const res = await fetch(`/api/pyq?${params.toString()}`)
      const json = await res.json()
      const realQuestions: PyqQuestion[] = res.ok && json.success ? json.data.questions : []

      if (realQuestions.length > 0) {
        setPyqQuestions(realQuestions)
        setSource('pyq')
      } else {
        const startRes = await fetch('/api/practice/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: `${mod} — ${topic} — ${gradeLabel}`, count: 5 }),
        })
        const startJson = await startRes.json()
        if (!startRes.ok || !startJson.success) throw new Error(startJson.error || 'Could not load questions')
        setAiAttemptId(startJson.data.attemptId)
        setAiQuestions(startJson.data.questions)
        setAiAnswers({})
        setAiStage('answering')
        setSource('ai')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load questions')
      setView('browse')
    } finally {
      setLoadingContent(false)
    }
  }, [currentGrade.label])

  async function handleSubmitPyqAnswer(id: string) {
    if (!answer.trim()) return
    setSubmittingPyq(true)
    try {
      const res = await fetch(`/api/pyq/${id}/attempt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not submit')

      setFeedback((prev) => ({ ...prev, [id]: json.data }))
      setPyqQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, attempted: true, lastCorrect: json.data.isCorrect } : q)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmittingPyq(false)
    }
  }

  async function submitAiQuiz() {
    if (!aiAttemptId) return
    setAiSubmitting(true)
    try {
      const res = await fetch(`/api/practice/${aiAttemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: Object.entries(aiAnswers).map(([questionId, ans]) => ({ questionId, answer: ans })),
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not submit')

      setAiScore(json.data.score)
      setAiMaxScore(json.data.maxScore)
      setAiResults(json.data.results)
      setAiStage('result')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setAiSubmitting(false)
    }
  }

  const aiAnsweredCount = Object.keys(aiAnswers).length
  const aiScorePct = aiMaxScore > 0 ? Math.round((aiScore / aiMaxScore) * 100) : 0

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/question-bank.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Question Bank</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">Choose your grade, browse every topic and module, and solve past-exam or AI-built questions.</p>
        </div>
      </div>

      {view === 'browse' && (
        <>
          <div className="flex flex-wrap gap-2 mb-5">
            {(myGrade ? GRADE_SYLLABUS.filter((g) => g.grade === myGrade) : GRADE_SYLLABUS).map((g) => (
              <button
                key={g.grade}
                onClick={() => !myGrade && pickGrade(g.grade)}
                disabled={Boolean(myGrade)}
                className={`px-4 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                  selectedGrade === g.grade
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                } ${myGrade ? 'cursor-default' : ''}`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-5 items-start">
            <div className="card overflow-hidden p-0">
              {currentGrade.topics.map((t) => {
                const cat = categoryFor(t.name)
                const Icon = cat.icon
                const active = selectedTopic === t.name
                return (
                  <button
                    key={t.name}
                    onClick={() => setSelectedTopic(t.name)}
                    className={`w-full flex items-center gap-3 px-4 py-4 text-left border-b border-gray-50 last:border-b-0 transition-colors ${
                      active ? '' : 'hover:bg-gray-50'
                    }`}
                    style={{
                      borderLeft: `3px solid ${active ? cat.accent : 'transparent'}`,
                      backgroundColor: active ? `${cat.accent}0D` : undefined,
                    }}
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-lg font-bold text-gray-900 flex items-center gap-1.5">
                        {t.name}
                        {(coverageByTopic[t.name] ?? 0) > 0 && (
                          <BadgeCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        )}
                      </div>
                      <div className="text-sm text-gray-400">
                        {t.modules.length > 0
                          ? `${t.modules.length} module${t.modules.length === 1 ? '' : 's'}`
                          : `${currentGrade.label} topic`}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-300 flex-shrink-0" />
                  </button>
                )
              })}
            </div>

            <div className="rounded-2xl bg-indigo-50/40 p-6 min-h-[320px]">
              {!currentTopic ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 py-16">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                  <img src="/math-arena/icons/question-bank.png" alt="" className="w-16 h-16 mb-3 opacity-90" />
                  <p className="text-base">Pick a topic on the left to see its modules.</p>
                </div>
              ) : currentTopic.modules.length === 0 ? (
                <>
                  <h3 className="text-2xl font-extrabold text-gray-900">{currentTopic.name}</h3>
                  <p className="text-base text-gray-500 mt-1 mb-5">{currentGrade.label} · no module breakdown for this topic — open it directly.</p>
                  <button
                    onClick={() => openModule(currentTopic.name, currentTopic.name)}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-lg font-semibold transition-colors"
                  >
                    Open <ArrowRight className="w-5 h-5" />
                  </button>
                </>
              ) : (
                <>
                  <h3 className="text-2xl font-extrabold text-gray-900">{currentTopic.name}</h3>
                  <p className="text-base text-gray-500 mt-1 mb-4">{currentGrade.label} · {currentTopic.modules.length} modules — pick one to open</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {currentTopic.modules.map((m) => (
                      <button
                        key={m}
                        onClick={() => openModule(currentTopic.name, m)}
                        className="text-left px-4 py-3 rounded-xl bg-white border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/50 transition-colors text-base font-semibold text-gray-800 flex items-center justify-between gap-2"
                      >
                        {m}
                        <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </>
      )}

      {view === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_520px] gap-6 items-start">
        <div className="max-w-2xl">
          <button
            onClick={backToBrowse}
            className="mb-3 inline-flex items-center gap-1.5 text-base font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="w-5 h-5" /> Back to modules
          </button>

          <div className="card p-5 mb-5 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
            <img
              src={categoryFor(selectedTopic ?? '').artwork}
              alt=""
              className="w-14 h-14 flex-shrink-0 drop-shadow-lg"
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-lg font-bold text-gray-900">{selectedModule}</p>
              <p className="text-sm text-gray-400 mt-0.5">{currentGrade.label} · {selectedTopic}</p>
            </div>
            {source && (
              <span
                className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full flex-shrink-0 ${
                  source === 'pyq' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                }`}
              >
                {source === 'pyq' ? 'Previous year' : 'AI-generated'}
              </span>
            )}
          </div>

          {loadingContent ? (
            <div className="flex items-center gap-2 text-gray-400 text-base py-10 justify-center">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading questions...
            </div>
          ) : source === 'pyq' ? (
            <div className="space-y-4">
              {pyqQuestions.map((q) => {
                const isOpen = openId === q.id
                const result = feedback[q.id]
                return (
                  <div key={q.id} className="card p-5">
                    <div className="flex items-start gap-3">
                      <span className={`text-xs font-bold uppercase px-2 py-1 rounded-full flex-shrink-0 mt-0.5 ${DIFFICULTY_BADGE[q.difficulty]}`}>
                        {q.difficulty}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-lg font-semibold text-gray-900">{q.instruction}</p>
                        <p className="text-sm text-gray-400 mt-1">
                          {q.exam} {q.year} · {q.points} pts
                        </p>
                      </div>
                      <button
                        onClick={() => toggleBookmark(q)}
                        title={q.bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
                        className="flex-shrink-0 text-amber-400 hover:text-amber-500"
                      >
                        <Star className={`w-5 h-5 ${q.bookmarked ? 'fill-amber-400' : ''}`} />
                      </button>
                      {q.attempted && (
                        q.lastCorrect
                          ? <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                          : <XCircle className="w-6 h-6 text-rose-500 flex-shrink-0" />
                      )}
                    </div>

                    {!result && (
                      <button
                        onClick={() => { setOpenId(isOpen ? null : q.id); setAnswer('') }}
                        className="mt-3 text-base font-semibold text-indigo-600"
                      >
                        {isOpen ? 'Cancel' : q.attempted ? 'Try again' : 'Solve'}
                      </button>
                    )}

                    {isOpen && !result && (
                      <div className="mt-3 flex items-center gap-2">
                        {q.type === 'mcq' ? (
                          <div className="grid grid-cols-2 gap-2 flex-1">
                            {q.options.map((opt) => (
                              <button
                                key={opt}
                                onClick={() => setAnswer(opt)}
                                className={`px-3 py-2.5 rounded-lg border text-base text-left ${
                                  answer === opt ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold' : 'border-gray-200'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <input
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            placeholder="Type your answer"
                            className="flex-1 px-3 py-2.5 rounded-lg border border-gray-200 text-base"
                          />
                        )}
                        <button
                          onClick={() => handleSubmitPyqAnswer(q.id)}
                          disabled={submittingPyq || !answer.trim()}
                          className="px-4 py-2.5 rounded-lg gradient-primary text-white text-base font-semibold disabled:opacity-50"
                        >
                          Submit
                        </button>
                      </div>
                    )}

                    {result && (
                      <div className={`mt-3 p-3 rounded-lg text-base ${result.isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                        {result.isCorrect ? 'Correct!' : `Correct answer: ${result.correctAnswer}`}
                        {result.explanation && <p className="text-gray-500 mt-1">{result.explanation}</p>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : source === 'ai' && aiStage === 'answering' ? (
            <>
              <div className="card p-4 mb-4 flex items-center gap-2 text-sm text-amber-700 bg-amber-50/60">
                <Sparkles className="w-4 h-4 flex-shrink-0" />
                No past-exam questions uploaded for this module yet — AI built a fresh set so you can still practice it.
              </div>

              <div className="space-y-4">
                {aiQuestions.map((q, i) => (
                  <div key={q.id} className="card p-6">
                    <p className="text-lg sm:text-xl font-bold text-gray-900 mb-4 flex items-start gap-3">
                      <span className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 text-sm font-bold flex items-center justify-center mt-0.5">
                        {i + 1}
                      </span>
                      {q.instruction}
                    </p>
                    {q.type === 'mcq' && q.options ? (
                      <div className="grid grid-cols-2 gap-3">
                        {q.options.map((opt) => (
                          <button
                            key={opt}
                            onClick={() => setAiAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`px-4 py-3.5 rounded-xl border text-base text-left transition-colors ${
                              aiAnswers[q.id] === opt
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
                        value={aiAnswers[q.id] ?? ''}
                        onChange={(e) => setAiAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Type your answer"
                        className="w-full px-5 py-3.5 rounded-xl border border-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                onClick={submitAiQuiz}
                disabled={aiSubmitting || aiAnsweredCount === 0}
                className="mt-5 w-full py-4 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-lg font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                {aiSubmitting && <Loader2 className="w-5 h-5 animate-spin" />}
                Submit
              </button>
            </>
          ) : source === 'ai' && aiStage === 'result' ? (
            <>
              <div className="card p-6 mb-5 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-base text-gray-500">Your score</p>
                  <p className="text-3xl font-extrabold text-gray-900 mt-0.5 flex items-center gap-2">
                    {aiScore} / {aiMaxScore}
                    <span
                      className={`text-base font-bold px-2.5 py-1 rounded-full ${
                        aiScorePct >= 70 ? 'bg-emerald-50 text-emerald-600' : aiScorePct >= 40 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'
                      }`}
                    >
                      {aiScorePct}%
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {aiResults.map((r, i) => (
                  <div key={r.id} className="card p-5">
                    <div className="flex items-start gap-3">
                      {r.isCorrect ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-6 h-6 text-rose-500 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-lg font-semibold text-gray-900">{i + 1}. {r.instruction}</p>
                        {!r.isCorrect && (
                          <p className="text-base text-gray-500 mt-1.5">
                            Your answer: <span className="font-medium">{r.studentAnswer || '—'}</span> · Correct:{' '}
                            <span className="font-medium text-emerald-700">{r.correctAnswer}</span>
                          </p>
                        )}
                        {r.explanation && <p className="text-base text-gray-400 mt-1.5">{r.explanation}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  onClick={() => selectedTopic && selectedModule && openModule(selectedTopic, selectedModule)}
                  disabled={loadingContent}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Practice again
                </button>
                <button
                  onClick={backToBrowse}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Choose another module
                </button>
              </div>
            </>
          ) : null}
        </div>

        <div className="hidden lg:block">
          <RoughPad />
        </div>
        </div>
      )}
    </div>
  )
}
