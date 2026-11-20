'use client'

import { useState, useEffect } from 'react'
import {
  Loader2, CheckCircle2, XCircle, RotateCcw, ChevronRight, ArrowRight, ArrowLeft,
  Hash, PieChart, Sigma, Shapes, Ruler, BarChart3, Dices, BookOpen, type LucideIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import RoughPad from '@/components/math-arena/RoughPad'

interface GradeTopics {
  grade: string
  label: string
  topics: string[]
}

/** Source: "Master Document For Math" — one entry per grade tab, Topics column, de-duplicated in sheet order. */
const GRADE_TOPICS: GradeTopics[] = [
  { grade: '1', label: 'Grade 1', topics: ['Number and Operations in Base Ten', 'Operations and Algebraic Thinking', 'Measurement', 'Geometry', 'Data Handling'] },
  { grade: '2', label: 'Grade 2', topics: ['Number and Operations in Base Ten', 'Operations and Algebraic Thinking', 'Geometry', 'Measurement', 'Data Handling'] },
  { grade: '3', label: 'Grade 3', topics: ['Number Sense & Numeration', 'Addition & Subtraction', 'Multiplication & Division', 'Fractions and Decimals', 'Geometry & Measurement', 'Patterning & Algebra', 'Probability & Chance', 'Data Management & Statistics'] },
  { grade: '4', label: 'Grade 4', topics: ['Numbers and Operations', 'Fractions and Decimals', 'Measurement', 'Geometry', 'Patterns and Operations', 'Probability', 'Data and Statistics'] },
  { grade: '5', label: 'Grade 5', topics: ['Numbers and Operations', 'Algebra and Patterns', 'Measurement', 'Geometry', 'Statistics'] },
  { grade: '6', label: 'Grade 6', topics: ['Number System', 'Ratios and Proportional Relationships', 'Expressions and Equations', 'Geometry', 'Statistics and Probability'] },
  { grade: '7', label: 'Grade 7', topics: ['Ratio and Proportions', 'Number System', 'Expressions & Equations', 'Geometry', 'Statistics', 'Probability'] },
  { grade: '8', label: 'Grade 8', topics: ['The Number System', 'Exponents', 'Functions', 'Geometry', 'Statistics and Probability'] },
  { grade: '9-10', label: 'Grade 9 & 10', topics: ['Rational and Irrational Numbers', 'Polynomials', 'Factorization', 'Co-ordinate Plane', 'Equations and Inequalities', 'Angles and Polygons', 'Triangles', 'Geometry and Circles', 'Measurement', 'Data and Graphs', 'Probability'] },
]

interface Category {
  key: string
  match: RegExp
  accent: string
  icon: LucideIcon
  artwork: string
}

/** Every grade's topic labels collapse into one of these reusable subject families — keeps the icon ask-list short. */
const CATEGORIES: Category[] = [
  { key: 'numbers', match: /number|operation|addition|subtraction|multiplic|division/i, accent: '#238747', icon: Hash, artwork: '/math-arena/icons/practice-numbers.png' },
  { key: 'fractions', match: /fraction|decimal|rational/i, accent: '#7C3AED', icon: PieChart, artwork: '/math-arena/icons/practice-fractions.png' },
  { key: 'algebra', match: /algebra|pattern|ratio|proportion|expression|equation|polynomial|factor|exponent|function/i, accent: '#EA580C', icon: Sigma, artwork: '/math-arena/icons/practice-algebra.png' },
  { key: 'geometry', match: /geometry|triangle|polygon|angle|ordinate|circle/i, accent: '#0F766E', icon: Shapes, artwork: '/math-arena/icons/practice-geometry.png' },
  { key: 'measurement', match: /measurement/i, accent: '#2563EB', icon: Ruler, artwork: '/math-arena/icons/practice-measurement.png' },
  { key: 'data', match: /data|statistic|graph/i, accent: '#D97706', icon: BarChart3, artwork: '/math-arena/icons/practice-data.png' },
  { key: 'probability', match: /probability|chance/i, accent: '#DC2626', icon: Dices, artwork: '/math-arena/icons/practice-probability.png' },
]
const DEFAULT_CATEGORY: Category = { key: 'general', match: /.*/, accent: '#6D4FD6', icon: BookOpen, artwork: '/math-arena/icons/practice.png' }

function categoryFor(topic: string): Category {
  return CATEGORIES.find((c) => c.match.test(topic)) ?? DEFAULT_CATEGORY
}

interface Question {
  id: string
  instruction: string
  type: 'mcq' | 'short_answer'
  options?: string[]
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

type Stage = 'pick-topic' | 'answering' | 'result'

export default function PracticePage() {
  const [stage, setStage] = useState<Stage>('pick-topic')
  const [starting, setStarting] = useState(false)

  const [selectedGrade, setSelectedGrade] = useState(GRADE_TOPICS[0].grade)
  const [selectedTopic, setSelectedTopic] = useState(GRADE_TOPICS[0].topics[0])

  // Student's real grade (roster-synced on login — see /worksheet/api/auth/me).
  // Once known, the grade picker locks to it instead of letting the student
  // browse other grades' content.
  const [myGrade, setMyGrade] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const grade = json?.user?.grade
        if (grade && GRADE_TOPICS.some((g) => g.grade === grade)) {
          setMyGrade(grade)
          setSelectedGrade(grade)
          const g = GRADE_TOPICS.find((gr) => gr.grade === grade)
          if (g) setSelectedTopic(g.topics[0])
        }
      })
      .catch(() => {})
  }, [])

  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [customTopic, setCustomTopic] = useState('')

  const [score, setScore] = useState(0)
  const [maxScore, setMaxScore] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [attemptTopicLabel, setAttemptTopicLabel] = useState<string | null>(null)

  const currentGrade = GRADE_TOPICS.find((g) => g.grade === selectedGrade) ?? GRADE_TOPICS[0]

  function pickGrade(grade: string) {
    setSelectedGrade(grade)
    const g = GRADE_TOPICS.find((gr) => gr.grade === grade)
    if (g) setSelectedTopic(g.topics[0])
  }

  async function startPractice(topic: string) {
    setStarting(true)
    try {
      const res = await fetch('/api/practice/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, count: 5 }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not start')

      setAttemptId(json.data.attemptId)
      setQuestions(json.data.questions)
      setAnswers({})
      setAttemptTopicLabel(topic)
      setStage('answering')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setStarting(false)
    }
  }

  // Dashboard's "Recommended for you" rail deep-links here with
  // ?topic=<weak topic>, so a click jumps straight into practicing it
  // instead of making the student re-pick the grade/topic themselves.
  useEffect(() => {
    const topic = new URLSearchParams(window.location.search).get('topic')
    if (!topic) return
    // Deferred a tick so the setState chain inside startPractice isn't
    // triggered synchronously from within the effect body itself.
    queueMicrotask(() => startPractice(topic))
  }, [])

  async function submitPractice() {
    if (!attemptId) return
    setSubmitting(true)
    try {
      const res = await fetch(`/api/practice/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })),
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not submit')

      setScore(json.data.score)
      setMaxScore(json.data.maxScore)
      setResults(json.data.results)
      setStage('result')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setStage('pick-topic')
    setAttemptId(null)
    setQuestions([])
    setAnswers({})
    setResults([])
    setCustomTopic('')
    setAttemptTopicLabel(null)
  }

  const answeredCount = Object.keys(answers).length
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0
  const scorePct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/practice.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Practice</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">Choose your grade, pick a topic, solve the questions — see your score instantly.</p>
        </div>
      </div>

      {stage === 'pick-topic' && (
        <>
          <div className="flex flex-wrap gap-2 mb-5">
            {(myGrade ? GRADE_TOPICS.filter((g) => g.grade === myGrade) : GRADE_TOPICS).map((g) => (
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
                const cat = categoryFor(t)
                const Icon = cat.icon
                const active = selectedTopic === t
                return (
                  <button
                    key={t}
                    onClick={() => setSelectedTopic(t)}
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
                      <div className="text-lg font-bold text-gray-900">{t}</div>
                      <div className="text-sm text-gray-400">{currentGrade.label} · fresh AI questions</div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-300 flex-shrink-0" />
                  </button>
                )
              })}
            </div>

            <div className="rounded-2xl bg-indigo-50/40 p-7 relative overflow-hidden min-h-[320px]">
              {(() => {
                const cat = categoryFor(selectedTopic)
                const Icon = cat.icon
                return (
                  <>
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                      style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{selectedTopic}</h3>
                    <p className="text-base text-gray-500 mt-1">{currentGrade.label} · fresh AI-generated questions</p>

                    {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                    <img
                      src={cat.artwork}
                      alt=""
                      className="w-full max-w-[220px] mx-auto mt-4 drop-shadow-lg"
                      onError={(e) => { e.currentTarget.style.display = 'none' }}
                    />

                    <button
                      onClick={() => startPractice(`${selectedTopic} — ${currentGrade.label}`)}
                      disabled={starting}
                      className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-lg font-semibold disabled:opacity-50 transition-colors"
                    >
                      {starting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                      Open <ArrowRight className="w-5 h-5" />
                    </button>
                  </>
                )
              })()}
            </div>
          </div>

          <div className="card p-5 max-w-md mt-5">
            <h3 className="text-lg font-bold text-gray-900">Or practice any topic</h3>
            <p className="text-sm text-gray-400 mt-1 mb-3">
              Type a topic not in the list above — AI builds a fresh set on the spot.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (customTopic.trim()) startPractice(customTopic.trim())
              }}
              className="flex items-center gap-2"
            >
              <input
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                placeholder="e.g. Pythagorean theorem"
                disabled={starting}
                className="flex-1 px-4 py-3 rounded-xl border border-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={starting || !customTopic.trim()}
                className="px-5 py-3 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-base font-semibold disabled:opacity-50 flex items-center gap-2 transition-colors"
              >
                {starting && <Loader2 className="w-4 h-4 animate-spin" />}
                Start
              </button>
            </form>
          </div>
        </>
      )}

      {stage === 'answering' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_520px] gap-6 items-start">
        <div className="max-w-2xl">
          <button
            onClick={reset}
            className="mb-3 inline-flex items-center gap-1.5 text-base font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="w-5 h-5" /> Back to topics
          </button>

          <div className="card p-5 mb-5 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
            <img
              src={categoryFor(attemptTopicLabel ?? '').artwork}
              alt=""
              className="w-14 h-14 flex-shrink-0 drop-shadow-lg"
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-lg font-bold text-gray-900">{attemptTopicLabel}</p>
              <p className="text-sm text-gray-400 mt-0.5">{answeredCount} of {questions.length} answered</p>
            </div>
            <div className="w-28 h-2.5 rounded-full bg-gray-100 overflow-hidden flex-shrink-0">
              <div
                className="h-full gradient-primary rounded-full transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-5">
            {questions.map((q, i) => (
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
            ))}
          </div>

          <button
            onClick={submitPractice}
            disabled={submitting || answeredCount === 0}
            className="mt-5 w-full py-4 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-lg font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
          >
            {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
            Submit
          </button>
        </div>

        <div className="hidden lg:block">
          <RoughPad />
        </div>
        </div>
      )}

      {stage === 'result' && (
        <div className="max-w-2xl">
          <div className="card p-6 mb-5 flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
            <img
              src={categoryFor(attemptTopicLabel ?? '').artwork}
              alt=""
              className="w-16 h-16 flex-shrink-0 drop-shadow-lg"
              onError={(e) => { e.currentTarget.style.display = 'none' }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-base text-gray-500">Your score · {attemptTopicLabel}</p>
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

          <div className="space-y-4">
            {results.map((r, i) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-start gap-3">
                  {r.isCorrect ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-6 h-6 text-rose-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div>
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
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => attemptTopicLabel && startPractice(attemptTopicLabel)}
              disabled={starting || !attemptTopicLabel}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#238747] hover:bg-[#1c6f39] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
            >
              {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
              Practice again
            </button>
            <button
              onClick={reset}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Choose another topic
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
