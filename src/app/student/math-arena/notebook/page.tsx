'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Image from 'next/image'
import {
  Eraser, Trash2, Loader2, Sparkles, Save, X, Clock, Link2,
  Undo2, Redo2, Highlighter as HighlighterIcon, PenLine,
  AlignJustify, Grid3x3, Grip, Circle, CalendarDays, Filter,
  Keyboard as KeyboardIcon, Delete, ArrowBigUp, Minus, Square,
  FilePlus2, ChevronLeft, ChevronRight, Layers,
} from 'lucide-react'
import toast from 'react-hot-toast'

interface Doubt {
  id: string
  concept: string
  firstQuestion: string
}

interface PenNote {
  _id: string
  title: string
  imageUrl: string
  linkedTo: 'freeform' | 'doubt'
  doubtId: string | null
  aiCheck: {
    status: 'none' | 'solved' | 'failed'
    extractedQuestion: string
    steps: string[]
    finalAnswer: string
    concept: string
    errorMessage: string
  }
  notebookId: string | null
  pageIndex: number
  createdAt: string
}

type Tool = 'pen' | 'highlighter' | 'eraser' | 'text' | 'line' | 'rect' | 'circle'
const SHAPE_TOOLS: Tool[] = ['line', 'rect', 'circle']
type BrushSize = 'thin' | 'medium' | 'thick'
type PaperStyle = 'plain' | 'ruled' | 'grid' | 'dotted'
type GalleryFilter = 'all' | 'doubt' | 'ai'

const COLORS = ['#1f2937', '#dc2626', '#2563eb', '#16a34a', '#d97706']
const BASE_WIDTH = 3
const SIZE_MULTIPLIER: Record<BrushSize, number> = { thin: 1, medium: 1.8, thick: 3 }
const FONT_SIZE: Record<BrushSize, number> = { thin: 16, medium: 22, thick: 30 }
const MAX_UNDO = 25

/** Reads a fetch Response as JSON without throwing a cryptic parse error when the server
 *  answers with a plain-text failure page (e.g. a 500 with no JSON body). */
async function safeJson(res: Response) {
  const text = await res.text()
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new Error(`Server error (${res.status})`)
  }
}

const PAPER_STYLES: { key: PaperStyle; label: string; icon: typeof AlignJustify }[] = [
  { key: 'plain', label: 'Plain', icon: Circle },
  { key: 'ruled', label: 'Ruled', icon: AlignJustify },
  { key: 'grid', label: 'Grid', icon: Grid3x3 },
  { key: 'dotted', label: 'Dotted', icon: Grip },
]

const KEYBOARD_ROWS = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
]

/** Paints the page background — plain white, or one of the paper styles — then leaves the context ready to draw on top. */
function paintPaper(ctx: CanvasRenderingContext2D, w: number, h: number, style: PaperStyle) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  if (style === 'plain') return

  ctx.save()
  if (style === 'ruled') {
    const gap = 28
    ctx.strokeStyle = '#C7D2FE'
    ctx.lineWidth = 1
    for (let y = gap; y < h; y += gap) {
      ctx.beginPath()
      ctx.moveTo(0, y + 0.5)
      ctx.lineTo(w, y + 0.5)
      ctx.stroke()
    }
    ctx.strokeStyle = '#FCA5A5'
    ctx.beginPath()
    ctx.moveTo(32.5, 0)
    ctx.lineTo(32.5, h)
    ctx.stroke()
  } else if (style === 'grid') {
    const gap = 20
    ctx.strokeStyle = '#E5E7EB'
    ctx.lineWidth = 1
    for (let x = gap; x < w; x += gap) {
      ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke()
    }
    for (let y = gap; y < h; y += gap) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke()
    }
  } else if (style === 'dotted') {
    const gap = 20
    ctx.fillStyle = '#D1D5DB'
    for (let x = gap; x < w; x += gap) {
      for (let y = gap; y < h; y += gap) {
        ctx.beginPath()
        ctx.arc(x, y, 1, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.restore()
}

/** Draws a line/rectangle/circle from `start` to `end` — the shape tools' live drag preview and final commit are the same call. */
function drawShape(ctx: CanvasRenderingContext2D, kind: 'line' | 'rect' | 'circle', start: { x: number; y: number }, end: { x: number; y: number }, strokeStyle: string, lineWidth: number) {
  ctx.globalAlpha = 1
  ctx.strokeStyle = strokeStyle
  ctx.lineWidth = lineWidth
  ctx.beginPath()
  if (kind === 'line') {
    ctx.moveTo(start.x, start.y)
    ctx.lineTo(end.x, end.y)
  } else if (kind === 'rect') {
    ctx.rect(start.x, start.y, end.x - start.x, end.y - start.y)
  } else {
    const rx = Math.abs(end.x - start.x) / 2
    const ry = Math.abs(end.y - start.y) / 2
    ctx.ellipse((start.x + end.x) / 2, (start.y + end.y) / 2, rx, ry, 0, 0, Math.PI * 2)
  }
  ctx.stroke()
}

export default function NotebookPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null)
  const drawingRef = useRef(false)
  const lastPointRef = useRef<{ x: number; y: number } | null>(null)
  const hasInkRef = useRef(false)
  const undoStackRef = useRef<ImageData[]>([])
  const redoStackRef = useRef<ImageData[]>([])
  const shapeStartRef = useRef<{ x: number; y: number } | null>(null)
  const shapeSnapshotRef = useRef<ImageData | null>(null)

  const [color, setColor] = useState(COLORS[0])
  const [tool, setTool] = useState<Tool>('pen')
  const [brushSize, setBrushSize] = useState<BrushSize>('medium')
  const [paperStyle, setPaperStyle] = useState<PaperStyle>('plain')
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const [title, setTitle] = useState('')
  const [aiCheck, setAiCheck] = useState(false)
  const [linkedDoubtId, setLinkedDoubtId] = useState('')
  const [doubts, setDoubts] = useState<Doubt[]>([])
  const [saving, setSaving] = useState(false)

  const [notes, setNotes] = useState<PenNote[]>([])
  const [loadingNotes, setLoadingNotes] = useState(true)
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('all')
  const [viewing, setViewing] = useState<PenNote | null>(null)

  const [notebookSessionId, setNotebookSessionId] = useState<string | null>(null)
  const [currentPageIndex, setCurrentPageIndex] = useState(0)

  const [viewingPages, setViewingPages] = useState<PenNote[]>([])
  const [viewingIndex, setViewingIndex] = useState(0)

  const [showKeyboard, setShowKeyboard] = useState(false)
  const [keyboardShift, setKeyboardShift] = useState(false)
  const [textCursor, setTextCursor] = useState<{ x: number; y: number } | null>(null)
  const textWidthStackRef = useRef<number[]>([])
  const textLineStartXRef = useRef(0)

  const loadNotes = useCallback(() => {
    fetch('/api/notebook')
      .then((r) => r.json())
      .then((json) => { if (json.success) setNotes(json.data.notes) })
      .catch(() => toast.error('Could not load saved pages'))
      .finally(() => setLoadingNotes(false))
  }, [])

  useEffect(() => { loadNotes() }, [loadNotes])

  useEffect(() => {
    fetch('/api/doubt-solver')
      .then((r) => r.json())
      .then((json) => { if (json.success) setDoubts(json.data.doubts) })
      .catch(() => {})
  }, [])

  // Canvas is backed at devicePixelRatio resolution so strokes stay crisp,
  // but all drawing coordinates below are in CSS pixels (ctx.scale handles it).
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // clientWidth/Height can still be 0 on the very first effect tick (e.g.
    // a route transition that hasn't finished laying out) — a ResizeObserver
    // guarantees we size the backing bitmap from real dimensions instead of
    // silently ending up with a 0x0 canvas. Disconnects after the first real
    // size so a later resize doesn't wipe strokes already drawn.
    const observer = new ResizeObserver((entries) => {
      const { width: cssWidth, height: cssHeight } = entries[0].contentRect
      if (cssWidth === 0 || cssHeight === 0) return

      const dpr = window.devicePixelRatio || 1
      canvas.width = cssWidth * dpr
      canvas.height = cssHeight * dpr

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      paintPaper(ctx, cssWidth, cssHeight, 'plain')
      ctxRef.current = ctx

      observer.disconnect()
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  function pointFromEvent(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  /** Snapshots the canvas before a destructive change (a new stroke, a clear, a paper swap) so it can be undone. */
  function pushUndoSnapshot() {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (!canvas || !ctx) return
    undoStackRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    if (undoStackRef.current.length > MAX_UNDO) undoStackRef.current.shift()
    redoStackRef.current = []
    setCanUndo(true)
    setCanRedo(false)
  }

  function undo() {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (!canvas || !ctx || undoStackRef.current.length === 0) return
    redoStackRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    const prev = undoStackRef.current.pop()!
    ctx.putImageData(prev, 0, 0)
    if (undoStackRef.current.length === 0) hasInkRef.current = false
    setCanUndo(undoStackRef.current.length > 0)
    setCanRedo(true)
  }

  function redo() {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (!canvas || !ctx || redoStackRef.current.length === 0) return
    undoStackRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    const next = redoStackRef.current.pop()!
    ctx.putImageData(next, 0, 0)
    hasInkRef.current = true
    setCanUndo(true)
    setCanRedo(redoStackRef.current.length > 0)
  }

  /** Switches the active tool — leaving 'text' tears down the on-canvas cursor and keyboard panel. */
  function selectTool(t: Tool) {
    setTool(t)
    if (t === 'text') {
      setShowKeyboard(true)
    } else {
      setShowKeyboard(false)
      setTextCursor(null)
    }
  }

  /** Draws one character onto the canvas at the text cursor and advances it — the on-canvas
   *  equivalent of a stroke, so it gets its own undo snapshot like pen/highlighter input does. */
  const insertChar = useCallback((ch: string) => {
    const ctx = ctxRef.current
    if (!ctx || !textCursor) return
    pushUndoSnapshot()
    ctx.font = `${FONT_SIZE[brushSize]}px sans-serif`
    ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = color
    ctx.fillText(ch, textCursor.x, textCursor.y)
    const w = ctx.measureText(ch).width
    textWidthStackRef.current.push(w)
    setTextCursor({ x: textCursor.x + w, y: textCursor.y })
    hasInkRef.current = true
  }, [textCursor, brushSize, color])

  /** Backspace in text mode: undo the last character's snapshot and walk the cursor back by its width. */
  const eraseLastChar = useCallback(() => {
    const w = textWidthStackRef.current.pop()
    if (w === undefined || !textCursor) return
    undo()
    setTextCursor({ x: textCursor.x - w, y: textCursor.y })
  }, [textCursor])

  const newTextLine = useCallback(() => {
    if (!textCursor) return
    textWidthStackRef.current = []
    setTextCursor({ x: textLineStartXRef.current, y: textCursor.y + FONT_SIZE[brushSize] * 1.4 })
  }, [textCursor, brushSize])

  // Physical-keyboard shortcuts for the drawing tools, plus direct typing onto the canvas
  // when the text tool is active. Skipped while a text field (title, etc.) has focus so
  // normal typing isn't hijacked.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (typing) return

      const meta = e.ctrlKey || e.metaKey
      if (meta && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (meta && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
        return
      }

      if (tool === 'text') {
        if (e.key === 'Escape') { e.preventDefault(); selectTool('pen'); return }
        if (!textCursor) return
        if (e.key === 'Backspace') { e.preventDefault(); eraseLastChar(); return }
        if (e.key === 'Enter') { e.preventDefault(); newTextLine(); return }
        if (e.key.length === 1 && !meta) { e.preventDefault(); insertChar(e.key); return }
        return
      }

      switch (e.key.toLowerCase()) {
        case 'p': selectTool('pen'); break
        case 'h': selectTool('highlighter'); break
        case 'e': selectTool('eraser'); break
        case '1': setBrushSize('thin'); break
        case '2': setBrushSize('medium'); break
        case '3': setBrushSize('thick'); break
        case 'escape': if (viewing) setViewing(null); break
        default: break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [viewing, tool, textCursor, brushSize, color, insertChar, eraseLastChar, newTextLine])

  /** Drives the on-screen keyboard panel — same insertion path as a physical keyboard. */
  function pressKeyboardKey(key: string) {
    insertChar(keyboardShift ? key.toUpperCase() : key)
  }

  function pressKeyboardBackspace() {
    eraseLastChar()
  }

  function pressKeyboardSpace() {
    insertChar(' ')
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (tool === 'text') {
      const point = pointFromEvent(e)
      textWidthStackRef.current = []
      textLineStartXRef.current = point.x
      setTextCursor(point)
      return
    }
    try {
      // Throws NotFoundError if the pointer is already inactive by the time
      // this runs (e.g. a very fast click/tap) — capture is just a nice-to-
      // have for tracking outside the canvas bounds, drawing still works via
      // normal bubbling without it, so a failure here shouldn't block it.
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // ignore
    }
    pushUndoSnapshot()
    if (SHAPE_TOOLS.includes(tool)) {
      shapeStartRef.current = pointFromEvent(e)
      shapeSnapshotRef.current = undoStackRef.current[undoStackRef.current.length - 1] ?? null
    }
    drawingRef.current = true
    lastPointRef.current = pointFromEvent(e)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return
    const ctx = ctxRef.current
    if (!ctx) return

    const point = pointFromEvent(e)
    const sizeMult = SIZE_MULTIPLIER[brushSize]

    if (SHAPE_TOOLS.includes(tool) && shapeStartRef.current && shapeSnapshotRef.current) {
      // Re-paint the pre-drag snapshot on every move so the live preview
      // replaces itself instead of stacking up one shape per pixel moved.
      ctx.putImageData(shapeSnapshotRef.current, 0, 0)
      drawShape(ctx, tool as 'line' | 'rect' | 'circle', shapeStartRef.current, point, color, BASE_WIDTH * sizeMult)
      lastPointRef.current = point
      hasInkRef.current = true
      return
    }

    const last = lastPointRef.current
    if (!last) return
    // Real pressure from a stylus (pointerType 'pen'); mouse/touch report 0,
    // so those fall back to a comfortable mid-weight line instead of nothing.
    const pressure = e.pressure > 0 ? e.pressure : 0.5

    if (tool === 'eraser') {
      ctx.globalAlpha = 1
      ctx.lineWidth = BASE_WIDTH * sizeMult * 4
      ctx.strokeStyle = '#ffffff'
    } else if (tool === 'highlighter') {
      ctx.globalAlpha = 0.35
      ctx.lineWidth = BASE_WIDTH * sizeMult * 2.5
      ctx.strokeStyle = color
    } else {
      ctx.globalAlpha = 1
      ctx.lineWidth = BASE_WIDTH * sizeMult * pressure
      ctx.strokeStyle = color
    }

    ctx.beginPath()
    ctx.moveTo(last.x, last.y)
    ctx.lineTo(point.x, point.y)
    ctx.stroke()
    ctx.globalAlpha = 1

    lastPointRef.current = point
    hasInkRef.current = true
  }

  function handlePointerUp() {
    drawingRef.current = false
    lastPointRef.current = null
    shapeStartRef.current = null
    shapeSnapshotRef.current = null
  }

  function clearCanvas() {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (!canvas || !ctx) return
    pushUndoSnapshot()
    paintPaper(ctx, canvas.clientWidth, canvas.clientHeight, paperStyle)
    hasInkRef.current = false
  }

  function selectPaperStyle(style: PaperStyle) {
    setPaperStyle(style)
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (!canvas || !ctx) return
    pushUndoSnapshot()
    paintPaper(ctx, canvas.clientWidth, canvas.clientHeight, style)
    hasInkRef.current = false
  }

  /** After a successful save — fresh page, fresh undo history (the old strokes are already safely stored). */
  function resetForNextPage() {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    if (canvas && ctx) paintPaper(ctx, canvas.clientWidth, canvas.clientHeight, paperStyle)
    hasInkRef.current = false
    undoStackRef.current = []
    redoStackRef.current = []
    setCanUndo(false)
    setCanRedo(false)
  }

  /** Shared by "Save page" (finishes) and "Save & add page" (keeps the notebook session going). */
  async function performSave(continueSession: boolean) {
    if (!hasInkRef.current) {
      toast.error('Draw something first')
      return
    }
    const canvas = canvasRef.current
    if (!canvas) return

    setSaving(true)
    try {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('Could not export the page')

      // A session id ties multiple pages into one notebook — generated on
      // the first page of a session and reused for every page after.
      const sessionId = notebookSessionId
        ?? (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)

      const fd = new FormData()
      fd.append('page', blob, 'page.png')
      if (title.trim()) fd.append('title', title.trim())
      if (linkedDoubtId) fd.append('doubtId', linkedDoubtId)
      if (aiCheck) fd.append('aiCheck', 'true')
      fd.append('notebookId', sessionId)
      fd.append('pageIndex', String(currentPageIndex))

      const res = await fetch('/api/notebook', { method: 'POST', body: fd })
      const json = await safeJson(res)
      if (!res.ok || !json.success) throw new Error(json.error || `Could not save (${res.status})`)

      resetForNextPage()
      if (continueSession) {
        toast.success(`Page ${currentPageIndex + 1} saved — keep going`)
        setNotebookSessionId(sessionId)
        setCurrentPageIndex((i) => i + 1)
      } else {
        toast.success(aiCheck ? 'Saved — AI checked it too' : 'Page saved')
        setNotebookSessionId(null)
        setCurrentPageIndex(0)
        setTitle('')
        setLinkedDoubtId('')
      }
      loadNotes()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  const savePage = () => performSave(false)
  const addPage = () => performSave(true)

  async function deleteNote(id: string) {
    try {
      const res = await fetch(`/api/notebook/${id}`, { method: 'DELETE' })
      const json = await safeJson(res)
      if (!res.ok || !json.success) throw new Error(json.error || `Could not delete (${res.status})`)
      setNotes((prev) => prev.filter((n) => n._id !== id))
      if (viewing?._id === id) {
        setViewing(null)
        setViewingPages([])
        setViewingIndex(0)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    }
  }

  /** Opens the viewer — if this page belongs to a multi-page notebook, fetches every sibling page for Prev/Next navigation. */
  async function openViewing(n: PenNote) {
    setViewing(n)
    setViewingPages([n])
    setViewingIndex(0)
    if (!n.notebookId) return
    try {
      const res = await fetch(`/api/notebook/by-notebook/${n.notebookId}`)
      const json = await safeJson(res)
      if (!res.ok || !json.success || !json.data.notes?.length) return
      const pages: PenNote[] = json.data.notes
      setViewingPages(pages)
      const idx = pages.findIndex((p) => p._id === n._id)
      setViewingIndex(idx >= 0 ? idx : 0)
    } catch {
      // Sibling fetch failing just means no Prev/Next — the single page still shows fine.
    }
  }

  function goToViewingPage(index: number) {
    if (index < 0 || index >= viewingPages.length) return
    setViewingIndex(index)
    setViewing(viewingPages[index])
  }

  const visibleNotes = notes.filter((n) => {
    if (galleryFilter === 'doubt') return n.linkedTo === 'doubt'
    if (galleryFilter === 'ai') return n.aiCheck.status === 'solved'
    return true
  })

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/notebook.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Notebook</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">Write or sketch out your working — with a stylus or your finger — and save the page.</p>
        </div>
      </div>

      <div className="card p-3">
        {/* ── Tool row: colors, pen/highlighter/eraser, brush size ── */}
        <div className="flex flex-wrap items-center gap-3 mb-2">
          <div className="flex items-center gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => { if (tool === 'eraser' || tool === 'text') selectTool('pen'); setColor(c) }}
                className={`w-7 h-7 rounded-full border-2 ${tool !== 'eraser' && tool !== 'text' && color === c ? 'border-gray-900' : 'border-transparent'}`}
                style={{ backgroundColor: c }}
                title={c}
              />
            ))}
          </div>

          <div className="flex items-center gap-1 bg-gray-100 rounded-full p-0.5">
            <button
              onClick={() => selectTool('pen')}
              title="Pen"
              className={`p-1.5 rounded-full ${tool === 'pen' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}
            >
              <PenLine className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => selectTool('highlighter')}
              title="Highlighter"
              className={`p-1.5 rounded-full ${tool === 'highlighter' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}
            >
              <HighlighterIcon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => selectTool('eraser')}
              title="Eraser"
              className={`p-1.5 rounded-full ${tool === 'eraser' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => selectTool(tool === 'text' ? 'pen' : 'text')}
              title="Type onto the page"
              className={`p-1.5 rounded-full ${tool === 'text' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}
            >
              <KeyboardIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-gray-100 rounded-full p-0.5">
            <button
              onClick={() => selectTool('line')}
              title="Line"
              className={`p-1.5 rounded-full ${tool === 'line' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => selectTool('rect')}
              title="Rectangle"
              className={`p-1.5 rounded-full ${tool === 'rect' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}
            >
              <Square className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => selectTool('circle')}
              title="Circle"
              className={`p-1.5 rounded-full ${tool === 'circle' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}
            >
              <Circle className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 bg-gray-100 rounded-full p-0.5">
            {(['thin', 'medium', 'thick'] as BrushSize[]).map((s) => (
              <button
                key={s}
                onClick={() => setBrushSize(s)}
                title={s}
                className={`w-7 h-7 rounded-full flex items-center justify-center ${brushSize === s ? 'bg-white shadow-sm' : ''}`}
              >
                <span
                  className="rounded-full bg-gray-700"
                  style={{ width: s === 'thin' ? 4 : s === 'medium' ? 7 : 10, height: s === 'thin' ? 4 : s === 'medium' ? 7 : 10 }}
                />
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={undo}
              disabled={!canUndo}
              title="Undo"
              className="p-1.5 rounded-full border border-gray-200 text-gray-600 disabled:opacity-30 hover:bg-gray-50"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={redo}
              disabled={!canRedo}
              title="Redo"
              className="p-1.5 rounded-full border border-gray-200 text-gray-600 disabled:opacity-30 hover:bg-gray-50"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={clearCanvas}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          </div>
        </div>

        {/* ── Paper style row ── */}
        <div className="flex items-center gap-1.5 mb-3">
          {PAPER_STYLES.map((p) => {
            const Icon = p.icon
            return (
              <button
                key={p.key}
                onClick={() => selectPaperStyle(p.key)}
                title={p.label}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${
                  paperStyle === p.key ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-500'
                }`}
              >
                <Icon className="w-3 h-3" /> {p.label}
              </button>
            )
          })}
        </div>

        <div className="relative">
          <canvas
            ref={canvasRef}
            className={`w-full h-[32rem] rounded-xl border border-gray-200 touch-none bg-white ${tool === 'text' ? 'cursor-text' : ''}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          />
          {tool === 'text' && textCursor && (
            <div
              className="absolute w-0.5 animate-pulse pointer-events-none"
              style={{
                left: textCursor.x,
                top: textCursor.y - FONT_SIZE[brushSize],
                height: FONT_SIZE[brushSize] * 1.2,
                backgroundColor: color,
              }}
            />
          )}
        </div>

        {showKeyboard && (
          <div className="mt-3 p-2.5 rounded-xl border border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between mb-2 px-1">
              <p className="text-[11px] font-semibold text-gray-500 flex items-center gap-1">
                <KeyboardIcon className="w-3 h-3" /> Tap the page to place the cursor, then type
              </p>
              <button onClick={() => selectTool('pen')} className="text-gray-400 hover:text-gray-700">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              {KEYBOARD_ROWS.map((row, i) => (
                <div key={i} className="flex justify-center gap-1">
                  {row.map((k) => (
                    <button
                      key={k}
                      onClick={() => pressKeyboardKey(k)}
                      disabled={!textCursor}
                      className="flex-1 max-w-10 h-9 rounded-lg bg-white border border-gray-200 text-sm font-medium text-gray-800 shadow-sm hover:bg-gray-100 active:bg-gray-200 disabled:opacity-40"
                    >
                      {keyboardShift ? k.toUpperCase() : k}
                    </button>
                  ))}
                </div>
              ))}
              <div className="flex justify-center gap-1">
                <button
                  onClick={() => setKeyboardShift((v) => !v)}
                  title="Shift"
                  className={`flex-1 max-w-16 h-9 rounded-lg border text-sm font-medium flex items-center justify-center ${
                    keyboardShift ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <ArrowBigUp className="w-4 h-4" />
                </button>
                <button
                  onClick={pressKeyboardSpace}
                  disabled={!textCursor}
                  className="flex-[4] h-9 rounded-lg bg-white border border-gray-200 text-sm font-medium text-gray-800 shadow-sm hover:bg-gray-100 active:bg-gray-200 disabled:opacity-40"
                >
                  Space
                </button>
                <button
                  onClick={pressKeyboardBackspace}
                  disabled={!textCursor}
                  title="Backspace"
                  className="flex-1 max-w-16 h-9 rounded-lg bg-white border border-gray-200 text-sm font-medium text-gray-800 shadow-sm hover:bg-gray-100 active:bg-gray-200 disabled:opacity-40 flex items-center justify-center"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-start">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title this page (optional)"
            className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
          />

          {doubts.length > 0 && (
            <select
              value={linkedDoubtId}
              onChange={(e) => setLinkedDoubtId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm text-gray-700"
            >
              <option value="">Not linked to a doubt</option>
              {doubts.map((d) => (
                <option key={d.id} value={d.id}>Scratch work for: {d.concept || d.firstQuestion.slice(0, 40)}</option>
              ))}
            </select>
          )}

          <label className="flex items-center gap-2 text-sm text-gray-600 px-1 py-2">
            <input type="checkbox" checked={aiCheck} onChange={(e) => setAiCheck(e.target.checked)} />
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Check my work with AI
          </label>
        </div>

        {notebookSessionId && (
          <p className="mt-2 text-xs font-semibold text-indigo-600 flex items-center gap-1">
            <Layers className="w-3 h-3" /> Notebook in progress — page {currentPageIndex + 1}
          </p>
        )}

        <div className="mt-2 flex gap-2">
          <button
            onClick={addPage}
            disabled={saving}
            title="Save this page and start a new blank page in the same notebook"
            className="flex-1 py-2.5 rounded-xl border border-indigo-200 text-indigo-700 font-semibold disabled:opacity-50 flex items-center justify-center gap-2 hover:bg-indigo-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <FilePlus2 className="w-4 h-4" />}
            Save &amp; add page
          </button>
          <button
            onClick={savePage}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl gradient-primary text-white font-semibold disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? (aiCheck ? 'Saving & checking...' : 'Saving...') : notebookSessionId ? 'Save last page' : 'Save page'}
          </button>
        </div>
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
            <Clock className="w-4 h-4" /> Saved pages
          </h2>
          {notes.length > 0 && (
            <div className="flex items-center gap-1 bg-gray-100 rounded-full p-0.5">
              {([
                { key: 'all', label: 'All' },
                { key: 'doubt', label: 'Linked' },
                { key: 'ai', label: 'AI checked' },
              ] as { key: GalleryFilter; label: string }[]).map((f) => (
                <button
                  key={f.key}
                  onClick={() => setGalleryFilter(f.key)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 ${
                    galleryFilter === f.key ? 'bg-white shadow-sm text-indigo-700' : 'text-gray-500'
                  }`}
                >
                  {f.key === 'all' && <Filter className="w-3 h-3" />} {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {loadingNotes ? (
          <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
        ) : visibleNotes.length === 0 ? (
          <p className="text-sm text-gray-400">{notes.length === 0 ? 'No pages saved yet.' : 'Nothing matches this filter.'}</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {visibleNotes.map((n) => (
              <button key={n._id} onClick={() => openViewing(n)} className="card p-2 text-left hover:shadow-md transition-shadow">
                <div className="relative w-full h-24 rounded-lg overflow-hidden bg-gray-50 border border-gray-100">
                  <Image src={n.imageUrl} alt="" fill className="object-contain" unoptimized />
                  {n.pageIndex > 0 && (
                    <span className="absolute top-1 right-1 text-[9px] font-bold text-white bg-indigo-600/90 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                      <Layers className="w-2 h-2" /> Pg {n.pageIndex + 1}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-gray-800 truncate mt-1.5">{n.title || 'Untitled page'}</p>
                <div className="flex items-center justify-between mt-0.5">
                  <div className="flex items-center gap-1">
                    {n.linkedTo === 'doubt' && <Link2 className="w-3 h-3 text-indigo-400" />}
                    {n.aiCheck.status === 'solved' && (
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 rounded-full">AI</span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                    <CalendarDays className="w-2.5 h-2.5" />
                    {new Date(n.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {viewing && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={() => setViewing(null)}>
          <div className="card max-w-lg w-full max-h-[85vh] overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-3">
              <div>
                <p className="font-bold text-gray-900">{viewing.title || 'Untitled page'}</p>
                {viewingPages.length > 1 && (
                  <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> Page {viewingIndex + 1} of {viewingPages.length}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => deleteNote(viewing._id)} className="text-gray-400 hover:text-rose-600">
                  <Trash2 className="w-4 h-4" />
                </button>
                <button onClick={() => setViewing(null)} className="text-gray-400 hover:text-gray-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="relative">
              <div className="relative w-full h-64 rounded-xl overflow-hidden bg-gray-50 border border-gray-100">
                <Image src={viewing.imageUrl} alt="" fill className="object-contain" unoptimized />
              </div>
              {viewingPages.length > 1 && (
                <>
                  <button
                    onClick={() => goToViewingPage(viewingIndex - 1)}
                    disabled={viewingIndex === 0}
                    className="absolute left-1 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 shadow disabled:opacity-30 hover:bg-white"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => goToViewingPage(viewingIndex + 1)}
                    disabled={viewingIndex === viewingPages.length - 1}
                    className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 shadow disabled:opacity-30 hover:bg-white"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {viewing.aiCheck.status === 'solved' && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">AI read this as</p>
                <p className="text-sm font-semibold text-gray-900 mt-1">{viewing.aiCheck.extractedQuestion}</p>
                <div className="mt-3 space-y-1.5">
                  {viewing.aiCheck.steps.map((s, i) => (
                    <p key={i} className="text-sm text-gray-600">{i + 1}. {s}</p>
                  ))}
                </div>
                <p className="mt-3 text-sm font-bold text-gray-900">Answer: {viewing.aiCheck.finalAnswer}</p>
              </div>
            )}
            {viewing.aiCheck.status === 'failed' && (
              <p className="mt-4 pt-4 border-t border-gray-100 text-sm text-rose-600">{viewing.aiCheck.errorMessage || 'AI could not read this page.'}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
