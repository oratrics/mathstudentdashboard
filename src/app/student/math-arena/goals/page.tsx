'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Loader2, Target, Lock, CheckCircle2, ArrowRight } from 'lucide-react'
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

export default function GoalsPage() {
  const [goal, setGoal] = useState<Goal | null>(null)
  const [tree, setTree] = useState<SkillNode[]>([])
  const [loading, setLoading] = useState(true)
  const [targetInput, setTargetInput] = useState('')
  const [saving, setSaving] = useState(false)

  const labelByKey = new Map(tree.map((n) => [n.key, n.label]))

  useEffect(() => {
    Promise.all([
      fetch('/api/progress/goal').then((res) => res.json()),
      fetch('/api/progress/skill-tree').then((res) => res.json()),
    ])
      .then(([goalJson, treeJson]) => {
        if (goalJson.success) {
          setGoal(goalJson.data)
          setTargetInput(String(goalJson.data.target || ''))
        }
        if (treeJson.success) setTree(treeJson.data.tree)
      })
      .catch(() => toast.error('Could not load goals'))
      .finally(() => setLoading(false))
  }, [])

  async function saveGoal(e: React.FormEvent) {
    e.preventDefault()
    const target = Number.parseInt(targetInput, 10)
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
      toast.success('Goal saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  const pct = goal && goal.target > 0 ? Math.min(100, Math.round((goal.completed / goal.target) * 100)) : 0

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
        <>
          <div className="card p-5 max-w-md mb-8">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                <Target className="w-4 h-4" />
              </div>
              <h2 className="font-bold text-gray-900">This week's goal</h2>
            </div>

            {goal && goal.target > 0 ? (
              <>
                <p className="text-sm text-gray-500 mb-2">
                  <span className="font-bold text-gray-900">{goal.completed}</span> / {goal.target} problems
                  {goal.achieved && <span className="ml-2 text-emerald-600 font-semibold">Goal reached!</span>}
                </p>
                <div className="h-2.5 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${goal.achieved ? 'bg-emerald-500' : 'gradient-primary'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </>
            ) : (
              <p className="text-sm text-gray-400 mb-2">No goal set yet — pick a target below.</p>
            )}

            <form onSubmit={saveGoal} className="flex items-center gap-2 mt-4">
              <input
                type="number"
                min={0}
                max={1000}
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="e.g. 20"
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

          <h2 className="text-sm font-bold text-gray-700 mb-3">Skill tree</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tree.map((node) => (
              <div key={node.key} className={`card p-5 ${node.unlocked || node.mastered ? '' : 'opacity-50'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      node.mastered ? 'bg-emerald-50 text-emerald-600' : node.unlocked ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {node.mastered ? <CheckCircle2 className="w-4 h-4" /> : node.unlocked ? <Target className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  {node.mastered && <span className="text-xs font-semibold text-emerald-600">Mastered</span>}
                </div>

                <h3 className="font-bold text-gray-900">{node.label}</h3>

                {node.unlocked || node.mastered ? (
                  <p className="text-xs text-gray-500 mt-1">
                    {node.total > 0
                      ? `${Math.round((node.accuracy ?? 0) * 100)}% accuracy over ${node.total} attempt${node.total === 1 ? '' : 's'}`
                      : 'Not attempted yet'}
                  </p>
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
            ))}
          </div>
        </>
      )}
    </div>
  )
}
