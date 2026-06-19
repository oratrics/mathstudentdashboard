'use client'

import { useState, useRef } from 'react'
import { X, Upload, FileText, Loader2, CheckCircle2, AlertCircle, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { IQuestion } from '@/models/Worksheet'

interface Props {
  onImport: (questions: IQuestion[], title: string) => void
  onClose: () => void
}

export default function PdfImportModal({ onImport, onClose }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState<{ questions: IQuestion[]; title: string; rawText: string } | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function pickFile(f: File) {
    if (!f.name.endsWith('.pdf')) { toast.error('Please select a PDF file'); return }
    setFile(f)
    setPreview(null)
  }

  async function handleParse() {
    if (!file) return
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('pdf', file)
      const res = await fetch('/api/worksheets/import-pdf', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) { toast.error(data.error || 'Failed to parse PDF'); return }
      setPreview({ questions: data.questions, title: data.title, rawText: data.rawText })
    } finally {
      setLoading(false)
    }
  }

  function handleImport() {
    if (!preview) return
    onImport(preview.questions, preview.title)
    onClose()
    toast.success(`✅ Imported ${preview.questions.length} questions! Review and edit them.`)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
              <FileText className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Import from PDF</h2>
              <p className="text-xs text-gray-400">Auto-detect questions from your worksheet PDF</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-5 space-y-4">
          {/* Drop zone */}
          {!preview && (
            <div
              className={`border-2 border-dashed rounded-2xl p-10 text-center transition-colors cursor-pointer ${
                dragOver ? 'border-indigo-400 bg-indigo-50' : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
              }`}
              onClick={() => fileRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true) }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) pickFile(f) }}
            >
              <input ref={fileRef} type="file" accept=".pdf" className="hidden"
                onChange={e => { const f = e.target.files?.[0]; if (f) pickFile(f) }} />
              <Upload className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              {file ? (
                <div>
                  <div className="flex items-center justify-center gap-2 text-indigo-600 font-semibold mb-1">
                    <FileText className="w-4 h-4" /> {file.name}
                  </div>
                  <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(0)} KB</p>
                </div>
              ) : (
                <div>
                  <p className="font-semibold text-gray-600 mb-1">Drop PDF here or click to upload</p>
                  <p className="text-xs text-gray-400">Text-based PDFs work best • Max 10MB</p>
                </div>
              )}
            </div>
          )}

          {/* How it works */}
          {!file && !preview && (
            <div className="bg-amber-50 rounded-xl p-4 text-sm text-amber-800">
              <p className="font-semibold mb-2">📋 How it works</p>
              <ul className="space-y-1 text-xs">
                <li>• Questions must be numbered: <strong>1. What is 2+2?</strong></li>
                <li>• MCQ options: <strong>A. 3  B. 4  C. 5</strong></li>
                <li>• Fill blanks: <strong>5 + ___ = 9</strong></li>
                <li>• After import, review and edit each question in the editor</li>
              </ul>
            </div>
          )}

          {/* Preview */}
          {preview && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-green-700 bg-green-50 rounded-xl p-3">
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <div className="text-sm">
                  <strong>{preview.questions.length} questions detected</strong> from &ldquo;{preview.title}&rdquo;
                </div>
              </div>

              <div className="bg-yellow-50 rounded-xl p-3 text-xs text-yellow-800">
                <AlertCircle className="w-3.5 h-3.5 inline mr-1" />
                Review and set correct answers in the editor after import
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {preview.questions.map((q, i) => (
                  <div key={q.id} className="flex items-start gap-2 p-3 bg-gray-50 rounded-xl text-sm">
                    <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 truncate">{q.instruction}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {q.type.replace('_', ' ')}
                        {q.type === 'mcq' && q.options ? ` • ${q.options.length} options` : ''}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <button onClick={() => { setPreview(null); setFile(null) }}
                className="text-sm text-gray-500 hover:text-gray-700 underline">
                ← Upload a different PDF
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-gray-100 flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-2.5 border-2 border-gray-200 rounded-xl font-semibold text-gray-600 hover:border-gray-300 transition-colors text-sm">
            Cancel
          </button>
          {!preview ? (
            <button
              onClick={handleParse}
              disabled={!file || loading}
              className="flex-1 btn-primary flex items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              {loading ? 'Parsing PDF...' : 'Parse Questions'}
            </button>
          ) : (
            <button
              onClick={handleImport}
              className="flex-1 btn-primary flex items-center justify-center gap-2 py-2.5 text-sm"
            >
              Import to Editor <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
