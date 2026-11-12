'use client'

import { useState, useEffect } from 'react'
import { Download, Loader2, Award, FileText, Sparkles } from 'lucide-react'

interface Badge {
  key: string
  label: string
  description: string
  earned: boolean
  earnedAt: string | null
}

type ActivityType = 'practice' | 'mock-test' | 'duel' | 'daily-challenge' | 'pyq'

interface ActivityItem {
  type: ActivityType
  label: string
  detail: string
  date: string
}

interface Report {
  points: number
  totalCorrect: number
  totalAttempts: number
  accuracy: number | null
  streak: { current: number; longest: number }
  badges: Badge[]
  weakTopics: string[]
  recentActivity: ActivityItem[]
  generatedAt: string
}

// Validated against the dataviz skill's CVD/contrast checks (all pass) —
// each type is always paired with its text label too, never color-alone.
const ACTIVITY_META: Record<ActivityType, { label: string; color: string; bg: string }> = {
  practice: { label: 'Practice', color: '#15803D', bg: '#F0FDF4' },
  'mock-test': { label: 'Mock Test', color: '#1D4ED8', bg: '#EFF6FF' },
  duel: { label: 'AI Duel', color: '#BE123C', bg: '#FFF1F2' },
  'daily-challenge': { label: 'Daily Challenge', color: '#A21CAF', bg: '#FDF4FF' },
  pyq: { label: 'PYQ', color: '#B45309', bg: '#FFFBEB' },
}

function tierFromAccuracy(accuracy: number | null) {
  if (accuracy === null) return { label: 'Just Getting Started', color: '#6366F1', emoji: '🚀' }
  const pct = accuracy * 100
  if (pct >= 90) return { label: 'Outstanding!', color: '#F59E0B', emoji: '🏆' }
  if (pct >= 75) return { label: 'Excellent!', color: '#10B981', emoji: '🌟' }
  if (pct >= 60) return { label: 'Great Job!', color: '#3B82F6', emoji: '👏' }
  if (pct >= 40) return { label: 'Good Progress', color: '#6366F1', emoji: '👍' }
  return { label: 'Keep Practicing', color: '#8B5CF6', emoji: '💪' }
}

export default function ProgressReportSection({ studentName }: { studentName: string }) {
  const [report, setReport] = useState<Report | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/progress/report')
      .then((r) => r.json())
      .then((json) => { if (json.success) setReport(json.data) })
      .finally(() => setLoading(false))
  }, [])

  function downloadPdf() {
    document.body.classList.add('printing-report')
    setTimeout(() => {
      window.print()
      setTimeout(() => document.body.classList.remove('printing-report'), 200)
    }, 50)
  }

  if (loading) {
    return (
      <div className="mt-8 flex items-center gap-2 text-sm text-gray-400">
        <Loader2 className="w-4 h-4 animate-spin" /> Preparing your report...
      </div>
    )
  }
  if (!report) return null

  const earnedBadges = report.badges.filter((b) => b.earned)
  const generatedStr = new Date(report.generatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })
  const tier = tierFromAccuracy(report.accuracy)
  const accuracyPct = report.accuracy === null ? 0 : Math.round(report.accuracy * 100)
  const ringR = 42
  const ringC = 2 * Math.PI * ringR

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-3 no-print">
        <h2 className="text-sm font-bold text-gray-700">My Report</h2>
        <button
          onClick={downloadPdf}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50"
        >
          <Download className="w-3.5 h-3.5" /> Download PDF
        </button>
      </div>

      <div className="rounded-2xl overflow-hidden border border-gray-100 report-print-area">
        {/* ── Header banner ── */}
        <div
          className="px-6 py-6 text-white"
          style={{ background: 'linear-gradient(135deg, #01196F 0%, #102a8f 45%, #4F46E5 100%)' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest text-white/90">Math Arena — Progress Report</span>
            </div>
            <span className="text-xs text-white/80">{generatedStr}</span>
          </div>
          <h3 className="text-2xl font-extrabold mt-3">{studentName}</h3>
          <p className="text-sm text-white/80 mt-1">
            {report.totalCorrect} correct out of {report.totalAttempts} attempted overall
          </p>
        </div>

        <div className="bg-white px-6 pt-6 pb-6">
          {/* ── Hero: accuracy ring + tier ── */}
          <div className="flex items-center gap-5 mb-2">
            <div className="relative flex-shrink-0 w-24 h-24">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r={ringR} fill="none" stroke="#f3f4f6" strokeWidth="8" />
                <circle
                  cx="50" cy="50" r={ringR} fill="none" stroke={tier.color} strokeWidth="8"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringC * (1 - accuracyPct / 100)}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-extrabold text-gray-900">{report.accuracy === null ? '—' : `${accuracyPct}%`}</span>
                <span className="text-[9px] text-gray-400 -mt-0.5">accuracy</span>
              </div>
            </div>
            <div>
              <p className="text-base font-bold" style={{ color: tier.color }}>{tier.emoji} {tier.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">Keep showing up — streaks compound fast.</p>
            </div>
          </div>

          {/* ── Stat tiles ── */}
          <div className="grid grid-cols-4 gap-3 mt-4">
            {[
              { label: 'Current streak', value: `${report.streak.current}d`, icon: 'progress-stat-streak.png', bg: '#FFF7ED' },
              { label: 'Longest streak', value: `${report.streak.longest}d`, icon: 'progress-stat-longest.png', bg: '#FFF1F2' },
              { label: 'Points', value: report.points, icon: 'progress-stat-points.png', bg: '#FFFBEB' },
              { label: 'Correct', value: report.totalCorrect, icon: 'progress-stat-accuracy.png', bg: '#ECFDF5' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl p-3 text-center" style={{ backgroundColor: s.bg }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                <img src={`/math-arena/icons/${s.icon}`} alt="" className="w-6 h-6 mx-auto mb-1 drop-shadow" />
                <div className="text-base font-extrabold text-gray-900">{s.value}</div>
                <div className="text-[10px] text-gray-500 leading-tight">{s.label}</div>
              </div>
            ))}
          </div>

          {report.weakTopics.length > 0 && (
            <div className="mt-5 pt-4 border-t border-gray-100">
              <p className="text-xs font-bold text-gray-700 mb-2">Topics to focus on</p>
              <div className="flex flex-wrap gap-1.5">
                {report.weakTopics.map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold capitalize">{t}</span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-gray-100">
            <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-indigo-500" /> Badges earned ({earnedBadges.length}/{report.badges.length})
            </p>
            {earnedBadges.length === 0 ? (
              <p className="text-xs text-gray-400">None yet — keep going!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {earnedBadges.map((b) => (
                  <span key={b.key} className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                    <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center flex-shrink-0">
                      <Award className="w-3 h-3" />
                    </span>
                    {b.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-gray-100">
            <p className="text-xs font-bold text-gray-700 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Recent activity
            </p>
            {report.recentActivity.length === 0 ? (
              <p className="text-xs text-gray-400">No activity yet.</p>
            ) : (
              <div className="rounded-xl border border-gray-100 overflow-hidden divide-y divide-gray-100">
                {report.recentActivity.map((a, i) => {
                  const meta = ACTIVITY_META[a.type]
                  return (
                    <div
                      key={i}
                      className="grid grid-cols-[86px_1fr_auto_60px] items-center gap-3 text-xs px-3 py-2.5"
                      style={{ backgroundColor: i % 2 === 0 ? '#ffffff' : '#FAFAFA' }}
                    >
                      <span
                        className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded text-center"
                        style={{ color: meta.color, backgroundColor: meta.bg }}
                      >
                        {meta.label}
                      </span>
                      <span className="text-gray-700 truncate capitalize min-w-0">{a.label}</span>
                      <span className="font-semibold text-gray-900 whitespace-nowrap text-right">{a.detail}</span>
                      <span className="text-gray-400 whitespace-nowrap text-right">{new Date(a.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="print-only mt-6 pt-3 border-t border-gray-100 text-[10px] text-gray-400 text-center">
            Oratrics Math Arena
          </div>
        </div>
      </div>
    </div>
  )
}
