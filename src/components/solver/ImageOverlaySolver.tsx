'use client'

import { useState, useEffect, useRef } from 'react'
import { BookOpen, Clock, Loader2, CheckCircle2, XCircle, RotateCcw, Share2, Trophy, Zap, ChevronLeft, ChevronRight, ChevronDown, Download, AlertTriangle, ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { IOverlayField, IOverlayPage } from '@/models/Worksheet'
import FormulaField from './FormulaField'
import DragDropField from './DragDropField'
import WordsearchField from './WordsearchField'
import SpeechField from './SpeechField'
import { gradeOverlay } from '@/lib/gradeOverlay'

interface Worksheet {
  _id: string; title: string; description?: string; grade: string; subject: string
  topic?: string; difficulty: string; totalPoints: number; estimatedTime?: number
  // multi-page (new)
  overlayPages?: IOverlayPage[]
  // legacy single-page
  backgroundImageUrl?: string; backgroundImageAspectRatio?: number; overlayFields?: IOverlayField[]
}

interface AnswerResult {
  fieldId: string; pageId?: string; answer: string; isCorrect: boolean; pointsEarned: number
}

async function launchConfetti() {
  const c = (await import('canvas-confetti')).default
  const fire = (r: number, o: Record<string, unknown>) => c({ origin: { y: 0.7 }, ...o, particleCount: Math.floor(200 * r) })
  fire(0.25, { spread: 26, startVelocity: 55 })
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 })
  fire(0.1, { spread: 120, startVelocity: 45 })
}

function getGradeInfo(pct: number) {
  if (pct >= 90) return { label: 'Outstanding! 🏆', grade: 'A+', color: '#F59E0B', bg: 'from-amber-50 to-yellow-50', border: 'border-amber-200', emoji: '🏆' }
  if (pct >= 85) return { label: 'Excellent! 🌟', grade: 'A',  color: '#10B981', bg: 'from-green-50 to-emerald-50',  border: 'border-green-200', emoji: '🌟' }
  if (pct >= 75) return { label: 'Great Job! 👏', grade: 'B+', color: '#3B82F6', bg: 'from-blue-50 to-indigo-50',   border: 'border-blue-200', emoji: '👏' }
  if (pct >= 60) return { label: 'Good Work! 👍', grade: 'B',  color: '#6366F1', bg: 'from-indigo-50 to-purple-50', border: 'border-indigo-200', emoji: '👍' }
  return { label: 'Keep Practicing! 💪', grade: 'C', color: '#8B5CF6', bg: 'from-purple-50 to-pink-50', border: 'border-purple-200', emoji: '💪' }
}

const gradeLabel = (g: string) => g === 'preschool' ? 'Pre-School' : g === 'kg1' ? 'KG 1' : g === 'kg2' ? 'KG 2' : `Grade ${g}`

// ── Normalise worksheet into pages ────────────────────────────────────────
function getPages(ws: Worksheet): IOverlayPage[] {
  if (ws.overlayPages && ws.overlayPages.length > 0) return ws.overlayPages
  // legacy single-page
  if (ws.backgroundImageUrl) {
    return [{
      id: 'legacy',
      imageUrl: ws.backgroundImageUrl,
      aspectRatio: ws.backgroundImageAspectRatio || 1.414,
      pageNumber: 1,
      fields: ws.overlayFields || [],
    }]
  }
  return []
}

// ── Single field renderer (student view) ─────────────────────────────────
function StudentField({ field, value, onChange, submitted, isCorrect }: {
  field: IOverlayField; value: string; onChange: (v: string) => void
  submitted: boolean; isCorrect?: boolean
}) {
  const borderColor = !submitted ? '#d1d5db' : isCorrect ? '#10B981' : '#EF4444'
  const bgColor = !submitted ? 'rgba(255,255,255,0.92)' : isCorrect ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)'
  const fontSize = 'clamp(7px, 1.4vw, 15px)'

  if (field.fieldType === 'input') {
    return (
      <input type="text" value={value} onChange={e => onChange(e.target.value)}
        disabled={submitted}
        className="w-full h-full rounded px-1 text-center font-bold outline-none transition-all focus:shadow-md"
        style={{ fontSize, border: `2px solid ${borderColor}`, background: bgColor, color: '#1e1b4b' }}
        placeholder={field.placeholder || ''}
      />
    )
  }

  if (field.fieldType === 'truefalse') {
    return (
      <div className="w-full h-full flex gap-0.5 p-0.5">
        {['True', 'False'].map(v => (
          <button key={v} disabled={submitted} onClick={() => onChange(v)}
            className="flex-1 flex items-center justify-center rounded font-bold transition-all"
            style={{
              fontSize,
              border: `2px solid ${value === v ? (v === 'True' ? '#10B981' : '#EF4444') : '#d1d5db'}`,
              background: value === v ? (v === 'True' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)') : 'rgba(255,255,255,0.9)',
              color: value === v ? (v === 'True' ? '#065F46' : '#991B1B') : '#374151',
            }}>
            {v === 'True' ? '✓ T' : '✗ F'}
          </button>
        ))}
      </div>
    )
  }

  if (field.fieldType === 'mcq') {
    const opts = field.options || []
    return (
      <div className="w-full h-full flex flex-col justify-around p-0.5" style={{ background: bgColor, border: `2px solid ${borderColor}`, borderRadius: 6 }}>
        {opts.slice(0, 4).map((opt, i) => (
          <button key={i} disabled={submitted} onClick={() => onChange(opt)}
            className="flex items-center gap-1 px-1 rounded transition-all"
            style={{
              fontSize,
              background: value === opt ? 'rgba(139,92,246,0.25)' : 'transparent',
              border: value === opt ? '1px solid #8B5CF6' : '1px solid transparent',
            }}>
            <span className="w-4 h-4 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-white"
              style={{ fontSize: 7, background: value === opt ? '#8B5CF6' : '#d1d5db', minWidth: 14 }}>
              {['A','B','C','D'][i]}
            </span>
            <span className="truncate text-gray-700">{opt}</span>
          </button>
        ))}
      </div>
    )
  }

  if (field.fieldType === 'checkbox') {
    const checked = value === 'checked'
    return (
      <div className="w-full h-full flex items-center justify-center">
        <button disabled={submitted} onClick={() => onChange(checked ? 'unchecked' : 'checked')}
          className="w-5 h-5 rounded border-2 flex items-center justify-center transition-all"
          style={{ borderColor: checked ? '#F97316' : '#d1d5db', background: checked ? '#FED7AA' : 'white' }}>
          {checked && <span style={{ fontSize: 10 }}>✓</span>}
        </button>
      </div>
    )
  }

  if (field.fieldType === 'dropdown') {
    return (
      <select value={value} onChange={e => onChange(e.target.value)} disabled={submitted}
        className="w-full h-full rounded px-1 outline-none"
        style={{ fontSize, border: `2px solid ${borderColor}`, background: bgColor }}>
        <option value="">Select...</option>
        {(field.options || []).map((o, i) => <option key={i} value={o}>{o}</option>)}
      </select>
    )
  }

  if (field.fieldType === 'matchpairs') {
    return <OverlayMatchPairs field={field} value={value} onChange={onChange} submitted={submitted} isCorrect={isCorrect} />
  }

  if (field.fieldType === 'formula') {
    return <FormulaField field={field} value={value} onChange={onChange} submitted={submitted} isCorrect={isCorrect} />
  }

  if (field.fieldType === 'dragdrop') {
    return <DragDropField field={field} value={value} onChange={onChange} submitted={submitted} isCorrect={isCorrect} />
  }

  if (field.fieldType === 'wordsearch') {
    return <WordsearchField field={field} value={value} onChange={onChange} submitted={submitted} isCorrect={isCorrect} />
  }

  if (field.fieldType === 'speech') {
    return <SpeechField field={field} value={value} onChange={onChange} submitted={submitted} isCorrect={isCorrect} />
  }

  // ── Display-only fields (text/heading/link/highlight) ──
  if (field.fieldType === 'text' || field.fieldType === 'heading') {
    const justify = field.textAlign === 'center' ? 'center' : field.textAlign === 'right' ? 'flex-end' : 'flex-start'
    return (
      <div className="w-full h-full flex items-center px-1 overflow-hidden" style={{ justifyContent: justify }}>
        <span style={{
          fontSize: field.fontSize ? `${field.fontSize}px` : 'clamp(10px, 1.4vw, 18px)',
          fontWeight: field.fontWeight || (field.fieldType === 'heading' ? 'bold' : 'normal'),
          fontStyle: field.fontStyle || 'normal',
          color: field.color || '#111827',
          textAlign: field.textAlign || 'left',
        }} className="whitespace-pre-wrap leading-tight">
          {field.text || ''}
        </span>
      </div>
    )
  }

  if (field.fieldType === 'link') {
    return (
      <div className="w-full h-full flex items-center px-1 overflow-hidden">
        <a href={field.url || '#'} target="_blank" rel="noopener noreferrer"
          className="underline truncate hover:opacity-80"
          style={{
            fontSize: field.fontSize ? `${field.fontSize}px` : 'clamp(10px, 1.4vw, 16px)',
            fontWeight: field.fontWeight || 'normal',
            color: field.color || '#4F46E5',
          }}
          onClick={e => e.stopPropagation()}
        >
          🔗 {field.text || 'Click here'}
        </a>
      </div>
    )
  }

  if (field.fieldType === 'highlight') {
    return (
      <div className="w-full h-full rounded-2xl pointer-events-none"
        style={{ background: field.bgColor || 'rgba(250, 204, 21, 0.35)', boxShadow: field.bgColor ? 'inset 0 0 0 1.5px rgba(99,102,241,0.18)' : undefined }} />
    )
  }

  if (field.fieldType === 'image') {
    if (!field.imageUrl) return null
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={field.imageUrl} alt="" className="w-full h-full object-contain pointer-events-none" draggable={false} />
    )
  }

  if (field.fieldType === 'emojiGroup') {
    const items = field.options || []
    if (items.length === 0) return null
    const justify = field.textAlign === 'left' ? 'flex-start' : field.textAlign === 'right' ? 'flex-end' : 'center'
    const fs = field.fontSize ? `${field.fontSize}px` : 'clamp(14px, 3vw, 32px)'
    return (
      <div className="w-full h-full flex flex-wrap items-center gap-1 px-1 overflow-hidden rounded pointer-events-none"
        style={{ justifyContent: justify, background: field.bgColor || 'transparent' }}>
        {items.map((e, i) => (
          <span key={i} style={{ fontSize: fs, lineHeight: 1 }}>{e}</span>
        ))}
      </div>
    )
  }

  return null
}

// ── Overlay Match Pairs (compact, inside positioned box) ─────────────────
const PAIR_COLORS_OV = ['#6366F1','#EC4899','#F59E0B','#10B981','#3B82F6','#8B5CF6']

function OverlayMatchPairs({ field, value, onChange, submitted, isCorrect }: {
  field: IOverlayField; value: string; onChange: (v: string) => void; submitted: boolean; isCorrect?: boolean
}) {
  const pairs = (field.options || []).map(o => { const [l, r] = o.split('|').map(s => s.trim()); return { left: l || '', right: r || '' } })
  const [shuffled] = useState(() => [...pairs.map(p => p.right)].sort(() => Math.random() - 0.5))
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null)
  const [matches, setMatches] = useState<Record<string, string>>(() => { try { return JSON.parse(value) } catch { return {} } })

  function pick(left: string) {
    if (submitted) return
    setSelectedLeft(s => s === left ? null : left)
  }
  function match(right: string) {
    if (submitted || !selectedLeft) return
    const cleaned = Object.fromEntries(Object.entries(matches).filter(([, v]) => v !== right))
    const m = { ...cleaned, [selectedLeft]: right }
    setMatches(m); onChange(JSON.stringify(m)); setSelectedLeft(null)
  }

  const colorMap: Record<string, string> = {}
  Object.keys(matches).forEach((k, i) => { colorMap[k] = PAIR_COLORS_OV[i % PAIR_COLORS_OV.length] })

  // Rows grow to fill the box height (flex-1) so there is no blank space below,
  // and each match card is large with wrapping text.
  const fs = 'clamp(9px, 1.5vw, 17px)'
  const hdrFs = 'clamp(8px, 1.3vw, 15px)'
  return (
    <div className="w-full h-full flex flex-col gap-1 p-1.5 rounded" style={{ background: 'rgba(255,255,255,0.95)', border: '2px solid #14B8A6' }}>
      {/* Headers */}
      <div className="grid grid-cols-2 gap-1.5 shrink-0">
        <div className="text-center rounded py-1 font-bold text-white" style={{ fontSize: hdrFs, background: '#6366F1' }}>Column A</div>
        <div className="text-center rounded py-1 font-bold text-white" style={{ fontSize: hdrFs, background: '#8B5CF6' }}>Column B</div>
      </div>
      {/* Rows — flex-1 so they expand to fill the whole box */}
      <div className="flex-1 min-h-0 flex flex-col gap-1.5">
        {pairs.map((p, i) => {
          const matched = matches[p.left]
          const color = colorMap[p.left]
          const rightItem = shuffled[i]
          const rightMatchedBy = Object.entries(matches).find(([, v]) => v === rightItem)?.[0]
          const rightColor = rightMatchedBy ? colorMap[rightMatchedBy] : undefined
          const pCorrect = submitted ? matched === p.right : undefined
          const rCorrect = submitted && rightMatchedBy ? matches[rightMatchedBy] === pairs.find(pp => pp.left === rightMatchedBy)?.right : undefined
          return (
            <div key={i} className="grid grid-cols-2 gap-1.5 flex-1 min-h-0">
              <button onClick={() => pick(p.left)} disabled={submitted}
                className="w-full h-full flex items-center justify-center text-center rounded px-2 py-1 font-semibold leading-tight transition-all overflow-hidden break-words"
                style={{ fontSize: fs,
                  border: `2px solid ${submitted ? (pCorrect ? '#10B981' : '#EF4444') : selectedLeft === p.left ? '#6366F1' : color || '#E5E7EB'}`,
                  background: submitted ? (pCorrect ? '#ECFDF5' : '#FEF2F2') : selectedLeft === p.left ? '#EEF2FF' : color ? `${color}22` : 'white' }}>
                <span style={{ color: '#374151' }}>{i+1}. {p.left}</span>
              </button>
              <button onClick={() => match(rightItem)} disabled={submitted || !!rightMatchedBy}
                className="w-full h-full flex items-center justify-center text-center rounded px-2 py-1 font-semibold leading-tight transition-all overflow-hidden break-words"
                style={{ fontSize: fs,
                  border: `2px solid ${submitted ? (rCorrect === true ? '#10B981' : rCorrect === false ? '#EF4444' : '#E5E7EB') : rightColor || (selectedLeft ? '#A5B4FC' : '#E5E7EB')}`,
                  background: submitted ? (rCorrect === true ? '#ECFDF5' : rCorrect === false ? '#FEF2F2' : 'white') : rightColor ? `${rightColor}22` : 'white',
                  opacity: rightMatchedBy && !submitted ? 0.7 : 1 }}>
                <span style={{ color: '#374151' }}>{String.fromCharCode(97+i)}. {rightItem}</span>
              </button>
            </div>
          )
        })}
      </div>
      {!submitted && selectedLeft && (
        <div className="text-center shrink-0" style={{ fontSize: hdrFs, color: '#6366F1', fontWeight: 700 }}>
          ✨ &quot;{selectedLeft}&quot; selected — pick B
        </div>
      )}
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────
interface SolverProps {
  worksheet: Worksheet
  /** When true: skip name/email entry, grade client-side, don't post submission. */
  preview?: boolean
  /** Logged-in student's name — when set, skips the name-entry phase but still submits for real (unlike `preview`). */
  studentName?: string
  /** True when rendered inline inside another page (the student dashboard) — drops the full-screen background so it blends into the parent card. */
  embedded?: boolean
  /** Renders a "← Back" action when provided, so an embedded caller can return to its own list. */
  onBack?: () => void
  /** Moves the single-page Submit card above the worksheet page instead of below it. Opt-in per worksheet — see WorksheetsClient's handleStart(). */
  submitOnTop?: boolean
}

export default function ImageOverlaySolver({ worksheet, preview = false, studentName: initialName, embedded = false, onBack, submitOnTop = false }: SolverProps) {
  const pages = getPages(worksheet)
  const [phase, setPhase] = useState<'enter' | 'solving' | 'result'>(preview || initialName ? 'solving' : 'enter')
  const [studentName, setStudentName] = useState(preview ? 'Preview' : (initialName || ''))
  // Honeypot — bots will fill, humans won't see this hidden input.
  const [hp, setHp] = useState('')
  // answers: key = `${pageId}__${fieldId}`
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [activePage, setActivePage] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ studentName: string; totalScore: number; maxScore: number; percentage: number; answers: AnswerResult[] } | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [celebrated, setCelebrated] = useState(false)
  const [resultPage, setResultPage] = useState(0)
  const [startTime] = useState(Date.now())
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const DISPLAY_ONLY = new Set(['text', 'heading', 'link', 'highlight', 'image', 'emojiGroup'])
  const totalFields = pages.reduce((s, pg) => s + pg.fields.filter(f => !DISPLAY_ONLY.has(f.fieldType)).length, 0)
  const answered = Object.values(answers).filter(Boolean).length

  useEffect(() => {
    if (phase === 'solving') timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [phase])

  useEffect(() => {
    if (result && result.percentage >= 85 && !celebrated) {
      setCelebrated(true)
      setTimeout(() => launchConfetti(), 300)
      setTimeout(() => launchConfetti(), 1500)
    }
  }, [result, celebrated])

  function fmt(s: number) { return `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}` }

  function setAnswer(pageId: string, fieldId: string, val: string) {
    setAnswers(a => ({ ...a, [`${pageId}__${fieldId}`]: val }))
  }
  function getAnswer(pageId: string, fieldId: string) {
    return answers[`${pageId}__${fieldId}`] || ''
  }

  async function handleSubmit() {
    // ── Enforce "answer all gradable questions" before submit ──
    const unanswered: { page: number; index: number }[] = []
    pages.forEach((pg, pgIdx) => {
      const gradable = pg.fields.filter(f => !DISPLAY_ONLY.has(f.fieldType))
      gradable.forEach((f, i) => {
        if (!getAnswer(pg.id, f.id)) unanswered.push({ page: pgIdx + 1, index: i + 1 })
      })
    })
    if (unanswered.length > 0) {
      const first = unanswered[0]
      const remaining = unanswered.length
      toast.custom(t => (
        <div className={`flex items-start gap-3 max-w-md w-full p-4 rounded-2xl shadow-xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 ${t.visible ? 'animate-in fade-in slide-in-from-top-2' : ''}`}>
          <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center flex-shrink-0 shadow">
            <AlertTriangle className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-amber-900 text-sm">Hold on — finish first ✋</h3>
            <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">
              {remaining === 1
                ? <>You still need to answer <strong>question {first.index}</strong>{pages.length > 1 ? <> on page {first.page}</> : null} before submitting.</>
                : <><strong>{remaining}</strong> of {totalFields} questions are still empty. Start with <strong>question {first.index}</strong>{pages.length > 1 ? <> on page {first.page}</> : null}.</>}
            </p>
          </div>
          <button onClick={() => toast.dismiss(t.id)}
            className="text-amber-700 hover:text-amber-900 text-lg leading-none flex-shrink-0">×</button>
        </div>
      ), { duration: 4500, position: 'top-center' })
      // Jump to the first unanswered question's page so the student sees it
      if (first.page - 1 !== activePage) setActivePage(first.page - 1)
      return
    }

    setSubmitting(true)
    if (timerRef.current) clearInterval(timerRef.current)
    const overlayAnswers = pages.flatMap(pg =>
      pg.fields.map(f => ({ fieldId: f.id, pageId: pg.id, answer: getAnswer(pg.id, f.id) }))
    )
    // Preview mode: grade locally, never save to DB
    if (preview) {
      const { totalScore, maxScore, percentage, gradedAnswers } = gradeOverlay(pages, overlayAnswers)
      setResult({ studentName, totalScore, maxScore, percentage, answers: gradedAnswers })
      setPhase('result')
      window.scrollTo({ top: 0, behavior: 'smooth' })
      setSubmitting(false)
      return
    }
    try {
      const res = await fetch('/api/public/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worksheetId: worksheet._id,
          studentName,
          overlayAnswers,
          answers: [],
          worksheetType: 'image_overlay',
          timeTaken: Math.round((Date.now() - startTime) / 1000),
          _hp: hp,
        }),
      })
      const data = await res.json()
      if (res.ok) {
        setResult(data.result); setPhase('result'); window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        toast.error(data.error || 'Could not submit — please try again.', { duration: 4500 })
      }
    } catch {
      toast.error('Network issue — please check your connection.', { duration: 4500 })
    } finally { setSubmitting(false) }
  }

  const canStart = studentName.trim().length > 0

  // ── Phase 1: Enter name ───────────────────────────────────────────────────
  if (phase === 'enter') return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'linear-gradient(135deg,#667eea22,#764ba222)' }}>
      <div className="w-full max-w-md">
        <div className="card p-8 text-center mb-5">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-gray-900 mb-1">{worksheet.title}</h1>
          <p className="text-gray-400 text-sm mb-4">{gradeLabel(worksheet.grade)} • {worksheet.subject}{worksheet.topic ? ` • ${worksheet.topic}` : ''}</p>
          <div className="flex justify-center gap-2 flex-wrap">
            <span className="badge badge-blue">{pages.length} page{pages.length !== 1 ? 's' : ''}</span>
            <span className="badge badge-purple">{totalFields} questions</span>
            <span className="badge badge-green">{worksheet.difficulty === 'easy' ? '🌟' : worksheet.difficulty === 'medium' ? '🔥' : '💎'} {worksheet.difficulty}</span>
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-bold text-gray-900 mb-4 text-center">Enter your name to begin 🎯</h2>
          <input type="text" className="input-field text-center text-base font-semibold mb-4" placeholder="Your name *"
            value={studentName} onChange={e => setStudentName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && canStart && setPhase('solving')} autoFocus />
          {/* Honeypot — hidden from sighted users + screen readers */}
          <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true"
            name="company" value={hp} onChange={e => setHp(e.target.value)}
            style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, opacity: 0 }} />
          <button onClick={() => canStart && setPhase('solving')} disabled={!canStart}
            className="btn-primary w-full py-3.5 text-base flex items-center justify-center gap-2 disabled:opacity-50">
            Start Worksheet 🚀
          </button>
          <p className="text-[11px] text-gray-400 text-center mt-3">
            Your name will be shared with your teacher.
          </p>
        </div>
      </div>
    </div>
  )

  // ── Phase 2: Solving ──────────────────────────────────────────────────────
  if (phase === 'solving') {
    const pg = pages[activePage]
    const pageGradable = pg?.fields.filter(f => !DISPLAY_ONLY.has(f.fieldType)) || []
    const pageAnswered = pageGradable.filter(f => getAnswer(pg!.id, f.id)).length
    return (
      <div className={embedded ? '' : 'min-h-screen bg-gray-50'}>
        {/* Sticky header */}
        <div className="sticky top-0 z-40 bg-white border-b shadow-sm">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {onBack && (
                <button
                  onClick={onBack}
                  className="flex-shrink-0 p-1.5 -ml-1 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                  aria-label="Back to worksheets"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="font-bold text-gray-900 text-sm">{worksheet.title}</div>
                <div className="text-xs text-gray-400">Hi, {studentName}! 👋 — Page {activePage + 1}/{pages.length}</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 text-sm text-gray-500"><Clock className="w-4 h-4" /><span className="font-mono font-semibold">{fmt(elapsed)}</span></div>
              <span className="text-sm font-semibold"><span className="text-indigo-600">{answered}</span>/{totalFields}</span>
            </div>
          </div>
          <div className="h-1.5 bg-gray-100"><div className="h-full gradient-primary transition-all" style={{ width: `${(answered/totalFields)*100}%` }} /></div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-4 space-y-4">
          {/* Page tabs */}
          {pages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto">
              {pages.map((p, i) => {
                const gradable = p.fields.filter(f => !DISPLAY_ONLY.has(f.fieldType))
                const done = gradable.filter(f => getAnswer(p.id, f.id)).length
                const total = gradable.length
                return (
                  <button key={p.id} onClick={() => setActivePage(i)}
                    className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${activePage === i ? 'gradient-primary text-white shadow' : 'bg-white border border-gray-200 text-gray-600 hover:border-indigo-300'}`}>
                    Page {i + 1}
                    {total > 0 && <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${activePage === i ? 'bg-white/20 text-white' : done === total ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{done}/{total}</span>}
                  </button>
                )
              })}
            </div>
          )}

          {/* Title + Submit — moved above the page for submitOnTop worksheets */}
          {pages.length === 1 && submitOnTop && (
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
                {worksheet.title.replace(/^.*—\s*/, '').replace(/\s*\([^)]*\)\s*$/, '')}
              </h1>
              <button onClick={handleSubmit} disabled={submitting}
                className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm flex-shrink-0">
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : '🎯'} {submitting ? 'Submitting...' : 'Submit Worksheet'}
              </button>
            </div>
          )}

          {/* Worksheet page with interactive fields */}
          {pg && (
            <div className="card overflow-hidden shadow-lg">
              <div className="relative w-full" style={{ paddingBottom: `${(1/(pg.aspectRatio||1.414))*100}%` }}>
                {pg.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pg.imageUrl} alt={`Page ${activePage+1}`} className="absolute inset-0 w-full h-full object-contain" draggable={false} />
                ) : (
                  <div className="absolute inset-0 bg-white" />
                )}
                {pg.fields.map(f => (
                  <div key={f.id} className="absolute" style={{ left:`${f.x}%`, top:`${f.y}%`, width:`${f.w}%`, height:`${f.h}%`, zIndex:10 }}>
                    <StudentField field={f} value={getAnswer(pg.id, f.id)} onChange={v => setAnswer(pg.id, f.id, v)} submitted={false} />
                  </div>
                ))}
              </div>
              {/* Page progress bar */}
              <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                <span>{pageAnswered}/{pageGradable.length} {pageGradable.length === 1 ? 'question' : 'questions'} answered on this page</span>
                <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${pageGradable.length ? (pageAnswered/pageGradable.length)*100 : 0}%` }} />
                </div>
              </div>
            </div>
          )}

          {/* Page navigation */}
          {pages.length > 1 && (
            <div className="flex items-center justify-between">
              <button onClick={() => setActivePage(p => Math.max(0, p-1))} disabled={activePage === 0}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-gray-200 text-sm font-semibold text-gray-600 hover:border-indigo-300 disabled:opacity-40 transition-colors">
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              {activePage < pages.length - 1 ? (
                <button onClick={() => setActivePage(p => p + 1)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl btn-primary text-sm">
                  Next Page <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button onClick={handleSubmit} disabled={submitting}
                  className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : '🎯'} Submit All
                </button>
              )}
            </div>
          )}

          {/* Submit (single page) */}
          {pages.length === 1 && !submitOnTop && (
            <div className="card p-5 text-center">
              <p className="text-gray-500 text-sm mb-4">{answered < totalFields ? `${totalFields - answered} questions remaining` : '✅ All done! Ready to submit?'}</p>
              <button onClick={handleSubmit} disabled={submitting}
                className="btn-primary px-10 py-3.5 flex items-center justify-center gap-2 mx-auto text-base">
                {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : '🎯'} {submitting ? 'Submitting...' : 'Submit Worksheet'}
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // ── Phase 3: Result + Report Card ─────────────────────────────────────────
  if (phase === 'result' && result) {
    const pct = result.percentage
    const info = getGradeInfo(pct)
    // Only gradable fields count toward correct/wrong — text/heading/image/highlight/link auto-pass.
    const gradableIds = new Set(
      pages.flatMap(pg => pg.fields.filter(f => !DISPLAY_ONLY.has(f.fieldType)).map(f => f.id))
    )
    const gradableAnswers = result.answers.filter(a => gradableIds.has(a.fieldId))
    const correct = gradableAnswers.filter(a => a.isCorrect).length
    const wrong = gradableAnswers.length - correct
    const today = new Date().toLocaleDateString('en-IN', { day:'2-digit', month:'long', year:'numeric' })

    const handleDownload = () => {
      document.body.classList.add('printing-report')
      setTimeout(() => {
        window.print()
        setTimeout(() => document.body.classList.remove('printing-report'), 200)
      }, 50)
    }

    return (
      <div className={embedded ? 'py-2' : 'min-h-screen bg-gray-50 py-8 px-4'}>
        <div className="max-w-2xl mx-auto space-y-5 report-print-area">
          {onBack && (
            <button
              onClick={onBack}
              className="no-print flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Worksheets
            </button>
          )}
          {pct >= 85 && (
            <div className="card p-5 text-center bg-gradient-to-r from-yellow-400 to-amber-500 border-0 text-white">
              <div className="text-4xl mb-2 animate-bounce">🎉</div>
              <h2 className="text-xl font-extrabold mb-1">Congratulations, {result.studentName}!</h2>
              <p className="text-yellow-100 text-sm">You scored <strong>{pct}%</strong> — Amazing work! ⭐</p>
              <div className="flex justify-center gap-2 mt-3 text-xl">
                {['🌟','🏆','🎊','🥇','🎯'].map((e,i) => <span key={i} className="animate-bounce" style={{ animationDelay:`${i*.1}s` }}>{e}</span>)}
              </div>
            </div>
          )}

          {/* Report Card */}
          <div className={`card overflow-hidden border-2 ${info.border}`}>
            <div className={`bg-gradient-to-r ${info.bg} p-6 text-center border-b ${info.border}`}>
              <div className="flex items-center justify-center gap-2 mb-1">
                <img src="/oratricsmathx.png" alt="Oratrics MathX" className="h-5 w-auto object-contain" />
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: info.color }}>Oratrics Work Sheet — Report Card</span>
              </div>
              <div className="text-5xl mb-2">{info.emoji}</div>
              <h1 className="text-2xl font-extrabold text-gray-900">{info.label}</h1>
              <p className="text-gray-500 text-sm mt-1">{result.studentName} • {today}</p>
            </div>

            {/* Score ring */}
            <div className="p-6 text-center border-b border-gray-100">
              <div className="relative inline-flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#f3f4f6" strokeWidth="10" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke={info.color} strokeWidth="10"
                    strokeDasharray={`${2*Math.PI*50}`} strokeDashoffset={`${2*Math.PI*50*(1-pct/100)}`}
                    strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1.5s ease' }} />
                </svg>
                <div className="absolute text-center">
                  <div className="text-3xl font-extrabold text-gray-900">{pct}%</div>
                  <div className="text-xs text-gray-500">{result.totalScore}/{result.maxScore} pts</div>
                </div>
              </div>
              <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold text-white" style={{ background: info.color }}>
                <Trophy className="w-4 h-4" /> Grade {info.grade}
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-gray-100">
              {[['✓ Correct', correct, 'text-green-600'], ['✗ Wrong', wrong, 'text-red-500'], ['⏱ Time', fmt(elapsed), 'text-indigo-600']].map(([label, val, cls]) => (
                <div key={String(label)} className="p-4 text-center">
                  <div className={`text-2xl font-bold ${cls}`}>{val}</div>
                  <div className="text-xs text-gray-500">{label}</div>
                </div>
              ))}
            </div>

            {/* Answer review — per page */}
            <div className="border-t border-gray-100 p-4">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Review Answers</p>
              {pages.length > 1 && (
                <div className="flex gap-1.5 mb-3 overflow-x-auto">
                  {pages.map((_, i) => (
                    <button key={i} onClick={() => setResultPage(i)}
                      className={`flex-shrink-0 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${resultPage === i ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                      Pg {i + 1}
                    </button>
                  ))}
                </div>
              )}
              {(() => {
                const pg = pages[resultPage]
                if (!pg) return null
                return (
                  <div className="relative w-full" style={{ paddingBottom: `${(1/(pg.aspectRatio||1.414))*100}%` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={pg.imageUrl} alt="" className="absolute inset-0 w-full h-full object-contain" />
                    {pg.fields.map(f => {
                      const ans = result.answers.find(a => a.fieldId === f.id)
                      return (
                        <div key={f.id} className="absolute" style={{ left:`${f.x}%`, top:`${f.y}%`, width:`${f.w}%`, height:`${f.h}%`, zIndex:10 }}>
                          <StudentField field={f} value={ans?.answer || ''} onChange={() => {}} submitted={true} isCorrect={ans?.isCorrect} />
                        </div>
                      )
                    })}
                  </div>
                )
              })()}
              {/* Correct answers key — only gradable questions */}
              <div className="flex flex-wrap gap-1.5 mt-3">
                {pages[resultPage]?.fields
                  .filter(f => !DISPLAY_ONLY.has(f.fieldType))
                  .map((f, i) => {
                    const ans = result.answers.find(a => a.fieldId === f.id)
                    return (
                      <div key={f.id} className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border ${ans?.isCorrect ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
                        <span className="w-4 h-4 rounded-full bg-white flex items-center justify-center" style={{ fontSize: 8 }}>{i+1}</span>
                        {ans?.isCorrect ? '✓' : `✗ → ${f.correctAnswer}`}
                      </div>
                    )
                  })}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 text-center">
              <p className="text-sm text-gray-600 italic">
                {pct >= 85 ? `"Fantastic work, ${result.studentName}! ⭐"` : pct >= 60 ? `"Good effort! A little more practice 💪"` : `"Don't give up! Every attempt makes you stronger 🌟"`}
              </p>
            </div>
          </div>

          {pct >= 85 && (
            <div className="card p-4 text-center bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200">
              <Zap className="w-5 h-5 text-indigo-500 mx-auto mb-1" />
              <p className="text-sm font-semibold text-indigo-700">🎖️ You earned the <strong>Math Star</strong> badge for scoring 85%+!</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 no-print">
            <button onClick={() => { setAnswers({}); setPhase(preview || initialName ? 'solving' : 'enter'); setResult(null); setCelebrated(false) }}
              className="flex items-center justify-center gap-1.5 py-3 border-2 border-gray-200 rounded-xl font-semibold text-gray-700 hover:border-indigo-300 text-sm">
              <RotateCcw className="w-4 h-4" /> Try Again
            </button>
            <button onClick={handleDownload}
              className="flex items-center justify-center gap-1.5 py-3 border-2 border-indigo-200 bg-indigo-50 rounded-xl font-semibold text-indigo-700 hover:bg-indigo-100 text-sm">
              <Download className="w-4 h-4" /> Download
            </button>
            <button onClick={() => navigator.clipboard.writeText(window.location.href)
                .then(() => toast.success('Link copied — share with friends! 🎯', { duration: 2500 }))}
              className="btn-primary flex items-center justify-center gap-1.5 py-3 text-sm">
              <Share2 className="w-4 h-4" /> Share
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}
