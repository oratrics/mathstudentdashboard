import { connectDB } from '@/lib/mongodb'
import SpeechAssignment from '@/models/SpeechAssignment'
import '@/models/User'
import { formatDate } from '@/lib/utils'
import { Mic } from 'lucide-react'

export default async function AdminSpeechAssignmentsPage() {
  await connectDB()
  const items = await SpeechAssignment.find()
    .populate('creatorId', 'name')
    .populate('reviewedById', 'name')
    .sort({ createdAt: -1 })
    .limit(100)

  const badge = (s: string) =>
    s === 'published' ? 'badge-green' :
    s === 'pending_review' ? 'badge-yellow' :
    s === 'draft' ? 'badge-blue' : 'badge-red'

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Mic className="w-6 h-6 text-fuchsia-500" /> All Speech Topics
        </h1>
        <p className="text-gray-500 mt-0.5">{items.length} speech assignments on platform</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Title</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Topic</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Grade</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Creator</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Reviewer</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Status</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {items.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">No speech topics yet</td></tr>
              ) : items.map(a => (
                <tr key={a._id.toString()} className="hover:bg-gray-50">
                  <td className="px-5 py-3.5 font-medium text-gray-900">{a.title}</td>
                  <td className="px-5 py-3.5 text-gray-500 text-xs max-w-xs truncate">{a.topic}</td>
                  <td className="px-5 py-3.5 text-gray-500">{a.grade}</td>
                  <td className="px-5 py-3.5 text-gray-500">{(a.creatorId as { name?: string })?.name || '—'}</td>
                  <td className="px-5 py-3.5 text-gray-500">{(a.reviewedById as { name?: string })?.name || '—'}</td>
                  <td className="px-5 py-3.5">
                    <span className={`badge ${badge(a.status)}`}>{a.status.replace('_', ' ')}</span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-400 text-xs">{formatDate(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
