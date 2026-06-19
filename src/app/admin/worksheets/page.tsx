import { connectDB } from '@/lib/mongodb'
import Worksheet from '@/models/Worksheet'
import '@/models/User'    // register User for populate('creatorId' / 'reviewedById')
import { formatDate } from '@/lib/utils'

export default async function AdminWorksheetsPage() {
  await connectDB()
  const worksheets = await Worksheet.find()
    .populate('creatorId', 'name')
    .populate('reviewedById', 'name')
    .sort({ createdAt: -1 })
    .limit(100)

  const statusBadge = (s: string) =>
    s === 'published' ? 'badge-green' :
    s === 'pending_review' ? 'badge-yellow' :
    s === 'draft' ? 'badge-blue' : 'badge-red'

  return (
    <div className="fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">All Worksheets</h1>
        <p className="text-gray-500 mt-0.5">{worksheets.length} worksheets on platform</p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Title</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Grade</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Subject</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Creator</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Reviewed By</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Status</th>
                <th className="text-left px-5 py-3.5 font-semibold text-gray-600">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {worksheets.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">No worksheets yet</td></tr>
              ) : worksheets.map((w) => (
                <tr key={w._id.toString()} className="hover:bg-gray-50">
                  <td className="px-5 py-3.5 font-medium text-gray-900">{w.title}</td>
                  <td className="px-5 py-3.5 text-gray-500">Grade {w.grade}</td>
                  <td className="px-5 py-3.5 text-gray-500">{w.subject}</td>
                  <td className="px-5 py-3.5 text-gray-500">{(w.creatorId as { name?: string })?.name || '—'}</td>
                  <td className="px-5 py-3.5 text-gray-500">{(w.reviewedById as { name?: string })?.name || '—'}</td>
                  <td className="px-5 py-3.5">
                    <span className={`badge ${statusBadge(w.status)}`}>
                      {w.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-gray-400">{formatDate(w.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
