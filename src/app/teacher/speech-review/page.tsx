import { connectDB } from '@/lib/mongodb'
import SpeechAssignment from '@/models/SpeechAssignment'
import '@/models/User'
import Link from 'next/link'
import { Mic, Eye, CheckCircle2 } from 'lucide-react'
import { formatDate } from '@/lib/utils'

export default async function SpeechReviewQueuePage() {
  await connectDB()
  const items = await SpeechAssignment.find({ status: 'pending_review' })
    .populate('creatorId', 'name email')
    .sort({ updatedAt: -1 })

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Mic className="w-6 h-6 text-fuchsia-500" /> Speech Review Queue
        </h1>
        <p className="text-gray-500 mt-0.5">{items.length} speech topics waiting</p>
      </div>

      {items.length === 0 ? (
        <div className="card p-16 text-center">
          <CheckCircle2 className="w-16 h-16 text-green-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">All caught up!</h3>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {items.map(a => {
            const obj = a.toObject()
            return (
              <div key={a._id.toString()} className="card p-5 hover:shadow-md">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 truncate">{obj.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Grade {obj.grade} • {obj.subject}</p>
                  </div>
                  <span className="badge badge-yellow flex-shrink-0">Pending</span>
                </div>
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{obj.topic}</p>
                <div className="text-xs text-gray-500 mb-3 space-y-1">
                  <div>👤 By <strong>{(obj.creatorId as { name?: string })?.name || 'Unknown'}</strong></div>
                  <div>⏱️ {obj.minDurationSec}–{obj.maxDurationSec}s</div>
                  <div>📅 {formatDate(obj.updatedAt)}</div>
                </div>
                <Link href={`/teacher/speech-review/${a._id}`}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm">
                  <Eye className="w-4 h-4" /> Review &amp; Publish
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
