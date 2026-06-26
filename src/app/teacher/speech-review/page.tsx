import { serverFetch } from '@/lib/serverApi'
import Link from 'next/link'
import { Mic, Eye, CheckCircle2 } from 'lucide-react'
import { formatDate } from '@/lib/utils'

interface SpeechItem {
  _id: string; title: string; grade: string; subject: string; topic: string
  minDurationSec: number; maxDurationSec: number; updatedAt: string
  creatorId: { name?: string }
}

export default async function SpeechReviewQueuePage() {
  const { assignments: items } = await serverFetch<{ assignments: SpeechItem[] }>('/api/speech-assignments?status=pending_review')

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Mic className="w-6 h-6 text-fuchsia-500" /> Speech Review Queue
        </h1>
        <p className="text-gray-500 mt-0.5">{items?.length || 0} speech topics waiting</p>
      </div>

      {items.length === 0 ? (
        <div className="card p-16 text-center">
          <CheckCircle2 className="w-16 h-16 text-green-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">All caught up!</h3>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map(a => (
            <div key={a._id} className="card p-5 hover:shadow-md">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 truncate">{a.title}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Grade {a.grade} • {a.subject}</p>
                </div>
                <span className="badge badge-yellow flex-shrink-0">Pending</span>
              </div>
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{a.topic}</p>
              <div className="text-xs text-gray-500 mb-3 space-y-1">
                <div>👤 By <strong>{a.creatorId?.name || 'Unknown'}</strong></div>
                <div>⏱️ {a.minDurationSec}–{a.maxDurationSec}s</div>
                <div>📅 {formatDate(a.updatedAt)}</div>
              </div>
              <Link href={`/teacher/speech-review/${a._id}`}
                className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm">
                <Eye className="w-4 h-4" /> Review &amp; Publish
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
