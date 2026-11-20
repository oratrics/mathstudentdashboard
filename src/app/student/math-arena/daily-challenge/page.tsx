'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Loader2, CalendarCheck2, CheckCircle2, XCircle, Circle, Share2, Clock3, X, Snowflake, AlertTriangle, MessageCircleQuestion, Lock } from 'lucide-react'
import toast from 'react-hot-toast'

/** Prefill key the Doubt Solver page checks for on mount — see its own useEffect. */
const DOUBT_PREFILL_KEY = 'mathArenaDoubtPrefill'

interface Challenge {
  date: string
  topic: string
  instruction: string
  type: 'mcq' | 'short_answer'
  options: string[]
  points: number
}

interface Result {
  isCorrect: boolean
  correctAnswer: string
  explanation: string
}

interface HistoryItem {
  date: string
  hasChallenge: boolean
  topic: string | null
  attempted: boolean
  isCorrect: boolean | null
}

interface BadgeInfo {
  key: string
  label: string
  icon: string
  days: number
  earned: boolean
  earnedAt: string | null
}

interface HistoryData {
  items: HistoryItem[]
  streak: number
  totalAttempted: number
  totalCorrect: number
  totalPoints: number
  freezeUsedOn: string | null
  badges: BadgeInfo[]
}

interface CalendarItem {
  date: string
  attempted: boolean
  isCorrect: boolean | null
  frozen: boolean
}

interface CalendarData {
  items: CalendarItem[]
  longestStreak: number
  totalCorrect: number
}

interface DayDetail {
  available: boolean
  challenge?: Challenge
  attempted?: boolean
  isCorrect?: boolean
  studentAnswer?: string
  correctAnswer?: string
  explanation?: string
}

interface TopicRow {
  topic: string
  correct: number
  wrong: number
}

interface TopicData {
  weakTopic: TopicRow | null
  breakdown: TopicRow[]
}

const MONTH_LABEL = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })

/** Groups 365 ascending days into GitHub-style week columns (Sun top, Sat bottom), padding the first/last column so every column has 7 cells. */
function buildWeeks(items: CalendarItem[]) {
  if (!items.length) return []
  const firstDow = new Date(`${items[0].date}T00:00:00Z`).getUTCDay()
  const padded: (CalendarItem | null)[] = [...Array(firstDow).fill(null), ...items]
  while (padded.length % 7 !== 0) padded.push(null)

  const weeks: (CalendarItem | null)[][] = []
  for (let i = 0; i < padded.length; i += 7) weeks.push(padded.slice(i, i + 7))
  return weeks
}

/** One label per week column — only where a new month actually starts, so labels don't repeat. */
function weekMonthLabels(weeks: (CalendarItem | null)[][]) {
  let lastMonth = ''
  return weeks.map((week) => {
    const first = week.find((d) => d)
    if (!first) return ''
    const month = MONTH_LABEL(first.date)
    if (month === lastMonth) return ''
    lastMonth = month
    return month
  })
}

function cellClasses(day: CalendarItem | null, isToday: boolean) {
  if (!day) return 'bg-transparent'
  if (day.frozen) return 'bg-amber-300'
  if (!day.attempted) return isToday ? 'bg-indigo-50 ring-2 ring-indigo-300' : 'bg-gray-100'
  return day.isCorrect ? 'bg-emerald-500' : 'bg-rose-300'
}

function ContributionHeatmap({
  calendar,
  todayDate,
  onSelectDay,
}: {
  calendar: CalendarData
  todayDate: string
  onSelectDay: (date: string) => void
}) {
  const weeks = buildWeeks(calendar.items)
  const monthLabels = weekMonthLabels(weeks)
  const dowLabel = ['', 'Mon', '', 'Wed', '', 'Fri', '']

  return (
    <div className="card p-4 mb-6">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <p className="text-sm font-bold text-gray-700">
          {calendar.totalCorrect} correct answer{calendar.totalCorrect === 1 ? '' : 's'} in the last 12 months
        </p>
        {calendar.longestStreak > 0 && (
          <span className="text-xs font-semibold text-gray-400">🏆 Longest streak: {calendar.longestStreak} day{calendar.longestStreak === 1 ? '' : 's'}</span>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="inline-flex gap-[3px] min-w-full">
          <div className="flex flex-col gap-[3px] mr-1 flex-shrink-0">
            <div className="h-[13px]" />
            {dowLabel.map((lbl, i) => (
              <span key={i} className="h-[11px] text-[9px] leading-[11px] text-gray-400">{lbl}</span>
            ))}
          </div>
          {weeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-[3px] flex-shrink-0">
              <div className="h-[13px] text-[9px] text-gray-400 whitespace-nowrap">{monthLabels[wi]}</div>
              {week.map((day, di) => (
                <div
                  key={di}
                  onClick={() => day?.attempted && onSelectDay(day.date)}
                  title={
                    day
                      ? `${day.date}${day.frozen ? ' — streak freeze used' : day.attempted ? (day.isCorrect ? ' — correct' : ' — missed') : ' — no attempt'}`
                      : undefined
                  }
                  className={`w-[11px] h-[11px] rounded-[2px] ${cellClasses(day, day?.date === todayDate)} ${day?.attempted ? 'cursor-pointer hover:ring-2 hover:ring-indigo-300' : ''}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-3 text-[10px] text-gray-400 flex-wrap">
        <span className="flex items-center gap-1"><span className="w-[10px] h-[10px] rounded-[2px] bg-gray-100 inline-block" /> No attempt</span>
        <span className="flex items-center gap-1"><span className="w-[10px] h-[10px] rounded-[2px] bg-rose-300 inline-block" /> Missed</span>
        <span className="flex items-center gap-1"><span className="w-[10px] h-[10px] rounded-[2px] bg-emerald-500 inline-block" /> Correct</span>
        <span className="flex items-center gap-1"><span className="w-[10px] h-[10px] rounded-[2px] bg-amber-300 inline-block" /> Freeze used</span>
      </div>
    </div>
  )
}

function DayDetailModal({ date, detail, loading, onClose }: { date: string; detail: DayDetail | null; loading: boolean; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="card max-w-md w-full p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-3">
          <p className="text-xs font-semibold text-gray-400">
            {new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })}
          </p>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm py-6 justify-center">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading...
          </div>
        ) : !detail?.available || !detail.challenge ? (
          <p className="text-sm text-gray-400 py-4 text-center">No challenge was generated for this day.</p>
        ) : (
          <>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-500 mb-1">
              {detail.challenge.topic} · {detail.challenge.points} pt{detail.challenge.points === 1 ? '' : 's'}
            </p>
            <p className="font-semibold text-gray-900 mb-3">{detail.challenge.instruction}</p>

            <div className={`rounded-2xl p-4 ${detail.isCorrect ? 'bg-emerald-50' : 'bg-rose-50'}`}>
              <div className="flex items-start gap-2">
                {detail.isCorrect ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="text-sm text-gray-700">
                  <p>Your answer: <span className="font-semibold">{detail.studentAnswer || '—'}</span></p>
                  {!detail.isCorrect && (
                    <p className="mt-1">Correct answer: <span className="font-semibold">{detail.correctAnswer}</span></p>
                  )}
                  {detail.explanation && <p className="text-gray-500 mt-1">{detail.explanation}</p>}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

async function launchConfetti() {
  const c = (await import('canvas-confetti')).default
  const fire = (r: number, o: Record<string, unknown>) => c({ origin: { y: 0.7 }, ...o, particleCount: Math.floor(200 * r) })
  fire(0.25, { spread: 26, startVelocity: 55, colors: ['#4F46E5', '#10B981', '#D97706'] })
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8, colors: ['#4F46E5', '#10B981', '#D97706'] })
  fire(0.1, { spread: 120, startVelocity: 45, colors: ['#4F46E5', '#10B981', '#D97706'] })
}

/** Ms until the next UTC midnight — same reset boundary the backend's `date` key uses. */
function msUntilNextChallenge() {
  const now = new Date()
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1))
  return next.getTime() - now.getTime()
}

function formatCountdown(ms: number) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000))
  const h = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  return `${h}h ${m}m`
}

function dayLabel(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
}

/** Monday (UTC) of the week containing `dateStr` — matches the backend's own week-start convention. */
function weekStartStr(dateStr: string) {
  const d = new Date(`${dateStr}T00:00:00Z`)
  const day = d.getUTCDay()
  d.setUTCDate(d.getUTCDate() + (day === 0 ? -6 : 1 - day))
  return d.toISOString().slice(0, 10)
}

/** Renders a shareable result card (gradient header art, same colors as the page banner) and resolves a PNG blob. */
function renderShareCard(opts: { topic: string; isCorrect: boolean; points: number; streak: number }): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = 1000
  canvas.height = 560
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.resolve(null)

  const grad = ctx.createLinearGradient(0, 0, 1000, 560)
  grad.addColorStop(0, '#01196F')
  grad.addColorStop(0.5, '#102a8f')
  grad.addColorStop(1, '#4F46E5')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1000, 560)

  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.font = '600 28px sans-serif'
  ctx.fillText('MATH ARENA · DAILY CHALLENGE', 60, 90)

  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 64px sans-serif'
  ctx.fillText(opts.isCorrect ? 'Got it right! ✅' : "Missed today's one", 60, 190)

  ctx.font = '500 34px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillText(opts.topic, 60, 250)

  if (opts.isCorrect) {
    ctx.font = '600 30px sans-serif'
    ctx.fillStyle = '#A7F3D0'
    ctx.fillText(`+${opts.points} point${opts.points === 1 ? '' : 's'}`, 60, 300)
  }

  if (opts.streak > 0) {
    ctx.font = 'bold 48px sans-serif'
    ctx.fillStyle = '#FDE68A'
    ctx.fillText(`🔥 ${opts.streak}-day streak`, 60, 400)
  }

  ctx.font = '500 24px sans-serif'
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.fillText('Oratrics — Math Arena', 60, 500)

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

export default function DailyChallengePage() {
  const [loading, setLoading] = useState(true)
  const [available, setAvailable] = useState(true)
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [answer, setAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [history, setHistory] = useState<HistoryData | null>(null)
  const [calendar, setCalendar] = useState<CalendarData | null>(null)
  const [topics, setTopics] = useState<TopicData | null>(null)
  const [countdown, setCountdown] = useState(0)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [dayDetail, setDayDetail] = useState<DayDetail | null>(null)
  const [dayDetailLoading, setDayDetailLoading] = useState(false)
  const [sharing, setSharing] = useState(false)

  useEffect(() => {
    setCountdown(msUntilNextChallenge())
    const id = setInterval(() => setCountdown(msUntilNextChallenge()), 60_000)
    return () => clearInterval(id)
  }, [])

  function refreshHistory() {
    fetch('/api/daily-challenge/history')
      .then((res) => res.json())
      .then((json) => json.success && setHistory(json.data))
      .catch(() => {})
  }

  function refreshCalendar() {
    fetch('/api/daily-challenge/calendar')
      .then((res) => res.json())
      .then((json) => json.success && setCalendar(json.data))
      .catch(() => {})
  }

  function refreshTopics() {
    fetch('/api/daily-challenge/topics')
      .then((res) => res.json())
      .then((json) => json.success && setTopics(json.data))
      .catch(() => {})
  }

  function openDay(date: string) {
    setSelectedDate(date)
    setDayDetail(null)
    setDayDetailLoading(true)
    fetch(`/api/daily-challenge/day/${date}`)
      .then((res) => res.json())
      .then((json) => json.success && setDayDetail(json.data))
      .catch(() => toast.error('Could not load that day'))
      .finally(() => setDayDetailLoading(false))
  }

  useEffect(() => {
    fetch('/api/daily-challenge')
      .then((res) => res.json())
      .then((json) => {
        if (!json.success) return
        const { data } = json
        setAvailable(data.available)
        if (data.available) {
          setChallenge(data.challenge)
          setAttempted(data.attempted)
          if (data.attempted) {
            setResult({
              isCorrect: data.isCorrect,
              correctAnswer: data.correctAnswer,
              explanation: data.explanation,
            })
          }
        }
      })
      .catch(() => toast.error('Could not load today\'s challenge'))
      .finally(() => setLoading(false))

    refreshHistory()
    refreshCalendar()
    refreshTopics()
  }, [])

  async function submit() {
    if (!answer.trim() || submitting) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/daily-challenge/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not submit')

      setResult(json.data)
      setAttempted(true)
      refreshHistory()
      refreshCalendar()
      refreshTopics()

      if (json.data.isCorrect) launchConfetti()

      const newBadges: { key: string; label: string }[] = json.data.newBadges || []
      newBadges.forEach((b) => toast.success(`🏅 Badge earned: ${b.label}!`, { duration: 5000 }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  const [challengingFriend, setChallengingFriend] = useState(false)

  /** Invites a friend to try today's challenge — shares a link, not the question/answer itself. */
  async function challengeFriend() {
    if (challengingFriend) return
    setChallengingFriend(true)
    try {
      const text = `I'm doing today's Math Arena Daily Challenge${challenge ? ` (${challenge.topic})` : ''} — think you can get it right? 🧮`
      const url = `${window.location.origin}/student/math-arena/daily-challenge`
      if (navigator.share) {
        await navigator.share({ text, url })
        return
      }
      await navigator.clipboard.writeText(`${text}\n${url}`)
      toast.success('Invite link copied')
    } catch {
      // Share sheet dismissed — nothing to report.
    } finally {
      setChallengingFriend(false)
    }
  }

  async function shareResult() {
    if (!result || !challenge || sharing) return
    const streak = history?.streak || 0
    const streakPart = streak > 0 ? ` 🔥 ${streak}-day streak` : ''
    const text = `Math Arena Daily Challenge — ${challenge.topic}\n${
      result.isCorrect ? `✅ Got it! +${challenge.points} pt${challenge.points === 1 ? '' : 's'}` : '❌ Missed today\'s one'
    }${streakPart}`

    setSharing(true)
    try {
      const blob = await renderShareCard({ topic: challenge.topic, isCorrect: result.isCorrect, points: challenge.points, streak })
      const file = blob ? new File([blob], 'daily-challenge.png', { type: 'image/png' }) : null

      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ text, files: [file] })
        return
      }
      if (navigator.share) {
        await navigator.share({ text })
        return
      }
      if (file) {
        const url = URL.createObjectURL(file)
        const a = document.createElement('a')
        a.href = url
        a.download = 'daily-challenge.png'
        a.click()
        URL.revokeObjectURL(url)
        toast.success('Image downloaded')
        return
      }
      await navigator.clipboard.writeText(text)
      toast.success('Copied to clipboard')
    } catch {
      // Share sheet dismissed by the student — nothing to report.
    } finally {
      setSharing(false)
    }
  }

  const stats = history
    ? [
        { label: 'Current streak', value: `${history.streak} day${history.streak === 1 ? '' : 's'}`, icon: 'progress-stat-streak.png' },
        { label: 'Longest streak', value: `${calendar?.longestStreak ?? 0} day${(calendar?.longestStreak ?? 0) === 1 ? '' : 's'}`, icon: 'progress-stat-longest.png' },
        { label: 'Points earned', value: history.totalPoints, icon: 'progress-stat-points.png' },
        { label: 'Correct', value: `${history.totalCorrect}/${history.totalAttempted}`, icon: 'progress-stat-accuracy.png' },
        { label: 'Next challenge', value: formatCountdown(countdown), icon: 'daily-challenge-countdown.png' },
      ]
    : []

  const weeklyRecap = (() => {
    if (!calendar || !challenge) return null
    const weekStart = weekStartStr(challenge.date)
    const weekItems = calendar.items.filter((it) => it.date >= weekStart && it.date <= challenge.date)
    if (!weekItems.length) return null
    return { correct: weekItems.filter((it) => it.isCorrect).length, total: weekItems.length }
  })()

  const streakAtRisk = Boolean(
    challenge && history && history.streak > 0 && !attempted && countdown > 0 && countdown < 2 * 60 * 60 * 1000,
  )

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/daily-challenge.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Daily Challenge</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">One new AI-generated question every day, for every student.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {history && history.streak > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold">
              🔥 {history.streak}-day streak
            </span>
          )}
          {available && challenge && (
            <button
              onClick={challengeFriend}
              disabled={challengingFriend}
              className="flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
            >
              {challengingFriend ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Share2 className="w-3.5 h-3.5" />}
              Challenge a friend
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading today&apos;s challenge...
        </div>
      ) : !available || !challenge ? (
        <div className="card p-10 text-center text-gray-400">
          <CalendarCheck2 className="w-10 h-10 mx-auto mb-2" />
          <p className="text-sm">Today&apos;s challenge isn&apos;t ready yet — check back soon.</p>
        </div>
      ) : (
        <>
          {history && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 mb-6">
              {stats.map((s) => (
                <div key={s.label} className="card p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                  <img src={`/math-arena/icons/${s.icon}`} alt="" className="w-9 h-9 mb-2 drop-shadow" />
                  <div className="text-xl font-extrabold text-gray-900">{s.value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {weeklyRecap && (
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
              📅 This week: <span className="font-semibold text-gray-700">{weeklyRecap.correct}/{weeklyRecap.total} correct</span>
            </div>
          )}

          {calendar && <ContributionHeatmap calendar={calendar} todayDate={challenge.date} onSelectDay={openDay} />}

          {history && history.badges.length > 0 && (
            <div className="card p-4 mb-6">
              <h2 className="text-sm font-bold text-gray-700 mb-3">Streak badges</h2>
              <div className="flex gap-4 flex-wrap">
                {history.badges.map((b) => (
                  <div key={b.key} className={`flex flex-col items-center gap-1 w-20 ${b.earned ? '' : 'opacity-40 grayscale'}`}>
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                      <img src={`/math-arena/icons/${b.icon}`} alt="" className="w-10 h-10" />
                      {!b.earned && <Lock className="w-3.5 h-3.5 text-gray-400 absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-0.5" />}
                    </div>
                    <span className="text-[10px] text-center text-gray-600 font-semibold leading-tight">{b.label}</span>
                  </div>
                ))}
              </div>
              {history.freezeUsedOn && (
                <p className="mt-3 text-xs text-amber-600 flex items-center gap-1.5">
                  <Snowflake className="w-3.5 h-3.5" /> Streak freeze used on {history.freezeUsedOn} — kept your streak alive this month.
                </p>
              )}
            </div>
          )}

          {topics?.weakTopic && (
            <div className="card p-4 mb-6 border border-amber-100 bg-amber-50/40">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-700">
                    You&apos;ve missed <span className="font-semibold">{topics.weakTopic.wrong}</span> {topics.weakTopic.topic} question{topics.weakTopic.wrong === 1 ? '' : 's'} in Daily Challenge — worth a practice session.
                  </p>
                  <Link href="/student/math-arena/practice" className="inline-block mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                    Go to Practice →
                  </Link>
                </div>
              </div>
            </div>
          )}

          {streakAtRisk && (
            <div className="card p-4 mb-6 border border-rose-100 bg-rose-50/60 flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-500 flex-shrink-0" />
              <p className="text-sm text-rose-700">
                Answer today&apos;s challenge in the next <span className="font-semibold">{formatCountdown(countdown)}</span> or you&apos;ll lose your <span className="font-semibold">{history?.streak}-day streak</span>.
              </p>
            </div>
          )}

          {history && (
            <div className="card p-4 mb-6">
              <div className="flex items-center gap-2 mb-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                <img src="/math-arena/icons/daily-challenge-history.png" alt="" className="w-6 h-6" />
                <h2 className="text-sm font-bold text-gray-700">Last 14 days</h2>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {history.items.map((it) => {
                  const isToday = it.date === challenge.date
                  const solved = it.attempted && it.isCorrect
                  const missed = it.attempted && !it.isCorrect
                  return (
                    <div key={it.date} className="flex flex-col items-center gap-1 flex-shrink-0 w-10">
                      <span className="text-[10px] text-gray-400">{dayLabel(it.date)}</span>
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          solved
                            ? 'bg-emerald-100 text-emerald-600'
                            : missed
                            ? 'bg-rose-100 text-rose-500'
                            : isToday
                            ? 'bg-indigo-50 text-indigo-400 border-2 border-indigo-200'
                            : 'bg-gray-100 text-gray-300'
                        }`}
                        title={it.topic || undefined}
                      >
                        {solved ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : missed ? (
                          <XCircle className="w-4 h-4" />
                        ) : (
                          <Circle className="w-3 h-3" />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="card p-6 max-w-xl">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-500">
                {challenge.topic} · {challenge.points} pt{challenge.points === 1 ? '' : 's'}
              </p>
              {!attempted && (
                <span className="flex items-center gap-1 text-[10px] text-gray-400">
                  <Clock3 className="w-3 h-3" /> Next in {formatCountdown(countdown)}
                </span>
              )}
            </div>
            <p className="font-semibold text-gray-900 mb-4">{challenge.instruction}</p>

            {attempted ? (
              <div className={`rounded-2xl p-4 ${result?.isCorrect ? 'bg-emerald-50' : 'bg-rose-50'}`}>
                <div className="flex items-start gap-2">
                  {result?.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
                  )}
                  <p className="text-sm text-gray-700">
                    {result?.isCorrect ? (
                      <>Correct! +{challenge.points} pt{challenge.points === 1 ? '' : 's'} — come back tomorrow for a new one.</>
                    ) : (
                      <>
                        Not quite — correct answer: <span className="font-semibold">{result?.correctAnswer}</span>
                      </>
                    )}
                    {result?.explanation && <span className="block text-gray-500 mt-1">{result.explanation}</span>}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-4 flex-wrap">
                  <button
                    onClick={shareResult}
                    disabled={sharing}
                    className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-700 disabled:opacity-50"
                  >
                    {sharing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Share2 className="w-3.5 h-3.5" />}
                    Share result
                  </button>
                  {!result?.isCorrect && (
                    <Link
                      href="/student/math-arena/doubt-solver"
                      onClick={() => sessionStorage.setItem(DOUBT_PREFILL_KEY, challenge.instruction)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      <MessageCircleQuestion className="w-3.5 h-3.5" /> Ask Doubt Solver
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <>
                {challenge.type === 'mcq' && challenge.options.length > 0 ? (
                  <div className="grid grid-cols-2 gap-2">
                    {challenge.options.map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setAnswer(opt)}
                        className={`px-3 py-2 rounded-xl border text-sm text-left transition-colors ${
                          answer === opt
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
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Type your answer"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                )}

                <button
                  onClick={submit}
                  disabled={submitting || !answer.trim()}
                  className="mt-4 w-full py-2.5 rounded-xl gradient-primary text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Submit
                </button>
              </>
            )}
          </div>
        </>
      )}

      {selectedDate && (
        <DayDetailModal date={selectedDate} detail={dayDetail} loading={dayDetailLoading} onClose={() => setSelectedDate(null)} />
      )}
    </div>
  )
}
