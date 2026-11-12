'use client'

import { useState, useRef } from 'react'
import { Loader2, CheckCircle2, XCircle, Swords, RotateCcw, Sparkles, Trophy, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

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
  studentAnswer: string | null
  studentCorrect: boolean | null
  opponentCorrect: boolean
  points: number
}

type Stage = 'setup' | 'answering' | 'result'
type Difficulty = 'easy' | 'medium' | 'hard'

const DIFFICULTIES: { key: Difficulty; label: string; hint: string }[] = [
  { key: 'easy', label: 'Easy', hint: 'Slow, often wrong — a warm-up win' },
  { key: 'medium', label: 'Medium', hint: 'Fair fight' },
  { key: 'hard', label: 'Hard', hint: 'Fast and sharp — a real challenge' },
]

function formatTime(ms: number) {
  const totalSeconds = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function DuelPage() {
  const [stage, setStage] = useState<Stage>('setup')
  const [mode, setMode] = useState<'weak-areas' | 'topics'>('weak-areas')
  const [topicsInput, setTopicsInput] = useState('')
  const [count, setCount] = useState(10)
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [starting, setStarting] = useState(false)

  const [duelId, setDuelId] = useState<string | null>(null)
  const [topics, setTopics] = useState<string[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const [studentScore, setStudentScore] = useState(0)
  const [opponentScore, setOpponentScore] = useState(0)
  const [maxScore, setMaxScore] = useState(0)
  const [studentTimeMs, setStudentTimeMs] = useState(0)
  const [opponentTimeMs, setOpponentTimeMs] = useState(0)
  const [winner, setWinner] = useState<'student' | 'opponent' | 'tie' | null>(null)
  const [results, setResults] = useState<Result[]>([])

  const startedAtRef = useRef<number | null>(null)

  async function startDuel() {
    setStarting(true)
    try {
      const body: Record<string, unknown> = { mode, count, difficulty }
      if (mode === 'topics') {
        const topicList = topicsInput.split(',').map((t) => t.trim()).filter(Boolean)
        if (topicList.length === 0) {
          toast.error('Type at least one topic')
          setStarting(false)
          return
        }
        body.topics = topicList
      }

      const res = await fetch('/api/duel/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not start duel')

      setDuelId(json.data.duelId)
      setTopics(json.data.topics)
      setMaxScore(json.data.maxScore)
      setQuestions(json.data.questions)
      setAnswers({})
      startedAtRef.current = Date.now()
      setStage('answering')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setStarting(false)
    }
  }

  async function submitDuel() {
    if (!duelId || submitting) return
    setSubmitting(true)
    try {
      const elapsedMs = startedAtRef.current ? Date.now() - startedAtRef.current : 0
      const res = await fetch(`/api/duel/${duelId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          elapsedMs,
          answers: Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer })),
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not submit')

      setStudentScore(json.data.studentScore)
      setOpponentScore(json.data.opponentScore)
      setStudentTimeMs(json.data.studentTimeMs)
      setOpponentTimeMs(json.data.opponentTimeMs)
      setWinner(json.data.winner)
      setResults(json.data.results)
      setStage('result')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setStage('setup')
    setDuelId(null)
    setQuestions([])
    setAnswers({})
    setResults([])
    startedAtRef.current = null
  }

  const allAnswered = questions.length > 0 && questions.every((q) => (answers[q.id] ?? '').trim().length > 0)

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/duel.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">AI Duel</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">Answer faster and more accurately than the AI opponent — same questions, same clock.</p>
        </div>
      </div>

      {stage === 'setup' && (
        <div className="card p-6 max-w-lg">
          <div className="flex gap-2 mb-5">
            <button
              onClick={() => setMode('weak-areas')}
              className={`flex-1 px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-center gap-1.5 ${
                mode === 'weak-areas' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600'
              }`}
            >
              <Sparkles className="w-4 h-4" /> From my weak areas
            </button>
            <button
              onClick={() => setMode('topics')}
              className={`flex-1 px-4 py-2.5 rounded-xl border text-sm font-semibold ${
                mode === 'topics' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600'
              }`}
            >
              Choose topics
            </button>
          </div>

          {mode === 'topics' && (
            <input
              value={topicsInput}
              onChange={(e) => setTopicsInput(e.target.value)}
              placeholder="e.g. algebra, geometry, fractions"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm mb-4"
            />
          )}

          <label className="block text-xs font-semibold text-gray-500 mb-1">Opponent difficulty</label>
          <div className="grid grid-cols-3 gap-2 mb-5">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.key}
                onClick={() => setDifficulty(d.key)}
                title={d.hint}
                className={`px-3 py-2.5 rounded-xl border text-sm font-semibold ${
                  difficulty === d.key ? 'border-rose-600 bg-rose-50 text-rose-700' : 'border-gray-200 text-gray-600'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-400 -mt-4 mb-5">{DIFFICULTIES.find((d) => d.key === difficulty)?.hint}</p>

          <label className="block text-xs font-semibold text-gray-500 mb-1">Questions</label>
          <input
            type="number"
            min={5}
            max={20}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm mb-5"
          />

          <button
            onClick={startDuel}
            disabled={starting}
            className="w-full py-2.5 rounded-xl gradient-primary text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
            {starting ? 'Finding an opponent...' : 'Start duel'}
          </button>
        </div>
      )}

      {stage === 'answering' && (
        <div className="card p-6 max-w-2xl">
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
            <p className="text-xs text-gray-400">Topics: {topics.join(', ')}</p>
            <p className="text-xs font-semibold text-rose-600 flex items-center gap-1">
              <Swords className="w-3.5 h-3.5" /> vs {difficulty} opponent
            </p>
          </div>

          <div className="space-y-6">
            {questions.map((q, i) => (
              <div key={q.id}>
                <p className="font-semibold text-gray-900 mb-2">
                  {i + 1}. {q.instruction}
                </p>
                {q.type === 'mcq' && q.options ? (
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`px-3 py-2 rounded-xl border text-sm text-left transition-colors ${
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
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                )}
              </div>
            ))}
          </div>

          <button
            onClick={submitDuel}
            disabled={submitting}
            className="mt-6 w-full py-2.5 rounded-xl gradient-primary text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Finishing the race...' : allAnswered ? 'Submit duel' : 'Submit duel (unanswered count as wrong)'}
          </button>
        </div>
      )}

      {stage === 'result' && (
        <div className="max-w-2xl">
          <div className="card p-6 mb-4 text-center">
            {winner === 'student' && (
              <p className="inline-flex items-center gap-1.5 text-emerald-700 font-bold text-sm mb-2">
                <Trophy className="w-4 h-4" /> You won the duel!
              </p>
            )}
            {winner === 'opponent' && (
              <p className="inline-flex items-center gap-1.5 text-rose-600 font-bold text-sm mb-2">
                The AI won this one — run it back?
              </p>
            )}
            {winner === 'tie' && (
              <p className="inline-flex items-center gap-1.5 text-gray-600 font-bold text-sm mb-2">
                It's a tie!
              </p>
            )}

            <div className="flex items-center justify-center gap-8 mt-2">
              <div>
                <p className="text-xs text-gray-500">You</p>
                <p className="text-3xl font-extrabold text-gray-900">{studentScore}<span className="text-base text-gray-400">/{maxScore}</span></p>
                <p className="text-xs text-gray-400 mt-1 inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTime(studentTimeMs)}</p>
              </div>
              <p className="text-gray-300 font-bold text-xl">vs</p>
              <div>
                <p className="text-xs text-gray-500">AI ({difficulty})</p>
                <p className="text-3xl font-extrabold text-gray-900">{opponentScore}<span className="text-base text-gray-400">/{maxScore}</span></p>
                <p className="text-xs text-gray-400 mt-1 inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {formatTime(opponentTimeMs)}</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {results.map((r, i) => (
              <div key={r.id} className="card p-4">
                <div className="flex items-start gap-2">
                  {r.studentCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-gray-900">
                        {i + 1}. {r.instruction}
                      </p>
                      <span className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full flex-shrink-0 ${
                        r.opponentCorrect ? 'text-emerald-700 bg-emerald-50' : 'text-rose-600 bg-rose-50'
                      }`}>
                        AI {r.opponentCorrect ? 'correct' : 'wrong'}
                      </span>
                    </div>
                    {!r.studentCorrect && (
                      <p className="text-sm text-gray-500 mt-1">
                        Your answer: <span className="font-medium">{r.studentAnswer || '—'}</span> · Correct:{' '}
                        <span className="font-medium text-emerald-700">{r.correctAnswer}</span>
                      </p>
                    )}
                    {r.explanation && <p className="text-sm text-gray-400 mt-1">{r.explanation}</p>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={reset}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            <RotateCcw className="w-4 h-4" /> Rematch
          </button>
        </div>
      )}
    </div>
  )
}
