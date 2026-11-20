'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Loader2, Target, Lock, CheckCircle2, ArrowRight, Flame, Trophy, Zap, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'

interface Goal {
  target: number
  completed: number
  achieved: boolean
  periodStart: string
}

interface SkillNode {
  key: string
  label: string
  prerequisites: string[]
  unlocked: boolean
  mastered: boolean
  total: number
  accuracy: number | null
}

interface Progress {
  points: number
  totalCorrect: number
  totalAttempts: number
  accuracy: number | null
  streak: { current: number; longest: number; lastActiveDate: string | null }
}

// Maps each skill-tree key (worksheet.skillTree.service.js) to its 3D topic icon —
// same artwork family the Practice page uses, so the two features feel consistent.
const TOPIC_ICONS: Record<string, string> = {
  addition: 'addition-3d.png',
  subtraction: 'practice-numbers.png',
  multiplication: 'practice-numbers.png',
  division: 'practice-numbers.png',
  geometry: 'practice-geometry.png',
  fractions: 'practice-fractions.png',
  algebra: 'practice-algebra.png',
}

const GOAL_PRESETS = [10, 20, 30, 50]
const MONTHLY_GOAL_PRESETS = [50, 100, 150, 250]

export default function GoalsPage() {
  const [goal, setGoal] = useState<Goal | null>(null)
  const [tree, setTree] = useState<SkillNode[]>([])
  const [progress, setProgress] = useState<Progress | null>(null)
  const [loading, setLoading] = useState(true)
  const [targetInput, setTargetInput] = useState('')
  const [saving, setSaving] = useState(false)

  const [monthlyGoal, setMonthlyGoal] = useState<Goal | null>(null)
  const [monthlyTargetInput, setMonthlyTargetInput] = useState('')
  const [savingMonthly, setSavingMonthly] = useState(false)

  const labelByKey = new Map(tree.map((n) => [n.key, n.label]))

  useEffect(() => {
    Promise.all([
      fetch('/api/progress/goal').then((res) => res.json()),
      fetch('/api/progress/monthly-goal').then((res) => res.json()),
      fetch('/api/progress/skill-tree').then((res) => res.json()),
      fetch('/api/progress').then((res) => res.json()),
    ])
      .then(([goalJson, monthlyJson, treeJson, progressJson]) => {
        if (goalJson.success) {
          setGoal(goalJson.data)
          setTargetInput(String(goalJson.data.target || ''))
        }
        if (monthlyJson.success) {
          setMonthlyGoal(monthlyJson.data)
          setMonthlyTargetInput(String(monthlyJson.data.target || ''))
        }
        if (treeJson.success) setTree(treeJson.data.tree)
        if (progressJson.success) setProgress(progressJson.data)
      })
      .catch(() => toast.error('Could not load goals'))
      .finally(() => setLoading(false))
  }, [])

  async function persistGoal(target: number) {
    if (!Number.isFinite(target) || target < 0) {
      toast.error('Enter a valid number of problems')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/progress/goal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not save goal')
      setGoal(json.data)
      setTargetInput(String(json.data.target || ''))
      toast.success('Goal saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  async function persistMonthlyGoal(target: number) {
    if (!Number.isFinite(target) || target < 0) {
      toast.error('Enter a valid number of problems')
      return
    }
    setSavingMonthly(true)
    try {
      const res = await fetch('/api/progress/monthly-goal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not save goal')
      setMonthlyGoal(json.data)
      setMonthlyTargetInput(String(json.data.target || ''))
      toast.success('Monthly goal saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSavingMonthly(false)
    }
  }

  const pct = goal && goal.target > 0 ? Math.min(100, Math.round((goal.completed / goal.target) * 100)) : 0
  const monthlyPct = monthlyGoal && monthlyGoal.target > 0 ? Math.min(100, Math.round((monthlyGoal.completed / monthlyGoal.target) * 100)) : 0
  const masteredCount = tree.filter((n) => n.mastered).length
  const treePct = tree.length > 0 ? Math.round((masteredCount / tree.length) * 100) : 0
  const nextToUnlock = tree.find((n) => !n.unlocked && !n.mastered)

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/goals.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Goals &amp; Skill Tree</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">
            Set a weekly target and unlock topics as you master the ones before them.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left column - goal setup + skill tree */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                  <Target className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-gray-900">This week&apos;s goal</h2>
              </div>

              {goal && goal.target > 0 ? (
                <>
                  <p className="text-sm text-gray-500 mb-2">
                    <span className="font-bold text-gray-900 text-lg">{goal.completed}</span> / {goal.target} problems
                    {goal.achieved && <span className="ml-2 text-emerald-600 font-semibold">🎉 Goal reached!</span>}
                  </p>
                  <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${goal.achieved ? 'bg-emerald-500' : 'gradient-primary'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1.5">{pct}% complete</p>
                </>
              ) : (
                <p className="text-sm text-gray-400 mb-2">No goal set yet — pick a target below.</p>
              )}

              <label className="block text-xs font-semibold text-gray-500 mt-5 mb-2">Quick pick</label>
              <div className="flex flex-wrap gap-2">
                {GOAL_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => persistGoal(p)}
                    disabled={saving}
                    className={`px-4 py-2 rounded-xl border text-sm font-semibold transition-all disabled:opacity-50 ${
                      goal?.target === p ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {p} problems
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  persistGoal(Number.parseInt(targetInput, 10))
                }}
                className="flex items-center gap-2 mt-3"
              >
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  placeholder="Custom target"
                  disabled={saving}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save
                </button>
              </form>
            </div>

            <div className="card p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Target className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-gray-900">This month&apos;s goal</h2>
              </div>

              {monthlyGoal && monthlyGoal.target > 0 ? (
                <>
                  <p className="text-sm text-gray-500 mb-2">
                    <span className="font-bold text-gray-900 text-lg">{monthlyGoal.completed}</span> / {monthlyGoal.target} problems
                    {monthlyGoal.achieved && <span className="ml-2 text-emerald-600 font-semibold">🎉 Goal reached!</span>}
                  </p>
                  <div className="h-3 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${monthlyGoal.achieved ? 'bg-emerald-500' : 'gradient-primary'}`}
                      style={{ width: `${monthlyPct}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-1.5">{monthlyPct}% complete</p>
                </>
              ) : (
                <p className="text-sm text-gray-400 mb-2">No monthly goal set yet — pick a target below.</p>
              )}

              <label className="block text-xs font-semibold text-gray-500 mt-5 mb-2">Quick pick</label>
              <div className="flex flex-wrap gap-2">
                {MONTHLY_GOAL_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => persistMonthlyGoal(p)}
                    disabled={savingMonthly}
                    className={`px-4 py-2 rounded-xl border text-sm font-semibold transition-all disabled:opacity-50 ${
                      monthlyGoal?.target === p ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {p} problems
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  persistMonthlyGoal(Number.parseInt(monthlyTargetInput, 10))
                }}
                className="flex items-center gap-2 mt-3"
              >
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={monthlyTargetInput}
                  onChange={(e) => setMonthlyTargetInput(e.target.value)}
                  placeholder="Custom target"
                  disabled={savingMonthly}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={savingMonthly}
                  className="px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-2"
                >
                  {savingMonthly && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save
                </button>
              </form>
            </div>

            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-gray-700">Skill tree</h2>
                <span className="text-xs text-gray-400">{masteredCount} of {tree.length} mastered</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {tree.map((node) => {
                  const iconFile = TOPIC_ICONS[node.key]
                  const locked = !node.unlocked && !node.mastered
                  const accPct = Math.round((node.accuracy ?? 0) * 100)
                  return (
                    <div key={node.key} className={`card p-5 ${locked ? 'opacity-60' : ''}`}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="relative w-11 h-11 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                          <img
                            src={`/math-arena/icons/${iconFile}`}
                            alt=""
                            className={`w-11 h-11 drop-shadow ${locked ? 'grayscale' : ''}`}
                          />
                          <span
                            className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-white ${
                              node.mastered ? 'bg-emerald-500' : locked ? 'bg-gray-400' : 'bg-indigo-500'
                            }`}
                          >
                            {node.mastered ? <CheckCircle2 className="w-3 h-3" /> : locked ? <Lock className="w-2.5 h-2.5" /> : <Target className="w-2.5 h-2.5" />}
                          </span>
                        </div>
                        {node.mastered && (
                          <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Mastered</span>
                        )}
                        {node.unlocked && !node.mastered && (
                          <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">In progress</span>
                        )}
                      </div>

                      <h3 className="font-bold text-gray-900">{node.label}</h3>

                      {node.unlocked || node.mastered ? (
                        <>
                          <p className="text-xs text-gray-500 mt-1 mb-2">
                            {node.total > 0
                              ? `${accPct}% accuracy over ${node.total} attempt${node.total === 1 ? '' : 's'}`
                              : 'Not attempted yet'}
                          </p>
                          {node.total > 0 && (
                            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${node.mastered ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                                style={{ width: `${accPct}%` }}
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-xs text-gray-400 mt-1">
                          Master {node.prerequisites.map((p) => labelByKey.get(p) || p).join(', ')} to unlock
                        </p>
                      )}

                      {node.unlocked && !node.mastered && (
                        <Link
                          href="/student/math-arena/practice"
                          className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-600"
                        >
                          Practice this topic <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right column - stats, tree progress, next unlock, tips */}
          <div className="space-y-6">
            {progress && (
              <div className="card p-5 bg-gradient-to-br from-indigo-50 to-blue-50 border-2 border-indigo-200">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-5 h-5 text-indigo-600" />
                  <h3 className="font-bold text-gray-900">Quick Stats</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white p-3 rounded-lg text-center">
                    <p className="text-xl font-extrabold text-gray-900">{progress.points}</p>
                    <p className="text-xs text-gray-500">Points</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg text-center">
                    <p className="text-xl font-extrabold text-orange-600 flex items-center justify-center gap-1">
                      <Flame className="w-4 h-4" /> {progress.streak.current}
                    </p>
                    <p className="text-xs text-gray-500">Day streak</p>
                  </div>
                  <div className="bg-white p-3 rounded-lg text-center col-span-2">
                    <p className="text-xl font-extrabold text-emerald-600">
                      {progress.accuracy === null ? '—' : `${Math.round(progress.accuracy * 100)}%`}
                    </p>
                    <p className="text-xs text-gray-500">Overall accuracy</p>
                  </div>
                </div>
                <Link href="/student/math-arena/progress" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
                  View full progress <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}

            <div className="card p-5 bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-200">
              <div className="flex items-center gap-2 mb-3">
                <Trophy className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-gray-900">Tree Progress</h3>
              </div>
              <p className="text-sm text-gray-600 mb-2">
                <span className="font-bold text-gray-900">{masteredCount}</span> of {tree.length} topics mastered
              </p>
              <div className="h-2.5 rounded-full bg-white overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${treePct}%` }} />
              </div>
              <p className="text-xs text-gray-500 mt-1.5">{treePct}% through the tree</p>
            </div>

            {nextToUnlock && (
              <div className="card p-5 bg-gradient-to-br from-amber-50 to-orange-50 border-2 border-amber-300">
                <div className="flex items-center gap-2 mb-3">
                  <Lock className="w-5 h-5 text-amber-600" />
                  <h3 className="font-bold text-gray-900">Next to Unlock</h3>
                </div>
                <p className="font-bold text-gray-900">{nextToUnlock.label}</p>
                <p className="text-sm text-gray-600 mt-1">
                  Master {nextToUnlock.prerequisites.map((p) => labelByKey.get(p) || p).join(', ')} first
                </p>
              </div>
            )}

            <div className="card p-5 bg-gradient-to-br from-purple-50 to-pink-50 border-2 border-purple-300">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h3 className="font-bold text-gray-900">Pro Tips</h3>
              </div>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex gap-2">
                  <span>🎯</span>
                  <span>Set a realistic weekly goal and check back daily</span>
                </li>
                <li className="flex gap-2">
                  <span>🔓</span>
                  <span>Mastering a topic needs 3+ attempts at 70%+ accuracy</span>
                </li>
                <li className="flex gap-2">
                  <span>🔥</span>
                  <span>Practice daily to keep your streak alive</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
