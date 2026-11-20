'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import Link from 'next/link'
import {
  Loader2, CheckCircle2, NotebookPen, Search, Trophy, ArrowRight, RotateCcw, X, Layers,
  Hash, PieChart, Sigma, Shapes, Ruler, BarChart3, Dices, BookOpen, type LucideIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import RoughPad from '@/components/math-arena/RoughPad'

interface Mistake {
  source: 'practice' | 'pyq' | 'mocktest' | 'duel'
  retryable: boolean
  attemptId?: string
  questionId: string
  topic: string
  instruction: string
  type: 'mcq' | 'short_answer'
  options: string[]
  yourPreviousAnswer: string
  mastered: boolean
  attemptedAt: string
  /** Only present for non-retryable sources (mocktest/duel) — see worksheet.mistakes.controller.js. */
  correctAnswer?: string
  explanation?: string
}

const SOURCE_LABEL: Record<Mistake['source'], string> = {
  practice: 'Practice',
  pyq: 'PYQ',
  mocktest: 'Mock Test',
  duel: 'Duel',
}

interface Category {
  key: string
  match: RegExp
  accent: string
  icon: LucideIcon
  artwork: string
}

/** Same 7 subject families as Practice / Question Bank — same icon files, no new art needed. */
const CATEGORIES: Category[] = [
  { key: 'numbers', match: /number|operation|addition|subtraction|multiplic|division/i, accent: '#238747', icon: Hash, artwork: '/math-arena/icons/practice-numbers.png' },
  { key: 'fractions', match: /fraction|decimal|rational/i, accent: '#7C3AED', icon: PieChart, artwork: '/math-arena/icons/practice-fractions.png' },
  { key: 'algebra', match: /algebra|pattern|ratio|proportion|expression|equation|polynomial|factor|exponent|function/i, accent: '#EA580C', icon: Sigma, artwork: '/math-arena/icons/practice-algebra.png' },
  { key: 'geometry', match: /geometry|triangle|polygon|angle|ordinate|circle/i, accent: '#0F766E', icon: Shapes, artwork: '/math-arena/icons/practice-geometry.png' },
  { key: 'measurement', match: /measurement/i, accent: '#2563EB', icon: Ruler, artwork: '/math-arena/icons/practice-measurement.png' },
  { key: 'data', match: /data|statistic|graph/i, accent: '#D97706', icon: BarChart3, artwork: '/math-arena/icons/practice-data.png' },
  { key: 'probability', match: /probability|chance/i, accent: '#DC2626', icon: Dices, artwork: '/math-arena/icons/practice-probability.png' },
]
const DEFAULT_CATEGORY: Category = { key: 'general', match: /.*/, accent: '#6D4FD6', icon: BookOpen, artwork: '/math-arena/icons/mistake-notebook.png' }

function categoryFor(topic: string): Category {
  return CATEGORIES.find((c) => c.match.test(topic)) ?? DEFAULT_CATEGORY
}

type SortOrder = 'newest' | 'oldest'

export default function MistakeNotebookPage() {
  const [mistakes, setMistakes] = useState<Mistake[]>([])
  const [loading, setLoading] = useState(true)
  const [showMastered, setShowMastered] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryKey, setCategoryKey] = useState<string | null>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<Record<string, { isCorrect: boolean; correctAnswer: string; explanation: string }>>({})
  const [addingCardKey, setAddingCardKey] = useState<string | null>(null)
  const [addedCardKeys, setAddedCardKeys] = useState<Set<string>>(new Set())

  const keyFor = (m: Mistake) => `${m.source}:${m.attemptId ?? ''}:${m.questionId}`

  // Always pull the full set (incl. mastered) once — "Show mastered" and every
  // other filter below are then just client-side slices of the same data, so
  // toggling them never refetches or flashes a loading state.
  const load = useCallback(() => {
    setLoading(true)
    fetch('/api/mistakes?includeMastered=true')
      .then((r) => r.json())
      .then((json) => { if (json.success) setMistakes(json.data.mistakes) })
      .catch(() => toast.error('Could not load mistakes'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function handleRetry(m: Mistake) {
    if (!answer.trim()) return
    setSubmitting(true)
    try {
      const res = await fetch('/api/mistakes/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: m.source,
          attemptId: m.attemptId,
          questionId: m.questionId,
          answer,
        }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not submit')

      const key = keyFor(m)
      setFeedback((prev) => ({ ...prev, [key]: json.data }))
      setMistakes((prev) => prev.map((x) => (keyFor(x) === key ? { ...x, mastered: json.data.mastered } : x)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSubmitting(false)
    }
  }

  /** For practice/pyq (retryable) mistakes, the correct answer only exists client-side after a retry reveals it. */
  async function addToFlashcard(m: Mistake, key: string, correctAnswer: string, explanation?: string) {
    setAddingCardKey(key)
    try {
      const back = explanation ? `${correctAnswer} — ${explanation}` : correctAnswer
      const res = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ front: m.instruction, back, topic: m.topic }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not add to flashcards')
      setAddedCardKeys((prev) => new Set(prev).add(key))
      toast.success('Added to Flashcards')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setAddingCardKey(null)
    }
  }

  const total = mistakes.length
  const masteredCount = mistakes.filter((m) => m.mastered).length
  const toReview = total - masteredCount
  const masteryPct = total > 0 ? Math.round((masteredCount / total) * 100) : 0

  const searched = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return mistakes
    return mistakes.filter((m) => m.instruction.toLowerCase().includes(q) || m.topic.toLowerCase().includes(q))
  }, [mistakes, search])

  const afterMasteredFilter = useMemo(
    () => searched.filter((m) => showMastered || !m.mastered),
    [searched, showMastered],
  )

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const m of afterMasteredFilter) {
      const key = categoryFor(m.topic).key
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return counts
  }, [afterMasteredFilter])

  const availableCategories = CATEGORIES.filter((c) => (categoryCounts.get(c.key) ?? 0) > 0)

  const visible = useMemo(() => {
    const filtered = categoryKey ? afterMasteredFilter.filter((m) => categoryFor(m.topic).key === categoryKey) : afterMasteredFilter
    const sorted = [...filtered].sort((a, b) => {
      const diff = new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime()
      return sortOrder === 'newest' ? diff : -diff
    })
    return sorted
  }, [afterMasteredFilter, categoryKey, sortOrder])

  const filtersActive = search.trim() !== '' || categoryKey !== null

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-[200px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
          <img src="/math-arena/icons/mistake-notebook.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
          <div>
            <p className="text-sm font-semibold text-white/70">Math Arena</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Mistake Notebook</h1>
            <p className="mt-1 text-sm text-white/80 max-w-xl">Every wrong answer from Practice, PYQ, Mock Test, and Duel — retry until it sticks.</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading mistakes...
        </div>
      ) : total === 0 ? (
        <div className="card p-14 text-center">
          <NotebookPen className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-600 text-lg">No mistakes to review</h3>
          <p className="text-gray-400 text-sm mt-1">Nice! Anything you get wrong in Practice, the Question Bank, Mock Test, or Duel will show up here.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            <div className="card p-4 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src="/math-arena/icons/mistake-stat-total.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
              <div className="min-w-0">
                <p className="text-xl font-extrabold text-gray-900 leading-tight">{total}</p>
                <p className="text-xs text-gray-400">Total mistakes</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src="/math-arena/icons/mistake-stat-mastered.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
              <div className="min-w-0">
                <p className="text-xl font-extrabold text-gray-900 leading-tight">{masteredCount}</p>
                <p className="text-xs text-gray-400">Mastered</p>
              </div>
            </div>
            <div className="card p-4 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src="/math-arena/icons/mistake-stat-review.png" alt="" className="w-10 h-10 flex-shrink-0 drop-shadow" />
              <div className="min-w-0">
                <p className="text-xl font-extrabold text-gray-900 leading-tight">{toReview}</p>
                <p className="text-xs text-gray-400">To review</p>
              </div>
            </div>
            <div className="card p-4">
              <p className="text-xs text-gray-400 mb-1.5">Mastery rate</p>
              <div className="flex items-center gap-2">
                <div className="h-2 flex-1 rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${masteryPct}%` }} />
                </div>
                <span className="text-xs font-bold text-gray-600 flex-shrink-0">{masteryPct}%</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-gray-300 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search your mistakes..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-600 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 cursor-pointer">
              <input type="checkbox" checked={showMastered} onChange={(e) => setShowMastered(e.target.checked)} />
              Show mastered
            </label>
          </div>

          {availableCategories.length > 1 && (
            <div className="flex items-center gap-2 mb-5 overflow-x-auto pb-1">
              <button
                onClick={() => setCategoryKey(null)}
                className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors ${
                  categoryKey === null ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                All ({afterMasteredFilter.length})
              </button>
              {availableCategories.map((c) => {
                const Icon = c.icon
                const active = categoryKey === c.key
                return (
                  <button
                    key={c.key}
                    onClick={() => setCategoryKey(active ? null : c.key)}
                    className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold border transition-colors"
                    style={{
                      borderColor: active ? c.accent : '#e5e7eb',
                      backgroundColor: active ? `${c.accent}1A` : undefined,
                      color: active ? c.accent : '#4b5563',
                    }}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {c.key} ({categoryCounts.get(c.key)})
                  </button>
                )
              })}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_520px] gap-6 items-start">
            {visible.length === 0 ? (
              <div className="card p-14 text-center">
                {toReview === 0 && !filtersActive ? (
                  <>
                    <Trophy className="w-14 h-14 text-emerald-200 mx-auto mb-4" />
                    <h3 className="font-bold text-gray-600 text-lg">Everything here is mastered!</h3>
                    <p className="text-gray-400 text-sm mt-1">Flip &quot;Show mastered&quot; on to look back at what you fixed.</p>
                  </>
                ) : (
                  <>
                    <Search className="w-14 h-14 text-gray-200 mx-auto mb-4" />
                    <h3 className="font-bold text-gray-600 text-lg">No mistakes match your filters</h3>
                    <button
                      onClick={() => { setSearch(''); setCategoryKey(null) }}
                      className="mt-3 text-sm font-semibold text-indigo-600"
                    >
                      Clear filters
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3 max-w-3xl">
                {visible.map((m) => {
                  const key = keyFor(m)
                  const isOpen = openKey === key
                  const result = feedback[key]
                  const cat = categoryFor(m.topic)
                  const Icon = cat.icon
                  return (
                    <div key={key} className={`card p-5 ${m.mastered ? 'opacity-70' : ''}`}>
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="flex items-center gap-1 text-xs font-bold uppercase px-2 py-0.5 rounded-full"
                              style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
                            >
                              <Icon className="w-3 h-3 flex-shrink-0" />
                              {m.topic}
                            </span>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full flex-shrink-0 bg-gray-100 text-gray-500">
                              {SOURCE_LABEL[m.source]}
                            </span>
                          </div>

                          <p className="text-base font-semibold text-gray-900 mt-2">{m.instruction}</p>
                          <p className="text-sm text-gray-400 mt-0.5">
                            Your answer was: <span className="font-medium">{m.yourPreviousAnswer || '—'}</span>
                          </p>
                        </div>

                        <div className="flex-shrink-0 sm:pl-2">
                          {m.mastered ? (
                            <span className="flex items-center justify-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-full whitespace-nowrap">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Mastered
                            </span>
                          ) : !m.retryable ? null : !result ? (
                            <button
                              onClick={() => { setOpenKey(isOpen ? null : key); setAnswer('') }}
                              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors ${
                                isOpen
                                  ? 'border-gray-200 text-gray-600 hover:bg-gray-50'
                                  : 'border-indigo-200 text-indigo-600 hover:bg-indigo-50'
                              }`}
                            >
                              {isOpen ? (
                                <>
                                  <X className="w-4 h-4" /> Cancel
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="w-4 h-4" /> Retry
                                </>
                              )}
                            </button>
                          ) : null}
                        </div>
                      </div>

                      {!m.retryable && (
                        <div className="mt-3 p-3 rounded-lg text-sm bg-gray-50 text-gray-700">
                          Correct answer: <span className="font-semibold">{m.correctAnswer}</span>
                          {m.explanation && <p className="text-gray-500 mt-1">{m.explanation}</p>}
                        </div>
                      )}

                      {isOpen && !result && (
                        <div className="mt-3 flex items-center gap-2">
                          {m.type === 'mcq' ? (
                            <div className="grid grid-cols-2 gap-2 flex-1">
                              {m.options.map((opt) => (
                                <button
                                  key={opt}
                                  onClick={() => setAnswer(opt)}
                                  className={`px-3 py-2 rounded-lg border text-sm text-left ${
                                    answer === opt ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-semibold' : 'border-gray-200'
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
                              className="flex-1 px-3 py-2 rounded-lg border border-gray-200 text-sm"
                            />
                          )}
                          <button
                            onClick={() => handleRetry(m)}
                            disabled={submitting || !answer.trim()}
                            className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-semibold disabled:opacity-50"
                          >
                            Submit
                          </button>
                        </div>
                      )}

                      {result && (
                        <div className={`mt-3 p-3 rounded-lg text-sm ${result.isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                          {result.isCorrect ? 'Mastered! Nicely done.' : `Correct answer: ${result.correctAnswer}`}
                          {result.explanation && <p className="text-gray-500 mt-1">{result.explanation}</p>}
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-4">
                        {!result && (
                          <Link
                            href="/student/math-arena/practice"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-indigo-600"
                          >
                            Practice this topic more <ArrowRight className="w-3 h-3" />
                          </Link>
                        )}
                        {(() => {
                          const knownCorrectAnswer = m.retryable ? result?.correctAnswer : m.correctAnswer
                          const knownExplanation = m.retryable ? result?.explanation : m.explanation
                          if (!knownCorrectAnswer) return null
                          if (addedCardKeys.has(key)) {
                            return (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                                <CheckCircle2 className="w-3 h-3" /> Added to Flashcards
                              </span>
                            )
                          }
                          return (
                            <button
                              onClick={() => addToFlashcard(m, key, knownCorrectAnswer, knownExplanation)}
                              disabled={addingCardKey === key}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-indigo-600 disabled:opacity-50"
                            >
                              {addingCardKey === key ? <Loader2 className="w-3 h-3 animate-spin" /> : <Layers className="w-3 h-3" />}
                              Add to Flashcards
                            </button>
                          )
                        })()}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            <div className="hidden lg:block self-stretch">
              <RoughPad />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
