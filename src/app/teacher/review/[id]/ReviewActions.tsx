'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, ArrowLeft, Loader2, Eye, Share2, Check } from 'lucide-react'
import toast from 'react-hot-toast'

interface Props {
  worksheetId: string
  status: string
  shareCode: string
}

export default function ReviewActions({ worksheetId, status, shareCode }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [reviewNotes, setReviewNotes] = useState('')
  const [copied, setCopied] = useState(false)
  const [currentStatus, setCurrentStatus] = useState(status)

  async function publish() {
    setLoading(true)
    try {
      const res = await fetch(`/api/worksheets/${worksheetId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviewNotes }),
      })
      if (!res.ok) {
        const d = await res.json()
        toast.error(d.error || 'Publish failed')
        return
      }
      toast.success('🎉 Published! Share link is now live.')
      setCurrentStatus('published')
      router.refresh()
    } finally { setLoading(false) }
  }

  async function unpublish() {
    if (!confirm('Send this worksheet back to pending review?')) return
    setLoading(true)
    try {
      const res = await fetch(`/api/worksheets/${worksheetId}/publish`, { method: 'DELETE' })
      if (!res.ok) { toast.error('Failed'); return }
      toast.success('Sent back to pending review')
      setCurrentStatus('pending_review')
      router.refresh()
    } finally { setLoading(false) }
  }

  function copyLink() {
    const url = `${window.location.origin}/ws/${shareCode}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Link copied!')
  }

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/ws/${shareCode}` : `/ws/${shareCode}`

  return (
    <div className="sticky top-6 space-y-4">
      <div className="card p-5">
        <h3 className="font-bold text-gray-900 mb-3 flex items-center gap-2">
          <Eye className="w-4 h-4 text-indigo-500" /> Review Actions
        </h3>
        <span className={`badge ${currentStatus === 'published' ? 'badge-green' : 'badge-yellow'} mb-3 inline-block`}>
          {currentStatus.replace('_', ' ')}
        </span>

        <label className="block text-sm font-semibold text-gray-700 mb-1 mt-3">Review notes (optional)</label>
        <textarea rows={3}
          className="input-field text-sm resize-none"
          placeholder="Any comments for the creator..."
          value={reviewNotes}
          onChange={e => setReviewNotes(e.target.value)} />

        <div className="space-y-2 mt-4">
          {currentStatus === 'pending_review' && (
            <button onClick={publish} disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-sm">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Publish Worksheet
            </button>
          )}
          {currentStatus === 'published' && (
            <button onClick={unpublish} disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 border-2 border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-xl text-sm font-semibold">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowLeft className="w-4 h-4" />}
              Unpublish (send back)
            </button>
          )}
        </div>
      </div>

      {currentStatus === 'published' && shareCode && (
        <div className="card p-5 bg-green-50 border border-green-200">
          <h3 className="font-bold text-green-800 mb-2 flex items-center gap-2">
            <Share2 className="w-4 h-4" /> Share Link
          </h3>
          <div className="bg-white rounded-xl p-3 mb-3 break-all text-xs text-green-700 font-mono border border-green-100">
            {shareUrl}
          </div>
          <div className="space-y-2">
            <button onClick={copyLink}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-green-600 text-white hover:bg-green-700">
              {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            <a href={`/ws/${shareCode}`} target="_blank"
              className="block text-center text-xs text-green-700 hover:text-green-800 font-semibold py-1.5">
              Preview as Student ↗
            </a>
          </div>
        </div>
      )}
    </div>
  )
}
