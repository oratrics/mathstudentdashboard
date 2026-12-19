import Link from 'next/link'
import { getAuthUser } from '@/lib/auth'
import { serverFetch } from '@/lib/serverApi'
import ArenaIntro from '@/components/math-arena/ArenaIntro'
import {
  ArrowRight, Sparkles, Flame, Coins, Award, PlayCircle, Swords, Target,
} from 'lucide-react'

interface Progress {
  points: number
  streak: { current: number; longest: number }
  badges: { earned: boolean }[]
  weakTopics: string[]
}

interface ContinueActivity {
  mockTest: { id: string; topics: string[]; mode: string; expiresAt: string } | null
  duel: { id: string; topics: string[]; mode: string; difficulty: string } | null
}

const PRIMARY_ROOMS = [
  {
    href: '/student/math-arena/doubt-solver',
    label: 'Doubt Solver',
    description: 'Ask your math doubt, AI explains it step by step.',
    artwork: '/math-arena/icons/doubt-solver.png',
    accent: '#6D4FD6',
    icon: Sparkles,
  },
  {
    href: '/student/math-arena/practice',
    label: 'Practice',
    description: 'Pick a topic and practice — instant score and explanations.',
    artwork: '/math-arena/icons/practice.png',
    accent: '#238747',
  },
  {
    href: '/student/math-arena/upload-solve',
    label: 'Upload & Solve',
    description: 'Upload a photo of a question — AI gives you the solution.',
    artwork: '/math-arena/icons/upload-solve.png',
    accent: '#FF6E7F',
  },
  {
    href: '/student/math-arena/question-bank',
    label: 'Question Bank',
    description: 'Previous year questions, filtered by exam and topic.',
    artwork: '/math-arena/icons/question-bank.png',
    accent: '#FFAB2E',
  },
  {
    href: '/student/math-arena/mistake-notebook',
    label: 'Mistake Notebook',
    description: 'Every wrong answer from Practice and PYQ, in one place.',
    artwork: '/math-arena/icons/mistake-notebook.png',
    accent: '#FFAB2E',
  },
  {
    href: '/student/math-arena/mock-test',
    label: 'Mock Test',
    description: 'A timed, AI-generated test — from your weak areas or any topic.',
    artwork: '/math-arena/icons/mock-test.png',
    accent: '#01196F',
  },
  {
    href: '/student/math-arena/amc-olympiad',
    label: 'AMC & Olympiad',
    description: 'Contest curriculum, 10 modules, and practice questions.',
    artwork: '/math-arena/icons/amc-olympiad.png',
    accent: '#8B0000',
  },
  {
    href: '/student/math-arena/imo-kangaroo',
    label: 'IMO & Kangaroo',
    description: 'IMO (SOF) and Kangaroo Math lessons, grade by grade.',
    artwork: '/math-arena/icons/imo-kangaroo.png',
    accent: '#0F766E',
  },
] as const

const MORE_ROOMS = [
  {
    href: '/student/math-arena/flashcards',
    label: 'Flashcards',
    description: 'Auto-saved from every doubt you mark as understood.',
    artwork: '/math-arena/icons/flashcards.png',
    accent: '#0D9488',
    soon: false,
  },
  {
    href: '/student/math-arena/daily-challenge',
    label: 'Daily Challenge',
    description: 'One new AI question every day — keep your streak alive.',
    artwork: '/math-arena/icons/daily-challenge.png',
    accent: '#C026D3',
    soon: false,
  },
  {
    href: '/student/math-arena/goals',
    label: 'Goals & Skill Tree',
    description: 'Set a weekly goal and unlock topics as you master them.',
    artwork: '/math-arena/icons/goals.png',
    accent: '#7C3AED',
    soon: false,
  },
  {
    href: '/student/math-arena/duel',
    label: 'AI Duel',
    description: 'Head-to-head quiz against a simulated AI opponent.',
    artwork: '/math-arena/icons/duel.png',
    accent: '#DC2626',
    soon: false,
  },
  {
    href: '/student/math-arena/notebook',
    label: 'Notebook',
    description: 'Write or sketch with a stylus or your finger, and save the page.',
    artwork: '/math-arena/icons/notebook.png',
    accent: '#0F766E',
    soon: false,
  },
  {
    href: '/student/math-arena/worksheets',
    label: 'Worksheets',
    description: 'Your assigned worksheets, in one place.',
    artwork: '/math-arena/icons/worksheets.png',
    accent: '#334155',
    soon: false,
  },
  // {
  //   href: '/student/math-arena/community',
  //   label: 'Community',
  //   description: 'Discuss with other students and learn together.',
  //   artwork: '/math-arena/icons/community.png',
  //   accent: '#9333EA',
  //   soon: true,
  // },
] as const

export default async function MathArenaPage() {
  const user = await getAuthUser()
  const firstName = user?.name?.split(' ')[0]

  const progress = await serverFetch<{ success: boolean; data: Progress }>('/api/progress')
    .then((d) => d.data)
    .catch(() => null)
  const badgeCount = progress?.badges.filter((b) => b.earned).length ?? 0
  const weakTopics = progress?.weakTopics ?? []

  const continueActivity = await serverFetch<{ success: boolean; data: ContinueActivity }>('/api/progress/continue')
    .then((d) => d.data)
    .catch(() => null)

  return (
    <div className="fade-in">
      <ArenaIntro
        videoSrc="/math-arena/dashboard-intro/dashboard-intro.webm"
        kicker={firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
        title="Math Arena"
        tagline="Ask doubts. Practice. Duel. Grow your math."
      />
      <div className="mb-8 rounded-3xl p-7 sm:p-9 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-6">
        <div className="flex-1 min-w-[200px]">
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">
            {firstName ? `Welcome back, ${firstName}!` : 'Welcome back!'} 👋
          </h1>
          <p className="mt-2 text-white/80 max-w-xl">
            Ask doubts, practice, and grow your math — all in one place.
          </p>
        </div>

        {progress && (
          <Link
            href="/student/math-arena/progress"
            className="flex flex-wrap items-center gap-5 bg-white/10 hover:bg-white/15 transition-colors rounded-2xl px-5 py-4"
          >
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-300" />
              <span className="font-bold">{progress.streak.current}</span>
              <span className="text-sm text-white/70">day streak</span>
            </div>
            <div className="flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber-300" />
              <span className="font-bold">{progress.points}</span>
              <span className="text-sm text-white/70">points</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-200" />
              <span className="font-bold">{badgeCount}</span>
              <span className="text-sm text-white/70">badges</span>
            </div>
            <span className="text-sm font-semibold inline-flex items-center gap-1">
              View progress <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>
        )}
      </div>

      {continueActivity && (continueActivity.mockTest || continueActivity.duel) && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Continue where you left off</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {continueActivity.mockTest && (
              <Link
                href={`/student/math-arena/mock-test?resume=${continueActivity.mockTest.id}`}
                className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
                style={{ borderLeft: '4px solid #01196F' }}
              >
                <PlayCircle className="w-9 h-9 text-[#01196F] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900">Mock Test in progress</p>
                  <p className="text-sm text-gray-500 truncate">{continueActivity.mockTest.topics.join(', ') || 'Weak-areas test'}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
              </Link>
            )}
            {continueActivity.duel && (
              <Link
                href={`/student/math-arena/duel?resume=${continueActivity.duel.id}`}
                className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
                style={{ borderLeft: '4px solid #DC2626' }}
              >
                <Swords className="w-9 h-9 text-[#DC2626] flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900">AI Duel in progress</p>
                  <p className="text-sm text-gray-500 truncate">{continueActivity.duel.difficulty} · {continueActivity.duel.topics.join(', ') || 'Weak-areas duel'}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
              </Link>
            )}
          </div>
        </div>
      )}

      {weakTopics.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-rose-500" /> Recommended for you
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {weakTopics.map((topic) => (
              <Link
                key={topic}
                href={`/student/math-arena/practice?topic=${encodeURIComponent(topic)}`}
                className="flex items-center justify-between gap-2 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition-shadow"
                style={{ borderLeft: '4px solid #DC2626' }}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-rose-500 uppercase tracking-wide">Needs practice</p>
                  <p className="font-bold text-gray-900 truncate capitalize">{topic}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

      <h2 className="text-lg font-bold text-gray-900 mb-4">Explore rooms</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {PRIMARY_ROOMS.map((room) => (
          <Link
            key={room.href}
            href={room.href}
            className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 pr-36 shadow-sm hover:shadow-md transition-shadow"
            style={{ borderLeft: `4px solid ${room.accent}` }}
          >
            <h3 className="font-bold text-gray-900 text-lg">{room.label}</h3>
            <p className="text-sm text-gray-500 mt-1.5 max-w-[80%]">{room.description}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-[#238747] group-hover:bg-[#1c6f39] transition-colors px-4 py-2 rounded-full">
              Open <ArrowRight className="w-3.5 h-3.5" />
            </span>

            {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
            <img
              src={room.artwork}
              alt=""
              className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 w-36 h-auto drop-shadow-lg"
            />
          </Link>
        ))}
      </div>

      <h2 className="text-lg font-bold text-gray-900 mt-9 mb-4">More tools</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {MORE_ROOMS.map((room) => {
          const content = (
            <>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 text-lg">{room.label}</h3>
                {room.soon && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full">
                    Soon
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1.5 max-w-[80%]">{room.description}</p>
              {!room.soon && (
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-[#238747] group-hover:bg-[#1c6f39] transition-colors px-4 py-2 rounded-full">
                  Open <ArrowRight className="w-3.5 h-3.5" />
                </span>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img
                src={room.artwork}
                alt=""
                className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 w-36 h-auto drop-shadow-lg"
              />
            </>
          )

          if (room.soon) {
            return (
              <div
                key={room.href}
                className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 pr-36 opacity-60 cursor-not-allowed"
                style={{ borderLeft: `4px solid ${room.accent}` }}
              >
                {content}
              </div>
            )
          }

          return (
            <Link
              key={room.href}
              href={room.href}
              className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 pr-36 shadow-sm hover:shadow-md transition-shadow"
              style={{ borderLeft: `4px solid ${room.accent}` }}
            >
              {content}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
