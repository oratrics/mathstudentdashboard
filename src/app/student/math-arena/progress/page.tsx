import { serverFetch } from '@/lib/serverApi'
import { getAuthUser } from '@/lib/auth'
import { Award } from 'lucide-react'
import ProgressReportSection from './ProgressReportSection'
import AccuracyTrendChart from './AccuracyTrendChart'

interface Badge {
  key: string
  label: string
  description: string
  earned: boolean
  earnedAt: string | null
}

interface Progress {
  points: number
  totalCorrect: number
  totalAttempts: number
  accuracy: number | null
  streak: { current: number; longest: number; lastActiveDate: string | null }
  badges: Badge[]
  weakTopics: string[]
}

// Maps each badge key from BADGE_RULES (worksheet.badges.service.js) to its earned-state
// 3D icon. Falls back to a plain lucide icon if a new badge is added before its art exists.
const BADGE_ICONS: Record<string, string> = {
  first_steps: 'progress-badge-first-steps.png',
  streak_3: 'progress-badge-streak-3.png',
  streak_7: 'progress-badge-streak-7.png',
  correct_50: 'progress-badge-correct-50.png',
  correct_100: 'progress-badge-correct-100.png',
  points_100: 'progress-badge-points-100.png',
  points_500: 'progress-badge-points-500.png',
}

export default async function ProgressPage() {
  const [{ data: progress }, user] = await Promise.all([
    serverFetch<{ success: boolean; data: Progress }>('/api/progress'),
    getAuthUser(),
  ])

  const stats = [
    { label: 'Current streak', value: `${progress.streak.current} day${progress.streak.current === 1 ? '' : 's'}`, icon: 'progress-stat-streak.png' },
    { label: 'Longest streak', value: `${progress.streak.longest} day${progress.streak.longest === 1 ? '' : 's'}`, icon: 'progress-stat-longest.png' },
    { label: 'Points', value: progress.points, icon: 'progress-stat-points.png' },
    { label: 'Accuracy', value: progress.accuracy === null ? '—' : `${Math.round(progress.accuracy * 100)}%`, icon: 'progress-stat-accuracy.png' },
  ]

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/progress.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">My Progress</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">
            {progress.totalCorrect} correct out of {progress.totalAttempts} attempted, across everything in Math Arena.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="card p-4">
            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
            <img src={`/math-arena/icons/${s.icon}`} alt="" className="w-9 h-9 mb-2 drop-shadow" />
            <div className="text-xl font-extrabold text-gray-900">{s.value}</div>
            <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {progress.weakTopics.length > 0 && (
        <div className="mb-8">
          <h2 className="text-sm font-bold text-gray-700 mb-3">Topics to focus on</h2>
          <div className="flex flex-wrap gap-2">
            {progress.weakTopics.map((t) => (
              <span key={t} className="px-3 py-1.5 rounded-full bg-rose-50 text-rose-700 text-sm font-semibold capitalize">
                {t}
              </span>
            ))}
          </div>
        </div>
      )}

      <AccuracyTrendChart />

      <h2 className="text-sm font-bold text-gray-700 mb-3">Badges</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {progress.badges.map((b) => {
          const iconFile = b.earned ? BADGE_ICONS[b.key] : 'progress-badge-locked.png'
          return (
            <div key={b.key} className={`card p-4 ${b.earned ? '' : 'opacity-50'}`}>
              {iconFile ? (
                // eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies)
                <img src={`/math-arena/icons/${iconFile}`} alt="" className="w-9 h-9 mb-2 drop-shadow" />
              ) : (
                <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-2 bg-indigo-50 text-indigo-600">
                  <Award className="w-4 h-4" />
                </div>
              )}
              <p className="text-sm font-bold text-gray-900">{b.label}</p>
              <p className="text-xs text-gray-500 mt-0.5">{b.description}</p>
            </div>
          )
        })}
      </div>

      <ProgressReportSection studentName={user?.name || 'Student'} />
    </div>
  )
}
