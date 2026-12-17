'use client'

import { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { Loader2, CheckCircle2, XCircle, Swords, RotateCcw, Sparkles, Trophy, Clock, Zap, Flame, Target, TrendingUp } from 'lucide-react'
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

interface DuelHistory {
  _id: string
  topics: string[]
  difficulty: string
  studentScore: number
  opponentScore: number
  maxScore: number
  winner: string
  submittedAt: string
}

interface OpponentProfile {
  name: string
  difficulty: 'easy' | 'medium' | 'hard'
  accuracy: number
  speed: string
  wins: number
  personality: string
  emoji: string
}

interface DuelAchievement {
  key: string
  label: string
  description: string
  icon: string
  unlocked: boolean
  earnedAt: string | null
}

interface LeaderboardEntry {
  rank: number
  studentId: string
  name: string
  wins: number
  winRate: number
}

type Stage = 'setup' | 'answering' | 'result' | 'history' | 'opponent-select'
type Difficulty = 'easy' | 'medium' | 'hard'

// Opponent profiles for each difficulty
const OPPONENT_PROFILES: Record<Difficulty, OpponentProfile> = {
  easy: {
    name: 'Swift Scholar',
    difficulty: 'easy',
    accuracy: 45,
    speed: 'Slow (~18s/question)',
    wins: 234,
    personality: 'Friendly beginner',
    emoji: '📚'
  },
  medium: {
    name: 'Math Master',
    difficulty: 'medium',
    accuracy: 68,
    speed: 'Fair (~11s/question)',
    wins: 892,
    personality: 'Balanced challenger',
    emoji: '🧠'
  },
  hard: {
    name: 'Lightning Brain',
    difficulty: 'hard',
    accuracy: 88,
    speed: 'Lightning fast (~6s/question)',
    wins: 2341,
    personality: 'Expert adversary',
    emoji: '⚡'
  }
}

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

function calculateStats(duels: DuelHistory[]) {
  if (duels.length === 0) return { wins: 0, winRate: 0, avgScore: 0, streak: 0 }

  const wins = duels.filter((d) => d.winner === 'student').length
  const winRate = Math.round((wins / duels.length) * 100)
  const avgScore = Math.round(duels.reduce((sum, d) => sum + (d.studentScore / d.maxScore * 100), 0) / duels.length)

  let streak = 0
  for (const duel of duels) {
    if (duel.winner === 'student') streak++
    else break
  }

  return { wins, winRate, avgScore, streak }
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
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const [studentScore, setStudentScore] = useState(0)
  const [opponentScore, setOpponentScore] = useState(0)
  const [maxScore, setMaxScore] = useState(0)
  const [studentTimeMs, setStudentTimeMs] = useState(0)
  const [opponentTimeMs, setOpponentTimeMs] = useState(0)
  const [winner, setWinner] = useState<'student' | 'opponent' | 'tie' | null>(null)
  const [results, setResults] = useState<Result[]>([])
  const [duelHistory, setDuelHistory] = useState<DuelHistory[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)
  const [showAchievements, setShowAchievements] = useState(false)
  const [duelAchievements, setDuelAchievements] = useState<DuelAchievement[]>([])
  const [newAchievements, setNewAchievements] = useState<DuelAchievement[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [myRank, setMyRank] = useState<{ rank: number; wins: number; winRate: number } | null>(null)
  const [fiftyFiftyUsed, setFiftyFiftyUsed] = useState(false)
  const [extraTimeUsed, setExtraTimeUsed] = useState(false)
  const [eliminatedOptions, setEliminatedOptions] = useState<Record<string, string[]>>({})
  const [usingPowerUp, setUsingPowerUp] = useState(false)
  const [combo, setCombo] = useState(0)
  const [multiplier, setMultiplier] = useState(1)
  const [showIntro, setShowIntro] = useState(true)

  const startedAtRef = useRef<number | null>(null)
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const t = setTimeout(() => setShowIntro(false), 2200)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (stage === 'answering' && startedAtRef.current) {
      timerIntervalRef.current = setInterval(() => {
        setElapsedMs(Date.now() - startedAtRef.current!)
      }, 100)
      return () => {
        if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
      }
    }
  }, [stage])

  async function fetchDuelHistory() {
    setLoadingHistory(true)
    try {
      const res = await fetch('/api/duel/history')
      const json = await res.json()
      if (res.ok && json.success) {
        setDuelHistory(json.data.duels)
      }
    } catch (err) {
      console.error('Failed to load history:', err)
    } finally {
      setLoadingHistory(false)
    }
  }

  function fetchAchievements() {
    fetch('/api/duel/achievements')
      .then((r) => r.json())
      .then((json) => { if (json.success) setDuelAchievements(json.data.achievements) })
      .catch(() => {})
  }

  function fetchLeaderboard() {
    fetch('/api/duel/leaderboard')
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return
        setLeaderboard(json.data.leaderboard)
        setMyRank(json.data.myRank)
      })
      .catch(() => {})
  }

  useEffect(() => { fetchDuelHistory(); fetchAchievements(); fetchLeaderboard() }, [])

  async function activateFiftyFifty(questionId: string) {
    if (!duelId || usingPowerUp || fiftyFiftyUsed) return
    setUsingPowerUp(true)
    try {
      const res = await fetch(`/api/duel/${duelId}/power-up`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'fiftyFifty', questionId }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not use power-up')
      setFiftyFiftyUsed(true)
      setEliminatedOptions((prev) => ({ ...prev, [questionId]: json.data.eliminateOptions }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setUsingPowerUp(false)
    }
  }

  async function activateExtraTime() {
    if (!duelId || usingPowerUp || extraTimeUsed) return
    setUsingPowerUp(true)
    try {
      const res = await fetch(`/api/duel/${duelId}/power-up`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'extraTime' }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not use power-up')
      setExtraTimeUsed(true)
      toast.success('10 seconds will be deducted from your final time')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setUsingPowerUp(false)
    }
  }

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
      setFiftyFiftyUsed(false)
      setExtraTimeUsed(false)
      setEliminatedOptions({})
      startedAtRef.current = Date.now()
      setStage('answering')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setStarting(false)
    }
  }

  // Dashboard's "Continue where you left off" deep-links here with
  // ?resume=<duelId> for a duel that's still in_progress.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('resume')
    if (!id) return
    fetch(`/api/duel/${id}`)
      .then((r) => r.json())
      .then((json) => {
        if (!json.success || json.data.status !== 'in_progress') return
        setDuelId(json.data.duelId)
        setTopics(json.data.topics)
        setMaxScore(json.data.maxScore)
        setQuestions(json.data.questions)
        setAnswers({})
        setFiftyFiftyUsed(Boolean(json.data.powerUps?.fiftyFifty?.used))
        setExtraTimeUsed(Boolean(json.data.powerUps?.extraTime?.used))
        setEliminatedOptions({})
        startedAtRef.current = Date.now()
        setStage('answering')
      })
      .catch(() => {})
  }, [])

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
      setNewAchievements(json.data.newAchievements || [])
      if (json.data.newAchievements?.length) fetchAchievements()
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
    setCurrentQuestionIndex(0)
    setElapsedMs(0)
    setFiftyFiftyUsed(false)
    setExtraTimeUsed(false)
    setEliminatedOptions({})
    setNewAchievements([])
    startedAtRef.current = null
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current)
  }

  function viewHistory() {
    fetchDuelHistory()
    fetchLeaderboard()
    setStage('history')
  }

  const allAnswered = questions.length > 0 && questions.every((q) => (answers[q.id] ?? '').trim().length > 0)
  const stats = calculateStats(duelHistory)

  return (
    <div className="fade-in relative">
      {showIntro && (
        <div className="absolute inset-0 z-50 overflow-hidden rounded-3xl flex items-center justify-center bg-white/10 backdrop-blur-sm">
          {/* eslint-disable-next-line @next/next/no-img-element -- animated WebP; next/image can drop animation frames */}
          <img
            src="/math-arena/videos/duel-nobg.webp"
            alt=""
            className="relative w-full max-w-xl drop-shadow-2xl"
          />
          <p className="absolute bottom-12 inset-x-0 text-center text-white text-lg font-bold tracking-wide animate-pulse drop-shadow-lg">Entering the Arena...</p>
        </div>
      )}
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        <Image
          src="/math-arena/icons/3d-icons/sword-clash.png"
          alt="AI Duel"
          width={64}
          height={64}
          priority={true}
          unoptimized={true}
          className="drop-shadow-lg"
        />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">AI Duel</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">Answer faster and more accurately than the AI opponent — same questions, same clock.</p>
        </div>
      </div>

      {stage === 'setup' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Column - Main Setup */}
          <div className="lg:col-span-2 space-y-6">
          {duelHistory.length > 0 && (
            <div className="card p-5 bg-gradient-to-r from-indigo-50 to-blue-50 border-2 border-indigo-200">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                    {stats.wins}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-gray-500 font-semibold">WIN RATE</p>
                    <p className="text-lg font-bold text-gray-900">{stats.winRate}%</p>
                    <p className="text-xs text-gray-600 flex items-center gap-1 mt-0.5">
                      <Flame className="w-3 h-3 text-orange-500" /> {stats.streak} streak
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAchievements(!showAchievements)}
                    className="px-3 py-2 rounded-lg bg-white border border-indigo-300 text-indigo-700 text-xs font-semibold hover:bg-indigo-50"
                    title="View achievements"
                  >
                    🏅
                  </button>
                  <button
                    onClick={viewHistory}
                    className="px-4 py-2 rounded-lg bg-white border border-indigo-300 text-indigo-700 text-sm font-semibold hover:bg-indigo-50"
                  >
                    View stats
                  </button>
                </div>
              </div>
            </div>
          )}

          {showAchievements && (
            <div className="card p-6 bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">🏅 Achievements</h3>
                <button onClick={() => setShowAchievements(false)} className="text-gray-400 hover:text-gray-600">✕</button>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {duelAchievements.map(ach => (
                  <div key={ach.key} className={`p-3 rounded-lg text-center transition-all ${
                    ach.unlocked ? 'bg-white border-2 border-purple-400' : 'bg-gray-100 opacity-50'
                  }`} title={ach.description}>
                    <p className="text-2xl mb-1">{ach.icon}</p>
                    <p className="text-xs font-semibold text-gray-700">{ach.label}</p>
                    {!ach.unlocked && <p className="text-xs text-gray-500 mt-1">Locked</p>}
                  </div>
                ))}
              </div>
            </div>
          )}


          <div className="card p-6">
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

          <label className="block text-xs font-semibold text-gray-500 mb-2">Opponent difficulty</label>
          <div className="grid grid-cols-3 gap-3 mb-5">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.key}
                onClick={() => setDifficulty(d.key)}
                title={d.hint}
                className={`py-3 px-2 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
                  difficulty === d.key ? 'border-rose-600 bg-rose-50' : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="relative w-10 h-10 flex items-center justify-center">
                  <Image
                    src={`/math-arena/icons/3d-icons/flame-${d.key}.png`}
                    alt={d.label}
                    width={40}
                    height={40}
                    priority={d.key === 'medium'}
                    unoptimized={true}
                  />
                </div>
                <span className={`text-xs font-bold ${
                  difficulty === d.key ? 'text-rose-700' : 'text-gray-600'
                }`}>
                  {d.label}
                </span>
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

            <p className="w-full py-2 rounded-lg border border-yellow-300 bg-yellow-50 text-yellow-800 text-xs font-medium mb-3 text-center">
              ⚡ Two power-ups available during the duel: 50-50 and Extra Time
            </p>

            <button
              onClick={startDuel}
              disabled={starting}
              className="w-full py-2.5 rounded-xl gradient-primary text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
              {starting ? 'Finding an opponent...' : 'Start duel'}
            </button>

            {/* Opponent Preview */}
            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-xs font-semibold text-gray-500 mb-3">YOUR OPPONENT</p>
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
                <div className="flex items-center gap-3 mb-3">
                  <Image
                    src="/math-arena/icons/3d-icons/ai-robot.png"
                    alt="AI Opponent"
                    width={64}
                    height={64}
                    unoptimized={true}
                    className="drop-shadow-lg"
                  />
                  <div className="flex-1">
                    <p className="font-bold text-gray-900">{OPPONENT_PROFILES[difficulty].name}</p>
                    <p className="text-xs text-gray-600">{OPPONENT_PROFILES[difficulty].personality}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2 rounded">
                    <p className="text-gray-600">Accuracy</p>
                    <p className="font-bold text-gray-900">{OPPONENT_PROFILES[difficulty].accuracy}%</p>
                  </div>
                  <div className="bg-white p-2 rounded">
                    <p className="text-gray-600">Speed</p>
                    <p className="font-bold text-gray-900">{OPPONENT_PROFILES[difficulty].speed}</p>
                  </div>
                </div>
                <p className="text-xs text-gray-600 mt-2 text-center">🏆 {OPPONENT_PROFILES[difficulty].wins} wins</p>
              </div>
            </div>
          </div>
          </div>

          {/* Right Column - Quick Info & Tips */}
          <div className="hidden lg:flex flex-col gap-6">
            {/* Daily Challenge */}
            <div className="card p-5 bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">🎯</span>
                <h3 className="font-bold text-gray-900">Daily Challenge</h3>
              </div>
              <p className="text-sm text-gray-700 mb-3">Complete a hard duel in under 3 minutes to earn a bonus!</p>
              <div className="bg-white p-3 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-600">Progress</span>
                  <span className="text-xs font-bold text-amber-600">0/3 duels</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-amber-500 h-2 rounded-full" style={{width: '0%'}}></div>
                </div>
              </div>
            </div>

            {/* Study Tips */}
            <div className="card p-5 bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-300">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">💡</span>
                <h3 className="font-bold text-gray-900">Pro Tips</h3>
              </div>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex gap-2">
                  <span>✨</span>
                  <span>Practice weak topics first to improve faster</span>
                </li>
                <li className="flex gap-2">
                  <span>⚡</span>
                  <span>Use power-ups strategically in harder duels</span>
                </li>
                <li className="flex gap-2">
                  <span>🔥</span>
                  <span>Keep your win streak alive with daily practice</span>
                </li>
              </ul>
            </div>

            {/* Quick Stats */}
            <div className="card p-5 bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-300">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">📊</span>
                <h3 className="font-bold text-gray-900">Your Stats</h3>
              </div>
              <div className="space-y-3">
                <div className="bg-white p-3 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1">Total Duels</p>
                  <p className="text-2xl font-bold text-purple-600">{duelHistory.length}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white p-2 rounded text-center">
                    <p className="text-xs text-gray-600">Best</p>
                    <p className="text-lg font-bold text-green-600">Hard</p>
                  </div>
                  <div className="bg-white p-2 rounded text-center">
                    <p className="text-xs text-gray-600">Avg Acc</p>
                    <p className="text-lg font-bold text-blue-600">{stats.avgScore}%</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Leaderboard Preview */}
            <div className="card p-5 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-2xl">🏆</span>
                <h3 className="font-bold text-gray-900">Top Performers</h3>
              </div>
              {leaderboard.length === 0 ? (
                <p className="text-xs text-gray-500">Win a duel to appear on the leaderboard!</p>
              ) : (
                <div className="space-y-2 text-sm">
                  {leaderboard.slice(0, 3).map((entry) => (
                    <div key={entry.studentId} className="flex items-center justify-between p-2 bg-white rounded">
                      <span>{entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'} {entry.name}</span>
                      <span className="font-bold text-green-600">{entry.winRate}%</span>
                    </div>
                  ))}
                  {myRank && myRank.rank > 3 && (
                    <div className="flex items-center justify-between p-2 bg-white rounded border border-dashed border-green-300">
                      <span>#{myRank.rank} You</span>
                      <span className="font-bold text-green-600">{myRank.winRate}%</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {stage === 'answering' && (
        <div className="card p-6 max-w-2xl">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
            <div className="flex-1">
              <p className="text-xs text-gray-500">Topics: {topics.join(', ')}</p>
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-indigo-600 to-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                />
              </div>
            </div>
            <div className="ml-4 text-right">
              <div className="flex items-center gap-2 justify-end">
                <Image
                  src="/math-arena/icons/3d-icons/timer.png"
                  alt="Timer"
                  width={32}
                  height={32}
                  unoptimized={true}
                />
                <div>
                  <p className="text-xs text-gray-500 font-semibold">Time</p>
                  <p className="text-2xl font-bold text-gray-900">{formatTime(elapsedMs)}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-6 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-600">
              Q{currentQuestionIndex + 1} of {questions.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={activateExtraTime}
                disabled={extraTimeUsed || usingPowerUp}
                title="Deduct 10 seconds from your final time"
                className="text-xs font-semibold px-2.5 py-1 rounded-full border border-yellow-400 text-yellow-700 hover:bg-yellow-50 disabled:opacity-40 disabled:hover:bg-transparent"
              >
                ⏱️ {extraTimeUsed ? 'Extra Time used' : 'Use Extra Time'}
              </button>
              <span className="text-xs bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-full font-semibold">
                vs {difficulty.toUpperCase()} opponent
              </span>
            </div>
          </div>

          <div className="space-y-6">
            {questions.map((q, i) => (
              <div key={q.id} className={`p-4 rounded-xl border-2 transition-all ${
                i === currentQuestionIndex ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200 bg-gray-50'
              } ${i < currentQuestionIndex ? 'opacity-50' : ''}`}>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <p className="font-semibold text-gray-900">
                    {i + 1}. {q.instruction}
                  </p>
                  {i === currentQuestionIndex && q.type === 'mcq' && (q.options?.length ?? 0) >= 3 && !fiftyFiftyUsed && (
                    <button
                      onClick={() => activateFiftyFifty(q.id)}
                      disabled={usingPowerUp}
                      title="Remove two wrong options"
                      className="flex-shrink-0 text-xs font-semibold px-2 py-1 rounded-full border border-yellow-400 text-yellow-700 hover:bg-yellow-50 disabled:opacity-40"
                    >
                      ✂️ 50-50
                    </button>
                  )}
                </div>
                {q.type === 'mcq' && q.options ? (
                  <div className="grid grid-cols-2 gap-2">
                    {q.options.filter((opt) => !eliminatedOptions[q.id]?.includes(opt)).map((opt) => (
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
        <div className="w-full">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 mb-6">
            {/* LEFT: Main Result Card */}
            <div className={`lg:col-span-2 card p-6 lg:p-8 text-center relative overflow-hidden ${
              winner === 'student' ? 'bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-emerald-500' :
              winner === 'tie' ? 'bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-400' :
              'bg-gradient-to-br from-red-50 to-rose-50 border-2 border-rose-400'
            }`}>
              {winner === 'student' && (
                <>
                  <div className="absolute top-0 right-0 text-8xl opacity-10 animate-pulse">🎉</div>
                  <div className="flex justify-center mb-4">
                    <Image
                      src="/math-arena/icons/3d-icons/trophy.png"
                      alt="Victory"
                      width={120}
                      height={120}
                      unoptimized={true}
                      className="drop-shadow-lg animate-bounce"
                    />
                  </div>
                  <p className="inline-flex items-center gap-2 text-emerald-700 font-bold text-lg mb-4 bg-emerald-100 px-4 py-2 rounded-full">
                    <Trophy className="w-5 h-5" /> Victory!
                  </p>
                </>
              )}
              {winner === 'opponent' && (
                <p className="inline-flex items-center gap-2 text-rose-600 font-bold text-lg mb-4 bg-rose-100 px-4 py-2 rounded-full">
                  <Zap className="w-5 h-5" /> Challenge Again
                </p>
              )}
              {winner === 'tie' && (
                <p className="inline-flex items-center gap-2 text-blue-600 font-bold text-lg mb-4 bg-blue-100 px-4 py-2 rounded-full">
                  <Swords className="w-5 h-5" /> Dead Heat
                </p>
              )}

              <div className="grid grid-cols-3 gap-3 mt-6 mb-6">
                <div className="bg-white rounded-xl p-4 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Your Score</p>
                  <p className="text-3xl font-extrabold text-gray-900 mt-1">{studentScore}</p>
                  <p className="text-xs text-gray-400 mt-2">{((studentScore / maxScore) * 100).toFixed(0)}% accuracy</p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Time Taken</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-1 flex items-center justify-center gap-1">
                    <Clock className="w-5 h-5 text-indigo-600" /> {formatTime(studentTimeMs)}
                  </p>
                  <p className="text-xs text-gray-400 mt-2">vs {formatTime(opponentTimeMs)}</p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold uppercase">AI ({difficulty})</p>
                  <p className="text-3xl font-extrabold text-gray-900 mt-1">{opponentScore}</p>
                  <p className="text-xs text-gray-400 mt-2">{((opponentScore / maxScore) * 100).toFixed(0)}% accuracy</p>
                </div>
              </div>

              {stats.streak > 0 && (
                <div className="inline-flex items-center gap-2 text-orange-600 font-semibold text-sm bg-orange-100 px-3 py-1.5 rounded-full animate-pulse">
                  <Image
                    src="/math-arena/icons/3d-icons/lightning.png"
                    alt="Streak"
                    width={18}
                    height={18}
                    unoptimized={true}
                  />
                  {stats.streak} win streak! {stats.streak >= 3 ? '🔥 On Fire!' : ''}
                </div>
              )}

              {/* Multiplier & Combo Display */}
              {studentScore > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="bg-gradient-to-br from-yellow-100 to-orange-100 p-3 rounded-lg border border-orange-300">
                    <p className="text-xs text-orange-700 font-semibold">MULTIPLIER</p>
                    <p className="text-2xl font-bold text-orange-600">{multiplier}x</p>
                  </div>
                  <div className="bg-gradient-to-br from-purple-100 to-pink-100 p-3 rounded-lg border border-pink-300">
                    <p className="text-xs text-pink-700 font-semibold">COMBO</p>
                    <p className="text-2xl font-bold text-pink-600">{combo}</p>
                  </div>
                </div>
              )}

              {/* Power-up Effects Applied */}
              {(fiftyFiftyUsed || extraTimeUsed) && (
                <div className="mt-4 bg-blue-50 p-3 rounded-lg border border-blue-300">
                  <p className="text-xs font-semibold text-blue-700 mb-2">⚡ Power-Ups Used</p>
                  <div className="flex flex-wrap gap-2">
                    {fiftyFiftyUsed && (
                      <span className="text-xs bg-blue-200 text-blue-900 px-2 py-1 rounded-full font-semibold">✂️ 50-50</span>
                    )}
                    {extraTimeUsed && (
                      <span className="text-xs bg-blue-200 text-blue-900 px-2 py-1 rounded-full font-semibold">⏱️ Extra Time (-10s)</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: Quick Stats & Suggestions */}
            <div className="space-y-4">
              {/* Achievement Progress */}
              <div className="card p-5 bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-300">
                <p className="text-sm font-bold text-gray-900 mb-3">🏅 Achievements</p>
                {newAchievements.length > 0 && (
                  <div className="mb-3 space-y-1.5">
                    {newAchievements.map((ach) => (
                      <div key={ach.key} className="p-2 rounded-lg bg-purple-600 text-white text-xs font-semibold text-center animate-pulse">
                        {ach.icon} New! {ach.label}
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-2">
                  {duelAchievements.slice(0, 3).map(ach => (
                    <div key={ach.key} className={`p-2 rounded-lg text-center text-xs ${
                      ach.unlocked ? 'bg-white border border-purple-400' : 'bg-gray-100 opacity-50'
                    }`} title={ach.description}>
                      <p>{ach.icon} {ach.label}</p>
                      {!ach.unlocked && <p className="text-gray-500 mt-0.5">Locked</p>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Performance Insight */}
              <div className="card p-5 bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-300">
                <p className="text-sm font-bold text-gray-900 mb-3">📊 Performance</p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Speed Rating</span>
                    <span className="font-bold text-blue-600">⚡⚡⚡</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Accuracy</span>
                    <span className="font-bold text-emerald-600">{((studentScore / maxScore) * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Points</span>
                    <span className="font-bold text-orange-600">{studentScore * multiplier}</span>
                  </div>
                </div>
              </div>

              {/* Next Challenge */}
              <div className="card p-5 bg-gradient-to-br from-indigo-50 to-violet-50 border-2 border-indigo-300">
                <p className="text-sm font-bold text-gray-900 mb-3">🎯 Next Level</p>
                <p className="text-xs text-gray-600 mb-3">
                  {winner === 'student'
                    ? 'Try Hard difficulty for more challenge!'
                    : 'Practice weak topics to improve!'}
                </p>
                <button className="w-full py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition">
                  {winner === 'student' ? '⚡ Try Hard Mode' : '📚 Practice Weak Topics'}
                </button>
              </div>

              {/* Quick Stats */}
              <div className="card p-5 bg-gradient-to-br from-yellow-50 to-orange-50 border-2 border-yellow-300">
                <div className="flex items-center gap-2 mb-3">
                  <Image
                    src="/math-arena/icons/3d-icons/star.png"
                    alt="Stats"
                    width={24}
                    height={24}
                    unoptimized={true}
                  />
                  <p className="text-sm font-bold text-gray-900">Your Stats</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-orange-600">{stats.wins}</p>
                  <p className="text-xs text-gray-600">Total Wins</p>
                  <div className="mt-2 pt-2 border-t border-yellow-200">
                    <p className="text-sm font-bold text-gray-900">{stats.streak}🔥</p>
                    <p className="text-xs text-gray-600">Current Streak</p>
                  </div>
                </div>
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

          <div className="flex gap-3 mt-6">
            <button
              onClick={reset}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-indigo-600 bg-indigo-50 text-indigo-700 text-sm font-semibold hover:bg-indigo-100 transition-colors"
            >
              <RotateCcw className="w-4 h-4" /> Rematch
            </button>
            <button
              onClick={viewHistory}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <TrendingUp className="w-4 h-4" /> Stats
            </button>
          </div>
        </div>
      )}

      {stage === 'history' && (
        <div className="max-w-4xl">
          <div className="grid grid-cols-5 gap-3 mb-6">
            <div className="card p-4 text-center bg-gradient-to-br from-indigo-50 to-blue-50 border-2 border-indigo-300">
              <p className="text-3xl font-extrabold text-indigo-600">{stats.wins}</p>
              <p className="text-xs text-gray-600 font-semibold mt-1">Total Wins</p>
            </div>
            <div className="card p-4 text-center bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-300">
              <p className="text-3xl font-extrabold text-green-600">{stats.winRate}%</p>
              <p className="text-xs text-gray-600 font-semibold mt-1">Win Rate</p>
            </div>
            <div className="card p-4 text-center bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-300">
              <p className="text-3xl font-extrabold text-blue-600">{stats.avgScore}%</p>
              <p className="text-xs text-gray-600 font-semibold mt-1">Accuracy</p>
            </div>
            <div className="card p-4 text-center bg-gradient-to-br from-orange-50 to-yellow-50 border-2 border-orange-300">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Flame className="w-6 h-6 text-orange-500" />
              </div>
              <p className="text-3xl font-extrabold text-orange-600">{stats.streak}</p>
              <p className="text-xs text-gray-600 font-semibold mt-1">Streak</p>
            </div>
            <div className="card p-4 text-center bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-300">
              <p className="text-3xl font-extrabold text-purple-600">{duelHistory.length}</p>
              <p className="text-xs text-gray-600 font-semibold mt-1">Total Duels</p>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="card p-6 mb-6 bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 border-2 border-purple-300">
            <h3 className="font-bold text-lg text-gray-900 mb-4">📊 Your Performance</h3>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-600 font-semibold">Best Difficulty</p>
                <p className="text-lg font-bold text-gray-900 mt-1">
                  {duelHistory.filter(d => d.difficulty === 'hard').length > 0 ? '⚡ Hard' :
                   duelHistory.filter(d => d.difficulty === 'medium').length > 0 ? '🎯 Medium' : '📚 Easy'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 font-semibold">Favorite Topic</p>
                <p className="text-lg font-bold text-gray-900 mt-1">
                  {duelHistory.length > 0 ? duelHistory[0].topics[0] || 'General' : '-'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-600 font-semibold">Total Points</p>
                <p className="text-lg font-bold text-gray-900 mt-1">
                  {duelHistory.reduce((sum, d) => sum + d.studentScore, 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-6 mb-4">
            <h2 className="font-bold text-lg text-gray-900 mb-4">Duel History</h2>
            {loadingHistory ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
              </div>
            ) : duelHistory.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No duels yet. Start your first one!</p>
            ) : (
              <div className="space-y-3">
                {duelHistory.map((duel, i) => (
                  <div
                    key={duel._id}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      duel.winner === 'student'
                        ? 'border-emerald-200 bg-emerald-50'
                        : duel.winner === 'tie'
                        ? 'border-blue-200 bg-blue-50'
                        : 'border-rose-200 bg-rose-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      {duel.winner === 'student' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                      ) : duel.winner === 'tie' ? (
                        <Swords className="w-5 h-5 text-blue-600 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900">
                          {duel.topics.join(', ')} • {duel.difficulty.toUpperCase()}
                        </p>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {new Date(duel.submittedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">
                        {duel.studentScore}/{duel.maxScore}
                      </p>
                      <p className="text-xs text-gray-600">vs {duel.opponentScore}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => setStage('setup')}
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Back to Setup
          </button>
        </div>
      )}
    </div>
  )
}
