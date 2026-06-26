import { serverFetch } from '@/lib/serverApi'
import { Clock, Eye, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { formatDate } from '@/lib/utils'

interface WorksheetItem {
  _id: string; title: string; grade: string; subject: string
  worksheetType: string; overlayPages?: unknown[]; questions?: unknown[]
  totalPoints: number; status: string; updatedAt: string
  creatorId: { name?: string }
}

export default async function ReviewQueuePage() {
  const { worksheets } = await serverFetch<{ worksheets: WorksheetItem[] }>('/api/worksheets?status=pending_review&limit=50')

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Clock className="w-6 h-6 text-amber-500" /> Review Queue
        </h1>
        <p className="text-gray-500 mt-0.5">{worksheets?.length || 0} worksheets waiting for review</p>
      </div>

      {worksheets.length === 0 ? (
        <div className="card p-16 text-center">
          <CheckCircle2 className="w-16 h-16 text-green-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">All caught up!</h3>
          <p className="text-gray-400 text-sm">No worksheets pending review right now.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {worksheets.map((w) => {
            const itemCount = w.worksheetType === 'image_overlay'
              ? (w.overlayPages?.length || 0)
              : (w.questions?.length || 0)
            const itemLabel = w.worksheetType === 'image_overlay' ? 'pages' : 'questions'
            return (
              <div key={w._id} className="card p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 truncate text-base">{w.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Grade {w.grade} • {w.subject}
                    </p>
                  </div>
                  <span className="badge badge-yellow ml-2 flex-shrink-0">Pending</span>
                </div>

                <div className="text-xs text-gray-500 mb-3 space-y-1">
                  <div>👤 By <strong className="text-gray-700">{w.creatorId?.name || 'Unknown'}</strong></div>
                  <div>📝 {itemCount} {itemLabel} • {w.totalPoints} pts</div>
                  <div>📅 Submitted {formatDate(w.updatedAt)}</div>
                </div>

                <Link href={`/teacher/review/${w._id}`}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm">
                  <Eye className="w-4 h-4" /> Review & Publish
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
