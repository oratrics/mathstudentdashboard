'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  Loader2, Layers, Bookmark, BookmarkCheck, Plus, Sparkles, Trash2, X, Search,
  CheckCircle2, XCircle, PenLine, Bot, MessageCircleQuestion, FolderOpen, Library,
  ChevronRight, Hash, PieChart, Sigma, Shapes, Ruler, BarChart3, Dices, BookOpen, type LucideIcon,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { GRADE_SYLLABUS } from '@/lib/mathArenaSyllabus'

interface Flashcard {
  _id: string
  topic: string
  grade?: string
  module?: string
  front: string
  back: string
  saved: boolean
  known: boolean
  source: 'doubt' | 'manual' | 'ai' | 'library'
  createdAt: string
}

interface Stats {
  total: number
  known: number
  saved: number
}

interface Category {
  key: string
  match: RegExp
  accent: string
  icon: LucideIcon
}

/** Same subject families as Question Bank/Practice — keeps the topic icon + accent consistent across Math Arena. */
const CATEGORIES: Category[] = [
  { key: 'numbers', match: /number|operation|addition|subtraction|multiplic|division/i, accent: '#238747', icon: Hash },
  { key: 'fractions', match: /fraction|decimal|rational/i, accent: '#7C3AED', icon: PieChart },
  { key: 'algebra', match: /algebra|pattern|ratio|proportion|expression|equation|polynomial|factor|exponent|function/i, accent: '#EA580C', icon: Sigma },
  { key: 'geometry', match: /geometry|triangle|polygon|angle|ordinate|circle/i, accent: '#0F766E', icon: Shapes },
  { key: 'measurement', match: /measurement/i, accent: '#2563EB', icon: Ruler },
  { key: 'data', match: /data|statistic|graph/i, accent: '#D97706', icon: BarChart3 },
  { key: 'probability', match: /probability|chance/i, accent: '#DC2626', icon: Dices },
]
const DEFAULT_CATEGORY: Category = { key: 'general', match: /.*/, accent: '#0F766E', icon: BookOpen }

function categoryFor(topic: string): Category {
  return CATEGORIES.find((c) => c.match.test(topic)) ?? DEFAULT_CATEGORY
}

const SOURCE_BADGE: Record<Flashcard['source'], { label: string; icon: typeof Bot; className: string }> = {
  doubt: { label: 'From Doubt Solver', icon: MessageCircleQuestion, className: 'bg-indigo-50 text-indigo-600' },
  manual: { label: 'Your card', icon: PenLine, className: 'bg-gray-100 text-gray-600' },
  ai: { label: 'AI generated', icon: Bot, className: 'bg-amber-50 text-amber-700' },
  library: { label: 'From syllabus', icon: Library, className: 'bg-teal-50 text-teal-700' },
}

export default function FlashcardsPage() {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, known: 0, saved: 0 })
  const [topics, setTopics] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [flipped, setFlipped] = useState<Record<string, boolean>>({})

  const [topicFilter, setTopicFilter] = useState('')
  const [search, setSearch] = useState('')

  const [showAddModal, setShowAddModal] = useState(false)
  const [addFront, setAddFront] = useState('')
  const [addBack, setAddBack] = useState('')
  const [addTopic, setAddTopic] = useState('')
  const [adding, setAdding] = useState(false)

  const [showAiModal, setShowAiModal] = useState(false)
  const [aiTopic, setAiTopic] = useState('')
  const [generating, setGenerating] = useState(false)
  const [lastGenerated, setLastGenerated] = useState<{ front: string; back: string } | null>(null)

  const [browseGrade, setBrowseGrade] = useState(GRADE_SYLLABUS[0].grade)
  const [browseTopic, setBrowseTopic] = useState<string | null>(null)
  const [browseModule, setBrowseModule] = useState<string | null>(null)
  const [libraryCards, setLibraryCards] = useState<Flashcard[]>([])
  const [libraryLoading, setLibraryLoading] = useState(false)
  const [libraryFlipped, setLibraryFlipped] = useState<Record<string, boolean>>({})
  const [addingToDeck, setAddingToDeck] = useState<Record<string, boolean>>({})

  // Spaced-repetition "due for review" queue — separate from the random
  // deck draw above, driven by each card's SM-2 schedule on the backend.
  const [dueCards, setDueCards] = useState<Flashcard[]>([])
  const [dueCount, setDueCount] = useState(0)
  const [dueIndex, setDueIndex] = useState(0)
  const [dueFlipped, setDueFlipped] = useState(false)
  const [showDueQueue, setShowDueQueue] = useState(false)

  const browseGradeEntry = GRADE_SYLLABUS.find((g) => g.grade === browseGrade) ?? GRADE_SYLLABUS[0]
  const browseTopicEntry = browseGradeEntry.topics.find((t) => t.name === browseTopic) ?? null

  function pickBrowseGrade(grade: string) {
    setBrowseGrade(grade)
    setBrowseTopic(null)
    setBrowseModule(null)
    setLibraryCards([])
  }

  function pickBrowseModule(moduleName: string) {
    setBrowseModule(moduleName)
    loadLibrary(browseGrade, moduleName)
  }

  async function loadLibrary(grade: string, moduleName: string) {
    setLibraryLoading(true)
    setLibraryCards([])
    try {
      const params = new URLSearchParams({ grade, module: moduleName })
      const res = await fetch(`/api/flashcards/library?${params.toString()}`)
      const json = await res.json()
      if (json.success) setLibraryCards(json.data.flashcards)
    } catch {
      toast.error('Could not load that module')
    } finally {
      setLibraryLoading(false)
    }
  }

  async function addToDeck(card: Flashcard) {
    setAddingToDeck((prev) => ({ ...prev, [card._id]: true }))
    try {
      const res = await fetch(`/api/flashcards/library/${card._id}/add`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not add to your deck')
      toast.success('Added to your deck')
      setStats((prev) => ({ ...prev, total: prev.total + 1 }))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setAddingToDeck((prev) => ({ ...prev, [card._id]: false }))
    }
  }

  async function load() {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (topicFilter) params.set('topic', topicFilter)
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`/api/flashcards?${params.toString()}`)
      const json = await res.json()
      if (json.success) {
        setFlashcards(json.data.flashcards)
        setStats(json.data.stats)
        setTopics(json.data.topics)
      }
    } catch {
      toast.error('Could not load flashcards')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const t = setTimeout(load, search ? 300 : 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicFilter, search])

  function loadDue() {
    fetch('/api/flashcards/due')
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) return
        setDueCards(json.data.flashcards)
        setDueCount(json.data.dueCount)
      })
      .catch(() => {})
  }

  useEffect(() => { loadDue() }, [])

  function startDueReview() {
    setDueIndex(0)
    setDueFlipped(false)
    setShowDueQueue(true)
  }

  async function reviewDueCard(known: boolean) {
    const card = dueCards[dueIndex]
    if (!card) return
    setFlashcards((prev) => prev.map((c) => (c._id === card._id ? { ...c, known } : c)))
    try {
      const res = await fetch(`/api/flashcards/${card._id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ known }),
      })
      if (!res.ok) throw new Error()
    } catch {
      toast.error('Could not save your review')
    }
    if (dueIndex + 1 >= dueCards.length) {
      setShowDueQueue(false)
      loadDue()
      load()
    } else {
      setDueIndex((i) => i + 1)
      setDueFlipped(false)
    }
  }

  async function toggleSave(card: Flashcard) {
    const nextSaved = !card.saved
    setFlashcards((prev) => prev.map((c) => (c._id === card._id ? { ...c, saved: nextSaved } : c)))
    const res = await fetch(`/api/flashcards/${card._id}/save`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ saved: nextSaved }),
    })
    if (!res.ok) {
      setFlashcards((prev) => prev.map((c) => (c._id === card._id ? { ...c, saved: card.saved } : c)))
      toast.error('Could not save flashcard')
    } else {
      setStats((prev) => ({ ...prev, saved: prev.saved + (nextSaved ? 1 : -1) }))
    }
  }

  async function reviewCard(card: Flashcard, known: boolean) {
    setFlashcards((prev) => prev.map((c) => (c._id === card._id ? { ...c, known } : c)))
    if (card.known !== known) {
      setStats((prev) => ({ ...prev, known: prev.known + (known ? 1 : -1) }))
    }
    const res = await fetch(`/api/flashcards/${card._id}/review`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ known }),
    })
    if (!res.ok) toast.error('Could not save your review')
    else loadDue()
  }

  async function deleteCard(card: Flashcard) {
    setFlashcards((prev) => prev.filter((c) => c._id !== card._id))
    const res = await fetch(`/api/flashcards/${card._id}`, { method: 'DELETE' })
    if (!res.ok) {
      toast.error('Could not delete flashcard')
      load()
    } else {
      setStats((prev) => ({ ...prev, total: prev.total - 1, saved: prev.saved - (card.saved ? 1 : 0), known: prev.known - (card.known ? 1 : 0) }))
      toast.success('Flashcard deleted')
    }
  }

  async function submitAddCard() {
    if (!addFront.trim() || !addBack.trim()) return
    setAdding(true)
    try {
      const res = await fetch('/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ front: addFront, back: addBack, topic: addTopic }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not create flashcard')
      toast.success('Flashcard added')
      setShowAddModal(false)
      setAddFront('')
      setAddBack('')
      setAddTopic('')
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setAdding(false)
    }
  }

  async function submitAiGenerate() {
    if (!aiTopic.trim()) return
    setGenerating(true)
    setLastGenerated(null)
    try {
      const res = await fetch('/api/flashcards/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not generate flashcard')
      toast.success('Flashcard generated')
      setLastGenerated({ front: json.data.flashcard.front, back: json.data.flashcard.back })
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setGenerating(false)
    }
  }

  function closeAiModal() {
    setShowAiModal(false)
    setAiTopic('')
    setLastGenerated(null)
  }

  const statPills = useMemo(
    () => [
      { label: 'Total cards', value: stats.total },
      { label: 'Mastered', value: stats.known },
      { label: 'Saved', value: stats.saved },
    ],
    [stats],
  )

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
          <img src="/math-arena/icons/flashcards.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
          <div className="flex-1 min-w-[200px]">
            <p className="text-sm font-semibold text-white/70">Math Arena</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Flashcards</h1>
            <p className="mt-1 text-sm text-white/80 max-w-xl">
              Auto-saved from solved doubts, or make your own — flip, self-grade, and pin what you want to keep seeing.
            </p>
          </div>
          <div className="flex gap-2">
            {statPills.map((s) => (
              <div key={s.label} className="rounded-2xl bg-white/10 px-4 py-2.5 text-center min-w-[88px]">
                <p className="text-xl font-extrabold leading-none">{s.value}</p>
                <p className="text-[11px] text-white/70 mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your cards..."
            className="w-full pl-9 pr-3 py-2.5 rounded-full border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {topics.length > 0 && (
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="px-3 py-2.5 rounded-full border border-gray-200 text-sm text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="">All topics</option>
            {topics.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        )}

        <div className="flex-1" />

        <button
          onClick={() => setShowAiModal(true)}
          className="inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-700 text-sm font-semibold hover:bg-amber-100 transition-colors"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
          <img src="/math-arena/icons/flashcard-ai.png" alt="" className="w-7 h-7" /> AI generate
        </button>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full bg-[#4F46E5] hover:bg-[#4039c7] text-white text-sm font-semibold transition-colors"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
          <img src="/math-arena/icons/flashcard-add.png" alt="" className="w-7 h-7" /> Add card
        </button>
      </div>

      <div className="mb-6">
        <p className="font-bold text-gray-900 mb-1">Browse by grade</p>
        <p className="text-sm text-gray-500 mb-4">
          Pre-built cards for every grade&apos;s syllabus module — 5 per module. Add any to your own deck.
        </p>

        <div className="flex flex-wrap gap-2 mb-5">
          {GRADE_SYLLABUS.map((g) => (
            <button
              key={g.grade}
              onClick={() => pickBrowseGrade(g.grade)}
              className={`px-4 py-2.5 rounded-full text-base font-semibold border transition-colors ${
                browseGrade === g.grade
                  ? 'border-teal-600 bg-teal-50 text-teal-700'
                  : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.1fr] gap-5 items-start">
          <div className="card overflow-hidden p-0">
            {browseGradeEntry.topics.map((t) => {
              const cat = categoryFor(t.name)
              const Icon = cat.icon
              const active = browseTopic === t.name
              return (
                <button
                  key={t.name}
                  onClick={() => { setBrowseTopic(t.name); setBrowseModule(null); setLibraryCards([]) }}
                  className={`w-full flex items-center gap-3 px-4 py-4 text-left border-b border-gray-50 last:border-b-0 transition-colors ${
                    active ? '' : 'hover:bg-gray-50'
                  }`}
                  style={{
                    borderLeft: `3px solid ${active ? cat.accent : 'transparent'}`,
                    backgroundColor: active ? `${cat.accent}0D` : undefined,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${cat.accent}1A`, color: cat.accent }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-base font-bold text-gray-900">{t.name}</div>
                    <div className="text-sm text-gray-400">{t.modules.length} module{t.modules.length === 1 ? '' : 's'}</div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-300 flex-shrink-0" />
                </button>
              )
            })}
          </div>

          <div className="rounded-2xl bg-teal-50/40 p-6 min-h-[220px]">
            {!browseTopicEntry ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 py-10">
                <Library className="w-10 h-10 mb-2 opacity-60" />
                <p className="text-base">Pick a topic on the left to see its modules.</p>
              </div>
            ) : (
              <>
                <h3 className="text-xl font-extrabold text-gray-900">{browseTopicEntry.name}</h3>
                <p className="text-sm text-gray-500 mt-1 mb-4">{browseGradeEntry.label} · {browseTopicEntry.modules.length} modules — pick one to open</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {browseTopicEntry.modules.map((m) => (
                    <button
                      key={m}
                      onClick={() => pickBrowseModule(m)}
                      className={`text-left px-4 py-3 rounded-xl bg-white border transition-colors text-sm font-semibold flex items-center justify-between gap-2 ${
                        browseModule === m ? 'border-teal-500 text-teal-700' : 'border-gray-200 text-gray-800 hover:border-teal-300 hover:bg-teal-50/50'
                      }`}
                    >
                      {m}
                      <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-5">
          {libraryLoading ? (
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading module...
            </div>
          ) : browseModule && libraryCards.length === 0 ? (
            <div className="flex items-center gap-2 text-gray-400 text-sm">
              <FolderOpen className="w-4 h-4" /> No cards seeded for this module yet.
            </div>
          ) : libraryCards.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4" style={{ perspective: '1200px' }}>
              {libraryCards.map((card) => {
                const isFlipped = Boolean(libraryFlipped[card._id])
                return (
                  <div key={card._id} className="relative min-h-[170px]" style={{ perspective: '1200px' }}>
                    <div
                      className="relative w-full h-full min-h-[170px] transition-transform duration-500"
                      style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'none' }}
                    >
                      <div className="card p-4 absolute inset-0 flex flex-col bg-teal-50/40" style={{ backfaceVisibility: 'hidden' }}>
                        <button
                          onClick={() => setLibraryFlipped((prev) => ({ ...prev, [card._id]: true }))}
                          className="flex-1 text-left"
                        >
                          <p className="font-semibold text-gray-900 text-sm">{card.front}</p>
                        </button>
                        <div className="flex items-center justify-between mt-2">
                          <button
                            onClick={() => addToDeck(card)}
                            disabled={addingToDeck[card._id]}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-50"
                          >
                            {addingToDeck[card._id] ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />} Add to my deck
                          </button>
                          <span className="text-[11px] text-gray-400">Tap to flip</span>
                        </div>
                      </div>
                      <div
                        className="card p-4 absolute inset-0 flex flex-col bg-teal-100/60"
                        style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                      >
                        <button
                          onClick={() => setLibraryFlipped((prev) => ({ ...prev, [card._id]: false }))}
                          className="flex-1 text-left"
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-600 mb-1">Answer</p>
                          <p className="text-sm text-gray-800">{card.back}</p>
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>

      {dueCount > 0 && (
        <div className="card p-4 mb-5 flex items-center justify-between gap-3 bg-teal-50 border border-teal-200">
          <div>
            <p className="font-bold text-teal-900">{dueCount} card{dueCount === 1 ? '' : 's'} due for review today</p>
            <p className="text-xs text-teal-700 mt-0.5">Spaced repetition — reviewing on schedule helps it stick.</p>
          </div>
          <button
            onClick={startDueReview}
            className="px-4 py-2 rounded-full bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex-shrink-0"
          >
            Start review
          </button>
        </div>
      )}

      {showDueQueue && dueCards[dueIndex] && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={() => setShowDueQueue(false)}>
          <div className="card max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-semibold text-gray-400">Card {dueIndex + 1} of {dueCards.length}</p>
              <button onClick={() => setShowDueQueue(false)} className="text-gray-400 hover:text-gray-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => setDueFlipped(true)}
              className="w-full min-h-[160px] rounded-xl border border-gray-200 bg-gray-50 p-5 flex items-center justify-center text-center"
            >
              <p className={dueFlipped ? 'text-gray-800' : 'font-semibold text-gray-900 text-lg'}>
                {dueFlipped ? dueCards[dueIndex].back : dueCards[dueIndex].front}
              </p>
            </button>
            {!dueFlipped ? (
              <button onClick={() => setDueFlipped(true)} className="mt-3 text-sm text-gray-400 w-full text-center">
                Tap to reveal answer
              </button>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() => reviewDueCard(false)}
                  className="py-2.5 rounded-xl border border-rose-200 text-rose-600 font-semibold text-sm hover:bg-rose-50"
                >
                  Still learning
                </button>
                <button
                  onClick={() => reviewDueCard(true)}
                  className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm"
                >
                  Got it
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <p className="font-bold text-gray-900 mb-3">Your deck</p>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading flashcards...
        </div>
      ) : flashcards.length === 0 ? (
        <div className="card p-10 text-center text-gray-400">
          <Layers className="w-10 h-10 mx-auto mb-2" />
          <p className="text-sm">
            {search || topicFilter
              ? 'No flashcards match that filter.'
              : 'No flashcards yet — resolve a doubt, write your own, or ask AI for one.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" style={{ perspective: '1200px' }}>
          {flashcards.map((card) => {
            const isFlipped = Boolean(flipped[card._id])
            const badge = SOURCE_BADGE[card.source] || SOURCE_BADGE.doubt
            const BadgeIcon = badge.icon
            return (
              <div key={card._id} className="relative min-h-[190px]" style={{ perspective: '1200px' }}>
                <div
                  className="relative w-full h-full min-h-[190px] transition-transform duration-500"
                  style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'none' }}
                >
                  {/* Front */}
                  <div
                    className="card p-5 absolute inset-0 flex flex-col"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide px-2 py-1 rounded-full ${badge.className}`}>
                        <BadgeIcon className="w-3 h-3" /> {card.topic || badge.label}
                      </span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => toggleSave(card)}
                          title={card.saved ? 'Saved — stays in your deck' : 'Save this card'}
                          className="text-indigo-400 hover:text-indigo-600"
                        >
                          {card.saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                        </button>
                        <button onClick={() => deleteCard(card)} title="Delete" className="text-gray-300 hover:text-rose-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => setFlipped((prev) => ({ ...prev, [card._id]: true }))}
                      className="flex-1 text-left mt-2"
                    >
                      <p className="font-semibold text-gray-900">{card.front}</p>
                    </button>
                    <div className="flex items-center justify-between mt-3">
                      {card.known && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600">
                          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
                          <img src="/math-arena/icons/flashcard-mastered.png" alt="" className="w-4 h-4" /> Mastered
                        </span>
                      )}
                      <button
                        onClick={() => setFlipped((prev) => ({ ...prev, [card._id]: true }))}
                        className="text-xs text-gray-400 ml-auto"
                      >
                        Tap to flip
                      </button>
                    </div>
                  </div>

                  {/* Back */}
                  <div
                    className="card p-5 absolute inset-0 flex flex-col bg-indigo-50"
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                  >
                    <button
                      onClick={() => setFlipped((prev) => ({ ...prev, [card._id]: false }))}
                      className="flex-1 text-left"
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-indigo-500 mb-1.5">Answer</p>
                      <p className="font-semibold text-gray-900">{card.back}</p>
                    </button>
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={() => reviewCard(card, false)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          !card.known ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-gray-200 text-gray-500 hover:bg-white'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" /> Still learning
                      </button>
                      <button
                        onClick={() => reviewCard(card, true)}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                          card.known ? 'border-emerald-300 bg-emerald-50 text-emerald-600' : 'border-gray-200 text-gray-500 hover:bg-white'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Got it
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={() => setShowAddModal(false)}>
          <div className="card max-w-md w-full p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <p className="font-bold text-gray-900 flex items-center gap-2"><PenLine className="w-4 h-4 text-indigo-500" /> Add a flashcard</p>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-gray-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                value={addTopic}
                onChange={(e) => setAddTopic(e.target.value)}
                placeholder="Topic (optional)"
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
              <textarea
                value={addFront}
                onChange={(e) => setAddFront(e.target.value)}
                placeholder="Front — the question"
                rows={2}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
              />
              <textarea
                value={addBack}
                onChange={(e) => setAddBack(e.target.value)}
                placeholder="Back — the answer"
                rows={2}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 resize-none"
              />
            </div>
            <button
              onClick={submitAddCard}
              disabled={adding || !addFront.trim() || !addBack.trim()}
              className="mt-4 w-full py-2.5 rounded-full bg-[#4F46E5] hover:bg-[#4039c7] text-white text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
            >
              {adding && <Loader2 className="w-4 h-4 animate-spin" />} Add card
            </button>
          </div>
        </div>
      )}

      {showAiModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={closeAiModal}>
          <div className="card max-w-md w-full p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <p className="font-bold text-gray-900 flex items-center gap-2"><Sparkles className="w-4 h-4 text-amber-500" /> AI-generate a flashcard</p>
              <button onClick={closeAiModal} className="text-gray-400 hover:text-gray-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-gray-500 mb-3">Pick any topic — AI writes the front and back for you.</p>
            <input
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              placeholder="e.g. Prime factorization"
              className="w-full px-3 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-200"
            />

            {lastGenerated && (
              <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600 mb-1">Front</p>
                <p className="text-sm font-semibold text-gray-900">{lastGenerated.front}</p>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-600 mt-2 mb-1">Back</p>
                <p className="text-sm text-gray-700">{lastGenerated.back}</p>
              </div>
            )}

            {lastGenerated ? (
              <div className="mt-4 flex gap-2">
                <button
                  onClick={submitAiGenerate}
                  disabled={generating || !aiTopic.trim()}
                  className="flex-1 py-2.5 rounded-full border border-amber-300 text-amber-700 hover:bg-amber-50 text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                >
                  {generating && <Loader2 className="w-4 h-4 animate-spin" />} Generate another
                </button>
                <button
                  onClick={closeAiModal}
                  className="flex-1 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <button
                onClick={submitAiGenerate}
                disabled={generating || !aiTopic.trim()}
                className="mt-4 w-full py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
              >
                {generating && <Loader2 className="w-4 h-4 animate-spin" />} Generate
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
