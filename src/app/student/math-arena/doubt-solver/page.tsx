'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Loader2, Sparkles, Repeat, CheckCircle2, Mic, Square, ImagePlus, Clock, SquarePen, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface Message {
  role: 'student' | 'ai'
  content: string
  imageUrl?: string
}

interface DoubtSummary {
  id: string
  status: 'open' | 'resolved'
  concept: string
  firstQuestion: string
  updatedAt: string
}

interface DoubtMessage {
  role: 'student' | 'ai'
  content: string
  imageUrl?: string
}

type Personality = 'simple' | 'strict' | 'fun'

const PERSONALITIES: { key: Personality; label: string; icon: string }[] = [
  { key: 'simple', label: 'Simple', icon: '/math-arena/icons/tutor-simple.png' },
  { key: 'strict', label: 'Strict', icon: '/math-arena/icons/tutor-strict.png' },
  { key: 'fun', label: 'Fun', icon: '/math-arena/icons/tutor-fun.png' },
]

function isValidPersonalityValue(value: unknown): value is Personality {
  return PERSONALITIES.some((p) => p.key === value)
}

function formatRelative(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString()
}

export default function DoubtSolverPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [doubtId, setDoubtId] = useState<string | null>(null)
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [resolved, setResolved] = useState(false)
  const [similarLoading, setSimilarLoading] = useState(false)
  const [explainLoading, setExplainLoading] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [personality, setPersonality] = useState<Personality>('simple')
  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [imageUploading, setImageUploading] = useState(false)
  const [history, setHistory] = useState<DoubtSummary[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historySearch, setHistorySearch] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [threadLoading, setThreadLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadHistory = useCallback(() => {
    fetch('/api/doubt-solver')
      .then((r) => r.json())
      .then((json) => { if (json.success) setHistory(json.data.doubts) })
      .catch(() => toast.error('Could not load doubt history'))
      .finally(() => setHistoryLoading(false))
  }, [])

  useEffect(() => { loadHistory() }, [loadHistory])

  // Prefilled from another Math Arena page (e.g. Daily Challenge's "Ask Doubt Solver" on
  // a wrong answer) — sessionStorage instead of a `?q=` param, since a page here already
  // hit a Suspense-boundary build break from `useSearchParams` once (see login/page.tsx).
  useEffect(() => {
    const prefill = sessionStorage.getItem('mathArenaDoubtPrefill')
    if (prefill) {
      setQuestion(prefill)
      sessionStorage.removeItem('mathArenaDoubtPrefill')
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
  }, [])

  function handleNewDoubt() {
    setDoubtId(null)
    setMessages([])
    setResolved(false)
    setQuestion('')
  }

  async function handleSelectDoubt(id: string) {
    if (id === doubtId || threadLoading) return
    setThreadLoading(true)
    try {
      const res = await fetch(`/api/doubt-solver/${id}`)
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not load that doubt')

      const { doubt } = json.data
      setDoubtId(doubt._id)
      setResolved(doubt.status === 'resolved')
      if (isValidPersonalityValue(doubt.personality)) setPersonality(doubt.personality)
      setMessages(doubt.messages.map((m: DoubtMessage) => ({ role: m.role, content: m.content, imageUrl: m.imageUrl })))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load that doubt')
    } finally {
      setThreadLoading(false)
    }
  }

  async function handleDeleteDoubt(e: React.MouseEvent, id: string) {
    e.stopPropagation()
    if (deletingId) return
    setDeletingId(id)
    try {
      const res = await fetch(`/api/doubt-solver/${id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not delete')
      setHistory((prev) => prev.filter((h) => h.id !== id))
      if (id === doubtId) handleNewDoubt()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete')
    } finally {
      setDeletingId(null)
    }
  }

  const filteredHistory = historySearch.trim()
    ? history.filter((h) => h.firstQuestion?.toLowerCase().includes(historySearch.trim().toLowerCase()) || h.concept?.toLowerCase().includes(historySearch.trim().toLowerCase()))
    : history

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault()
    const q = question.trim()
    if (!q || loading) return

    setMessages((prev) => [...prev, { role: 'student', content: q }])
    setQuestion('')
    setLoading(true)

    try {
      const res = await fetch('/api/doubt-solver', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, doubtId, personality }),
      })
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Something went wrong')
      }

      const { data } = json
      setDoubtId(data.doubtId)
      setResolved(false)
      const aiContent = [
        ...data.steps.map((step: string, i: number) => `${i + 1}. ${step}`),
        '',
        `Answer: ${data.finalAnswer}`,
      ].join('\n')
      setMessages((prev) => [...prev, { role: 'ai', content: aiContent }])
      loadHistory()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not get a response from the AI')
      // Leave the student's question in the chat so they can try again.
    } finally {
      setLoading(false)
    }
  }

  async function handleImageSelect(file: File) {
    if (imageUploading) return
    setImageUploading(true)

    const preview = URL.createObjectURL(file)
    setMessages((prev) => [...prev, { role: 'student', content: 'Uploaded a photo', imageUrl: preview }])

    try {
      const fd = new FormData()
      fd.append('image', file)
      if (doubtId) fd.append('doubtId', doubtId)

      const res = await fetch('/api/doubt-solver/image', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not read that photo')

      const { data } = json
      setDoubtId(data.doubtId)
      setResolved(false)
      // Swap the optimistic placeholder for what the AI actually read off the photo.
      setMessages((prev) => {
        const next = [...prev]
        next[next.length - 1] = { role: 'student', content: data.extractedQuestion || 'Uploaded a photo', imageUrl: preview }
        return next
      })
      const aiContent = [
        ...data.steps.map((step: string, i: number) => `${i + 1}. ${step}`),
        '',
        `Answer: ${data.finalAnswer}`,
      ].join('\n')
      setMessages((prev) => [...prev, { role: 'ai', content: aiContent }])
      loadHistory()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not read that photo')
      setMessages((prev) => prev.slice(0, -1))
    } finally {
      setImageUploading(false)
    }
  }

  async function handleSimilar() {
    if (!doubtId || similarLoading) return
    setSimilarLoading(true)
    try {
      const res = await fetch(`/api/doubt-solver/${doubtId}/similar`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not generate a question')

      setMessages((prev) => [...prev, { role: 'ai', content: `Similar question: ${json.data.instruction}` }])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSimilarLoading(false)
    }
  }

  async function handleExplainDifferently() {
    if (!doubtId || explainLoading) return
    setExplainLoading(true)
    try {
      const res = await fetch(`/api/doubt-solver/${doubtId}/explain-differently`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not re-explain')

      const { data } = json
      const aiContent = [
        ...data.steps.map((step: string, i: number) => `${i + 1}. ${step}`),
        '',
        `Answer: ${data.finalAnswer}`,
      ].join('\n')
      setMessages((prev) => [...prev, { role: 'ai', content: aiContent }])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setExplainLoading(false)
    }
  }

  async function handleResolve() {
    if (!doubtId || resolving) return
    setResolving(true)
    try {
      const res = await fetch(`/api/doubt-solver/${doubtId}/resolve`, { method: 'PATCH' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not mark as understood')

      setResolved(true)
      toast.success('Nice! Saved as a flashcard for revision.')
      loadHistory()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setResolving(false)
    }
  }

  async function startRecording() {
    if (recording || transcribing) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : ''
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
      chunksRef.current = []
      rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksRef.current.push(e.data) }
      rec.onstop = handleRecordingStopped
      rec.start()
      recorderRef.current = rec
      setRecording(true)
    } catch {
      toast.error('Could not access the microphone')
    }
  }

  function stopRecording() {
    recorderRef.current?.stop()
    streamRef.current?.getTracks().forEach((t) => t.stop())
    setRecording(false)
  }

  async function handleRecordingStopped() {
    if (chunksRef.current.length === 0) return
    setTranscribing(true)
    try {
      const blob = new Blob(chunksRef.current, { type: recorderRef.current?.mimeType || 'audio/webm' })
      const fd = new FormData()
      fd.append('recording', blob, 'doubt.webm')
      const res = await fetch('/api/doubt-solver/transcribe', { method: 'POST', body: fd })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not transcribe')

      setQuestion((prev) => (prev ? `${prev} ${json.data.text}` : json.data.text))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not transcribe your voice note')
    } finally {
      setTranscribing(false)
    }
  }

  return (
    <div className="fade-in flex flex-col h-[calc(100vh-6rem)]">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-[200px]">
          {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
          <img src="/math-arena/icons/doubt-solver.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
          <div>
            <p className="text-sm font-semibold text-white/70">Math Arena</p>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Doubt Solver</h1>
            <p className="mt-1 text-sm text-white/80 max-w-xl">Type or speak your doubt — AI explains it step by step.</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-white/10 rounded-2xl p-1.5">
          {PERSONALITIES.map((p) => (
            <button
              key={p.key}
              onClick={() => setPersonality(p.key)}
              title={`${p.label} tutor`}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                personality === p.key ? 'bg-white text-[#01196F] shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src={p.icon} alt="" className="w-5 h-5" />
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex gap-5 min-h-0">
      <div className="card flex-1 flex flex-col overflow-hidden p-0 min-w-0">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {threadLoading && (
            <div className="h-full flex items-center justify-center text-gray-400">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          )}
          {!threadLoading && messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-400">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img src="/math-arena/icons/doubt-solver.png" alt="" className="w-20 h-20 mb-3 opacity-90" />
              <p className="text-sm text-gray-500">Ask any math question — like &quot;how do I calculate 7 × 8?&quot;</p>
            </div>
          )}

          {!threadLoading && messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'student' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
                  m.role === 'student'
                    ? 'gradient-primary text-white rounded-br-sm'
                    : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                }`}
              >
                {m.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- blob preview / Cloudinary URL, not a local static asset
                  <img src={m.imageUrl} alt="Uploaded question" className="rounded-xl mb-2 max-h-48 w-auto" />
                )}
                {m.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-500 rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Thinking...
              </div>
            </div>
          )}

          {imageUploading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 text-gray-500 rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Reading your photo...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {doubtId && !loading && (
          <div className="border-t border-gray-100 px-3 py-2 flex flex-wrap items-center gap-2">
            <button
              onClick={handleSimilar}
              disabled={similarLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {similarLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              Give me a similar question
            </button>
            <button
              onClick={handleExplainDifferently}
              disabled={explainLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {explainLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Repeat className="w-3.5 h-3.5" />}
              Explain differently
            </button>
            {resolved ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> Understood
              </span>
            ) : (
              <button
                onClick={handleResolve}
                disabled={resolving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                {resolving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                Got it, mark as understood
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleAsk} className="border-t border-gray-100 p-3 flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleImageSelect(f)
              e.target.value = ''
            }}
          />
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={transcribing ? 'Transcribing your voice note...' : 'Type or speak your doubt here...'}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
            disabled={loading || transcribing}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={loading || transcribing || imageUploading}
            title="Upload a photo of your doubt"
            className="w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-50 border border-gray-200 text-gray-500 hover:bg-gray-50"
          >
            {imageUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={recording ? stopRecording : startRecording}
            disabled={loading || transcribing}
            title={recording ? 'Stop recording' : 'Ask by voice'}
            className={`w-10 h-10 rounded-xl flex items-center justify-center disabled:opacity-50 ${
              recording ? 'bg-rose-600 text-white animate-pulse' : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
            }`}
          >
            {transcribing ? <Loader2 className="w-4 h-4 animate-spin" /> : recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button
            type="submit"
            disabled={loading || transcribing || !question.trim()}
            className="w-10 h-10 rounded-xl gradient-primary text-white flex items-center justify-center disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      <div className="hidden lg:flex flex-col w-72 flex-shrink-0 card overflow-hidden p-0">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> History
          </h2>
          <button
            onClick={handleNewDoubt}
            title="Start a new doubt"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <SquarePen className="w-3.5 h-3.5" /> New
          </button>
        </div>

        {history.length > 0 && (
          <div className="px-3 pt-2 pb-1 relative">
            <Search className="w-3.5 h-3.5 text-gray-300 absolute left-5 top-1/2 -translate-y-1/2" />
            <input
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search your doubts"
              className="w-full pl-7 pr-2 py-1.5 rounded-lg border border-gray-200 text-xs"
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {historyLoading ? (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
            </div>
          ) : history.length === 0 ? (
            <p className="text-xs text-gray-400 p-3">No doubts yet — ask your first one!</p>
          ) : filteredHistory.length === 0 ? (
            <p className="text-xs text-gray-400 p-3">No doubts match &quot;{historySearch}&quot;.</p>
          ) : (
            filteredHistory.map((h) => (
              <div
                key={h.id}
                className={`group relative w-full text-left p-2.5 rounded-xl border transition-colors ${
                  h.id === doubtId ? 'bg-indigo-50 border-indigo-200' : 'border-transparent hover:bg-gray-50'
                }`}
              >
                <button onClick={() => handleSelectDoubt(h.id)} className="w-full text-left pr-5">
                  <p className="text-xs font-semibold text-gray-800 line-clamp-2">{h.firstQuestion || 'Doubt'}</p>
                  <div className="flex items-center justify-between mt-1.5">
                    <span className="text-[10px] text-gray-400">{formatRelative(h.updatedAt)}</span>
                    {h.status === 'resolved' && <CheckCircle2 className="w-3 h-3 text-emerald-500 flex-shrink-0" />}
                  </div>
                </button>
                <button
                  onClick={(e) => handleDeleteDoubt(e, h.id)}
                  disabled={deletingId === h.id}
                  title="Delete this doubt"
                  className="absolute top-2 right-2 text-gray-300 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-60"
                >
                  {deletingId === h.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
      </div>
    </div>
  )
}
