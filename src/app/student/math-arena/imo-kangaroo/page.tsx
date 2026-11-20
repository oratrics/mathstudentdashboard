'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  Loader2, CheckCircle2, XCircle, ExternalLink, ArrowLeft, ArrowRight, RotateCcw, Sparkles,
  Globe2, ClipboardList, Puzzle, BadgeCheck,
} from 'lucide-react'
import toast from 'react-hot-toast'
import RoughPad from '@/components/math-arena/RoughPad'

/** Source: "Master Document For Math" sheet, "IMO & Kangaroo Math" tab (Canva lesson links). */
interface Lesson {
  title: string
  href: string
}

interface LessonGroup {
  key: string
  label: string
  grade: string
  lessons: Lesson[]
}

const canva = (slug: string) => `https://oratricsmathworksheet1.my.canva.site/${slug}`

const IMO_GROUPS: LessonGroup[] = [
  { key: 'imo-demo', label: 'IMO Demo', grade: 'All grades', lessons: [
    { title: 'IMO Grade 1-2 Demo', href: canva('imo-grade-1-2-demo') },
    { title: 'IMO Demo Grades 3-5', href: canva('imo-demo-grades-3-5') },
    { title: 'IMO Demo Grades 6-8', href: canva('imo-demo-grades-6-8') },
  ] },
  { key: 'sof-imo', label: 'SOF IMO Master Course', grade: 'All grades', lessons: Array.from({ length: 9 }, (_, i) => ({
    title: `SOF IMO Master Course ${i + 1}`,
    href: canva(`sof-imo-master-course-${i + 1}`),
  })) },
  { key: 'imo-grade-2', label: 'IMO Grade 2 Master Course', grade: 'Grade 2', lessons: Array.from({ length: 18 }, (_, i) => ({
    title: `IMO Grade 2 Master Course Part ${i + 1}`,
    href: canva(`imo-grade-2-master-course-part-${i + 1}`),
  })) },
]

const KANGAROO_GROUPS: LessonGroup[] = [
  { key: 'kangaroo-demo', label: 'Kangaroo Math Demo', grade: 'Grade 1-6', lessons: Array.from({ length: 6 }, (_, i) => ({
    title: `Grade ${i + 1} Kangaroo Quest Demo`,
    href: canva(`grade-${i + 1}-kangaroo-quest-demo`),
  })) },
]

const GRADES = ['1', '2', '3', '4', '5', '6', '7', '8'] as const

type ExamTrack = 'IMO' | 'Kangaroo'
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

export default function ImoKangarooPage() {
  const [tab, setTab] = useState<Tab>('curriculum')
  const [curriculumTrack, setCurriculumTrack] = useState<ExamTrack>('IMO')

  const [track, setTrack] = useState<ExamTrack>('IMO')
  const [grade, setGrade] = useState<string>('1')
  const [view, setView] = useState<View>('browse')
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

  // "Does this grade have real past-exam questions?" + this student's
  // mastery per grade, fetched once per track — shown in the grade picker
  // up front instead of only after they've already opened a grade.
  const [coverageByGrade, setCoverageByGrade] = useState<Record<string, number>>({})
  const [masteryByGrade, setMasteryByGrade] = useState<Record<string, { total: number; correct: number; accuracy: number }>>({})

  useEffect(() => {
    fetch(`/api/pyq/coverage?exam=${encodeURIComponent(track)}&groupBy=grade`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return
        const byGrade: { grade: string; count: number }[] = json.data.byGrade
        setCoverageByGrade(Object.fromEntries(byGrade.map((g) => [g.grade, g.count])))
      })
      .catch(() => {})

    fetch(`/api/pyq/mastery?exam=${encodeURIComponent(track)}&groupBy=grade`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return
        const grades: { grade: string; total: number; correct: number; accuracy: number }[] = json.data.grades
        setMasteryByGrade(Object.fromEntries(grades.map((g) => [g.grade, g])))
      })
      .catch(() => {})
  }, [track])

  function backToBrowse() {
    setView('browse')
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

  const openGradePractice = useCallback(async () => {
    setView('content')
    setLoadingContent(true)
    setSource(null)
    try {
      const params = new URLSearchParams({ exam: track, grade })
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
          body: JSON.stringify({ topic: `${track} Math — Grade ${grade}`, count: 5 }),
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
  }, [track, grade])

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
  const curriculumGroups = curriculumTrack === 'IMO' ? IMO_GROUPS : KANGAROO_GROUPS

  return (
    <div className="fade-in">
      {/* Teal & orange "global contest" theme — distinct from AMC/Olympiad's navy-gold look. */}
      <div className="mb-6 rounded-3xl p-6 sm:p-8 text-white bg-gradient-to-br from-[#0F766E] via-[#0d8f7f] to-[#EA580C] relative overflow-hidden">
        <div className="absolute -right-6 -top-6 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 flex items-center justify-center flex-shrink-0">
            <Globe2 className="w-8 h-8 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white/80">Math Arena</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">IMO & Kangaroo</h1>
            <p className="mt-1 text-sm text-white/85 max-w-xl">
              International Mathematical Olympiad (SOF IMO) and Kangaroo Math — curriculum lessons and practice, grade by grade.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setTab('curriculum')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-base font-semibold border transition-colors ${
            tab === 'curriculum' ? 'border-[#0F766E] bg-[#0F766E]/5 text-[#0F766E]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <ClipboardList className="w-4 h-4" /> Curriculum
        </button>
        <button
          onClick={() => setTab('practice')}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-base font-semibold border transition-colors ${
            tab === 'practice' ? 'border-[#0F766E] bg-[#0F766E]/5 text-[#0F766E]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Puzzle className="w-4 h-4" /> Practice Question Bank
        </button>
      </div>

      {tab === 'curriculum' && (
        <>
          <div className="flex flex-wrap gap-2 mb-5">
            {(['IMO', 'Kangaroo'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setCurriculumTrack(t)}
                className={`px-4 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                  curriculumTrack === t ? 'border-[#EA580C] bg-[#EA580C]/5 text-[#EA580C]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t === 'IMO' ? 'IMO (SOF)' : 'Kangaroo Math'}
              </button>
            ))}
          </div>

          <div className="space-y-5">
            {curriculumGroups.map((group) => (
              <div key={group.key} className="card p-0 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
                  <div>
                    <p className="text-lg font-bold text-gray-900">{group.label}</p>
                    <p className="text-sm text-gray-400">{group.grade} · {group.lessons.length} lessons</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-5">
                  {group.lessons.map((lesson) => (
                    <a
                      key={lesson.href}
                      href={lesson.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 px-4 py-3 rounded-xl bg-gray-50 hover:bg-[#0F766E]/5 border border-transparent hover:border-[#0F766E]/30 transition-colors text-base font-semibold text-gray-800"
                    >
                      {lesson.title}
                      <ExternalLink className="w-4 h-4 text-gray-300 flex-shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'practice' && view === 'browse' && (
        <div className="card p-6 max-w-xl">
          <p className="text-base font-bold text-gray-900 mb-3">Choose a track and grade</p>

          <div className="flex flex-wrap gap-2 mb-4">
            {(['IMO', 'Kangaroo'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTrack(t)}
                className={`px-4 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                  track === t ? 'border-[#0F766E] bg-[#0F766E]/5 text-[#0F766E]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {t === 'IMO' ? 'IMO (SOF)' : 'Kangaroo Math'}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 mb-2">
            {GRADES.map((g) => (
              <button
                key={g}
                onClick={() => setGrade(g)}
                className={`relative w-11 h-11 rounded-full text-base font-semibold border transition-colors ${
                  grade === g ? 'border-[#EA580C] bg-[#EA580C]/10 text-[#EA580C]' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
                title={(coverageByGrade[g] ?? 0) > 0 ? 'Real past-exam questions available' : 'AI-generated practice'}
              >
                {g}
                {(coverageByGrade[g] ?? 0) > 0 && (
                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 absolute -top-1 -right-1 bg-white rounded-full" />
                )}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 mb-4 flex items-center gap-1">
            <BadgeCheck className="w-3 h-3 text-emerald-600" /> = real past-exam questions available for that grade
          </p>

          {masteryByGrade[grade] && masteryByGrade[grade].total > 0 && (
            <div className="mb-4 max-w-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-500 mb-1">
                <span>Your mastery — Grade {grade}</span>
                <span>{Math.round(masteryByGrade[grade].accuracy * 100)}% ({masteryByGrade[grade].correct}/{masteryByGrade[grade].total})</span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full rounded-full bg-[#0F766E]" style={{ width: `${Math.round(masteryByGrade[grade].accuracy * 100)}%` }} />
              </div>
            </div>
          )}

          <button
            onClick={openGradePractice}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#0F766E] hover:bg-[#0c5f59] text-white text-lg font-semibold transition-colors"
          >
            Start practice <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {tab === 'practice' && view === 'content' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_520px] gap-6 items-start">
        <div className="max-w-2xl">
          <button onClick={backToBrowse} className="mb-3 inline-flex items-center gap-1.5 text-base font-semibold text-[#0F766E] hover:text-[#0c5f59]">
            <ArrowLeft className="w-5 h-5" /> Back
          </button>

          <div className="card p-5 mb-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#0F766E] text-white flex items-center justify-center flex-shrink-0">
              <Globe2 className="w-6 h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-lg font-bold text-gray-900">{track === 'IMO' ? 'IMO (SOF)' : 'Kangaroo Math'}</p>
              <p className="text-sm text-gray-400 mt-0.5">Grade {grade}</p>
            </div>
            {source && (
              <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-full flex-shrink-0 ${source === 'pyq' ? 'bg-[#0F766E]/10 text-[#0F766E]' : 'bg-amber-50 text-amber-700'}`}>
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
                      <button onClick={() => { setOpenId(isOpen ? null : q.id); setAnswer('') }} className="mt-3 text-base font-semibold text-[#0F766E]">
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
                                className={`px-3 py-2.5 rounded-lg border text-base text-left ${answer === opt ? 'border-[#0F766E] bg-[#0F766E]/5 text-[#0F766E] font-semibold' : 'border-gray-200'}`}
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
                          className="px-4 py-2.5 rounded-lg bg-[#0F766E] text-white text-base font-semibold disabled:opacity-50"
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
                No past-exam questions uploaded for this grade yet — AI built a fresh set so you can still practice it.
              </div>

              <div className="space-y-4">
                {aiQuestions.map((q, i) => (
                  <div key={q.id} className="card p-6">
                    <p className="text-lg sm:text-xl font-bold text-gray-900 mb-4 flex items-start gap-3">
                      <span className="flex-shrink-0 w-8 h-8 rounded-full bg-[#0F766E]/10 text-[#0F766E] text-sm font-bold flex items-center justify-center mt-0.5">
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
                              aiAnswers[q.id] === opt ? 'border-[#0F766E] bg-[#0F766E]/5 text-[#0F766E] font-semibold' : 'border-gray-200 hover:bg-gray-50'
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
                        className="w-full px-5 py-3.5 rounded-xl border border-gray-200 text-base focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                      />
                    )}
                  </div>
                ))}
              </div>

              <button
                onClick={submitAiQuiz}
                disabled={aiSubmitting || aiAnsweredCount === 0}
                className="mt-5 w-full py-4 rounded-full bg-[#0F766E] hover:bg-[#0c5f59] text-white text-lg font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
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
                  onClick={openGradePractice}
                  disabled={loadingContent}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0F766E] hover:bg-[#0c5f59] text-white text-sm font-semibold disabled:opacity-50 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" /> Practice again
                </button>
                <button onClick={backToBrowse} className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                  Choose another grade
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
