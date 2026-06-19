'use client'

import { useState, useRef, useCallback } from 'react'
import {
  Save, Eye, Loader2, Trash2, Plus, X, ChevronLeft, ChevronRight,
  FileImage, Info, Bold, Italic, AlignLeft, AlignCenter, AlignRight,
  Printer,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { GRADES, SUBJECTS } from '@/lib/utils'
import type { IOverlayField, IOverlayPage, OverlayFieldType } from '@/models/Worksheet'
import EditorSidebar from './EditorSidebar'
import EditorField from './EditorField'
import PageActions from './PageActions'
import { TOOLS_BY_TYPE, DISPLAY_ONLY_TYPES } from './editorTools'
import KatexInline from './KatexInline'
import PrintableWorksheet from './PrintableWorksheet'
import ImagePicker from './ImagePicker'

// ── Types ──
interface Meta { title: string; grade: string; subject: string; topic: string; difficulty: string; description: string }
interface Props {
  initialData?: {
    _id?: string; title?: string; grade?: string; subject?: string; topic?: string
    difficulty?: string; description?: string; shareCode?: string
    overlayPages?: IOverlayPage[]
  }
  startBlank?: boolean
}

function genId() { return `f_${Date.now()}_${Math.random().toString(36).slice(2,7)}` }
function pageId() { return `p_${Date.now()}_${Math.random().toString(36).slice(2,7)}` }

function makeBlankPage(pageNumber: number): IOverlayPage {
  return { id: pageId(), imageUrl: '', aspectRatio: 1 / 1.414, pageNumber, fields: [] }
}

// PDF → images (uses pdfjs-dist worker)
async function pdfToImages(file: File): Promise<{ blob: Blob; aspect: number }[]> {
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`
  const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise
  const results: { blob: Blob; aspect: number }[] = []
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const vp = page.getViewport({ scale: 2.5 })
    const canvas = document.createElement('canvas')
    canvas.width = vp.width; canvas.height = vp.height
    const ctx = canvas.getContext('2d')!
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await page.render({ canvasContext: ctx as any, canvas, viewport: vp }).promise
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob(b => b ? res(b) : rej(), 'image/png', 0.92))
    results.push({ blob, aspect: vp.width / vp.height })
  }
  return results
}

async function uploadBlob(blob: Blob, name = 'page.png'): Promise<{ url: string; aspectRatio: number; width: number; height: number }> {
  const file = new File([blob], name, { type: blob.type || 'image/png' })
  const fd = new FormData()
  fd.append('image', file)
  const res = await fetch('/api/worksheets/upload-image', { method: 'POST', body: fd })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Upload failed')
  return data
}

export default function ImageOverlayEditor({ initialData, startBlank }: Props) {
  const [meta, setMeta] = useState<Meta>({
    title: initialData?.title || '', grade: initialData?.grade || '',
    subject: initialData?.subject || 'Mathematics', topic: initialData?.topic || '',
    difficulty: initialData?.difficulty || 'easy', description: initialData?.description || '',
  })
  const [pages, setPages] = useState<IOverlayPage[]>(() => {
    if (initialData?.overlayPages?.length) return initialData.overlayPages
    if (startBlank) return [makeBlankPage(1)]
    return []
  })
  const [snapGuides, setSnapGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] })
  const [activePage, setActivePage] = useState(0)
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [activeTool, setActiveTool] = useState<OverlayFieldType | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedId, setSavedId] = useState(initialData?._id || '')
  const [, setShareCode] = useState(initialData?.shareCode || '')

  const canvasRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const replaceFileRef = useRef<HTMLInputElement>(null)

  const currentPage = pages[activePage]
  const selectedField = currentPage?.fields.find(f => f.id === selectedFieldId) ?? null

  const updatePages = useCallback((updater: (ps: IOverlayPage[]) => IOverlayPage[]) => {
    setPages(ps => updater([...ps]))
  }, [])

  const updateField = useCallback((fieldId: string, updates: Partial<IOverlayField>) => {
    updatePages(ps => ps.map((pg, i) => i !== activePage ? pg : {
      ...pg, fields: pg.fields.map(f => f.id === fieldId ? { ...f, ...updates } : f)
    }))
  }, [activePage, updatePages])

  const removeField = useCallback((fieldId: string) => {
    updatePages(ps => ps.map((pg, i) => i !== activePage ? pg : {
      ...pg, fields: pg.fields.filter(f => f.id !== fieldId)
    }))
    if (selectedFieldId === fieldId) setSelectedFieldId(null)
  }, [activePage, updatePages, selectedFieldId])

  // ── Place a field on canvas ──
  function handleCanvasClick(e: React.MouseEvent) {
    if (!activeTool || !canvasRef.current) return
    const tool = TOOLS_BY_TYPE[activeTool]
    const rect = canvasRef.current.getBoundingClientRect()
    const cx = ((e.clientX - rect.left) / rect.width) * 100
    const cy = ((e.clientY - rect.top) / rect.height) * 100
    const w = tool.defaultSize.w
    const h = tool.defaultSize.h
    // Center on click point
    const x = Math.max(0, Math.min(100 - w, cx - w / 2))
    const y = Math.max(0, Math.min(100 - h, cy - h / 2))

    const field: IOverlayField = {
      id: genId(), x, y, w, h,
      label: String((currentPage?.fields.length || 0) + 1),
      correctAnswer: '',
      points: tool.isDisplayOnly ? 0 : 1,
      fieldType: activeTool,
      ...tool.defaultProps,
    }
    updatePages(ps => ps.map((pg, i) => i !== activePage ? pg : { ...pg, fields: [...pg.fields, field] }))
    setSelectedFieldId(field.id)
    setActiveTool(null)
    toast.success(`${tool.label} placed — drag corners to resize!`)
  }

  // ── Upload (initial / add pages) ──
  async function handleFiles(files: FileList | File[]) {
    const arr = Array.from(files)
    if (!arr.length) return
    setUploading(true)
    const newPages: IOverlayPage[] = []

    for (let i = 0; i < arr.length; i++) {
      const file = arr[i]
      try {
        if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
          setUploadProgress(`Rendering PDF "${file.name}"…`)
          const rendered = await pdfToImages(file)
          for (let p = 0; p < rendered.length; p++) {
            setUploadProgress(`Uploading page ${p + 1}/${rendered.length}…`)
            const { url, aspectRatio } = await uploadBlob(rendered[p].blob, `page_${p + 1}.png`)
            newPages.push({ id: pageId(), imageUrl: url, aspectRatio, pageNumber: pages.length + newPages.length + 1, fields: [] })
          }
        } else {
          setUploadProgress(`Uploading "${file.name}"…`)
          const { url, aspectRatio } = await uploadBlob(file, file.name)
          newPages.push({ id: pageId(), imageUrl: url, aspectRatio, pageNumber: pages.length + newPages.length + 1, fields: [] })
        }
      } catch (err) {
        toast.error(`Failed: ${err instanceof Error ? err.message : 'Unknown error'}`)
      }
    }

    setUploading(false)
    setUploadProgress('')
    if (newPages.length) {
      setPages(ps => {
        const updated = [...ps, ...newPages]
        setActivePage(updated.length - newPages.length)
        return updated
      })
      toast.success(`✅ ${newPages.length} page${newPages.length > 1 ? 's' : ''} added!`)
    }
  }

  // ── Replace current page's background ──
  async function handleReplaceImage(files: FileList | File[]) {
    const file = Array.from(files)[0]
    if (!file || !currentPage) return
    setUploading(true)
    try {
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        toast.error('PDFs replace as separate pages — use "Add Page" instead.')
        return
      }
      const { url, aspectRatio } = await uploadBlob(file, file.name)
      updatePages(ps => ps.map((pg, i) => i !== activePage ? pg : { ...pg, imageUrl: url, aspectRatio }))
      toast.success('Background replaced')
    } catch (err) {
      toast.error(`Failed: ${err instanceof Error ? err.message : 'Unknown'}`)
    } finally { setUploading(false) }
  }

  // ── Page operations ──
  function addBlankPage() {
    const newPage = makeBlankPage(pages.length + 1)
    setPages(ps => [...ps, newPage])
    setActivePage(pages.length)
    setSelectedFieldId(null)
    toast.success('Blank page added')
  }

  function duplicatePage() {
    if (!currentPage) return
    const copy: IOverlayPage = {
      ...currentPage,
      id: pageId(),
      pageNumber: pages.length + 1,
      fields: currentPage.fields.map(f => ({ ...f, id: genId() })),
    }
    updatePages(ps => {
      const next = [...ps]
      next.splice(activePage + 1, 0, copy)
      return next
    })
    setActivePage(p => p + 1)
    setSelectedFieldId(null)
    toast.success('Page duplicated')
  }

  function deletePage() {
    if (pages.length <= 1) { toast.error('Cannot delete the only page'); return }
    if (!confirm('Delete this page?')) return
    setPages(ps => ps.filter((_, i) => i !== activePage))
    setActivePage(p => Math.max(0, p - 1))
    setSelectedFieldId(null)
  }

  function movePage(dir: -1 | 1) {
    const target = activePage + dir
    if (target < 0 || target >= pages.length) return
    setPages(ps => {
      const next = [...ps]
      ;[next[activePage], next[target]] = [next[target], next[activePage]]
      return next
    })
    setActivePage(target)
  }

  // ── Save ──
  async function handleSave(status: 'draft' | 'pending_review') {
    if (!meta.title.trim()) { toast.error('Enter a title'); return }
    if (!meta.grade) { toast.error('Select a grade'); return }
    if (!pages.length) { toast.error('Upload at least one image or PDF page'); return }
    if (status === 'pending_review') {
      const gradedFields = pages.reduce((s, pg) =>
        s + pg.fields.filter(f => !DISPLAY_ONLY_TYPES.has(f.fieldType)).length, 0
      )
      if (gradedFields === 0) {
        toast.error('Place at least one question field before submitting'); return
      }
    }
    setSaving(true)
    try {
      const totalPoints = pages.reduce((s, pg) =>
        s + pg.fields.filter(f => !DISPLAY_ONLY_TYPES.has(f.fieldType)).reduce((fs, f) => fs + (f.points || 0), 0), 0
      )
      const body = { ...meta, worksheetType: 'image_overlay', overlayPages: pages, questions: [], totalPoints, status }
      const url = savedId ? `/api/worksheets/${savedId}` : '/api/worksheets'
      const res = await fetch(url, { method: savedId ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Save failed'); return }
      setSavedId(data.worksheet._id)
      setShareCode(data.worksheet.shareCode || '')
      toast.success(status === 'pending_review' ? '✅ Submitted for teacher review!' : '💾 Saved as draft')
    } finally { setSaving(false) }
  }

  // ── Stats ──
  const totalFields = pages.reduce((s, pg) => s + pg.fields.filter(f => !DISPLAY_ONLY_TYPES.has(f.fieldType)).length, 0)
  const totalPoints = pages.reduce((s, pg) =>
    s + pg.fields.filter(f => !DISPLAY_ONLY_TYPES.has(f.fieldType)).reduce((fs, f) => fs + (f.points || 0), 0), 0
  )

  return (
    <>
    {/* PRINT-ONLY view (hidden on screen, shown when window.print()) */}
    <PrintableWorksheet title={meta.title} pages={pages} blankAnswers={true} />

    <div className="flex h-full min-h-[calc(100vh-3rem)] bg-gray-50 no-print">

      {/* ── LEFT SIDEBAR (tools + guide) ── */}
      <EditorSidebar
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        onAddPage={() => fileRef.current?.click()}
        onAddBlankPage={addBlankPage}
        uploading={uploading}
      />

      {/* ── CENTER (metadata + canvas) ── */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="p-4 lg:p-6 space-y-4">
          {/* Metadata */}
          <div className="card p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Worksheet details</p>
              <button
                onClick={() => window.print()}
                disabled={pages.length === 0}
                className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 border border-gray-200 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                title="Print or save as PDF"
              >
                <Printer className="w-3.5 h-3.5" /> Print / PDF
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <input className="input-field text-base font-semibold" placeholder="Worksheet title *"
                  value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} />
              </div>
              <select className="input-field text-sm" value={meta.grade} onChange={e => setMeta({ ...meta, grade: e.target.value })}>
                <option value="">Grade *</option>
                {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
              </select>
              <select className="input-field text-sm" value={meta.difficulty} onChange={e => setMeta({ ...meta, difficulty: e.target.value })}>
                <option value="easy">🌟 Easy</option>
                <option value="medium">🔥 Medium</option>
                <option value="hard">💎 Hard</option>
              </select>
              <select className="input-field text-sm" value={meta.subject} onChange={e => setMeta({ ...meta, subject: e.target.value })}>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <input className="input-field text-sm" placeholder="Topic (optional)"
                value={meta.topic} onChange={e => setMeta({ ...meta, topic: e.target.value })} />
            </div>
          </div>

          {/* Upload zone (no pages yet) */}
          {pages.length === 0 && (
            <div className="grid md:grid-cols-2 gap-4">
              <div
                className={`card border-2 border-dashed cursor-pointer transition-colors ${uploading ? 'border-indigo-300' : 'border-gray-300 hover:border-indigo-400'}`}
                onClick={() => !uploading && fileRef.current?.click()}
                onDragOver={e => e.preventDefault()}
                onDrop={e => { e.preventDefault(); handleFiles(e.dataTransfer.files) }}
              >
                <div className="p-12 text-center">
                  {uploading ? (
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                      <p className="font-bold text-indigo-600">{uploadProgress || 'Processing…'}</p>
                    </div>
                  ) : (
                    <>
                      <FileImage className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                      <p className="font-bold text-gray-700 text-lg mb-1">Upload PDF / Image</p>
                      <p className="text-gray-400 text-sm">Drag & drop or click — all PDF pages extracted</p>
                    </>
                  )}
                </div>
              </div>
              <button onClick={addBlankPage}
                className="card border-2 border-dashed border-gray-300 hover:border-emerald-400 hover:bg-emerald-50/30 transition-colors p-12 text-center cursor-pointer">
                <div className="w-12 h-12 mx-auto mb-3 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 font-bold text-2xl">+</div>
                <p className="font-bold text-gray-700 text-lg mb-1">Start with a Blank Page</p>
                <p className="text-gray-400 text-sm">Design from scratch — text, images, questions</p>
              </button>
            </div>
          )}

          <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" multiple className="hidden"
            onChange={e => { if (e.target.files?.length) handleFiles(e.target.files); e.target.value = '' }} />
          <input ref={replaceFileRef} type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden"
            onChange={e => { if (e.target.files?.length) handleReplaceImage(e.target.files); e.target.value = '' }} />

          {/* Canvas */}
          {pages.length > 0 && (
            <div className="card overflow-hidden">
              {/* Page tabs */}
              <div className="flex items-center gap-1 p-2 bg-gray-50 border-b border-gray-100 overflow-x-auto">
                {pages.map((pg, idx) => (
                  <div key={pg.id} className="flex-shrink-0 group flex items-center">
                    <button
                      onClick={() => { setActivePage(idx); setSelectedFieldId(null) }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        activePage === idx ? 'bg-indigo-600 text-white shadow' : 'hover:bg-gray-200 text-gray-600'
                      }`}
                    >
                      Page {idx + 1}
                      {pg.fields.length > 0 && (
                        <span className={`ml-1 px-1.5 py-0.5 rounded-full text-xs ${activePage === idx ? 'bg-indigo-400 text-white' : 'bg-gray-300 text-gray-600'}`}>
                          {pg.fields.length}
                        </span>
                      )}
                    </button>
                    {pages.length > 1 && (
                      <button
                        onClick={() => {
                          if (confirm(`Delete page ${idx + 1}? ${pg.fields.length > 0 ? `${pg.fields.length} field${pg.fields.length === 1 ? '' : 's'} will be lost.` : ''}`)) {
                            setPages(ps => ps.filter((_, i) => i !== idx))
                            setActivePage(p => Math.max(0, p > idx ? p - 1 : p === idx ? Math.max(0, p - 1) : p))
                            setSelectedFieldId(null)
                            toast.success(`Page ${idx + 1} deleted`)
                          }
                        }}
                        className="opacity-0 group-hover:opacity-100 ml-0.5 w-5 h-5 rounded-full flex items-center justify-center text-red-500 hover:bg-red-100 hover:text-red-700 transition-all"
                        title={`Delete page ${idx + 1}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
                <button onClick={addBlankPage}
                  className="flex-shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-emerald-700 font-semibold hover:bg-emerald-50 border border-dashed border-emerald-300 transition-colors ml-1"
                  title="Add a blank page">
                  <Plus className="w-3 h-3" /> Blank
                </button>
                <button onClick={() => fileRef.current?.click()}
                  className="flex-shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-indigo-600 font-semibold hover:bg-indigo-50 border border-dashed border-indigo-300 transition-colors"
                  title="Upload PDF or image as a new page">
                  <Plus className="w-3 h-3" /> Upload
                </button>
                {uploading && <Loader2 className="w-4 h-4 animate-spin text-indigo-500 ml-2 flex-shrink-0" />}
                <div className="ml-auto">
                  <PageActions
                    canDeletePage={pages.length > 1}
                    canMoveLeft={activePage > 0}
                    canMoveRight={activePage < pages.length - 1}
                    onDuplicate={duplicatePage}
                    onReplaceImage={() => replaceFileRef.current?.click()}
                    onMoveLeft={() => movePage(-1)}
                    onMoveRight={() => movePage(1)}
                    onDelete={deletePage}
                  />
                </div>
              </div>

              {/* Active tool hint */}
              {activeTool && (
                <div className="flex items-center justify-between px-4 py-2 bg-indigo-600 text-white text-sm">
                  <span>
                    <span className="font-bold">{TOOLS_BY_TYPE[activeTool].label}</span> selected — Click anywhere on the worksheet to place it
                  </span>
                  <button onClick={() => setActiveTool(null)} className="hover:bg-indigo-500 rounded px-2 py-0.5 text-xs">Cancel</button>
                </div>
              )}

              {/* Canvas */}
              {currentPage && (
                <div
                  ref={canvasRef}
                  className={`relative w-full select-none ${activeTool ? 'cursor-crosshair' : ''}`}
                  style={{ paddingBottom: `${(1 / (currentPage.aspectRatio || 1.414)) * 100}%` }}
                  onClick={handleCanvasClick}
                >
                  {currentPage.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={currentPage.imageUrl} alt={`Page ${activePage + 1}`}
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none" draggable={false} />
                  ) : (
                    <div className="absolute inset-0 bg-white border border-gray-200" />
                  )}

                  {currentPage.fields.map((field, idx) => (
                    <EditorField
                      key={field.id}
                      field={field}
                      index={idx}
                      selected={selectedFieldId === field.id}
                      canvasEl={canvasRef.current}
                      otherRects={currentPage.fields
                        .filter(f => f.id !== field.id)
                        .map(f => ({ x: f.x, y: f.y, w: f.w, h: f.h }))}
                      onSelect={() => { setSelectedFieldId(field.id); setActiveTool(null) }}
                      onChange={updates => updateField(field.id, updates)}
                      onRemove={() => removeField(field.id)}
                      onGuidesChange={setSnapGuides}
                    />
                  ))}

                  {/* ── Snap-to-align guide lines (pink, fade in during drag/resize) ── */}
                  {snapGuides.x.map((px, i) => (
                    <div key={`gx-${i}`} className="pointer-events-none absolute"
                      style={{ left: `${px}%`, top: 0, bottom: 0, width: 1, background: '#EC4899', boxShadow: '0 0 0 1px rgba(236,72,153,0.25)', zIndex: 45 }} />
                  ))}
                  {snapGuides.y.map((py, i) => (
                    <div key={`gy-${i}`} className="pointer-events-none absolute"
                      style={{ top: `${py}%`, left: 0, right: 0, height: 1, background: '#EC4899', boxShadow: '0 0 0 1px rgba(236,72,153,0.25)', zIndex: 45 }} />
                  ))}

                  {/* Page nav arrows */}
                  {activePage > 0 && (
                    <button onClick={e => { e.stopPropagation(); setActivePage(p => p - 1); setSelectedFieldId(null) }}
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 shadow rounded-full flex items-center justify-center hover:bg-white z-20">
                      <ChevronLeft className="w-4 h-4 text-gray-700" />
                    </button>
                  )}
                  {activePage < pages.length - 1 && (
                    <button onClick={e => { e.stopPropagation(); setActivePage(p => p + 1); setSelectedFieldId(null) }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/90 shadow rounded-full flex items-center justify-center hover:bg-white z-20">
                      <ChevronRight className="w-4 h-4 text-gray-700" />
                    </button>
                  )}
                </div>
              )}

              <div className="px-4 py-2 bg-amber-50 border-t border-amber-100 flex items-center gap-2 text-xs text-amber-700">
                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                Pick a tool → click to place → drag corners to resize → drag body to move. <strong className="text-pink-600 ml-1">Pink guides</strong> appear when edges align. Hold <kbd className="px-1 rounded bg-white border border-amber-200 text-amber-700 font-mono text-[10px]">Alt</kbd> to disable snapping.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── RIGHT PANEL (publish + field config) ── */}
      <div className="w-72 flex-shrink-0 bg-white border-l border-gray-200 overflow-y-auto no-print">
        <div className="p-4 space-y-4">
          {/* Publish card */}
          <div>
            <h3 className="font-bold text-gray-900 mb-3 text-sm">Publish</h3>
            <div className="text-xs text-gray-500 space-y-1 mb-4">
              <div className="flex justify-between"><span>Pages</span><strong>{pages.length}</strong></div>
              <div className="flex justify-between"><span>Question fields</span><strong>{totalFields}</strong></div>
              <div className="flex justify-between"><span>Total points</span><strong>{totalPoints}</strong></div>
            </div>
            <div className="space-y-2">
              <button onClick={() => handleSave('draft')} disabled={saving}
                className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:border-indigo-300 transition-colors disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Draft
              </button>
              <button onClick={() => handleSave('pending_review')} disabled={saving}
                className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-50">
                <Eye className="w-4 h-4" /> Submit for Review
              </button>
              <p className="text-[11px] text-gray-400 text-center leading-relaxed">
                Once reviewed, teachers will publish your worksheet and share the link.
              </p>
            </div>
          </div>

          <div className="border-t border-gray-100 pt-4">
            {selectedField ? (
              <FieldEditor
                field={selectedField}
                fieldNumber={(currentPage?.fields.findIndex(f => f.id === selectedField.id) ?? 0) + 1}
                onChange={u => updateField(selectedField.id, u)}
                onDelete={() => removeField(selectedField.id)}
              />
            ) : (
              <div className="text-center py-8 text-gray-400">
                <Info className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-xs">Select a placed element to edit its options here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </>
  )
}

// ── Field config (right panel) ──
function FieldEditor({ field, fieldNumber, onChange, onDelete }: {
  field: IOverlayField
  fieldNumber: number
  onChange: (u: Partial<IOverlayField>) => void
  onDelete: () => void
}) {
  const tool = TOOLS_BY_TYPE[field.fieldType]

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
          <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-white text-xs ${tool.color}`}>
            {tool.isDisplayOnly ? 'T' : fieldNumber}
          </span>
          {tool.label}
        </h3>
        <button onClick={onDelete} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg transition-colors">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {field.fieldType === 'input' && (
        <>
          <Field label="Correct answer *">
            <input className="input-field text-sm font-bold text-indigo-700" placeholder="e.g. 6"
              value={field.correctAnswer} onChange={e => onChange({ correctAnswer: e.target.value })} autoFocus />
          </Field>
          <Field label="Placeholder hint (optional)">
            <input className="input-field text-sm" placeholder="e.g. Answer"
              value={field.placeholder || ''}
              onChange={e => onChange({ placeholder: e.target.value })} />
          </Field>
          <p className="text-[11px] text-gray-400 -mt-1">Shows as faint grey text inside the empty input box for the student. Leave empty for a blank box.</p>
        </>
      )}

      {field.fieldType === 'formula' && (
        <>
          <Field label="Correct answer (LaTeX) *">
            <input className="input-field text-sm font-mono font-bold text-violet-700"
              placeholder="e.g. \\frac{1}{2} or x^2 + 1"
              value={field.correctAnswer}
              onChange={e => onChange({ correctAnswer: e.target.value })} autoFocus />
          </Field>
          {field.correctAnswer && (
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Preview</label>
              <div className="border-2 border-violet-200 bg-violet-50 rounded-xl p-3 min-h-[3rem] flex items-center justify-center text-xl">
                <KatexInline tex={field.correctAnswer} />
              </div>
            </div>
          )}
          <Field label="Hint placeholder">
            <input className="input-field text-xs" placeholder="e.g. Type your answer in LaTeX"
              value={field.placeholder || ''}
              onChange={e => onChange({ placeholder: e.target.value })} />
          </Field>
          <div className="bg-violet-50 border border-violet-100 rounded-xl p-2.5 text-[11px] text-violet-700">
            <strong>Common LaTeX:</strong> <code>\frac{`{a}{b}`}</code> · <code>x^2</code> · <code>\sqrt{`{x}`}</code> · <code>\pi</code> · <code>\int</code> · <code>\sum</code>
          </div>
        </>
      )}

      {field.fieldType === 'truefalse' && (
        <Field label="Correct answer">
          <div className="flex gap-2">
            {['True', 'False'].map(v => (
              <button key={v} onClick={() => onChange({ correctAnswer: v })}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold border-2 transition-all ${field.correctAnswer === v ? (v === 'True' ? 'bg-green-500 text-white border-green-500' : 'bg-red-500 text-white border-red-500') : 'border-gray-200 hover:border-gray-300'}`}>
                {v === 'True' ? '✓ True' : '✗ False'}
              </button>
            ))}
          </div>
        </Field>
      )}

      {field.fieldType === 'mcq' && (
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-500 block">Options (click A/B/C/D to set correct)</label>
          {(field.options || ['', '', '', '']).map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <button
                onClick={() => onChange({ correctAnswer: opt })}
                className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center text-xs font-bold transition-all ${field.correctAnswer === opt ? 'bg-purple-500 border-purple-500 text-white' : 'border-gray-300 text-gray-500 hover:border-purple-300'}`}
              >{['A','B','C','D'][i]}</button>
              <input className="input-field text-xs py-1.5 flex-1" placeholder={`Option ${['A','B','C','D'][i]}`}
                value={opt}
                onChange={e => {
                  const newOpts = [...(field.options || ['','','',''])]
                  const wasCorrect = field.correctAnswer === opt
                  newOpts[i] = e.target.value
                  onChange({ options: newOpts, ...(wasCorrect ? { correctAnswer: e.target.value } : {}) })
                }} />
            </div>
          ))}
          {field.correctAnswer && <p className="text-xs text-green-600">✓ Correct: <strong>{field.correctAnswer}</strong></p>}
        </div>
      )}

      {field.fieldType === 'checkbox' && (
        <Field label="Correct state">
          <div className="flex gap-2">
            {['checked', 'unchecked'].map(v => (
              <button key={v} onClick={() => onChange({ correctAnswer: v })}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all ${field.correctAnswer === v ? 'bg-orange-500 text-white border-orange-500' : 'border-gray-200 hover:border-orange-300'}`}>
                {v === 'checked' ? '☑ Checked' : '☐ Unchecked'}
              </button>
            ))}
          </div>
        </Field>
      )}

      {field.fieldType === 'dropdown' && (
        <Field label="Options (one per line, * marks the correct one)">
          <textarea rows={4} className="input-field text-xs resize-none font-mono"
            placeholder={"Option 1\n*Correct Option\nOption 3"}
            value={(field.options || []).map(o => o === field.correctAnswer ? `*${o}` : o).join('\n')}
            onChange={e => {
              const lines = e.target.value.split('\n')
              const opts = lines.map(l => l.replace(/^\*/, ''))
              const correct = lines.find(l => l.startsWith('*'))?.replace(/^\*/, '') || ''
              onChange({ options: opts, correctAnswer: correct })
            }}
          />
          {field.correctAnswer && <p className="text-xs text-green-600 mt-1">✓ Correct: <strong>{field.correctAnswer}</strong></p>}
        </Field>
      )}

      {field.fieldType === 'speech' && (
        <div className="space-y-3">
          <Field label="Expected sentence / phrase *">
            <input className="input-field text-sm font-semibold text-fuchsia-700"
              placeholder="e.g. How are you?"
              value={field.correctAnswer}
              onChange={e => onChange({ correctAnswer: e.target.value })} autoFocus />
          </Field>
          <Field label="Mic hint (placeholder)">
            <input className="input-field text-xs"
              placeholder="e.g. Tap and say the sentence aloud"
              value={field.placeholder || ''}
              onChange={e => onChange({ placeholder: e.target.value })} />
          </Field>
          <Field label="Language">
            <select className="input-field text-xs"
              value={field.text || 'en-US'}
              onChange={e => onChange({ text: e.target.value })}>
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
              <option value="en-IN">English (India)</option>
              <option value="hi-IN">हिन्दी (Hindi)</option>
              <option value="es-ES">Español (Spain)</option>
              <option value="fr-FR">Français</option>
              <option value="de-DE">Deutsch</option>
              <option value="ja-JP">日本語</option>
              <option value="zh-CN">中文 (普通话)</option>
              <option value="ar-SA">العربية</option>
            </select>
          </Field>
          <Field label="Listening mode">
            <div className="grid grid-cols-2 gap-1.5">
              {([
                { v: '', label: 'Single phrase', desc: 'Stops after one phrase' },
                { v: 'continuous', label: 'Long answer', desc: 'Keeps mic open' },
              ] as const).map(m => (
                <button key={m.label}
                  onClick={() => onChange({ url: m.v })}
                  className={`p-2 rounded-lg text-left border-2 transition-colors ${
                    (field.url || '') === m.v ? 'border-fuchsia-400 bg-fuchsia-50' : 'border-gray-200 hover:border-gray-300'
                  }`}>
                  <div className="text-xs font-bold text-gray-900">{m.label}</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>
          </Field>
          <div className="bg-fuchsia-50 border border-fuchsia-100 rounded-xl p-2.5 text-[11px] text-fuchsia-700 space-y-1">
            <div><strong>Numbers tip:</strong> &ldquo;ten&rdquo;, &ldquo;das&rdquo;, &ldquo;25&rdquo;, &ldquo;twenty-five&rdquo; — all match when answer is &ldquo;10&rdquo; or &ldquo;25&rdquo;.</div>
            <div><strong>Browsers:</strong> Chrome / Edge / Safari work. Firefox falls back to typing.</div>
            <div><strong>Multiple speaks:</strong> tap mic again — each capture is appended to the answer.</div>
          </div>
        </div>
      )}

      {field.fieldType === 'wordsearch' && (
        <div className="space-y-3">
          <Field label="Words to find (one per line)">
            <textarea rows={5} className="input-field text-sm font-mono uppercase"
              placeholder={"CAT\nDOG\nBIRD\nFISH"}
              value={(field.options || []).join('\n')}
              onChange={e => onChange({ options: e.target.value.split('\n').map(w => w.trim()).filter(Boolean) })} />
          </Field>
          <Field label={`Grid size (5–20). Current: ${field.text || '10'}×${field.text || '10'}`}>
            <input type="range" min={5} max={20}
              value={parseInt(field.text || '10') || 10}
              onChange={e => onChange({ text: e.target.value })}
              className="w-full" />
          </Field>
          <div className="bg-rose-50 border border-rose-100 rounded-xl p-2.5 text-[11px] text-rose-700">
            <strong>Tip:</strong> Words are placed horizontally, vertically, and diagonally. Use letters only (A–Z). Words longer than grid size are skipped.
          </div>
        </div>
      )}

      {field.fieldType === 'dragdrop' && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500">Items and the category each belongs to:</p>
          {(field.options || []).map((pair, i) => {
            const [item, cat] = pair.split('|').map(s => s.trim())
            return (
              <div key={i} className="flex items-center gap-1.5">
                <input className="input-field text-xs py-1.5 flex-1" placeholder={`Item ${i+1}`}
                  value={item || ''}
                  onChange={e => {
                    const newOpts = [...(field.options || [])]
                    newOpts[i] = `${e.target.value}|${cat || ''}`
                    onChange({ options: newOpts })
                  }} />
                <span className="text-gray-400 text-sm">→</span>
                <input className="input-field text-xs py-1.5 flex-1" placeholder={`Category`}
                  value={cat || ''}
                  onChange={e => {
                    const newOpts = [...(field.options || [])]
                    newOpts[i] = `${item || ''}|${e.target.value}`
                    onChange({ options: newOpts })
                  }} />
                <button onClick={() => onChange({ options: (field.options || []).filter((_, j) => j !== i) })}
                  className="p-1 text-red-400 hover:text-red-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )
          })}
          <button onClick={() => onChange({ options: [...(field.options || []), '|'] })}
            className="text-xs text-cyan-600 font-semibold flex items-center gap-1 hover:text-cyan-700">
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
          <div className="bg-cyan-50 border border-cyan-100 rounded-xl p-2.5 text-[11px] text-cyan-700">
            <strong>Tip:</strong> Use the same category name to group items together. Students drag items into category bins.
          </div>
        </div>
      )}

      {field.fieldType === 'matchpairs' && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1 mb-1">
            <div className="text-center py-1 rounded bg-indigo-600 text-white text-xs font-bold">Column A</div>
            <div className="text-center py-1 rounded bg-purple-600 text-white text-xs font-bold">Column B</div>
          </div>
          {(field.options || []).map((pair, i) => {
            const [left, right] = pair.split('|').map(s => s.trim())
            return (
              <div key={i} className="flex items-center gap-1.5">
                <input className="input-field text-xs py-1.5 flex-1 text-center" placeholder={`A${i+1}`}
                  value={left || ''}
                  onChange={e => {
                    const newOpts = [...(field.options || [])]
                    newOpts[i] = `${e.target.value}|${right || ''}`
                    onChange({ options: newOpts })
                  }} />
                <span className="text-gray-400 text-sm">↔</span>
                <input className="input-field text-xs py-1.5 flex-1 text-center" placeholder={`B${i+1}`}
                  value={right || ''}
                  onChange={e => {
                    const newOpts = [...(field.options || [])]
                    newOpts[i] = `${left || ''}|${e.target.value}`
                    onChange({ options: newOpts })
                  }} />
                <button onClick={() => onChange({ options: (field.options || []).filter((_, j) => j !== i) })}
                  className="p-1 text-red-400 hover:text-red-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )
          })}
          <button onClick={() => onChange({ options: [...(field.options || []), '|'] })}
            className="text-xs text-teal-600 font-semibold flex items-center gap-1 hover:text-teal-700">
            <Plus className="w-3.5 h-3.5" /> Add Pair
          </button>
        </div>
      )}

      {(field.fieldType === 'text' || field.fieldType === 'heading' || field.fieldType === 'link') && (
        <>
          <Field label={field.fieldType === 'link' ? 'Label' : 'Content'}>
            <textarea rows={2} className="input-field text-sm resize-none"
              placeholder="Type your text…"
              value={field.text || ''}
              onChange={e => onChange({ text: e.target.value })} autoFocus />
          </Field>

          {field.fieldType === 'link' && (
            <Field label="URL">
              <input type="url" className="input-field text-xs" placeholder="https://…"
                value={field.url || ''}
                onChange={e => onChange({ url: e.target.value })} />
            </Field>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Field label="Font size (px)">
              <input type="number" min={8} max={64} className="input-field text-xs text-center py-1.5"
                value={field.fontSize || 14}
                onChange={e => onChange({ fontSize: parseInt(e.target.value) || 14 })} />
            </Field>
            <Field label="Color">
              <input type="color" className="w-full h-8 border border-gray-200 rounded cursor-pointer"
                value={field.color || '#1F2937'}
                onChange={e => onChange({ color: e.target.value })} />
            </Field>
          </div>

          <Field label="Style">
            <div className="grid grid-cols-2 gap-1">
              <button onClick={() => onChange({ fontWeight: field.fontWeight === 'bold' ? 'normal' : 'bold' })}
                className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${field.fontWeight === 'bold' ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                <Bold className="w-3.5 h-3.5 inline" /> Bold
              </button>
              <button onClick={() => onChange({ fontStyle: field.fontStyle === 'italic' ? 'normal' : 'italic' })}
                className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${field.fontStyle === 'italic' ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                <Italic className="w-3.5 h-3.5 inline" /> Italic
              </button>
            </div>
          </Field>

          <Field label="Alignment">
            <div className="grid grid-cols-3 gap-1">
              {([
                { v: 'left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                { v: 'center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                { v: 'right', icon: <AlignRight className="w-3.5 h-3.5" /> },
              ] as const).map(a => (
                <button key={a.v} onClick={() => onChange({ textAlign: a.v })}
                  className={`py-1.5 rounded-lg border flex items-center justify-center transition-colors ${field.textAlign === a.v ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                  {a.icon}
                </button>
              ))}
            </div>
          </Field>
        </>
      )}

      {field.fieldType === 'image' && (
        <ImageFieldConfig field={field} onChange={onChange} />
      )}

      {field.fieldType === 'emojiGroup' && (
        <EmojiGroupConfig field={field} onChange={onChange} />
      )}

      {field.fieldType === 'highlight' && (
        <Field label="Highlight color">
          <div className="flex gap-2 items-center">
            <input type="color" className="w-12 h-9 border border-gray-200 rounded cursor-pointer"
              value={hexFromRgba(field.bgColor) || '#FACC15'}
              onChange={e => onChange({ bgColor: hexToRgba(e.target.value, 0.35) })} />
            <input type="text" className="input-field text-xs flex-1 font-mono"
              value={field.bgColor || 'rgba(250, 204, 21, 0.35)'}
              onChange={e => onChange({ bgColor: e.target.value })} />
          </div>
          <p className="text-[11px] text-gray-400 mt-1">Tip: use semi-transparent rgba() to see the worksheet underneath.</p>
        </Field>
      )}

      {/* Size + points (skip points for display-only) */}
      <div className={`grid ${tool.isDisplayOnly ? 'grid-cols-2' : 'grid-cols-3'} gap-2 border-t border-gray-100 pt-3`}>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Width %</label>
          <input type="number" min={3} max={100} className="input-field text-xs text-center py-1.5"
            value={Math.round(field.w)} onChange={e => onChange({ w: parseFloat(e.target.value) || 10 })} />
        </div>
        <div>
          <label className="text-xs text-gray-400 mb-1 block">Height %</label>
          <input type="number" min={2} max={100} className="input-field text-xs text-center py-1.5"
            value={Math.round(field.h)} onChange={e => onChange({ h: parseFloat(e.target.value) || 6 })} />
        </div>
        {!tool.isDisplayOnly && (
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Pts</label>
            <input type="number" min={1} max={10} className="input-field text-xs text-center py-1.5"
              value={field.points} onChange={e => onChange({ points: parseInt(e.target.value) || 1 })} />
          </div>
        )}
      </div>

      <p className="text-[11px] text-gray-400 text-center">Drag corners to resize · drag element to move</p>
    </div>
  )
}

// ── Helper: split a string of emojis into individual characters,
// respecting compound emojis (zero-width joiners, skin tone modifiers).
function splitEmojis(text: string): string[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const seg = (Intl as any).Segmenter
  if (typeof seg === 'function') {
    try {
      const segmenter = new seg('en', { granularity: 'grapheme' })
      return Array.from(segmenter.segment(text), (s: { segment: string }) => s.segment)
        .filter(s => s.trim())
    } catch { /* fall through */ }
  }
  return Array.from(text).filter(s => s.trim())
}

const QUICK_EMOJI_PRESETS = [
  { label: '🍎 5', items: ['🍎', '🍎', '🍎', '🍎', '🍎'] },
  { label: '🐸 3', items: ['🐸', '🐸', '🐸'] },
  { label: '⭐ 4', items: ['⭐', '⭐', '⭐', '⭐'] },
  { label: '🔴🔵', items: ['🔴', '🔵', '🔴', '🔵'] },
  { label: '🟦🟥', items: ['🟦', '🟦', '🟥', '🟥'] },
  { label: '🍕 6', items: ['🍕', '🍕', '🍕', '🍕', '🍕', '🍕'] },
  { label: '➕➖', items: ['➕', '➖', '✖️', '➗'] },
  { label: '🪙 7', items: ['🪙', '🪙', '🪙', '🪙', '🪙', '🪙', '🪙'] },
]

const QUICK_ADD = ['🍎','🍌','🍊','🍇','🐸','🐶','🐱','🐝','⭐','❤️','🔴','🔵','🟢','🟡','🟦','🟥','🔺','🔷','🍕','🎂','🪙','💵','✏️','📚','➕','➖','✖️','➗','1️⃣','2️⃣','3️⃣','5️⃣','🔟','💯','✅','❌']

function EmojiGroupConfig({ field, onChange }: { field: IOverlayField; onChange: (u: Partial<IOverlayField>) => void }) {
  const items = field.options || []
  const [bulkText, setBulkText] = useState(items.join(''))

  function setItems(next: string[]) {
    onChange({ options: next })
    setBulkText(next.join(''))
  }

  function commitBulk() {
    setItems(splitEmojis(bulkText))
  }

  function addEmoji(e: string) {
    setItems([...items, e])
  }

  function removeEmoji(idx: number) {
    setItems(items.filter((_, i) => i !== idx))
  }

  function clear() {
    setItems([])
  }

  return (
    <div className="space-y-3">
      {/* Current contents */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-semibold text-gray-500">In this container ({items.length})</label>
          {items.length > 0 && (
            <button onClick={clear} className="text-[11px] text-red-500 font-semibold hover:text-red-700">Clear all</button>
          )}
        </div>
        <div className="border-2 border-amber-200 bg-amber-50/60 rounded-xl p-2 min-h-[3rem] flex flex-wrap gap-1.5">
          {items.length === 0 ? (
            <p className="text-xs text-amber-700 italic w-full text-center py-2">Empty — add emojis from below</p>
          ) : items.map((e, i) => (
            <button key={i} onClick={() => removeEmoji(i)}
              title="Click to remove"
              className="text-2xl hover:bg-red-100 hover:scale-105 transition-all rounded-md px-1 leading-none"
              style={{ lineHeight: 1 }}>
              {e}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk paste */}
      <Field label="Paste / type emojis (one container, in order)">
        <textarea rows={2} className="input-field text-xl resize-none leading-tight"
          placeholder="🍎🍎🍎🍎🍎"
          value={bulkText}
          onChange={e => setBulkText(e.target.value)}
          onBlur={commitBulk} />
        <p className="text-[11px] text-gray-400 mt-1">Tip: paste from your phone&apos;s emoji keyboard, or click items above to remove.</p>
      </Field>

      {/* Quick add palette */}
      <Field label="Quick add">
        <div className="grid grid-cols-9 gap-0.5">
          {QUICK_ADD.map(e => (
            <button key={e} onClick={() => addEmoji(e)}
              className="aspect-square flex items-center justify-center text-xl rounded hover:bg-amber-100 transition-colors">
              {e}
            </button>
          ))}
        </div>
      </Field>

      {/* Presets */}
      <Field label="Presets">
        <div className="grid grid-cols-2 gap-1.5">
          {QUICK_EMOJI_PRESETS.map(p => (
            <button key={p.label} onClick={() => setItems(p.items)}
              className="px-2 py-1.5 rounded-lg border-2 border-amber-200 bg-white hover:border-amber-400 hover:bg-amber-50 text-xs font-semibold text-amber-800 transition-colors text-left truncate"
              title={p.items.join('')}>
              {p.label}
            </button>
          ))}
        </div>
      </Field>

      {/* Style */}
      <div className="grid grid-cols-2 gap-2">
        <Field label="Emoji size (px)">
          <input type="number" min={12} max={96} className="input-field text-xs text-center py-1.5"
            value={field.fontSize || 28}
            onChange={e => onChange({ fontSize: parseInt(e.target.value) || 28 })} />
        </Field>
        <Field label="Background">
          <input type="color" className="w-full h-8 border border-gray-200 rounded cursor-pointer"
            value={field.bgColor || '#FFFFFF'}
            onChange={e => onChange({ bgColor: e.target.value })} />
        </Field>
      </div>

      <Field label="Alignment">
        <div className="grid grid-cols-3 gap-1">
          {([
            { v: 'left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
            { v: 'center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
            { v: 'right', icon: <AlignRight className="w-3.5 h-3.5" /> },
          ] as const).map(a => (
            <button key={a.v} onClick={() => onChange({ textAlign: a.v })}
              className={`py-1.5 rounded-lg border flex items-center justify-center transition-colors ${field.textAlign === a.v ? 'bg-gray-900 text-white border-gray-900' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
              {a.icon}
            </button>
          ))}
        </div>
      </Field>

      <div className="bg-amber-50 border border-amber-100 rounded-xl p-2.5 text-[11px] text-amber-700">
        <strong>Use cases:</strong> Counting (🍎🍎🍎 = 3 apples) · Patterns (🔴🔵🔴🔵___) · Fractions (🍕🍕🍕🍕) · Sets / groups
      </div>
    </div>
  )
}

function ImageFieldConfig({ field, onChange }: { field: IOverlayField; onChange: (u: Partial<IOverlayField>) => void }) {
  const [pickerOpen, setPickerOpen] = useState(false)
  return (
    <>
      <button
        onClick={() => setPickerOpen(true)}
        className="w-full flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-emerald-300 hover:border-emerald-500 rounded-xl text-sm font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
      >
        <FileImage className="w-4 h-4" />
        {field.imageUrl ? 'Change image' : 'Pick image — Emoji / Icon / Upload'}
      </button>

      {field.imageUrl && (
        <div className="border-2 border-emerald-100 rounded-xl p-2 bg-emerald-50 flex items-center justify-center max-h-40 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={field.imageUrl} alt="" className="max-h-36 object-contain" />
        </div>
      )}

      <Field label="Image URL (advanced)">
        <input className="input-field text-xs font-mono" placeholder="https://… or pick above"
          value={field.imageUrl || ''}
          onChange={e => onChange({ imageUrl: e.target.value })} />
      </Field>

      <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-2.5 text-[11px] text-emerald-700">
        <strong>Tip:</strong> Pick from 200+ emojis, 90+ icons, or upload your own. Drag corners to resize.
      </div>

      <ImagePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={url => onChange({ imageUrl: url })}
      />
    </>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-semibold text-gray-500 mb-1 block">{label}</label>
      {children}
    </div>
  )
}

// ── color helpers ──
function hexToRgba(hex: string, alpha = 1): string {
  const m = hex.replace('#', '').match(/.{2}/g)
  if (!m || m.length < 3) return `rgba(0,0,0,${alpha})`
  const [r, g, b] = m.map(h => parseInt(h, 16))
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
function hexFromRgba(rgba?: string): string | null {
  if (!rgba) return null
  const m = rgba.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/)
  if (!m) return null
  return '#' + [m[1], m[2], m[3]].map(n => parseInt(n).toString(16).padStart(2, '0')).join('')
}
