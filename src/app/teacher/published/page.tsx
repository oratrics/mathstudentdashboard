import { serverFetch } from '@/lib/serverApi'
import Link from 'next/link'
import { CheckCircle2, Link2 } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import CopyLink from './CopyLink'

interface WorksheetItem {
  _id: string; title: string; grade: string; subject: string; shareCode: string
  reviewedAt?: string; creatorId: { name?: string }; reviewedById: { name?: string }
}

export default async function PublishedPage() {
  const { worksheets } = await serverFetch<{ worksheets: WorksheetItem[] }>('/api/worksheets?status=published&limit=50')

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <CheckCircle2 className="w-6 h-6 text-green-500" /> Published Worksheets
        </h1>
        <p className="text-gray-500 mt-0.5">{worksheets?.length || 0} worksheets live. Share with students!</p>
      </div>

      {worksheets.length === 0 ? (
        <div className="card p-16 text-center">
          <Link2 className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="font-bold text-gray-900 mb-2">No published worksheets yet</h3>
          <p className="text-gray-400 text-sm">
            Publish worksheets from the <Link href="/teacher/review" className="text-indigo-600 font-semibold">Review Queue</Link>.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {worksheets.map((w) => (
            <div key={w._id} className="card p-5 hover:shadow-md transition-shadow">
              <div className="mb-3">
                <h3 className="font-bold text-gray-900 truncate">{w.title}</h3>
                <p className="text-xs text-gray-400 mt-0.5">Grade {w.grade} • {w.subject}</p>
              </div>

              <div className="text-xs text-gray-500 mb-3 space-y-1">
                <div>👤 By {w.creatorId?.name || 'Unknown'}</div>
                <div>✅ Reviewed by {w.reviewedById?.name || 'Unknown'}</div>
                <div>📅 {w.reviewedAt ? formatDate(w.reviewedAt) : '—'}</div>
              </div>

              <CopyLink shareCode={w.shareCode} />

              <div className="flex gap-2 mt-3 border-t border-gray-100 pt-3">
                <Link href={`/teacher/review/${w._id}`}
                  className="flex-1 text-center py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg">
                  View
                </Link>
                <Link href={`/teacher/submissions/${w._id}`}
                  className="flex-1 text-center py-2 text-xs font-semibold text-green-600 hover:bg-green-50 rounded-lg">
                  📊 Submissions
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
