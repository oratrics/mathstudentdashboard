'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  Loader2, CheckCircle2, XCircle, ChevronDown, ArrowLeft, ArrowRight, RotateCcw, Sparkles,
  Trophy, ClipboardList, Puzzle, BadgeCheck,
} from 'lucide-react'
import toast from 'react-hot-toast'
import RoughPad from '@/components/math-arena/RoughPad'

/** Source: "American Mathematics Competitions & Olympiads" curriculum brochure (Oratrics x Harvard). */
interface Module {
  no: number
  title: string
  points: string[]
}

const MODULES: Module[] = [
  { no: 1, title: 'Number Sense & Operations', points: [
    'Multi-digit operations: addition, subtraction, multiplication, division',
    'Place value: up to millions; reading, writing, comparing numbers',
    'Rounding: tens, hundreds, thousands',
    'Factors & multiples: prime/composite, GCF, LCM',
    'Number patterns: arithmetic & geometric sequences, special number properties (square, triangular numbers)',
    'Estimation techniques & mental math strategies',
  ] },
  { no: 2, title: 'Fractions, Decimals & Percents', points: [
    'Comparing & ordering fractions and decimals',
    'Converting between fractions, decimals, and percents',
    'Addition & subtraction (common/unlike denominators)',
    'Multiplication & division of fractions & mixed numbers',
    'Decimal operations (add, subtract, multiply, divide)',
    'Applications in word problems',
  ] },
  { no: 3, title: 'Ratios, Rates & Proportional Reasoning', points: [
    'Understanding and simplifying ratios',
    'Rate problems (speed, unit rates, "per" situations)',
    'Solving proportions',
    'Real-world applications (maps, recipes, scale models)',
  ] },
  { no: 4, title: 'Measurement', points: [
    'Units: length, weight/mass, capacity/volume (U.S. customary & metric)',
    'Unit conversions (within and between systems)',
    'Perimeter, area, and volume formulas for standard shapes',
    'Time, elapsed time, and scheduling problems',
    'Temperature conversions (°C ↔ °F)',
  ] },
  { no: 5, title: 'Geometry', points: [
    '2D shapes: polygons, quadrilaterals, triangles, circles',
    '3D solids: prisms, pyramids, cylinders, cones, spheres',
    'Angles: acute, obtuse, right; angle sum properties in polygons',
    'Symmetry, congruence, and similarity',
    'Transformations: reflections, rotations, translations',
    'Coordinate geometry basics: plotting points, finding distances along grid lines',
    'Perimeter, area, and surface area problems',
    "Introduction to the Pythagorean Theorem (conceptual)",
  ] },
  { no: 6, title: 'Data & Statistics', points: [
    'Reading & interpreting bar charts, pictographs, line graphs, and tables',
    'Line plots & histograms',
    'Mean, median, mode, and range',
    'Using data in problem-solving contexts',
  ] },
  { no: 7, title: 'Probability & Counting', points: [
    'Simple probability (coins, dice, spinners, marbles)',
    'Basic counting principles',
    'Introduction to permutations & combinations (small cases)',
    'Probability as a fraction, percent, or decimal',
  ] },
  { no: 8, title: 'Patterns, Algebra & Early Functions', points: [
    'Identifying, extending, and creating number patterns',
    'Writing & evaluating basic algebraic expressions',
    'Solving simple linear equations & inequalities',
    'Understanding variables and their use in word problems',
    'Coordinate plane basics: plotting points, identifying quadrants, reading graphs of simple functions',
  ] },
  { no: 9, title: 'Word Problems & Real-World Applications', points: [
    'Multi-step operations problems integrating multiple concepts',
    'Rate × time = distance problems',
    'Work problems (combined work) — simple cases',
    'Mixture problems (e.g., average price, concentration)',
    'Logical reasoning puzzles & riddles',
    'Problems requiring drawing diagrams, tables, or systematic lists',
  ] },
  { no: 10, title: 'Competition Problem-Solving Strategies', points: [
    'Understanding and breaking down complex problems',
    'Working backwards, looking for patterns, drawing diagrams',
    'Elimination techniques for multiple-choice',
    'Time management in a contest setting',
    'Practicing AMC & Olympiad past papers',
  ] },
]

const SKILLS = [
  'Accuracy under time constraints (contest simulation)',
  'Creative thinking (non-routine problem-solving)',
  'Logical reasoning (deductive and inductive)',
  'Mathematical communication (explaining solutions clearly)',
]

type ExamTrack = 'AMC' | 'Olympiad'
type Tab = 'curriculum' | 'practice'
type View = 'browse' | 'content'
type ContentSource = 'pyq' | 'ai' | null

const DIFFICULTY_BADGE: Record<string, string> = {
  easy: 'bg-emerald-100 text-emerald-700',
  medium: 'bg-amber-100 text-amber-700',
  hard: 'bg-rose-100 text-rose-700',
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

export default function AmcOlympiadPage() {
  const [tab, setTab] = useState<Tab>('curriculum')
  const [openModule, setOpenModule] = useState<number | null>(1)

  const [track, setTrack] = useState<ExamTrack>('AMC')
  const [view, setView] = useState<View>('browse')
  const [selectedModule, setSelectedModule] = useState<Module | null>(null)
  const [loadingContent, setLoadingContent] = useState(false)
  const [source, setSource] = useState<ContentSource>(null)

  const [pyqQuestions, setPyqQuestions] = useState<PyqQuestion[]>([])
  const [openId, setOpenId] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<Record<string, { isCorrect: boolean; correctAnswer: string; explanation: string }>>({})
  const [submittingPyq, setSubmittingPyq] = useState(false)

  const [aiStage, setAiStage] = useState<'answering' | 'result'>('answering')
  const [aiAttemptId, setAiAttemptId] = useState<string | null>(null)
  const [aiQuestions, setAiQuestions] = useState<AiQuestion[]>([])
  const [aiAnswers, setAiAnswers] = useState<Record<string, string>>({})
  const [aiSubmitting, setAiSubmitting] = useState(false)
  const [aiScore, setAiScore] = useState(0)
  const [aiMaxScore, setAiMaxScore] = useState(0)
  const [aiResults, setAiResults] = useState<AiResult[]>([])

  // "Does this module have real past-contest questions?" + per-module
  // mastery, fetched once per track so the browse grid and curriculum tab
  // can show it up front instead of only after a module is opened.
  const [coverageByTopic, setCoverageByTopic] = useState<Record<string, number>>({})
  const [masteryByTopic, setMasteryByTopic] = useState<Record<string, { total: number; correct: number; accuracy: number }>>({})

  useEffect(() => {
    fetch(`/api/pyq/coverage?exam=${encodeURIComponent(track)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return
        const byTopic: { topic: string; count: number }[] = json.data.byTopic
        setCoverageByTopic(Object.fromEntries(byTopic.map((t) => [t.topic, t.count])))
      })
      .catch(() => {})

    fetch(`/api/pyq/mastery?exam=${encodeURIComponent(track)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return
        const topics: { topic: string; total: number; correct: number; accuracy: number }[] = json.data.topics
        setMasteryByTopic(Object.fromEntries(topics.map((t) => [t.topic, t])))
      })
      .catch(() => {})
  }, [track])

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

  const openPracticeModule = useCallback(async (mod: Module) => {
    setSelectedModule(mod)
    setView('content')
    setLoadingContent(true)
    setSource(null)
    try {
      const params = new URLSearchParams({ exam: track, topic: mod.title })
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
          body: JSON.stringify({ topic: `${track} — ${mod.title}`, count: 5 }),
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
  }, [track])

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
      {/* Gold & navy "contest" theme — distinct from the rest of Math Arena's indigo look. */}
      <div className="mb-6 rounded-3xl p-6 sm:p-8 text-white bg-gradient-to-br from-[#0B1F4D] via-[#102a6b] to-[#8B0000] relative overflow-hidden">
        <div className="absolute -right-6 -top-6 w-40 h-40 rounded-full bg-[#D4AF37]/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#D4AF37]/15 flex items-center justify-center flex-shrink-0">
            <Trophy className="w-8 h-8 text-[#F6D776]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#F6D776]">Math Arena</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">AMC & Olympiad</h1>
            <p className="mt-1 text-sm text-white/80 max-w-xl">
              American Mathematics Competitions & Olympiad prep — curriculum and practice, built for contest problem-solving.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setTab('curriculum')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-base font-semibold border transition-colors ${
            tab === 'curriculum' ? 'border-[#8B0000] bg-[#8B0000]/5 text-[#8B0000]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <ClipboardList className="w-4 h-4" /> Curriculum
        </button>
        <button
          onClick={() => setTab('practice')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-base font-semibold border transition-colors ${
            tab === 'practice' ? 'border-[#8B0000] bg-[#8B0000]/5 text-[#8B0000]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Puzzle className="w-4 h-4" /> Practice Question Bank
        </button>
      </div>

      {tab === 'curriculum' && (
        <>
          <div className="rounded-2xl bg-[#FBF6E9] border border-[#D4AF37]/30 p-5 mb-5">
            <h3 className="text-base font-bold text-[#8B0000] mb-2">Skills emphasized across every module</h3>
            <div className="flex flex-wrap gap-2">
              {SKILLS.map((s) => (
                <span key={s} className="text-sm font-medium px-3 py-1.5 rounded-full bg-white border border-[#D4AF37]/40 text-gray-700">
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {MODULES.map((m) => {
              const isOpen = openModule === m.no
              return (
                <div key={m.no} className="card overflow-hidden p-0">
                  <button
                    onClick={() => setOpenModule(isOpen ? null : m.no)}
                    className="w-full flex items-center gap-4 px-5 py-4 text-left"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#0B1F4D] text-[#F6D776] font-extrabold flex items-center justify-center flex-shrink-0">
                      {m.no}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-bold text-gray-900">{m.title}</p>
                      <p className="text-sm text-gray-400">Module {m.no} · {m.points.length} topics</p>
                    </div>
                    <ChevronDown className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pl-[4.5rem]">
                      {masteryByTopic[m.title] && masteryByTopic[m.title].total > 0 && (
                        <div className="mb-3 max-w-xs">
                          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 mb-1">
                            <span>Your mastery</span>
                            <span>{Math.round(masteryByTopic[m.title].accuracy * 100)}% ({masteryByTopic[m.title].correct}/{masteryByTopic[m.title].total})</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0B1F4D]"
                              style={{ width: `${Math.round(masteryByTopic[m.title].accuracy * 100)}%` }}
                            />
                          </div>
                        </div>
                      )}
                      <ul className="space-y-1.5 list-disc text-base text-gray-700">
                        {m.points.map((p) => <li key={p}>{p}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      {tab === 'practice' && view === 'browse' && (
        <>
          <div className="flex flex-wrap gap-2 mb-5">
            {(['AMC', 'Olympiad'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTrack(t)}
                className={`px-4 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                  track === t ? 'border-[#8B0000] bg-[#8B0000]/5 text-[#8B0000]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MODULES.map((m) => (
              <button
                key={m.no}
                onClick={() => openPracticeModule(m)}
                className="text-left px-5 py-4 rounded-xl bg-white border border-gray-200 hover:border-[#D4AF37] hover:bg-[#FBF6E9] transition-colors flex items-center gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#0B1F4D] text-[#F6D776] font-extrabold text-sm flex items-center justify-center flex-shrink-0">
                  {m.no}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-base font-bold text-gray-900">{m.title}</p>
                  <p className="text-sm text-gray-400 flex items-center gap-1.5">
                    {track} practice
                    {(coverageByTopic[m.title] ?? 0) > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <BadgeCheck className="w-3 h-3" /> Real questions
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600">
                        <Sparkles className="w-3 h-3" /> AI-generated
                      </span>
                    )}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
              </button>
            ))}
          </div>
        </>
      )}

      {tab === 'practice' && view === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_520px] gap-6 items-start">
        <div className="max-w-2xl">
          <button onClick={backToBrowse} className="mb-3 inline-flex items-center gap-1.5 text-base font-semibold text-[#8B0000] hover:text-[#6e0000]">
            <ArrowLeft className="w-5 h-5" /> Back to modules
          </button>

          <div className="card p-5 mb-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#0B1F4D] text-[#F6D776] flex items-center justify-center flex-shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-lg font-bold text-gray-900">{selectedModule?.title}</p>
              <p className="text-sm text-gray-400 mt-0.5">{track} · Module {selectedModule?.no}</p>
            </div>
            {source && (
              <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full flex-shrink-0 ${source === 'pyq' ? 'bg-[#0B1F4D]/10 text-[#0B1F4D]' : 'bg-amber-50 text-amber-700'}`}>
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
                        <p className="text-sm text-gray-400 mt-1">{q.exam} {q.year} · {q.points} pts</p>
                      </div>
                      {q.attempted && (
                        q.lastCorrect
                          ? <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                          : <XCircle className="w-6 h-6 text-rose-500 flex-shrink-0" />
                      )}
                    </div>

                    {!result && (
                      <button onClick={() => { setOpenId(isOpen ? null : q.id); setAnswer('') }} className="mt-3 text-base font-semibold text-[#8B0000]">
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
                                className={`px-3 py-2.5 rounded-lg border text-base text-left ${answer === opt ? 'border-[#8B0000] bg-[#8B0000]/5 text-[#8B0000] font-semibold' : 'border-gray-200'}`}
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
                          className="px-4 py-2.5 rounded-lg bg-[#0B1F4D] text-white text-base font-semibold disabled:opacity-50"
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
                No past-contest questions uploaded for this module yet — AI built a fresh set so you can still practice it.
              </div>

              <div className="space-y-4">
                {aiQuestions.map((q, i) => (
                  <div key={q.id} className="card p-6">
                    <p className="text-lg sm:text-xl font-bold text-gray-900 mb-4 flex items-start gap-3">
                      <span className="flex-shrink-0 w-8 h-8 rounded-full bg-[#0B1F4D]/10 text-[#0B1F4D] text-sm font-bold flex items-center justify-center mt-0.5">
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
                              aiAnswers[q.id] === opt ? 'border-[#8B0000] bg-[#8B0000]/5 text-[#8B0000] font-semibold' : 'border-gray-200 hover:bg-gray-50'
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
                        className="w-full px-5 py-3.5 rounded-xl border border-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-[#8B0000]/20"
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                onClick={submitAiQuiz}
                disabled={aiSubmitting || aiAnsweredCount === 0}
                className="mt-5 w-full py-4 rounded-full bg-[#0B1F4D] hover:bg-[#081638] text-white text-lg font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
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
                    <span className={`text-base font-bold px-2.5 py-1 rounded-full ${aiScorePct >= 70 ? 'bg-emerald-50 text-emerald-600' : aiScorePct >= 40 ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'}`}>
                      {aiScorePct}%
                    </span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {aiResults.map((r, i) => (
                  <div key={r.id} className="card p-5">
                    <div className="flex items-start gap-3">
                      {r.isCorrect ? <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" /> : <XCircle className="w-6 h-6 text-rose-500 flex-shrink-0 mt-0.5" />}
                      <div>
                        <p className="text-lg font-semibold text-gray-900">{i + 1}. {r.instruction}</p>
                        {!r.isCorrect && (
                          <p className="text-base text-gray-500 mt-1.5">
                            Your answer: <span className="font-medium">{r.studentAnswer || '—'}</span> · Correct: <span className="font-medium text-emerald-700">{r.correctAnswer}</span>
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
                  onClick={() => selectedModule && openPracticeModule(selectedModule)}
                  disabled={loadingContent}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B1F4D] hover:bg-[#081638] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Practice again
                </button>
                <button onClick={backToBrowse} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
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
