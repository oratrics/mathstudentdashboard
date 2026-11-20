'use client'

import { useState, useEffect } from 'react'
import { Loader2, TrendingUp } from 'lucide-react'

interface WeekBucket {
  weekStart: string
  total: number
  correct: number
  accuracy: number | null
}

function formatWeek(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

export default function AccuracyTrendChart() {
  const [history, setHistory] = useState<WeekBucket[] | null>(null)

  useEffect(() => {
    fetch('/api/progress/history')
      .then((r) => r.json())
      .then((json) => { if (json.success) setHistory(json.data.history) })
      .catch(() => setHistory([]))
  }, [])

  const hasAnyActivity = history?.some((w) => w.total > 0)

  return (
    <div className="mb-8">
      <h2 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-1.5">
        <TrendingUp className="w-4 h-4" /> Accuracy over time (last 8 weeks)
      </h2>
      <div className="card p-5">
        {!history ? (
          <div className="flex items-center gap-2 text-gray-400 text-sm py-6 justify-center">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading...
          </div>
        ) : !hasAnyActivity ? (
          <p className="text-sm text-gray-400 py-6 text-center">No graded activity in the last 8 weeks yet — come back after a few Practice, PYQ, or Mock Test attempts.</p>
        ) : (
          <div className="flex items-end justify-between gap-2 h-36">
            {history.map((w) => {
              const pct = w.accuracy === null ? null : Math.round(w.accuracy * 100)
              return (
                <div key={w.weekStart} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  {pct !== null && <span className="text-[10px] font-bold text-gray-500">{pct}%</span>}
                  <div
                    className={`w-full rounded-t-md ${pct === null ? 'bg-gray-100' : pct >= 70 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-400' : 'bg-rose-400'}`}
                    style={{ height: pct === null ? '4px' : `${Math.max(4, pct)}%` }}
                    title={w.total > 0 ? `${w.correct}/${w.total} correct` : 'No activity'}
                  />
                  <span className="text-[9px] text-gray-400">{formatWeek(w.weekStart)}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
