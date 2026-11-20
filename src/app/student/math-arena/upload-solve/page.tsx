'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import { Upload, Loader2, ImagePlus, Clock, CheckCircle2, XCircle, RotateCcw } from 'lucide-react'
import toast from 'react-hot-toast'

interface UploadedProblem {
  _id: string
  imageUrl: string
  status: 'solved' | 'failed'
  extractedQuestion: string
  steps: string[]
  finalAnswer: string
  concept: string
  errorMessage: string
  createdAt: string
}

export default function UploadSolvePage() {
  const [history, setHistory] = useState<UploadedProblem[]>([])
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [preview, setPreview] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<UploadedProblem | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadHistory = useCallback(() => {
    fetch('/api/upload-solve')
      .then((r) => r.json())
      .then((json) => { if (json.success) setHistory(json.data.uploads) })
      .catch(() => toast.error('Could not load history'))
      .finally(() => setLoadingHistory(false))
  }, [])

  useEffect(() => { loadHistory() }, [loadHistory])

  async function handleFile(file: File) {
    setPreview(URL.createObjectURL(file))
    setResult(null)
    setUploading(true)

    try {
      const formData = new FormData()
      formData.append('image', file)
      const res = await fetch('/api/upload-solve', { method: 'POST', body: formData })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not solve')

      setResult(json.data.problem)
      loadHistory()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setUploading(false)
    }
  }

  async function retryUpload(id: string) {
    setRetryingId(id)
    try {
      const res = await fetch(`/api/upload-solve/${id}/retry`, { method: 'POST' })
      const json = await res.json()
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not solve')
      toast.success('Solved!')
      if (result?._id === id) setResult(json.data.problem)
      loadHistory()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Still could not solve this one')
      loadHistory()
    } finally {
      setRetryingId(null)
    }
  }

  function handleDrop(e: React.DragEvent<HTMLButtonElement>) {
    e.preventDefault()
    setDragActive(false)
    const f = e.dataTransfer.files?.[0]
    if (f && f.type.startsWith('image/')) handleFile(f)
  }

  return (
    <div className="fade-in">
      <div className="mb-6 rounded-3xl p-6 sm:p-7 text-white bg-gradient-to-br from-[#01196F] via-[#102a8f] to-[#4F46E5] flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
        <img src="/math-arena/icons/upload-solve.png" alt="" className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-lg" />
        <div>
          <p className="text-sm font-semibold text-white/70">Math Arena</p>
          <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight">Upload &amp; Solve</h1>
          <p className="mt-1 text-sm text-white/80 max-w-xl">Upload a photo of a question, and AI will read and solve it.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
          />

          {!preview ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragActive(true) }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`card w-full p-10 sm:p-14 flex flex-col items-center justify-center gap-3 border-2 border-dashed transition-colors ${
                dragActive ? 'border-indigo-400 bg-indigo-50/50' : 'border-gray-300 hover:border-indigo-300 hover:bg-indigo-50/30'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img
                src="/math-arena/icons/upload-solve.png"
                alt=""
                className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-lg"
                onError={(e) => { e.currentTarget.style.display = 'none' }}
              />
              <ImagePlus className="w-6 h-6 text-gray-300 -mt-2" aria-hidden="true" />
              <p className="text-lg font-bold text-gray-700 mt-1">
                {dragActive ? 'Drop your photo here' : 'Click or drag a photo here'}
              </p>
              <p className="text-sm text-gray-400">PNG, JPG or WEBP</p>
            </button>
          ) : (
            <div className="card p-4">
              <div className="relative w-full h-72 rounded-xl overflow-hidden bg-gray-50">
                <Image src={preview} alt="Uploaded problem" fill className="object-contain" unoptimized />
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-base font-semibold text-gray-700 hover:border-[#2563EB] hover:text-[#2563EB] hover:bg-[#2563EB]/5 disabled:opacity-50 transition-colors"
              >
                <Upload className="w-4 h-4" /> Upload another
              </button>
            </div>
          )}

          {uploading && (
            <div className="mt-4 card p-4 flex items-center gap-2.5 text-base text-gray-600">
              <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" /> AI is reading &amp; solving your photo...
            </div>
          )}

          {result && (
            <div className="mt-4 card p-6">
              {result.status === 'failed' ? (
                <div className="flex items-start gap-3">
                  <XCircle className="w-6 h-6 text-rose-500 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-lg font-bold text-gray-900">Could not solve this one</p>
                    <p className="text-base text-rose-600 mt-1">{result.errorMessage || 'Try a clearer, well-lit photo.'}</p>
                    <button
                      onClick={() => retryUpload(result._id)}
                      disabled={retryingId === result._id}
                      className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      {retryingId === result._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                      Retry — same photo
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0" />
                    <p className="text-lg font-bold text-gray-900">Solved!</p>
                  </div>

                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Question read from image</p>
                  <p className="text-lg font-semibold text-gray-900 mt-1">{result.extractedQuestion}</p>

                  <div className="mt-4 space-y-2">
                    {result.steps.map((step, i) => (
                      <p key={i} className="text-base text-gray-600 flex items-start gap-2.5">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold flex items-center justify-center mt-0.5">
                          {i + 1}
                        </span>
                        {step}
                      </p>
                    ))}
                  </div>

                  <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between flex-wrap gap-2">
                    <span className="text-lg font-bold text-gray-900">Answer: {result.finalAnswer}</span>
                    {result.concept && (
                      <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full">
                        {result.concept}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div>
          <h2 className="text-lg font-bold text-gray-700 mb-3 flex items-center gap-1.5">
            <Clock className="w-5 h-5" /> History
          </h2>
          {loadingHistory ? (
            <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
          ) : history.length === 0 ? (
            <div className="card p-10 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static asset, next/image's optimizer 400s here (its internal fetch hits the auth proxy without cookies) */}
              <img
                src="/math-arena/icons/upload-solve.png"
                alt=""
                className="w-16 h-16 mx-auto mb-3 opacity-80"
                onError={(e) => { e.currentTarget.style.display = 'none' }}
              />
              <p className="text-base text-gray-400">No uploads yet.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {history.map((h) => (
                <div key={h._id} className="card p-4 flex items-center gap-3">
                  <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-gray-50 flex-shrink-0">
                    <Image src={h.imageUrl} alt="" fill className="object-cover" unoptimized />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-medium text-gray-800 truncate">
                      {h.status === 'solved' ? h.extractedQuestion : 'Could not solve'}
                    </p>
                    {h.status === 'solved' && (
                      <p className="text-sm text-gray-400 mt-0.5">Answer: {h.finalAnswer}</p>
                    )}
                  </div>
                  {h.status === 'solved' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                  ) : (
                    <button
                      onClick={() => retryUpload(h._id)}
                      disabled={retryingId === h._id}
                      title="Retry — same photo"
                      className="flex-shrink-0 p-1.5 rounded-full text-rose-500 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {retryingId === h._id ? <Loader2 className="w-5 h-5 animate-spin" /> : <RotateCcw className="w-5 h-5" />}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
