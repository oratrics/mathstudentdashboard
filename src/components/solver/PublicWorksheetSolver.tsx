'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Clock, CheckCircle2, XCircle, Share2, RotateCcw,
  Loader2, Trophy, Download, Target, Zap, AlertTriangle, Sparkles, ArrowRight, ArrowLeft,
} from 'lucide-react'
import toast from 'react-hot-toast'
import VisualQuestion from './VisualQuestion'
import { IQuestion } from '@/models/Worksheet'
import { cn } from '@/lib/utils'

interface Worksheet {
  _id: string
  title: string
  description?: string
  grade: string
  subject: string
  topic?: string
  difficulty: string
  questions: IQuestion[]
  totalPoints: number
  estimatedTime?: number
}

interface Result {
  studentName: string
  totalScore: number
  maxScore: number
  percentage: number
  answers: { questionId: string; answer: string; isCorrect: boolean; pointsEarned: number }[]
  worksheet: { title: string; grade: string; questions: IQuestion[] }
}

function normalize(s: string) {
  return String(s ?? '').toLowerCase().trim()
}

/** Mirrors the backend's compareAnswers() in worksheet.publicRoutes.routes.js, for localGrading worksheets. */
function compareAnswersLocal(given: string, correct: string): boolean {
  const g = normalize(given)
  const c = normalize(correct)
  if (!g || !c) return false
  if (g === c) return true
  const gNum = parseFloat(g)
  const cNum = parseFloat(c)
  if (!isNaN(gNum) && !isNaN(cNum)) return gNum === cNum
  return false
}

/**
 * Grades entirely in the browser — same per-question-type rules as the
 * backend's "Visual worksheet grading" branch, but never calls
 * /api/public/submit. For worksheets the real worksheet document can't
 * grade correctly (see WorksheetsClient's OVERRIDE_WORKSHEETS) — nothing
 * gets saved as a Submission, this is display-only.
 */
function gradeLocally(worksheet: Worksheet, answers: Record<string, string>, studentName: string): Result {
  let totalScore = 0
  const gradedAnswers = worksheet.questions.map((q) => {
    const given = answers[q.id] || ''
    let isCorrect = false
    if (q.type === 'match_pairs') {
      try {
        const studentMatches = JSON.parse(given || '{}')
        const pairs = q.pairs || []
        isCorrect = pairs.length > 0 &&
          pairs.every((p) => studentMatches[p.left] === p.right) &&
          Object.keys(studentMatches).length === pairs.length
      } catch { isCorrect = false }
    } else if (q.type === 'compare_groups') {
      isCorrect = normalize(given) === normalize(q.compareAnswer || q.correctAnswer || '')
    } else if (q.type === 'sequence_order') {
      try {
        const givenArr = Array.isArray(given) ? given : JSON.parse(String(given))
        const correctArr = JSON.parse(String(q.correctAnswer || '[]'))
        isCorrect = JSON.stringify(givenArr) === JSON.stringify(correctArr)
      } catch { isCorrect = false }
    } else {
      isCorrect = compareAnswersLocal(given, q.correctAnswer || '')
    }
    const pointsEarned = isCorrect ? q.points : 0
    totalScore += pointsEarned
    return { questionId: q.id, answer: given, isCorrect, pointsEarned }
  })

  const maxScore = worksheet.totalPoints || worksheet.questions.length
  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0

  return {
    studentName,
    totalScore,
    maxScore,
    percentage,
    answers: gradedAnswers,
    worksheet: { title: worksheet.title, grade: worksheet.grade, questions: worksheet.questions },
  }
}

const diffEmoji = { easy: '🌟', medium: '🔥', hard: '💎' } as const
const gradeLabel = (g: string) => {
  if (g === 'preschool') return 'Pre-School'
  if (g === 'kg1') return 'KG 1'
  if (g === 'kg2') return 'KG 2'
  return `Grade ${g}`
}

function getGradeInfo(pct: number) {
  if (pct >= 90) return { label: 'Outstanding! 🏆', grade: 'A+', color: '#F59E0B', bg: 'from-amber-50 to-yellow-50', border: 'border-amber-200', emoji: '🏆' }
  if (pct >= 85) return { label: 'Excellent! 🌟', grade: 'A', color: '#10B981', bg: 'from-green-50 to-emerald-50', border: 'border-green-200', emoji: '🌟' }
  if (pct >= 75) return { label: 'Great Job! 👏', grade: 'B+', color: '#3B82F6', bg: 'from-blue-50 to-indigo-50', border: 'border-blue-200', emoji: '👏' }
  if (pct >= 60) return { label: 'Good Work! 👍', grade: 'B', color: '#6366F1', bg: 'from-indigo-50 to-purple-50', border: 'border-indigo-200', emoji: '👍' }
  if (pct >= 50) return { label: 'Keep Going! 💪', grade: 'C', color: '#8B5CF6', bg: 'from-purple-50 to-pink-50', border: 'border-purple-200', emoji: '💪' }
  return { label: 'Keep Practicing! 📚', grade: 'D', color: '#EF4444', bg: 'from-red-50 to-pink-50', border: 'border-red-200', emoji: '📚' }
}

// Confetti burst using canvas-confetti
async function launchConfetti() {
  const confetti = (await import('canvas-confetti')).default
  const count = 200
  const defaults = { origin: { y: 0.7 } }
  function fire(particleRatio: number, opts: Record<string, unknown>) {
    confetti({ ...defaults, ...opts, particleCount: Math.floor(count * particleRatio) })
  }
  fire(0.25, { spread: 26, startVelocity: 55 })
  fire(0.2, { spread: 60 })
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 })
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 })
  fire(0.1, { spread: 120, startVelocity: 45 })
}

interface PublicWorksheetSolverProps {
  worksheet: Worksheet
  /** Logged-in student's name — when set, skips the name-entry phase and goes straight to solving. */
  studentName?: string
  /** True when rendered inline inside another page (the student dashboard) — drops the full-screen background so it blends into the parent card. */
  embedded?: boolean
  /** Renders a "← Back" action when provided, so an embedded caller can return to its own list. */
  onBack?: () => void
  /** Lays the solving-phase questions out as a 5-per-row grid instead of the stacked list, and drops the inline logo. Opt-in per worksheet — see WorksheetsClient's handleStart(). */
  compactGrid?: boolean
  /** Grades in the browser instead of POSTing to /api/public/submit — for worksheets whose stored document can't grade correctly. Nothing gets saved as a Submission. */
  localGrading?: boolean
}

export default function PublicWorksheetSolver({ worksheet, studentName: initialName, embedded = false, onBack, compactGrid = false, localGrading = false }: PublicWorksheetSolverProps) {
  const [phase, setPhase] = useState<'enter' | 'solving' | 'result'>(initialName ? 'solving' : 'enter')
  const [studentName, setStudentName] = useState(initialName || '')
  // Honeypot — invisible to humans, bots will fill it.
  const [hp, setHp] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [startTime] = useState(Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [showReview, setShowReview] = useState(false)
  const [celebrated, setCelebrated] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (phase === 'solving') {
      timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [phase])

  // Trigger confetti when result arrives with 85%+
  useEffect(() => {
    if (result && result.percentage >= 85 && !celebrated) {
      setCelebrated(true)
      setTimeout(() => launchConfetti(), 300)
      setTimeout(() => launchConfetti(), 1200)
      setTimeout(() => launchConfetti(), 2200)
    }
  }, [result, celebrated])

  function formatTime(s: number) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  async function handleSubmit() {
    // ── Enforce all questions answered ──
    const missing = worksheet.questions.filter(q => !answers[q.id])
    if (missing.length > 0) {
      const idx = worksheet.questions.findIndex(q => q.id === missing[0].id) + 1
      const total = worksheet.questions.length
      const remaining = missing.length
      toast.custom(t => (
        <div className={`flex items-start gap-3 max-w-md w-full p-4 rounded-2xl shadow-xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 ${t.visible ? 'animate-in fade-in slide-in-from-top-2' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center flex-shrink-0 shadow">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-amber-900 text-sm">Hold on — finish first ✋</h3>
            <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
              {remaining === 1
                ? <>You still need to answer <strong>question {idx}</strong> before submitting.</>
                : <><strong>{remaining}</strong> of {total} questions are still empty. Start with <strong>question {idx}</strong>.</>}
            </p>
          </div>
          <button onClick={() => toast.dismiss(t.id)}
            className="text-amber-700 hover:text-amber-900 text-lg leading-none flex-shrink-0">×</button>
        </div>
      ), { duration: 4500, position: 'top-center' })
      return
    }

    setSubmitting(true)
    if (timerRef.current) clearInterval(timerRef.current)

    if (localGrading) {
      setResult(gradeLocally(worksheet, answers, studentName))
      setPhase('result')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      setSubmitting(false)
      return
    }

    const payload = worksheet.questions.map((q: IQuestion) => ({
      questionId: q.id,
      answer: answers[q.id] || '',
    }))

    try {
      const res = await fetch('/api/public/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worksheetId: worksheet._id,
          studentName,
          answers: payload,
          timeTaken: Math.round((Date.now() - startTime) / 1000),
          _hp: hp,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setResult(data.result)
        setPhase('result')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        toast.error(data.error || 'Could not submit — please try again.', { duration: 4500 })
      }
    } catch {
      toast.error('Network issue — please check your connection.', { duration: 4500 })
    } finally {
      setSubmitting(false)
    }
  }

  const answered = Object.values(answers).filter(Boolean).length

  // ── PHASE 1: Name Entry ──
  if (phase === 'enter') {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-6 overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #EEF2FF 0%, #FDF4FF 50%, #FFF7ED 100%)' }}>
        {/* Decorative floating blobs */}
        <div className="blob w-72 h-72 -top-10 -left-10" style={{ background: '#818CF8' }} />
        <div className="blob w-80 h-80 top-1/3 -right-16" style={{ background: '#F0ABFC', animationDelay: '-4s' }} />
        <div className="blob w-64 h-64 bottom-0 left-1/4" style={{ background: '#FDBA74', animationDelay: '-8s' }} />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="relative z-10 w-full max-w-md"
        >
          <div className="card p-8 text-center mb-5 backdrop-blur-sm bg-white/90 shadow-xl border-white/60">
            <img src="/oratricsmathx.png" alt="Oratrics MathX" className="h-14 w-auto max-w-[75%] object-contain mx-auto mb-5" />
            <h1 className="text-2xl font-extrabold text-gray-900 mb-1.5 leading-tight">{worksheet.title}</h1>
            <p className="text-gray-500 text-sm mb-4">
              {gradeLabel(worksheet.grade)} • {worksheet.subject}
              {worksheet.topic ? ` • ${worksheet.topic}` : ''}
            </p>
            <div className="flex items-center justify-center gap-2.5 text-sm flex-wrap">
              <span className="badge badge-blue">✏️ {worksheet.questions.length} Questions</span>
              <span className="badge badge-purple">
                {diffEmoji[worksheet.difficulty as keyof typeof diffEmoji]} {worksheet.difficulty}
              </span>
              {worksheet.estimatedTime && (
                <span className="badge" style={{ background: '#F0FDF4', color: '#15803D' }}>
                  <Clock className="w-3 h-3 mr-1" /> ~{worksheet.estimatedTime} mins
                </span>
              )}
            </div>
            {worksheet.description && (
              <p className="text-gray-500 text-sm mt-4 bg-gray-50 rounded-xl p-3 leading-relaxed">{worksheet.description}</p>
            )}
          </div>

          <div className="card p-6 backdrop-blur-sm bg-white/90 shadow-xl border-white/60">
            <h2 className="font-bold text-gray-900 mb-4 text-center flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" /> Enter your name to begin
            </h2>
            <input
              type="text"
              className="input-field text-center text-base font-semibold mb-4"
              placeholder="Your name *"
              value={studentName}
              onChange={e => setStudentName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && studentName.trim()) setPhase('solving') }}
              autoFocus
            />
            {/* Honeypot — bots fill, humans never see */}
            <input
              type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
              name="company" value={hp} onChange={e => setHp(e.target.value)}
              style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 }}
            />
            <button
              onClick={() => setPhase('solving')}
              disabled={!studentName.trim()}
              className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-2 disabled:opacity-50 disabled:translate-y-0 group"
            >
              Start Worksheet
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
            <p className="text-[11px] text-gray-400 text-center mt-3">
              Your name will be shared with your teacher.
            </p>
          </div>
        </motion.div>
      </div>
    )
  }

  // ── PHASE 2: Solving ──
  if (phase === 'solving') {
    const allDone = answered === worksheet.questions.length
    const containerMaxW = compactGrid ? 'max-w-6xl' : 'max-w-3xl'
    return (
      <div className={embedded ? '' : 'min-h-screen'} style={embedded ? undefined : { background: 'linear-gradient(180deg, #F5F7FF 0%, #F8FAFC 220px)' }}>
        <div className={cn('sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-gray-100 shadow-sm', embedded && 'rounded-t-2xl -mx-1 px-1')}>
          <div className={cn(containerMaxW, 'mx-auto px-4 py-3 flex items-center justify-between gap-3')}>
            <div className="flex items-center gap-3 min-w-0">
              {onBack && (
                <button
                  onClick={onBack}
                  className="flex-shrink-0 p-1.5 -ml-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                  aria-label="Back to worksheets"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              {!compactGrid && (
                <img src="/oratricsmathx.png" alt="Oratrics MathX" className="h-7 w-auto object-contain flex-shrink-0" />
              )}
              <div className="min-w-0">
                <div className="font-bold text-gray-900 text-sm leading-tight truncate">{worksheet.title}</div>
                <div className="text-xs text-gray-400">Hello, {studentName}! 👋</div>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <div className="flex items-center gap-1.5 text-sm text-gray-500 bg-gray-50 rounded-full px-2.5 py-1">
                <Clock className="w-3.5 h-3.5" />
                <span className="font-mono font-semibold">{formatTime(elapsed)}</span>
              </div>
              <div className="text-sm font-bold text-gray-700 bg-indigo-50 rounded-full px-2.5 py-1">
                <span className="text-indigo-600">{answered}</span>
                <span className="text-gray-400">/{worksheet.questions.length}</span>
              </div>
            </div>
          </div>
          <div className="h-2 bg-gray-100 overflow-hidden">
            <motion.div
              className={cn('h-full', allDone ? 'bg-green-500' : 'progress-shimmer')}
              initial={{ width: 0 }}
              animate={{ width: `${(answered / worksheet.questions.length) * 100}%` }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            />
          </div>
        </div>

        <div className={cn(containerMaxW, 'mx-auto px-4 py-6')}>
          <div className={compactGrid ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4' : 'space-y-5'}>
            {worksheet.questions.map((q: IQuestion, i: number) => (
              <motion.div
                key={q.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(i * 0.05, 0.4) }}
              >
                <VisualQuestion
                  question={q}
                  index={i}
                  answer={answers[q.id] || ''}
                  onChange={val => setAnswers(prev => ({ ...prev, [q.id]: val }))}
                  submitted={false}
                  showResult={false}
                />
              </motion.div>
            ))}
          </div>

          <div className={cn(
            'card p-6 text-center transition-colors',
            compactGrid ? 'mt-6' : 'mt-5',
            allDone ? 'border-green-300 bg-green-50/40' : ''
          )}>
            <p className="text-gray-600 text-sm mb-4 font-medium">
              {!allDone
                ? `${worksheet.questions.length - answered} question${worksheet.questions.length - answered === 1 ? '' : 's'} remaining`
                : '✅ All questions answered! Ready to submit?'}
            </p>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-primary text-base px-10 py-3.5 flex items-center justify-center gap-2 mx-auto disabled:opacity-70"
            >
              {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : '🎯'}
              {submitting ? 'Submitting...' : 'Submit Worksheet'}
            </button>
            {!allDone && (
              <p className="text-xs text-gray-400 mt-2">You can submit with unanswered questions</p>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── PHASE 3: Result + Report Card ──
  if (phase === 'result' && result) {
    const pct = result.percentage
    const info = getGradeInfo(pct)
    const correct = result.answers.filter(a => a.isCorrect).length
    const wrong = result.answers.filter(a => !a.isCorrect).length
    const isExcellent = pct >= 85
    const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })

    const handleDownload = () => {
      document.body.classList.add('printing-report')
      setTimeout(() => {
        window.print()
        setTimeout(() => document.body.classList.remove('printing-report'), 200)
      }, 50)
    }

    return (
      <div className={embedded ? 'py-2' : 'min-h-screen bg-gray-50 py-8 px-4'}>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="max-w-2xl mx-auto space-y-5 report-print-area"
        >

          {onBack && (
            <button
              onClick={onBack}
              className="no-print flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Worksheets
            </button>
          )}

          {/* ── Celebration Banner (85%+) ── */}
          {isExcellent && (
            <div className="card p-5 text-center bg-gradient-to-r from-yellow-400 to-amber-500 border-0 text-white overflow-hidden relative shadow-lg shadow-amber-200">
              <div className="text-4xl mb-2 animate-bounce">🎉</div>
              <h2 className="text-xl font-extrabold mb-1">Congratulations, {result.studentName}!</h2>
              <p className="text-yellow-100 text-sm">
                You scored <strong>{pct}%</strong> — that&apos;s an amazing achievement! You&apos;re a Math Star! ⭐
              </p>
              <div className="flex justify-center gap-2 mt-3 flex-wrap text-lg">
                {'🌟 🏆 🎊 🥇 🎯'.split(' ').map((e, i) => (
                  <span key={i} className="animate-bounce" style={{ animationDelay: `${i * 0.1}s` }}>{e}</span>
                ))}
              </div>
            </div>
          )}

          {/* ── Report Card ── */}
          <div id="report-card" className={`card overflow-hidden border-2 ${info.border}`}>
            {/* Header */}
            <div className={`bg-gradient-to-r ${info.bg} p-6 text-center border-b ${info.border}`}>
              <div className="flex items-center justify-center gap-2 mb-1">
                <img src="/oratricsmathx.png" alt="Oratrics MathX" className="h-5 w-auto object-contain" />
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: info.color }}>
                  Oratrics Work Sheet — Report Card
                </span>
              </div>
              <div className="text-5xl mb-2">{info.emoji}</div>
              <h1 className="text-2xl font-extrabold text-gray-900">{info.label}</h1>
              <p className="text-gray-500 text-sm mt-1">{result.studentName}</p>
              <p className="text-xs text-gray-400">{today}</p>
            </div>

            {/* Score ring */}
            <div className="p-6 text-center border-b border-gray-100">
              <div className="relative inline-flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#f3f4f6" strokeWidth="10" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke={info.color} strokeWidth="10"
                    strokeDasharray={`${2 * Math.PI * 50}`}
                    strokeDashoffset={`${2 * Math.PI * 50 * (1 - pct / 100)}`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1.5s ease' }} />
                </svg>
                <div className="absolute text-center">
                  <div className="text-3xl font-extrabold text-gray-900">{pct}%</div>
                  <div className="text-xs text-gray-500">{result.totalScore}/{result.maxScore} pts</div>
                </div>
              </div>

              {/* Grade badge */}
              <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold text-white"
                style={{ backgroundColor: info.color }}>
                <Trophy className="w-4 h-4" /> Grade {info.grade}
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 divide-x divide-gray-100">
              <div className="p-4 text-center">
                <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto mb-1" />
                <div className="text-2xl font-bold text-green-600">{correct}</div>
                <div className="text-xs text-gray-500">Correct</div>
              </div>
              <div className="p-4 text-center">
                <XCircle className="w-5 h-5 text-red-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-red-500">{wrong}</div>
                <div className="text-xs text-gray-500">Wrong</div>
              </div>
              <div className="p-4 text-center">
                <Clock className="w-5 h-5 text-indigo-400 mx-auto mb-1" />
                <div className="text-2xl font-bold text-indigo-600">{formatTime(elapsed)}</div>
                <div className="text-xs text-gray-500">Time</div>
              </div>
            </div>

            {/* Worksheet info */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-gray-400">Worksheet:</span> <strong className="text-gray-700">{result.worksheet.title}</strong></div>
                <div><span className="text-gray-400">Grade:</span> <strong className="text-gray-700">{gradeLabel(result.worksheet.grade)}</strong></div>
                <div><span className="text-gray-400">Questions:</span> <strong className="text-gray-700">{worksheet.questions.length}</strong></div>
                <div><span className="text-gray-400">Subject:</span> <strong className="text-gray-700">{worksheet.subject}</strong></div>
              </div>
            </div>

            {/* Progress per question */}
            <div className="px-6 py-4 border-t border-gray-100">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Question Breakdown</p>
              <div className="flex gap-1.5 flex-wrap">
                {result.answers.map((a, i) => (
                  <div key={i} title={`Q${i + 1}: ${a.isCorrect ? 'Correct' : 'Wrong'}`}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white transition-transform hover:scale-110 cursor-default ${
                      a.isCorrect ? 'bg-green-500' : a.answer ? 'bg-red-400' : 'bg-gray-200'
                    }`}>
                    {i + 1}
                  </div>
                ))}
              </div>
              <div className="flex gap-4 mt-3 text-xs text-gray-400">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-500 inline-block" /> Correct</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-400 inline-block" /> Wrong</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-200 inline-block" /> Skipped</span>
              </div>
            </div>

            {/* Motivational message */}
            <div className="px-6 py-4 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-600 italic">
                {pct >= 85 ? `"Fantastic work, ${result.studentName}! You've mastered this topic. Keep shining! ⭐"` :
                 pct >= 60 ? `"Good effort, ${result.studentName}! A little more practice and you'll ace it! 💪"` :
                 `"Don't give up, ${result.studentName}! Every attempt makes you stronger. Try again! 🌟"`}
              </p>
            </div>
          </div>

          {/* Answer Review toggle */}
          <div className="card overflow-hidden">
            <button
              onClick={() => setShowReview(r => !r)}
              className="w-full p-4 flex items-center justify-between font-bold text-gray-900 hover:bg-gray-50 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-500" /> Answer Review
              </span>
              <span className="text-xs text-gray-400">{showReview ? 'Hide' : 'Show'}</span>
            </button>
            {showReview && (
              <div className="border-t border-gray-100 divide-y divide-gray-50">
                {result.worksheet.questions.map((q: IQuestion, i: number) => {
                  const ans = result.answers.find(a => a.questionId === q.id)
                  return (
                    <div key={q.id} className="p-4">
                      <VisualQuestion
                        question={q}
                        index={i}
                        answer={ans?.answer || ''}
                        onChange={() => {}}
                        submitted={true}
                        showResult={true}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-3 gap-2 no-print">
            <button
              onClick={() => { setAnswers({}); setPhase(initialName ? 'solving' : 'enter'); setResult(null); setCelebrated(false) }}
              className="flex items-center justify-center gap-1.5 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:border-indigo-300 transition-colors text-sm"
            >
              <RotateCcw className="w-4 h-4" /> Try Again
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center justify-center gap-1.5 py-3 border-2 border-indigo-200 bg-indigo-50 rounded-xl font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors text-sm"
            >
              <Download className="w-4 h-4" /> Download
            </button>
            <button
              onClick={() => {
                navigator.clipboard.writeText(window.location.href)
                  .then(() => toast.success('Link copied — share with friends! 🎯', { duration: 2500 }))
              }}
              className="btn-primary flex items-center justify-center gap-1.5 py-3 text-sm"
            >
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>

          {isExcellent && (
            <div className="card p-4 text-center bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200">
              <Zap className="w-5 h-5 text-indigo-500 mx-auto mb-2" />
              <p className="text-sm font-semibold text-indigo-700">🎖️ You earned the <strong>Math Star</strong> badge for scoring 85%+!</p>
              <p className="text-xs text-indigo-400 mt-1">Share your report card with your teacher</p>
            </div>
          )}
        </motion.div>
      </div>
    )
  }

  return null
}
